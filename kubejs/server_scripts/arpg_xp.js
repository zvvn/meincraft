// Kill XP, party sharing and the hardcore XP bonus.
// Pufferfish's Skills turns XP into levels, and every level is one talent point.

EntityEvents.death(event => {
  const entity = event.entity
  if (entity.isPlayer()) return
  const killer = event.source.player
  if (!killer) return

  const cfg = global.ARPG
  const typeId = String(entity.type)
  const isBoss = Object.prototype.hasOwnProperty.call(cfg.BOSSES, typeId)
  if (!isBoss && !entity.isMonster()) return

  const dimMult = cfg.DIMENSION_XP[global.arpgDim(entity)] || 1.0
  let rank = 1.0
  if (isBoss) rank = cfg.BOSS_XP
  else if (entity.hasCustomName()) rank = cfg.ELITE_XP
  const base = entity.maxHealth * dimMult * rank

  // Party: killer plus FTB Teams party members within range
  const receivers = [killer]
  try {
    const FTBTeamsAPI = Java.loadClass('dev.ftb.mods.ftbteams.api.FTBTeamsAPI')  // VERIFY: FTB Teams API
    const teamOpt = FTBTeamsAPI.api().getManager().getTeamForPlayer(killer)
    if (teamOpt.isPresent() && teamOpt.get().isPartyTeam()) {
      const members = teamOpt.get().getMembers()
      event.server.players.forEach(p => {
        if (p.uuid.equals(killer.uuid)) return
        if (!members.contains(p.uuid)) return
        if (global.arpgDim(p) !== global.arpgDim(killer)) return
        if (p.distanceTo(killer) > cfg.PARTY_RANGE) return
        receivers.push(p)
      })
    }
  } catch (e) {
    console.warn('[arpg] party lookup failed, giving XP to the killer only: ' + e)
  }

  const n = receivers.length
  const share = base * (1 + cfg.PARTY_BONUS * (n - 1)) / n
  const cat = global.arpgCat(cfg.CATEGORY)
  receivers.forEach(p => {
    let xp = share
    if (p.tags.contains('arpg_hardcore')) xp *= cfg.HARDCORE_XP
    xp = Math.max(1, Math.floor(xp))
    global.arpgSkills().addExperience(p, cat, xp)
  })
})
