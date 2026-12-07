#!/usr/bin/env python3
"""Reads the logs of a server run by tools/ci/boot_test.sh and decides pass/fail.

Fails when:
  - the server never printed "Done (" (crash on startup: see the crash report / last lines printed)
  - KubeJS logged an error (logs/kubejs/*.log): script errors, bad recipe/event ids, invalid datapack files
  - latest.log has an ERROR line that mentions this pack's own content (arpg, kubejs, puffish_skills,
    ftbquests, datapack/tag/advancement/recipe loading). Other mods' ERROR lines are shown as warnings.
  - /arpg selftest reported failures, or never finished
Lines matching a regex in tools/ci/log_allowlist.txt are ignored (known harmless noise).
"""
import os
import re
import sys
from pathlib import Path

SRV = Path(sys.argv[1])
ALLOW_FILE = Path(__file__).with_name("log_allowlist.txt")
allow = [re.compile(l.strip()) for l in ALLOW_FILE.read_text().splitlines()
         if l.strip() and not l.startswith("#")] if ALLOW_FILE.exists() else []
GH = "GITHUB_ACTIONS" in os.environ
OURS = re.compile(r"arpg|kubejs|puffish|skillsmod|ftbquests|ftb quests|datapack|data pack|"
                  r"couldn't load tag|parsing error|couldn't parse|resourcelocation", re.I)
TRACE = re.compile(r"\]: +(at |\.\.\. \d+ more|Caused by)|^\s*(at |!\s+at |! …)|\[ERROR\] !\s+at ")

errors: list[str] = []
warnings: list[str] = []


def allowed(line: str) -> bool:
    return any(a.search(line) for a in allow)


def read(p: Path) -> list[str]:
    return p.read_text(encoding="utf-8", errors="replace").splitlines() if p.exists() else []


out = read(SRV / "server.out")
latest = read(SRV / "logs" / "latest.log")
log = latest or out

# 1. Did it boot?
if not any("Done (" in l for l in log):
    errors.append("server did not finish starting")
    for cr in sorted((SRV / "crash-reports").glob("*.txt")):
        text = cr.read_text(errors="replace")
        print(f"---- {cr.name} (first 60 lines)\n" + "\n".join(text.splitlines()[:60]))
    print("---- last 80 lines of the server output\n" + "\n".join(out[-80:]))

# 2. KubeJS logs
for f in sorted((SRV / "logs" / "kubejs").glob("*.log")):
    for l in read(f):
        if re.search(r"\bERROR\b", l) and not TRACE.search(l) and not allowed(l):
            errors.append(f"KubeJS {f.stem}: {l.strip()}")

# 3. ERROR lines in latest.log
for i, l in enumerate(log):
    if "/ERROR]" in l or "/FATAL]" in l:
        if allowed(l) or TRACE.search(l) or "[KubeJS " in l:  # KubeJS errors are read from its own logs above
            continue
        # Continuation lines: stack traces, and multi-line messages such as Pufferfish's Skills config errors.
        follow = []
        for x in log[i + 1:i + 6]:
            if x.startswith("["):   # the next log line (any timestamp format)
                break
            if x.strip():
                follow.append(x.strip())
        ctx = " | ".join(follow[:4])
        msg = l.strip() + (f"  {ctx}" if ctx else "")
        (errors if OURS.search(l + ctx) else warnings).append(msg[:600])

# 4. Self-test
result = [l for l in out + log if "ARPG SELFTEST RESULT" in l]
if not result:
    errors.append("/arpg selftest did not finish (see server output)")
else:
    m = re.search(r"passed=(\d+) failed=(\d+) skipped=(\d+)", result[-1])
    print(f"selftest: {m.group(0) if m else result[-1]}")
    seen = set()
    for l in out:
        m2 = re.search(r"\b(FAIL|SKIP) (\S+)(: .*)?$", l)
        if m2 and m2.group(0) not in seen:
            seen.add(m2.group(0))
            (errors if m2.group(1) == "FAIL" else warnings).append(f"selftest {m2.group(0)}")
    if m and int(m.group(2)) and not any(e.startswith("selftest FAIL") for e in errors):
        errors.append(f"selftest reported {m.group(2)} failure(s)")

def dedupe(lines: list[str]) -> list[str]:
    # The same runtime error repeats on every hit: show each one once, with a count.
    counts: dict[str, int] = {}
    for l in lines:
        key = re.sub(r"^\S*\[\d\d:\d\d:\d\d(\.\d+)?\]\s*|\[\d+\w+\d+ [\d:.]+\]\s*", "", l)
        key = re.sub(r"\[\d\d:\d\d:\d\d\]\s*", "", key)
        counts[key] = counts.get(key, 0) + 1
    return [k + (f"  (x{n})" if n > 1 else "") for k, n in counts.items()]


errors, warnings = dedupe(errors), dedupe(warnings)
for w in warnings:
    print(f"::warning::{w}" if GH else f"warning: {w}")
for e in errors:
    print(f"::error::{e}" if GH else f"ERROR: {e}")
print(f"\n{len(errors)} error(s), {len(warnings)} warning(s)")
sys.exit(1 if errors else 0)
