#!/usr/bin/env python3
"""Build a server directory from the packwiz files in this repo, without packwiz.

Downloads every mod whose side is "both" or "server" (Modrinth URLs directly, CurseForge
files through the public forgecdn mirror), checks each hash, and copies the config and
kubejs folders in. Used by the server boot test (tools/ci/boot_test.sh).

Usage: fetch_server_pack.py <repo dir> <server dir> [--cache <dir>]
"""
import hashlib
import shutil
import sys
import tomllib
import urllib.parse
import urllib.request
from pathlib import Path


def cf_url(file_id: int, filename: str) -> str:
    return f"https://mediafilez.forgecdn.net/files/{file_id // 1000}/{file_id % 1000}/{urllib.parse.quote(filename)}"


def fetch(url: str, dest: Path, algo: str, want: str) -> None:
    if dest.exists() and hashlib.new(algo, dest.read_bytes()).hexdigest() == want:
        return
    req = urllib.request.Request(url, headers={"User-Agent": "meincraft-ci/1.0"})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data = r.read()
            break
        except Exception as e:  # network hiccup: retry
            if attempt == 3:
                raise SystemExit(f"download failed: {url}: {e}")
    got = hashlib.new(algo, data).hexdigest()
    if got != want:
        raise SystemExit(f"hash mismatch for {dest.name}: {algo} {got} != {want}")
    dest.write_bytes(data)


def main() -> None:
    args = sys.argv[1:]
    cache = None
    if "--cache" in args:
        i = args.index("--cache")
        cache = Path(args[i + 1])
        del args[i:i + 2]
    repo, server = Path(args[0]), Path(args[1])
    mods_out = server / "mods"
    mods_out.mkdir(parents=True, exist_ok=True)
    store = cache or mods_out
    store.mkdir(parents=True, exist_ok=True)

    count = 0
    for meta in sorted((repo / "mods").glob("*.pw.toml")):
        m = tomllib.loads(meta.read_text())
        if m.get("side", "both") == "client":
            print(f"skip (client only): {m['filename']}")
            continue
        d = m["download"]
        if "url" in d:
            url = d["url"]
        elif d.get("mode") == "metadata:curseforge":
            url = cf_url(m["update"]["curseforge"]["file-id"], m["filename"])
        else:
            raise SystemExit(f"{meta.name}: no download url")
        target = store / m["filename"]
        fetch(url, target, d["hash-format"], d["hash"])
        if store != mods_out:
            shutil.copy2(target, mods_out / m["filename"])
        count += 1
        print(f"ok: {m['filename']}")

    for folder in ("config", "kubejs"):
        src = repo / folder
        if src.is_dir():
            shutil.copytree(src, server / folder, dirs_exist_ok=True)
    print(f"{count} server mods ready in {mods_out}")


if __name__ == "__main__":
    main()
