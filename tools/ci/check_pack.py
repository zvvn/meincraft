#!/usr/bin/env python3
"""Static checks for the pack. Runs in seconds, needs only Python 3.11+ and Node (for the JS syntax check).

Catches the mistakes that otherwise only show up when the server boots or a player hits them:
  1. Resource paths under kubejs/data and kubejs/assets must be valid Minecraft ids (lowercase a-z 0-9 _ - . /).
     An uppercase file name (like README.txt) stops KubeJS from loading at all.
  2. Every .json file parses, every config .toml parses.
  3. FTB Quests SNBT: brackets and quotes balance, quest/task/reward ids are unique, dependencies point
     at quests that exist, and /arpg questreward names exist in ARPG_QUEST_REWARDS.
  4. KubeJS scripts: each file parses (node --check), uses no syntax Rhino rejects (tools/ci/rhino_lint.mjs,
     e.g. shorthand properties { a, b }), and no top-level name is declared in two files
     (all server scripts share one scope, so a duplicate const breaks every script after it).
     Also flags vanilla Java method names that KubeJS renames or hides (getDirectEntity, distanceTo, ...),
     and Java.loadClass inside functions; both only fail at runtime, when the event fires.
  5. Pufferfish's Skills trees: skills point at existing definitions, connections at existing skills,
     each category has one root per class, and config.json lists every category folder.
  6. Keystones and ascendancy nodes: every arpg_ks_/arpg_ax_ tag a skill adds has mechanics in
     ARPG_ASC_FX (and the other way round), every effect type and condition is one that
     arpg_ascendancy_fx.js handles, and every tuple has the right number of fields.
  7. kubejs/server_scripts/arpg_selftest_ids.js is up to date (tools/ci/gen_selftest_ids.py).
  8. Every item made in startup_scripts with event.create('<id>') has kubejs/assets/kubejs/textures/item/<id>.png
     (or sets its own .texture/.model), so nothing shows the purple/black missing texture.
  9. Every `function <ns>:<name>` run by a skill-tree reward exists as kubejs/data/<ns>/function/<name>.mcfunction.
 10. Dedicated-server safety: server scripts never touch client-only classes (net.minecraft.client, blaze3d,
     the Client global), startup scripts load client classes only behind Platform.isClientEnvironment(), and
     client scripts register no server events. Any of these crashes or silently breaks a dedicated server.
 11. Commands the scripts run or put in chat links ([Buy], [Accept], ...) start with a command that exists
     (vanilla, a mod in the pack, or one the scripts register), and their sub-commands are registered literals.
 12. Every persistent mob the scripts summon (PersistenceRequired:1b with a tag) has a cleanup for chunks that
     were unloaded when its event ended: an EntityEvents.spawned handler that checks the tag.

Usage: python3 tools/ci/check_pack.py [repo dir]     exit code 1 on any error
"""
import json
import re
import subprocess
import sys
import tomllib
from pathlib import Path

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parents[2])
errors: list[str] = []
warnings: list[str] = []


def err(msg: str) -> None:
    errors.append(msg)


def rel(p: Path) -> str:
    return str(p.relative_to(ROOT))


# ---------------------------------------------------------------- 1. resource paths
NS_RE = re.compile(r"^[a-z0-9_.-]+$")
PATH_RE = re.compile(r"^[a-z0-9_./-]+$")


def check_resource_paths() -> None:
    for top in ("data", "assets"):
        base = ROOT / "kubejs" / top
        if not base.is_dir():
            continue
        for f in base.rglob("*"):
            if f.is_dir():
                continue
            parts = f.relative_to(base).parts
            ns, path = parts[0], "/".join(parts[1:])
            if not NS_RE.match(ns):
                err(f"{rel(f)}: namespace '{ns}' must be lowercase a-z 0-9 _ - .")
            if not PATH_RE.match(path):
                bad = sorted(set(c for c in path if not re.match(r"[a-z0-9_./-]", c)))
                err(f"{rel(f)}: invalid character(s) {bad} in resource path. Minecraft ids must be lowercase; "
                    "a file like this stops KubeJS from loading")


# ---------------------------------------------------------------- 2. json / toml
def load_json(p: Path):
    try:
        return json.loads(p.read_text(encoding="utf-8"))
    except Exception as e:
        err(f"{rel(p)}: invalid JSON: {e}")
        return None


def check_json_toml() -> None:
    for folder in ("kubejs", "config"):
        for f in (ROOT / folder).rglob("*.json"):
            load_json(f)
        for f in (ROOT / folder).rglob("*.toml"):
            try:
                tomllib.loads(f.read_text(encoding="utf-8"))
            except Exception as e:
                err(f"{rel(f)}: invalid TOML: {e}")


# ---------------------------------------------------------------- 3. quests
def snbt_balance(text: str) -> str | None:
    stack, in_str, esc, line = [], False, False, 1
    pairs = {"}": "{", "]": "["}
    for ch in text:
        if ch == "\n":
            line += 1
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch in "{[":
            stack.append((ch, line))
        elif ch in "}]":
            if not stack or stack[-1][0] != pairs[ch]:
                return f"unexpected '{ch}' on line {line}"
            stack.pop()
    if in_str:
        return "unterminated string"
    if stack:
        return f"'{stack[-1][0]}' opened on line {stack[-1][1]} is never closed"
    return None


def check_quests(reward_names: set[str]) -> None:
    qdir = ROOT / "config" / "ftbquests" / "quests"
    if not qdir.is_dir():
        return
    ids: dict[str, str] = {}
    deps: list[tuple[str, str]] = []
    quest_ids: set[str] = set()
    for f in sorted(qdir.rglob("*.snbt")):
        text = f.read_text(encoding="utf-8")
        problem = snbt_balance(text)
        if problem:
            err(f"{rel(f)}: SNBT {problem}")
            continue
        for m in re.finditer(r'^\s*id: "([0-9A-F]{16})"', text, re.M):
            if m.group(1) in ids:
                err(f"{rel(f)}: id {m.group(1)} is also used in {ids[m.group(1)]}")
            ids[m.group(1)] = rel(f)
        # quest ids: the id line right after "{" at the quest list's indentation
        for m in re.finditer(r'^\t\t\{\n\t\t\tid: "([0-9A-F]{16})"', text, re.M):
            quest_ids.add(m.group(1))
        for block in re.finditer(r"dependencies: \[(.*?)\]", text, re.S):
            for d in re.findall(r'"([0-9A-F]{16})"', block.group(1)):
                deps.append((d, rel(f)))
        for m in re.finditer(r'command: "/arpg questreward \{p\} ([a-z0-9_]+)"', text):
            if reward_names and m.group(1) not in reward_names:
                err(f"{rel(f)}: /arpg questreward '{m.group(1)}' is not a key of ARPG_QUEST_REWARDS")
    for d, where in deps:
        if d not in ids:
            err(f"{where}: dependency {d} does not exist")


# ---------------------------------------------------------------- 4. scripts
TOP_DECL = re.compile(r"^(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)", re.M)


def check_scripts() -> None:
    sdir = ROOT / "kubejs"
    lint = ROOT / "tools" / "ci" / "rhino_lint.mjs"
    lint_ok = (ROOT / "tools" / "ci" / "node_modules" / "acorn").is_dir()
    if not lint_ok:
        warnings.append("Rhino syntax check skipped: run 'npm install --no-save --prefix tools/ci acorn' once")
    for group in ("server_scripts", "startup_scripts", "client_scripts"):
        seen: dict[str, str] = {}
        for f in sorted((sdir / group).glob("*.js")):
            r = subprocess.run(["node", "--check", str(f)], capture_output=True, text=True)
            if r.returncode != 0:
                err(f"{rel(f)}: JavaScript syntax error:\n{r.stderr.strip()}")
            if lint_ok:
                r = subprocess.run(["node", str(lint), str(f)], capture_output=True, text=True)
                if r.returncode != 0:
                    err(f"{rel(f)}: syntax KubeJS (Rhino) can't load:\n{(r.stdout + r.stderr).strip()}")
            check_kubejs_names(f, f.read_text(encoding="utf-8"))
            for name in TOP_DECL.findall(f.read_text(encoding="utf-8")):
                if name in seen:
                    err(f"{rel(f)}: top-level '{name}' is already declared in {seen[name]} "
                        "(all scripts in a folder share one scope)")
                seen[name] = rel(f)


# Java methods KubeJS 2101 renames or hides for scripts (@RemapForJS / @HideFromJS in KubeJS's core mixins).
# Calling the vanilla name throws "Cannot find function" at runtime, every time the event fires, while the
# script still loads with 0 errors. This is what broke every keystone (Rapid Fire, Apex Predator, ...).
KUBEJS_RENAMED = [
    (r"\.getDirectEntity\(", "DamageSource.getDirectEntity() is getImmediate() in KubeJS"),
    (r"\.getEntity\(\)", "DamageSource.getEntity() is getActual() in KubeJS"),
    (r"\.getMsgId\(", "DamageSource.getMsgId() is getType() in KubeJS"),
    (r"\.distanceTo\(", "Entity.distanceTo(entity) is distanceToEntity(entity) in KubeJS"),
    (r"\.getUUID\(", "Entity.getUUID() is getUuid() (or .uuid) in KubeJS"),
    (r"\.level\(\)", "Entity.level() is hidden in KubeJS: use .level"),
    (r"\.getEntities\(", "Level.getEntities is hidden in KubeJS: use level.getEntitiesWithin(aabb)"),
    (r"\.getType\(\)", "Entity.getType() is getEntityType() in KubeJS (entity.type is the id string)"),
    (r"\.hurt\(", "LivingEntity.hurt(source, amount) is hidden in KubeJS: use attack(source, amount)"),
    (r"\.setDeltaMovement\(", "Entity.setDeltaMovement is hidden in KubeJS: use setMotion(x, y, z)"),
    (r"\.getGameTime\(", "Level.getGameTime() is hidden in KubeJS: use arpgNow(server) (00_arpg_config.js)"),
    (r"\.gameTime\b", "level.gameTime reads as undefined in KubeJS (NaN in sums, which putLong refuses): use arpgNow(server) (00_arpg_config.js)"),
    (r"\.set[XY]Rot\(", "Entity.setYRot/setXRot are hidden in KubeJS: use a tp command with a rotation"),
]
LOADCLASS_IN_FN = re.compile(r"^[ \t]+(?:const|let|var)\s+\w+\s*=\s*Java\.loadClass\(", re.M)


def check_kubejs_names(f: Path, text: str) -> None:
    for i, line in enumerate(text.splitlines(), 1):
        code = line.split("//", 1)[0]
        for pat, msg in KUBEJS_RENAMED:
            if re.search(pat, code):
                err(f"{rel(f)}:{i}: {msg}")
    for m in LOADCLASS_IN_FN.finditer(text):
        line = text.count("\n", 0, m.start()) + 1
        err(f"{rel(f)}:{line}: Java.loadClass inside a function throws 'redeclaration of var' on the second call: "
            "load the class once at the top of the file")


def js_object(path: Path, name: str):
    """Reads `const NAME = {...}` from a generated script whose value is plain JSON."""
    text = path.read_text(encoding="utf-8")
    m = re.search(rf"const {name} = ", text)
    if not m:
        return None
    try:
        return json.JSONDecoder().raw_decode(text[m.end():])[0]
    except Exception as e:
        err(f"{rel(path)}: {name} is not plain JSON ({e})")
        return None


def js_keys(path: Path, name: str) -> set[str]:
    """Top-level keys of a hand-written `const NAME = { key: ... }` object literal."""
    text = path.read_text(encoding="utf-8")
    m = re.search(rf"const {name} = \{{", text)
    if not m:
        return set()
    depth, i, keys, start = 1, m.end(), set(), m.end()
    while depth and i < len(text):
        c = text[i]
        if c in "{[":
            depth += 1
        elif c in "}]":
            depth -= 1
        elif depth == 1 and c == ":":
            k = re.search(r"['\"]?([\w]+)['\"]?\s*$", text[start:i])
            if k:
                keys.add(k.group(1))
        elif depth == 1 and c == ",":
            start = i + 1
        if depth == 1 and c in "}]":
            start = i + 1
        i += 1
    return keys


# ---------------------------------------------------------------- 5. skill trees
def check_skill_trees() -> dict[str, list[str]]:
    """Returns {tag: [definition files that add it]} for arpg_ks_/arpg_ax_/arpg_nt_/arpg_ms_ tags."""
    base = ROOT / "kubejs" / "data" / "arpg" / "puffish_skills"
    tags: dict[str, list[str]] = {}
    if not base.is_dir():
        return tags
    cfg = load_json(base / "config.json") or {}
    listed = set(cfg.get("categories", []))
    folders = {p.name for p in (base / "categories").iterdir() if p.is_dir()}
    for missing in sorted(folders - listed):
        err(f"puffish_skills/config.json: category folder '{missing}' is not listed")
    for missing in sorted(listed - folders):
        err(f"puffish_skills/config.json: lists '{missing}' but there is no such folder")
    for cat in sorted(folders):
        d = base / "categories" / cat
        defs = load_json(d / "definitions.json") or {}
        skills = load_json(d / "skills.json") or {}
        conns = load_json(d / "connections.json") or []
        for sid, s in skills.items():
            if s.get("definition") not in defs:
                err(f"{cat}/skills.json: skill '{sid}' uses missing definition '{s.get('definition')}'")
        if isinstance(conns, dict):  # newer format {"normal": {"bidirectional": [...], ...}}
            pairs = [p for kind in conns.values() for lst in kind.values() for p in lst]
        else:
            pairs = conns
        for a, b in pairs:
            for x in (a, b):
                if x not in skills:
                    err(f"{cat}/connections.json: connection uses missing skill '{x}'")
        if not any(s.get("root") for s in skills.values()):
            err(f"{cat}/skills.json: no root skill, nothing can ever be unlocked")
        used = {s.get("definition") for s in skills.values()}
        for did, dd in defs.items():
            if did not in used:
                warnings.append(f"{cat}/definitions.json: definition '{did}' is not used by any skill")
            for r in dd.get("rewards", []):
                if r.get("type") == "puffish_skills:command":
                    for t in re.findall(r"tag @s add (arpg_(?:ks|ax|nt|ms)_\w+)", r["data"].get("unlock_command", "")):
                        tags.setdefault(t, []).append(f"{cat}/{did}")
                        lock = r["data"].get("lock_command", "")
                        if f"tag @s remove {t}" not in lock:
                            err(f"{cat}/definitions.json: '{did}' adds tag {t} but its lock_command does not remove it "
                                "(a refund would keep the mechanic)")
    return tags


# ---------------------------------------------------------------- 6. keystone mechanics
# Effect type -> number of fields after the type, (min, max). Must match arpg_ascendancy_fx.js.
FX_ARITY = {
    "dmg": (2, 2), "hit_effect": (4, 5), "ignite": (2, 3), "hit_buff": (5, 5), "splash": (3, 3),
    "leech": (2, 2), "execute": (1, 1), "taken": (2, 2), "undying": (1, 1), "hurt_effect": (4, 4),
    "retaliate": (3, 3), "thorns": (1, 1), "kill_heal": (1, 1), "kill_effect": (3, 3),
    "kill_burst": (2, 2), "kill_spread": (4, 4), "self_effect": (2, 2), "aura": (3, 3),
    "kill_ignite": (2, 2), "hurt_burst": (3, 3), "self_burn": (0, 0),
    "gem_level": (3, 3),  # (levels, gem scope, text); read by arpg_skills.js
    "summon_cd": (1, 1),  # (fraction); read by arpg_skills.js
}
# Index of the condition field for each type, and which condition function reads it.
FX_COND = {"dmg": (2, "deal"), "hit_effect": (5, "deal"), "ignite": (3, "deal"), "hit_buff": (5, "deal"),
           "splash": (3, "deal"), "leech": (2, "deal"), "taken": (2, "take")}


def fx_switch_cases(text: str, func: str) -> set[str]:
    m = re.search(rf"const {func} = .*?\n\}}\n", text, re.S)
    return set(re.findall(r"case '([\w:]+)'", m.group(0))) if m else set()


def check_fx(tags: dict[str, list[str]]) -> None:
    data = ROOT / "kubejs" / "server_scripts" / "arpg_ascendancy_data.js"
    fxjs = ROOT / "kubejs" / "server_scripts" / "arpg_ascendancy_fx.js"
    if not data.exists() or not fxjs.exists():
        return
    fx = js_object(data, "ARPG_ASC_FX") or {}
    src = fxjs.read_text(encoding="utf-8")
    deal = fx_switch_cases(src, "arpgDealCond")
    take = fx_switch_cases(src, "arpgTakeCond")
    skills = ROOT / "kubejs" / "server_scripts" / "arpg_skills.js"
    both = src + (skills.read_text(encoding="utf-8") if skills.exists() else "")
    handled = set(re.findall(r"(?:case|[ex]\[0\] [!=]== ) ?'(\w+)'", both))
    for t in sorted(set(tags) - set(fx)):
        err(f"{', '.join(tags[t])}: adds tag {t} but ARPG_ASC_FX has no mechanics for it (the node does nothing)")
    for t in sorted(set(fx) - set(tags)):
        if t.startswith(("arpg_un_", "arpg_set_")):  # uniques and armor sets: added by arpg_uniques.js / arpg_sets.js while worn, not by a skill node
            continue
        warnings.append(f"ARPG_ASC_FX: '{t}' is not added by any skill node")
    for t, effects in fx.items():
        for e in effects:
            kind = e[0]
            if kind not in FX_ARITY:
                err(f"ARPG_ASC_FX['{t}']: unknown effect type '{kind}'")
                continue
            if kind not in handled:
                err(f"ARPG_ASC_FX['{t}']: effect type '{kind}' is not handled in arpg_ascendancy_fx.js")
            lo, hi = FX_ARITY[kind]
            if not lo <= len(e) - 1 <= hi:
                err(f"ARPG_ASC_FX['{t}']: '{kind}' needs {lo}-{hi} fields, has {len(e) - 1}: {e}")
            if kind in FX_COND:
                idx, which = FX_COND[kind]
                if idx < len(e):
                    c = e[idx]
                    # a condition may combine parts with '+'; every part must be handled
                    ok = all((p in take) if which == "take" else (p in deal or (p.startswith("spell:") and len(p) > 6) or (p.startswith("skill:") and len(p) > 6))
                             for p in c.split("+"))
                    if not ok:
                        err(f"ARPG_ASC_FX['{t}']: condition '{c}' for '{kind}' is not handled "
                            f"by {'arpgTakeCond' if which == 'take' else 'arpgDealCond'} (it is always false)")
            for v in e[1:]:
                if isinstance(v, str) and ":" in v and not v.startswith("spell:") and not re.match(r"^[a-z0-9_.-]+:[a-z0-9_./-]+$", v):
                    err(f"ARPG_ASC_FX['{t}']: '{v}' is not a valid id")


# ---------------------------------------------------------------- 7. generated id list
def check_selftest_ids() -> None:
    gen = ROOT / "tools" / "ci" / "gen_selftest_ids.py"
    out = ROOT / "kubejs" / "server_scripts" / "arpg_selftest_ids.js"
    if not gen.exists():
        return
    r = subprocess.run([sys.executable, "-I", str(gen), str(ROOT), "--stdout"], capture_output=True, text=True)
    if r.returncode != 0:
        err(f"gen_selftest_ids.py failed: {r.stderr.strip()}")
    elif not out.exists() or out.read_text(encoding="utf-8") != r.stdout:
        err(f"{rel(out)} is out of date: run python3 tools/ci/gen_selftest_ids.py")


# ---------------------------------------------------------------- 8. item textures
def check_item_textures() -> None:
    tex = ROOT / "kubejs" / "assets" / "kubejs" / "textures" / "item"
    for f in sorted((ROOT / "kubejs" / "startup_scripts").glob("*.js")):
        text = f.read_text(encoding="utf-8")
        for m in re.finditer(r"event\.create\(\s*'([a-z0-9_/]+)'\s*\)((?:\s*\.\w+\([^)]*\))*)", text):
            item, chain = m.group(1), m.group(2)
            if ".texture(" in chain or ".model(" in chain or ".parentModel(" in chain:
                continue
            if not (tex / f"{item}.png").is_file():
                err(f"{rel(f)}: item kubejs:{item} has no texture {rel(tex / (item + '.png'))} "
                    f"(it will show the missing texture; run tools/gen_item_textures.py)")


# ---------------------------------------------------------------- 9. functions run by skill rewards
def check_reward_functions() -> None:
    for f in sorted((ROOT / "kubejs" / "data").glob("*/puffish_skills/categories/*/definitions.json")):
        for did, d in load_json(f).items():
            for r in d.get("rewards", []):
                if r.get("type") != "puffish_skills:command":
                    continue
                for key in ("unlock_command", "lock_command"):
                    for ns, name in re.findall(r"\bfunction ([a-z0-9_.-]+):([a-z0-9_./-]+)", r["data"].get(key, "")):
                        fn = ROOT / "kubejs" / "data" / ns / "function" / f"{name}.mcfunction"
                        if not fn.is_file():
                            err(f"{rel(f)}: '{did}' {key} runs function {ns}:{name} but {rel(fn)} does not exist")


# ---------------------------------------------------------------- 10. dedicated-server safety
CLIENT_CLASS = re.compile(r"Java\.loadClass\(\s*['\"](net\.minecraft\.client\.|com\.mojang\.blaze3d\.)")


def check_sides() -> None:
    sdir = ROOT / "kubejs"
    for f in sorted((sdir / "server_scripts").glob("*.js")):
        text = f.read_text(encoding="utf-8")
        for n, line in enumerate(text.splitlines(), 1):
            code = line.split("//", 1)[0]
            if CLIENT_CLASS.search(code) or re.search(r"\bMinecraft\.getInstance\(|(?<![\w.])Client\.", code):
                err(f"{rel(f)}:{n}: client-only code in a server script (crashes or fails on a dedicated server)")
    for f in sorted((sdir / "startup_scripts").glob("*.js")):
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            code = line.split("//", 1)[0]
            if CLIENT_CLASS.search(code) and not re.search(r"isClientEnvironment\(\)|\b[A-Z_]*CLIENT\s*\?", code):
                err(f"{rel(f)}:{n}: client class loaded without a Platform.isClientEnvironment() guard "
                    "(a dedicated server has no client classes and stops at startup)")
    for f in sorted((sdir / "client_scripts").glob("*.js")):
        for n, line in enumerate(f.read_text(encoding="utf-8").splitlines(), 1):
            if re.search(r"\b(ServerEvents|LootJS|PlayerEvents\.(loggedIn|loggedOut|respawned))\.", line.split("//", 1)[0]):
                err(f"{rel(f)}:{n}: server event in a client script (it never fires there; move it to server_scripts)")


# ---------------------------------------------------------------- 11. commands in arpgRun and chat links
VANILLA_COMMANDS = set('''advancement attribute ban ban-ip banlist bossbar clear clone damage data datapack debug
defaultgamemode deop difficulty effect enchant execute experience fill fillbiome forceload function gamemode
gamerule give help item jfr kick kill list locate loot me msg op pardon pardon-ip particle perf place playsound
publish random recipe reload return ride save-all save-off save-on say schedule scoreboard seed setblock
setidletimeout setworldspawn spawnpoint spectate spreadplayers stop stopsound summon tag team teammsg teleport
tell tellraw tick time title tm tp transfer trigger w weather whitelist worldborder xp'''.split())
# Command roots added by mods in the pack (checked against each mod's command registration when added).
MOD_COMMANDS = {"puffish_skills", "curios", "epicfight", "apoth", "simplebackups", "chunky", "spark",
                "ftbquests", "ftbteams", "ftbchunks", "waystones", "easy_npc", "neoforge", "kubejs", "irons_spellbooks",
                "createScroll"}   # Iron's Spells
CMD_STR = re.compile(r"(?:arpgRun\([^,]+,\s*|click(?:Run|Suggest)Command\(\s*)(['\"`])(.*?)\1", re.S)


def check_commands() -> None:
    files = sorted((ROOT / "kubejs" / "server_scripts").glob("*.js"))
    texts = {f: f.read_text(encoding="utf-8") for f in files}
    literals = set()
    for t in texts.values():
        literals.update(re.findall(r"Commands\.literal\(\s*['\"]([\w-]+)['\"]", t))
    roots = VANILLA_COMMANDS | MOD_COMMANDS | literals
    for f, t in texts.items():
        for m in CMD_STR.finditer(t):
            line = t.count("\n", 0, m.start()) + 1
            cmd = m.group(2).lstrip("/")
            # Follow `execute ... run <cmd>` to the command it runs.
            while True:
                words = cmd.split()
                if not words or "${" in words[0]:
                    break
                if words[0] == "execute" and " run " in cmd:
                    cmd = cmd.split(" run ", 1)[1]
                    continue
                break
            words = cmd.split()
            if not words or "${" in words[0]:
                continue
            root = words[0]
            if root not in roots:
                err(f"{rel(f)}:{line}: runs '/{root}', which is not a vanilla, mod or script command")
                continue
            if root in literals and root not in VANILLA_COMMANDS | MOD_COMMANDS:
                # Script commands: the static words after the root are sub-command literals or arguments.
                # A lowercase word that is a literal nowhere is a typo (e.g. /stash bu).
                for w in words[1:3]:
                    if "$" in w or not re.fullmatch(r"[a-z]+", w):
                        break
                    if w not in literals:
                        err(f"{rel(f)}:{line}: '/{root} {w}' is not a registered sub-command")
                        break


# ---------------------------------------------------------------- 12. cleanup of persistent summons
def check_persistent_cleanup() -> None:
    files = sorted((ROOT / "kubejs" / "server_scripts").glob("*.js"))
    texts = {f: f.read_text(encoding="utf-8") for f in files}
    spawned_handlers = []
    for t in texts.values():
        for m in re.finditer(r"EntityEvents\.spawned\(", t):
            spawned_handlers.append(t[m.start():m.start() + 1200])
    for f, t in texts.items():
        for m in re.finditer(r"Tags:\[\s*\\?\"([a-z_]+)[^\]]*\][^`'\n]*PersistenceRequired:1b", t):
            tag = m.group(1)
            # A mob whose area is force-loaded while it is cleared (the trial arenas) can opt out with a
            # comment naming this check on the line above the summon.
            if "check_pack: cleared while force-loaded" in t[max(0, m.start() - 400):m.start()]:
                continue
            if not any(f"'{tag}'" in h or f"'{tag}_" in h or f"`{tag}_" in h for h in spawned_handlers):
                line = t.count("\n", 0, m.start()) + 1
                err(f"{rel(f)}:{line}: persistent mobs tagged '{tag}' have no EntityEvents.spawned cleanup; "
                    "any left in unloaded chunks when their event ends stay in the world for good")


def main() -> None:
    check_resource_paths()
    check_json_toml()
    rewards = js_keys(ROOT / "kubejs" / "server_scripts" / "arpg_quests.js", "ARPG_QUEST_REWARDS")
    check_quests(rewards)
    check_scripts()
    recovery = ROOT / "tools" / "ci" / "test_recovery.mjs"
    result = subprocess.run(["node", "--test", str(recovery)], capture_output=True, text=True)
    if result.returncode:
        err(f"{rel(recovery)}: trial and map recovery tests failed:\n{result.stdout}{result.stderr}")
    tags = check_skill_trees()
    check_fx(tags)
    check_selftest_ids()
    check_item_textures()
    check_reward_functions()
    check_sides()
    check_commands()
    check_persistent_cleanup()

    gh = "GITHUB_ACTIONS" in __import__("os").environ
    for w in warnings:
        print(f"::warning::{w}" if gh else f"warning: {w}")
    for e in errors:
        print(f"::error::{e}" if gh else f"ERROR: {e}")
    print(f"\n{len(errors)} error(s), {len(warnings)} warning(s)")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
