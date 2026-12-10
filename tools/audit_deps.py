#!/usr/bin/env python3
"""Dependency audit for the pack.

Downloads every jar listed in mods/*.pw.toml, reads META-INF/neoforge.mods.toml
(including jars nested under META-INF/jarjar), and checks each declared
dependency against what the pack actually ships:

  * required deps must be present and inside the declared version range
  * incompatible deps must be absent (or outside the range)
  * the neoforge / minecraft requirements must match pack.toml

If NeoForge is the only thing too old, the script bumps pack.toml to the
newest 21.1.x from the NeoForge maven and re-checks.

Writes AUDIT.md and exits 1 if anything is still broken.
"""
import functools
import io
import re
import sys
import tomllib
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODS = ROOT / "mods"
PACK = ROOT / "pack.toml"
REPORT = ROOT / "AUDIT.md"
NEOFORGE_MAVEN = "https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml"

# Installed by hand from CurseForge (see MODS-NOT-ON-MODRINTH.md). Their jars
# are not in the pack, so we can only assume they are present; versions and
# their own dependencies are not checked.
HAND_INSTALLED = {
    "ftblibrary": "FTB Library",
    "ftbteams": "FTB Teams",
    "ftbquests": "FTB Quests",
    "ftbchunks": "FTB Chunks",
    "twilightforest": "The Twilight Forest",
    "efiscompat": "Epic Fight x Iron's Spells",
    "irons_apothic": "Apotheosis x Iron's Spellbooks Compat",
}
ALWAYS_PRESENT = {"java", "javafml", "lowcodefml", "mcp", "forge"}
# FML's VersionSupportMatrix: on Minecraft 1.21.1 it also accepts mods whose
# minecraft range only covers 1.21, so NeoForge loads them without complaint.
MC_SUPPORT_MATRIX = {"1.21.1": ["1.21"]}


# ---------------------------------------------------------------- versions
# NeoForge compares versions with Maven's ComparableVersion, so this follows its rules:
#   - '.' separates items, '-' starts a sub-list, and a switch between digits and letters acts like '-'
#   - trailing zeros and release words (final, ga, release) are dropped from each list
#   - a number beats a sub-list, and a sub-list beats a word: 1.21.1-3.16.4 > 1.21-3.4.4
#   - known words order alpha < beta < milestone < rc < snapshot < release < sp; other words come after sp
_QUALIFIERS = ["alpha", "beta", "milestone", "rc", "snapshot", "", "sp"]
_ALIASES = {"a": "alpha", "b": "beta", "m": "milestone", "cr": "rc", "ga": "", "final": "", "release": ""}


def _qkey(word):
    word = _ALIASES.get(word, word)
    if word in _QUALIFIERS:
        return (_QUALIFIERS.index(word), "")
    return (len(_QUALIFIERS), word)


def _is_null(item):
    if isinstance(item, list):
        return not item
    if isinstance(item, str):
        return _ALIASES.get(item, item) == ""
    return item == 0


def _trim(items):
    """Maven's ListItem.normalize: drop trailing null items, looking past non-empty sub-lists."""
    for i in range(len(items) - 1, -1, -1):
        if _is_null(items[i]):
            del items[i]
        elif not isinstance(items[i], list):
            break
    return items


def _parse(v):
    """'1.21.1-3.16.4' -> [1, 21, 1, [3, 16, 4]]. Ints, words and nested lists."""
    v = v.split("+")[0].lower()  # build metadata never affects ordering
    root = []
    lst = root
    stack = [root]
    prev_sep = True
    for tok in re.findall(r"\d+|[a-z]+|[.\-_]|[^\da-z.\-_]+", v):
        if tok in "._":
            prev_sep = True
            continue
        if tok == "-":
            sub = []
            lst.append(sub)
            lst = sub
            stack.append(sub)
            prev_sep = True
            continue
        if not (tok[0].isdigit() or tok[0].isalpha()):
            continue  # stray characters are ignored
        item = int(tok) if tok.isdigit() else tok
        if not prev_sep:
            # a switch between digits and letters inside one item ("1.0beta2") starts a sub-list, like '-'
            sub = []
            lst.append(sub)
            lst = sub
            stack.append(sub)
        lst.append(item)
        prev_sep = False
    for l in reversed(stack):
        _trim(l)
    return root


def _cmp_item(a, b):
    """Compare two items; None means 'missing' (shorter list)."""
    if a is None and b is None:
        return 0
    if a is None:
        return -_cmp_item(b, None)
    if isinstance(a, int):
        if b is None:
            return 0 if a == 0 else 1
        if isinstance(b, int):
            return (a > b) - (a < b)
        return 1  # a number beats a word or a sub-list
    if isinstance(a, str):
        if b is None:
            ka, kb = _qkey(a), _qkey("")
            return (ka > kb) - (ka < kb)
        if isinstance(b, str):
            ka, kb = _qkey(a), _qkey(b)
            return (ka > kb) - (ka < kb)
        return -1  # a word loses to a number or a sub-list
    # a is a list
    if b is None:
        return _cmp_item(a[0], None) if a else 0
    if isinstance(b, int):
        return -1
    if isinstance(b, str):
        return 1
    for i in range(max(len(a), len(b))):
        c = _cmp_item(a[i] if i < len(a) else None, b[i] if i < len(b) else None)
        if c:
            return c
    return 0


def vcmp(a, b):
    return _cmp_item(_parse(a), _parse(b))


def in_range(version, spec):
    """Maven version range, e.g. '[21.1.235,)', '[1.21.1-2,1.21.1-3)', '*'."""
    spec = (spec or "*").strip()
    if spec in ("*", "") or version is None:
        return True
    if spec[0] not in "[(":
        return True  # bare version = soft recommendation, any version satisfies it
    for m in re.finditer(r"([\[(])([^\])]*)([\])])", spec):
        lo_inc, body, hi_inc = m.group(1) == "[", m.group(2), m.group(3) == "]"
        if "," not in body:
            if vcmp(version, body.strip()) == 0:
                return True
            continue
        lo, hi = (s.strip() for s in body.split(",", 1))
        ok = True
        if lo:
            c = vcmp(version, lo)
            ok &= c > 0 or (lo_inc and c == 0)
        if hi:
            c = vcmp(version, hi)
            ok &= c < 0 or (hi_inc and c == 0)
        if ok:
            return True
    return False


# ---------------------------------------------------------------- jars
# Class-level check for the Fabric API namespace. NeoForge cannot see these
# links in neoforge.mods.toml: a mod can call Fabric API classes (for example
# Accessories, bundled in The Aether, calls PlayerLookup) without declaring a
# dependency, and the game only crashes when that code first runs.
CLASS_REF_PREFIXES = (b"net/fabricmc/fabric/api/",)
PROVIDED_CLASSES = set()
CLASS_REFS = {}  # class name -> set of jar labels that reference it
_REF_RE = re.compile(rb"(?:" + b"|".join(re.escape(p) for p in CLASS_REF_PREFIXES) + rb")[A-Za-z0-9_/$]+")


def scan_classes(zf, names, jar_label):
    for n in names:
        if not n.endswith(".class") or n.startswith("META-INF/versions/"):
            continue
        PROVIDED_CLASSES.add(n[:-6])
        data = zf.read(n)
        if b"net/fabricmc/" not in data:
            continue
        for ref in _REF_RE.findall(data):
            CLASS_REFS.setdefault(ref.decode(), set()).add(jar_label.split(" > ")[0])


def read_mods_toml(zf, jar_label, found, deps):
    names = set(zf.namelist())
    scan_classes(zf, names, jar_label)
    manifest_ver = None
    if "META-INF/MANIFEST.MF" in names:
        m = re.search(rb"Implementation-Version:\s*(\S+)", zf.read("META-INF/MANIFEST.MF"))
        if m:
            manifest_ver = m.group(1).decode()
    for meta in ("META-INF/neoforge.mods.toml", "META-INF/mods.toml"):
        if meta in names:
            try:
                data = tomllib.loads(zf.read(meta).decode("utf-8", "replace"))
            except tomllib.TOMLDecodeError as e:
                print(f"WARN: {jar_label}: cannot parse {meta}: {e}")
                break
            for mod in data.get("mods", []):
                mid = mod.get("modId")
                ver = str(mod.get("version", ""))
                if "${" in ver:
                    ver = manifest_ver
                if mid:
                    found.setdefault(mid, (ver, jar_label))
            for owner, lst in (data.get("dependencies") or {}).items():
                for d in lst if isinstance(lst, list) else []:
                    kind = d.get("type")
                    if kind is None:
                        kind = "required" if d.get("mandatory") else "optional"
                    deps.append({
                        "owner": owner, "jar": jar_label, "id": d.get("modId"),
                        "type": str(kind).lower(), "range": d.get("versionRange", "*"),
                        "side": d.get("side", "BOTH"),
                    })
            break
    nested = [n for n in names if n.endswith(".jar")]
    print(f"   {jar_label}: {sum(n.endswith('.class') for n in names)} classes, {len(nested)} nested jars"
          + (f" ({', '.join(sorted({n.rsplit('/', 1)[0] for n in nested}))})" if nested else ""))
    for n in nested:  # any nested jar, not only META-INF/jarjar
        try:
            with zipfile.ZipFile(io.BytesIO(zf.read(n))) as inner:
                read_mods_toml(inner, f"{jar_label} > {n.rsplit('/', 1)[-1]}", found, deps)
        except zipfile.BadZipFile:
            pass


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "meincraft-pack-audit"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()


def newest_neoforge(mc_minor="21.1."):
    xml = fetch(NEOFORGE_MAVEN).decode()
    vs = [v for v in re.findall(r"<version>([^<]+)</version>", xml)
          if v.startswith(mc_minor) and "beta" not in v]
    vs.sort(key=functools.cmp_to_key(vcmp))
    return vs[-1] if vs else None


# ---------------------------------------------------------------- audit
def check(found, deps, versions):
    present = dict(found)
    present["minecraft"] = (versions["minecraft"], "pack.toml")
    present["neoforge"] = (versions["neoforge"], "pack.toml")
    problems, notes = [], []
    for d in deps:
        did, owner = d["id"], d["owner"]
        if not did or did in ALWAYS_PRESENT:
            continue
        if did in HAND_INSTALLED:
            if d["type"] == "required":
                notes.append(f"`{owner}` needs `{did}` {d['range']}: hand-installed "
                             f"({HAND_INSTALLED[did]}), version not checked")
            continue
        have = present.get(did)
        if d["type"] == "required":
            if have is None:
                problems.append(("missing", d, None))
            elif not in_range(have[0], d["range"]) and not (
                    did == "minecraft" and any(in_range(v, d["range"])
                                               for v in MC_SUPPORT_MATRIX.get(have[0], []))):
                problems.append(("version", d, have))
        elif d["type"] == "incompatible" and have is not None and in_range(have[0], d["range"]):
            problems.append(("incompatible", d, have))
        elif d["type"] == "optional" and have is not None and not in_range(have[0], d["range"]):
            problems.append(("optional-version", d, have))
    return problems, notes


def main():
    pack = tomllib.loads(PACK.read_text())
    versions = dict(pack["versions"])
    found, deps, errors = {}, [], []
    for pw in sorted(MODS.glob("*.pw.toml")):
        meta = tomllib.loads(pw.read_text())
        url = meta.get("download", {}).get("url")
        cf = meta.get("update", {}).get("curseforge")
        if not url and cf:  # CurseForge metadata entries carry a file id instead of a URL
            fid = int(cf["file-id"])
            url = (f"https://mediafilez.forgecdn.net/files/{fid // 1000}/{fid % 1000}/"
                   + urllib.parse.quote(meta["filename"]))
        if not url:
            continue
        print(f"== {meta['filename']}")
        try:
            with zipfile.ZipFile(io.BytesIO(fetch(url))) as zf:
                manifest = zf.read("META-INF/MANIFEST.MF") if "META-INF/MANIFEST.MF" in zf.namelist() else b""
                is_library = re.search(rb"FMLModType:\s*(GAME)?LIBRARY", manifest) is not None
                names = set(zf.namelist())
                if "META-INF/neoforge.mods.toml" not in names and not is_library:
                    if "fabric.mod.json" in names or "META-INF/mods.toml" in names or "quilt.mod.json" in names:
                        # A Fabric, Quilt or old Forge build: NeoForge 1.21.1 would not load it as a mod.
                        errors.append(f"{meta['filename']}: Fabric/Forge metadata but no "
                                      "META-INF/neoforge.mods.toml, so it is not a NeoForge 1.21.1 build")
                    else:
                        print(f"NOTE: {meta['filename']} has no mod metadata; treated as a plain library")
                read_mods_toml(zf, meta["filename"], found, deps)
        except Exception as e:  # noqa: BLE001
            errors.append(f"{meta['filename']}: {e}")

    problems, notes = check(found, deps, versions)

    # Self-heal: if NeoForge is too old, move to the newest 21.1.x and re-check.
    nf_bumped = None
    if any(p[1]["id"] == "neoforge" and p[0] == "version" for p in problems):
        newest = newest_neoforge()
        if newest and vcmp(newest, versions["neoforge"]) > 0:
            text = PACK.read_text()
            text = re.sub(r'(?m)^neoforge = "[^"]*"', f'neoforge = "{newest}"', text)
            PACK.write_text(text)
            nf_bumped = (versions["neoforge"], newest)
            versions["neoforge"] = newest
            problems, notes = check(found, deps, versions)

    # Fabric API classes referenced by some jar but shipped by none.
    missing_classes = {c: jars for c, jars in CLASS_REFS.items()
                       if c not in PROVIDED_CLASSES and not c.endswith("/")}
    for c, jars in sorted(missing_classes.items()):
        problems.append(("missing class", {"owner": ", ".join(sorted(jars)), "jar": "class reference",
                                           "id": c.replace("/", "."), "range": "-"}, None))

    blocking = [p for p in problems if p[0] in ("missing", "version", "incompatible", "missing class")]
    lines = ["# Dependency audit", "",
             f"Minecraft {versions['minecraft']}, NeoForge {versions['neoforge']}, "
             f"{len(found)} mod ids found in {len(list(MODS.glob('*.pw.toml')))} jars "
             f"(nested jars included).", ""]
    if nf_bumped:
        lines += [f"NeoForge bumped from {nf_bumped[0]} to {nf_bumped[1]} because a mod required a newer one.", ""]
    lines += ["## Result", "", "PASS: every required dependency is present and in range." if not blocking
              else f"FAIL: {len(blocking)} problem(s).", ""]
    if problems:
        lines += ["| Problem | Mod (jar) | Needs | Range | Pack has |", "| --- | --- | --- | --- | --- |"]
        for kind, d, have in problems:
            lines.append(f"| {kind} | `{d['owner']}` ({d['jar']}) | `{d['id']}` | `{d['range']}` | "
                         f"{have[0] + ' (' + have[1] + ')' if have else 'not in pack'} |")
        lines.append("")
    if errors:
        lines += ["## Jars that could not be read or are the wrong build", ""] + [f"- {e}" for e in errors] + [""]
    if notes:
        lines += ["## Hand-installed dependencies (not checked)", "",
                  "These come from CurseForge and are added in Prism by hand, so their versions "
                  "and their own dependencies are not audited. Pick the 1.21.1 NeoForge file that "
                  "matches the range shown.", ""] + [f"- {n}" for n in sorted(set(notes))] + [""]
    lines += ["## Mods in the pack", "", "| Mod id | Version | Jar |", "| --- | --- | --- |"]
    for mid, (ver, jar) in sorted(found.items()):
        lines.append(f"| `{mid}` | {ver} | {jar} |")
    REPORT.write_text("\n".join(lines) + "\n")
    print("\n".join(lines[:12 + len(problems)]))
    sys.exit(1 if blocking or errors else 0)


if __name__ == "__main__":
    main()
