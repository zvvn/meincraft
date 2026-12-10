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
  const killer = event.source.player
  if (!killer) return

  const cfg = ARPG
  const typeId = arpgTypeId(entity)
  const isBoss = Object.prototype.hasOwnProperty.call(cfg.BOSSES, typeId)
  if (!isBoss && !entity.isMonster()) return

  const dimMult = cfg.DIMENSION_XP[arpgDim(entity)] || 1.0
  let rank = 1.0
  if (isBoss) rank = cfg.BOSS_XP
  else if (entity.hasCustomName()) rank = cfg.ELITE_XP
  const base = entity.maxHealth * dimMult * rank * (cfg.XP_MULT || 1)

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
  const isElite = !isBoss && (entity.hasCustomName() || arpgIsElite(entity))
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
      if (Math.random() < cfg.JEWEL_NORMAL_CHANCE[tier - 1]) arpgGiveJewel(p, Math.max(1, tier - 1))
      if (tier >= 2 && Math.random() < cfg.RESPEC_NORMAL_CHANCE) arpgGive(p, 'kubejs:respec_scroll')
    }
    // Skill and support gems (arpg_gems_loot.js)
    arpgGemDrops(p, p === killer, isBoss, isElite, fromSpawner, tier)
    arpgGemXp(p, xp)
  })
})
