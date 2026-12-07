// Boss gates, boss scaling for parties, boss loot and dimension locks.

// Scale boss health by the number of players nearby when it first appears.
EntityEvents.spawned(event => {
  const entity = event.entity
  const id = arpgTypeId(entity)
  if (!Object.prototype.hasOwnProperty.call(ARPG.BOSSES, id)) return
  if (entity.persistentData.getBoolean('arpg_scaled')) return
  entity.persistentData.putBoolean('arpg_scaled', true)
  let near = 0
  event.server.players.forEach(p => {
    if (arpgDim(p) === arpgDim(entity) && p.distanceToEntity(entity) <= ARPG.PARTY_RANGE) near++
  })
  if (near <= 1) return
  const bonus = ARPG.BOSS_HP_PER_PLAYER * (near - 1)
  event.server.scheduleInTicks(1, () => {
    arpgRun(event.server, `attribute ${entity.uuid} minecraft:generic.max_health modifier add arpg:party_scale ${bonus} add_multiplied_base`)
    entity.health = entity.maxHealth
  })
})

// Gate tags, World Tier advancements and loot for everyone who fought nearby.
EntityEvents.death(event => {
  const entity = event.entity
  const id = arpgTypeId(entity)
  const cfg = ARPG
  if (!Object.prototype.hasOwnProperty.call(cfg.BOSSES, id)) return
  const gate = cfg.BOSSES[id]
  const inEnd = arpgDim(entity) === 'minecraft:the_end'

  event.server.players.forEach(p => {
    if (arpgDim(p) !== arpgDim(entity)) return
    if (p.distanceToEntity(entity) > cfg.BOSS_RANGE) return
    if (gate && !p.tags.contains('arpg_gate_' + gate)) {
      p.tags.add('arpg_gate_' + gate)
      p.tell(Text.gold(`Tier boss defeated: ${{ early: 'the Twilight Forest is', mid: 'the Otherside is', late: 'the Aether is', endgame: 'the End is' }[gate]} open to you.`))
      var adv = cfg.APOTH_TIER_ADVANCEMENTS[gate]
      if (adv) arpgRun(event.server, `advancement grant ${p.username} only ${adv}`)
    }
    if (gate && Math.random() < cfg.RESPEC_DROP_CHANCE) arpgGive(p, 'kubejs:respec_scroll')
    if ((gate === 'late' || gate === 'endgame' || inEnd) && Math.random() < cfg.REBIRTH_DROP_CHANCE) arpgGive(p, 'kubejs:tome_of_rebirth')
  })
})

// Dimension locks: checked every 2 seconds.
PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 40 !== 0) return
  if (player.isCreative() || player.isSpectator()) return
  const need = ARPG.DIMENSION_GATES[arpgDim(player)]
  if (!need || player.tags.contains('arpg_gate_' + need)) return
  const overworld = player.server.overworld()
  const spawn = overworld.sharedSpawnPos
  player.teleportTo(overworld, spawn.x + 0.5, spawn.y, spawn.z + 0.5, player.yaw, player.pitch)
  player.tell(Text.red('A force throws you back. Defeat the tier boss before entering this realm.'))
})
