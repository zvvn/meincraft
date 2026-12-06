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
packwiz refresh
{
  echo "# Mods to add by hand in Prism"
  echo
  echo "These are not on Modrinth (or could not be resolved), so the .mrpack cannot include them."
  echo "In Prism: select the instance > Edit > Mods > Download mods > CurseForge tab, search each name, pick the 1.21.1 NeoForge file."
  echo
  echo "| Mod | CurseForge page |"
  echo "| --- | --- |"
  echo "| FTB Library | https://www.curseforge.com/minecraft/mc-mods/ftb-library-forge |"
  echo "| FTB Teams | https://www.curseforge.com/minecraft/mc-mods/ftb-teams-forge |"
  echo "| FTB Quests | https://www.curseforge.com/minecraft/mc-mods/ftb-quests-forge |"
  echo "| FTB Chunks | https://www.curseforge.com/minecraft/mc-mods/ftb-chunks-forge |"
  echo "| The Twilight Forest | https://www.curseforge.com/minecraft/mc-mods/the-twilight-forest |"
  echo "| Epic Fight x Iron's Spells (community port) | https://www.curseforge.com/minecraft/mc-mods/neo-forge-epic-fight-x-irons-spells-enhanced |"
  echo "| Apotheosis x Iron's Spellbooks Compat | https://www.curseforge.com/minecraft/mc-mods/apotheosis-x-irons-spellbooks-compat |"
  for f in "${failed[@]:-}"; do [[ -n "$f" ]] && echo "| $f (failed to resolve on Modrinth) | search by name |"; done
} > "$report"
echo "Unresolved: ${failed[*]:-none}"
echo "Pin fell back to newest: ${repinned[*]:-none}"
