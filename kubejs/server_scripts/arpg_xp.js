// Kill XP, party sharing and the hardcore XP bonus.
// Pufferfish's Skills turns XP into levels, and every level is one talent point.

// Loaded once: a const inside the handler throws "redeclaration of var" on the second kill in Rhino.
let ARPG_FTB_TEAMS = null
const arpgFtbTeams = () => {
  if (!ARPG_FTB_TEAMS) ARPG_FTB_TEAMS = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI')
  return ARPG_FTB_TEAMS
}

EntityEvents.death(event => {
  const entity = event.entity
  if (entity.isPlayer()) return
  const killer = arpgKiller(event.source)   // a summon's or pet's kill counts as its owner's
  if (!killer) return

  const cfg = ARPG
  const typeId = arpgTypeId(entity)
  const isBoss = Object.prototype.hasOwnProperty.call(cfg.BOSSES, typeId)
  if (!isBoss && !entity.isMonster()) return

  const dimMult = arpgZoneXp(entity)   // DIMENSION_XP, or the Forsaken Wastes' own (00_arpg_config.js)
  // Magic and Rare pack monsters (arpg_mobpacks.js) carry a coloured name but aren't elites: their XP is
  // their life before the rank bonus x the rank's XP multiplier (200% / 400% increased).
  const pack = isBoss ? null : arpgPkRank(entity)
  let rank = 1.0
  if (isBoss) rank = cfg.BOSS_XP
  else if (pack) rank = arpgPkXpMult(entity)
  else if (entity.hasCustomName()) rank = cfg.ELITE_XP
  const base = arpgPkBaseHealth(entity) * dimMult * rank * (cfg.XP_MULT || 1)

  // Party: killer plus FTB Teams party members within range
  const receivers = [killer]
  try {
    var teamOpt = arpgFtbTeams().api().getManager().getTeamForPlayer(killer)
    if (teamOpt.isPresent() && teamOpt.get().isPartyTeam()) {
      var members = teamOpt.get().getMembers()
      event.server.players.forEach(p => {
        if (p.uuid.equals(killer.uuid)) return
        if (!members.contains(p.uuid)) return
        if (arpgDim(p) !== arpgDim(killer)) return
        if (p.distanceToEntity(killer) > cfg.PARTY_RANGE) return
        receivers.push(p)
      })
    }
  } catch (e) {
    console.warn('[arpg] party lookup failed, giving XP to the killer only: ' + e)
  }

  const n = receivers.length
  const share = base * (1 + cfg.PARTY_BONUS * (n - 1)) / n
  const cat = arpgCat(cfg.CATEGORY)
  const isElite = !isBoss && !pack && (entity.hasCustomName() || arpgIsElite(entity))
  const quantity = pack ? arpgPkQuantity(entity) : 1   // item quantity: drop chances below x this
  const gold = arpgKillGold(entity, isBoss, isElite)
  const tier = arpgZoneTier(entity).tier
  const fromSpawner = entity.tags.contains('arpg_spawner')   // set by startup_scripts/arpg_spawner_tag.js
  receivers.forEach(p => {
    let xp = share
    if (p.tags.contains('arpg_hardcore')) xp *= cfg.HARDCORE_XP
    xp = Math.max(1, Math.floor(xp))
    arpgSkills().addExperience(p, cat, xp)
    // Gold: everyone in the party gets the full amount
    arpgAddGold(p, gold)
    if (gold >= 10) p.setStatusMessage(Text.gold(`+${gold} gold`))
    // Jewels: bosses for everyone in range, elites for the killer
    if (isBoss && Math.random() < cfg.JEWEL_BOSS_CHANCE) arpgGiveJewel(p, tier)
    else if (isElite && p === killer && Math.random() < cfg.JEWEL_ELITE_CHANCE) arpgGiveJewel(p, tier)
    else if (!isBoss && !isElite && p === killer && !fromSpawner) {
      // Normal monsters: rare jewels (one tier weaker) and Scrolls of Unlearning. The rest of their loot is data
      // (tools/gen_mob_loot.py).
      // Magic and Rare monsters: item quantity multiplies the chances; item rarity rolls their jewels at the full
      // zone tier (Rare always, Magic half the time).
      if (Math.random() < cfg.JEWEL_NORMAL_CHANCE[tier - 1] * quantity) arpgGiveJewel(p, arpgPkGemBonus(pack) ? tier : Math.max(1, tier - 1))
      if (tier >= 2 && Math.random() < cfg.RESPEC_NORMAL_CHANCE * quantity) arpgGive(p, 'kubejs:respec_scroll')
    }
    // Skill and support gems (arpg_gems_loot.js)
    arpgGemDrops(p, p === killer, isBoss, isElite, fromSpawner, tier, pack)
    arpgGemXp(p, xp)
  })
})

// Loot tables only drop player-kill loot (affixed gear, zone materials, the rare drops) when the victim was
// last hurt by a player. Vanilla counts tamed pets for their owner but not Iron's summons, so a Necromancer whose
// minions got the kill lost that loot. A summon's hit now marks its summoner as the last player to hurt the victim.
EntityEvents.beforeHurt(event => {
  const victim = event.entity
  if (victim.isPlayer()) return
  const att = event.source.getActual()
  if (!att || att.isPlayer()) return
  const owner = arpgKiller(event.source)
  if (!owner) return
  try { victim.setLastHurtByPlayer(owner) } catch (e) { /* method missing: loot stays as before */ }
})
