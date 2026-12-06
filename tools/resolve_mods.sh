#!/usr/bin/env bash
# Adds every mod in tools/modlist.txt with packwiz (Modrinth only), skipping ones already pinned in mods/.
# Anything that fails is written to MODS-NOT-ON-MODRINTH.md instead of stopping the build.
set -uo pipefail
cd "$(dirname "$0")/.."
report=MODS-NOT-ON-MODRINTH.md
failed=()
repinned=()
while read -r slug pin _; do
  [[ -z "${slug:-}" || "$slug" == \#* ]] && continue
  [[ "${pin:-}" == \#* ]] && pin=""
  # already pinned? packwiz names files after the slug and stores the project id as mod-id
  if [[ -f "mods/$slug.pw.toml" ]] || grep -rqs "mod-id = \"$slug\"" mods/; then
    continue
  fi
  if [[ -n "${pin:-}" ]]; then
    target="https://modrinth.com/mod/$slug/version/$pin"
  else
    target="$slug"
  fi
  echo "== packwiz mr add $target"
  if ! packwiz modrinth add "$target" -y; then
    if [[ -n "${pin:-}" ]] && packwiz modrinth add "$slug" -y; then
      echo "WARN: pin $pin for $slug failed, used newest 1.21.1 NeoForge build instead"
      repinned+=("$slug")
    else
      failed+=("$slug")
    fi
  fi
done < tools/modlist.txt
# --- CurseForge-only mods -------------------------------------------------------
# Added in a scratch pack so packwiz does not pull CurseForge copies of dependencies
# that already come from Modrinth; only the wanted .pw.toml is copied back.
manual_list=tools/curseforge_manual.txt
touch "$manual_list"
scratch=$(mktemp -d)
cp pack.toml "$scratch/"
: > "$scratch/index.toml"
(cd "$scratch" && packwiz refresh)
while read -r slug _; do
  [[ -z "${slug:-}" || "$slug" == \#* ]] && continue
  [[ -f "mods/$slug.pw.toml" ]] && continue
  grep -qx "$slug" "$manual_list" && continue
  echo "== packwiz cf add $slug"
  if (cd "$scratch" && packwiz curseforge add "https://www.curseforge.com/minecraft/mc-mods/$slug" -y) \
     && [[ -f "$scratch/mods/$slug.pw.toml" ]]; then
    cp "$scratch/mods/$slug.pw.toml" mods/
  else
    failed+=("$slug (CurseForge)")
  fi
done < tools/curseforge.txt
rm -rf "$scratch"
packwiz refresh

# Probe export: CurseForge files whose authors disallow third-party downloads show up as
# "manual downloads". Move those out of the pack so players add them by hand instead.
probe=$(mktemp -d)
for attempt in 1 2 3; do
  out=$(packwiz modrinth export -o "$probe/probe.mrpack" 2>&1) && break
  echo "$out"
  moved=0
  while IFS= read -r line; do
    fn=$(sed -E 's/^.* \((.*)\) from .*$/\1/' <<<"$line")
    f=$(grep -l -F "filename = \"$fn\"" mods/*.pw.toml | head -1)
    [[ -z "$f" ]] && continue
    slug=$(basename "$f" .pw.toml)
    echo "Third-party download not allowed: $slug -> manual"
    echo "$slug" >> "$manual_list"
    rm -f "$f"
    moved=1
  done < <(grep -E ' \(.*\) from https?://' <<<"$out")
  [[ $moved -eq 0 ]] && { echo "Probe export failed for another reason"; break; }
  packwiz refresh
done
rm -rf "$probe"
sort -u -o "$manual_list" "$manual_list"

{
  echo "# Mods to add by hand in Prism"
  echo
  if [[ ! -s "$manual_list" && ${#failed[@]} -eq 0 ]]; then
    echo "None. Every mod in the pack downloads automatically."
  else
    echo "These mods' authors do not allow other tools to download them (or they could not be resolved), so the pack cannot include them."
    echo "In Prism: select the instance > Edit > Mods > Download mods > CurseForge tab, search each name, pick the 1.21.1 NeoForge file."
    echo
    echo "| Mod | CurseForge page |"
    echo "| --- | --- |"
    while read -r slug; do
      [[ -n "$slug" ]] && echo "| $slug | https://www.curseforge.com/minecraft/mc-mods/$slug |"
    done < "$manual_list"
    for f in "${failed[@]:-}"; do [[ -n "$f" ]] && echo "| $f (failed to resolve) | search by name |"; done
  fi
} > "$report"
echo "Unresolved: ${failed[*]:-none}"
echo "Manual (CurseForge, no third-party downloads): $(tr '\n' ' ' < "$manual_list")"
echo "Pin fell back to newest: ${repinned[*]:-none}"
