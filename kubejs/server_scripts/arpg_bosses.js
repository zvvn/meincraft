// Boss gates, boss scaling for parties, boss loot and dimension locks.

// Scale boss health by the number of players nearby when it first appears.
EntityEvents.spawned(event => {
  const entity = event.entity
  const id = String(entity.type)
  if (!Object.prototype.hasOwnProperty.call(global.ARPG.BOSSES, id)) return
  if (entity.persistentData.getBoolean('arpg_scaled')) return
  entity.persistentData.putBoolean('arpg_scaled', true)
  let near = 0
  event.server.players.forEach(p => {
    if (global.arpgDim(p) === global.arpgDim(entity) && p.distanceTo(entity) <= global.ARPG.PARTY_RANGE) near++
  })
  if (near <= 1) return
  const bonus = global.ARPG.BOSS_HP_PER_PLAYER * (near - 1)
  event.server.scheduleInTicks(1, () => {
    global.arpgRun(event.server, `attribute ${entity.uuid} minecraft:generic.max_health modifier add arpg:party_scale ${bonus} add_multiplied_base`)
    entity.health = entity.maxHealth
  })
})

// Gate tags, World Tier advancements and loot for everyone who fought nearby.
EntityEvents.death(event => {
  const entity = event.entity
  const id = String(entity.type)
  const cfg = global.ARPG
  if (!Object.prototype.hasOwnProperty.call(cfg.BOSSES, id)) return
  const gate = cfg.BOSSES[id]
  const inEnd = global.arpgDim(entity) === 'minecraft:the_end'

  event.server.players.forEach(p => {
    if (global.arpgDim(p) !== global.arpgDim(entity)) return
    if (p.distanceTo(entity) > cfg.PARTY_RANGE) return
    if (gate && !p.tags.contains('arpg_gate_' + gate)) {
      p.tags.add('arpg_gate_' + gate)
      p.tell(Text.gold(`Tier boss defeated: the ${gate === 'early' ? 'Twilight Forest' : gate === 'mid' ? 'Otherside' : 'Aether and the End'} is open to you.`))
      const adv = cfg.APOTH_TIER_ADVANCEMENTS[gate]
      if (adv) global.arpgRun(event.server, `advancement grant ${p.username} only ${adv}`)
    }
    if (gate && Math.random() < cfg.RESPEC_DROP_CHANCE) p.give('kubejs:respec_scroll')
    if ((gate === 'late' || inEnd) && Math.random() < cfg.REBIRTH_DROP_CHANCE) p.give('kubejs:tome_of_rebirth')
  })
})

// Dimension locks: checked every 2 seconds.
PlayerEvents.tick(event => {
  const player = event.player
  if (player.age % 40 !== 0) return
  if (player.isCreative() || player.isSpectator()) return
  const need = global.ARPG.DIMENSION_GATES[global.arpgDim(player)]
  if (!need || player.tags.contains('arpg_gate_' + need)) return
  const overworld = player.server.overworld()
  const spawn = overworld.sharedSpawnPos
  player.teleportTo(overworld, spawn.x + 0.5, spawn.y, spawn.z + 0.5, player.yaw, player.pitch)
  player.tell(Text.red('A force throws you back. Defeat the tier boss before entering this realm.'))
})
