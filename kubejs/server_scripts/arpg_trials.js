// Ascendancy trials. Each trial has two steps:
//  1. A class challenge, counted here once the player qualifies (level + gate boss, see ARPG.ASCENDANCY).
//     Finishing it gives a Trial Key (kubejs:trial_key_<layer>) and the arpg:trial/challenge_<layer> advancement.
//  2. Using the key sends the player to a sealed arena in the sky. Killing everything there runs
//     arpgAscend (the same check as /arpg ascend) and grants arpg:trial/ascended_<layer>.
// After the win, two loot chests and an exit pad appear; stepping on the pad returns the player to
// where they used the key. Dying or logging out before the win returns the key so they can try again.
// Damage type ids (irons_spellbooks:<school>_magic) and summon entity ids (irons_spellbooks:summoned_*)
// checked against Iron's Spellbooks 1.21 source.

const ARPG_TRIAL_CHALLENGES = {
  // need: count for layer 1; layer 2 doubles it
  warrior:     { need: 3,  text: 'Kill elites while wearing no armor' },
  paladin:     { need: 20, text: 'Kill monsters with holy spells' },
  rogue:       { need: 5,  text: 'Kill elites without taking damage from a mob in the 20 seconds before' },
  ranger:      { need: 15, text: 'Kill monsters with arrows from 30 or more blocks away' },
  sorcerer:    { need: 10, text: 'Kill monsters with each of fire, ice and lightning spells', schools: ['fire', 'ice', 'lightning'] },
  necromancer: { need: 25, text: 'Kill monsters with your summons' }
}

const ARPG_ARENA = { x: 20000, z: 20000, y: 200, spacing: 200, slots: 16, half: 16 }

const arpgIsElite = (entity) => {
  const pd = entity.persistentData
  return pd.getBoolean('apoth.boss') || pd.getBoolean('apoth.miniboss')
}

// The trial the player is working on now (1 or 2), or 0.
const arpgActiveTrial = (player) => {
  const done = player.persistentData.getInt('arpg_asc_layers')
  const layer = done + 1
  const cfg = ARPG.ASCENDANCY[layer]
  if (!cfg || !arpgClassOf(player)) return 0
  if (arpgLevel(player) < cfg.level || !player.tags.contains('arpg_gate_' + cfg.gate)) return 0
  return layer
}

const arpgTrialKey = (player, layer, suffix) => `arpg_trial${layer}_${arpgClassOf(player)}${suffix || ''}`

const arpgTrialProgress = (player, suffix) => {
  const layer = arpgActiveTrial(player)
  if (!layer) return
  const cls = arpgClassOf(player)
  const ch = ARPG_TRIAL_CHALLENGES[cls]
  const pd = player.persistentData
  if (pd.getBoolean(arpgTrialKey(player, layer, '_done'))) return
  const need = ch.need * layer
  const key = arpgTrialKey(player, layer, suffix)
  const n = Math.min(need, pd.getInt(key) + 1)
  pd.putInt(key, n)
  const parts = ch.schools || [null]
  const counts = parts.map(s => pd.getInt(arpgTrialKey(player, layer, s ? '_' + s : '')))
  const label = ch.schools ? ch.schools.map((s, i) => `${s} ${counts[i]}/${need}`).join(', ') : `${n}/${need}`
  player.setStatusMessage(Text.gold(`Trial ${layer}: ${label}`))
  if (counts.every(c => c >= need)) {
    pd.putBoolean(arpgTrialKey(player, layer, '_done'), true)
    arpgGive(player, `kubejs:trial_key_${layer}`)
    arpgRun(player.server, `advancement grant ${player.username} only arpg:trial/challenge_${layer}`)
    player.tell(Text.gold(`Challenge complete! Use the Trial Key to enter the arena.`))
  }
}

// Class challenges: credited on monster deaths.
EntityEvents.death(event => {
  const entity = event.entity
  if (entity.isPlayer() || !entity.isMonster()) return
  const src = event.source
  const killer = src.getActual()
  const direct = src.getImmediate()
  if (!killer) return
  const typeId = String(src.typeHolder().getRegisteredName())

  // Necromancer: the killer is one of Iron's summons; credit its summoner
  const killerType = arpgTypeId(killer)
  if (killerType.startsWith('irons_spellbooks:summoned_') && killer.getSummoner) {
    var owner = killer.getSummoner()
    if (owner && owner.isPlayer() && arpgClassOf(owner) === 'necromancer') arpgTrialProgress(owner)
    return
  }
  if (!killer.isPlayer()) return
  const player = killer
  const cls = arpgClassOf(player)
  if (!cls) return
  const elite = arpgIsElite(entity)

  if (cls === 'warrior' && elite) {
    if (player.headArmorItem.isEmpty() && player.chestArmorItem.isEmpty()
        && player.legsArmorItem.isEmpty() && player.feetArmorItem.isEmpty()) arpgTrialProgress(player)
  } else if (cls === 'rogue' && elite) {
    if (player.tickCount - player.getLastHurtByMobTimestamp() > 400) arpgTrialProgress(player)
  } else if (cls === 'paladin') {
    if (typeId === 'irons_spellbooks:holy_magic') arpgTrialProgress(player)
  } else if (cls === 'ranger') {
    if (arpgIsArrow(direct, typeId) && player.distanceToEntity(entity) >= 30) arpgTrialProgress(player)
  } else if (cls === 'sorcerer') {
    ;['fire', 'ice', 'lightning'].forEach(s => {
      if (typeId === `irons_spellbooks:${s}_magic`) arpgTrialProgress(player, '_' + s)
    })
  }
})

// ---------- Arena ----------
const arpgArenaPos = (slot) => ({
  x: ARPG_ARENA.x + slot * ARPG_ARENA.spacing, y: ARPG_ARENA.y, z: ARPG_ARENA.z
})

const arpgArenaClear = (server, slot, removeLoad) => {
  const p = arpgArenaPos(slot), h = ARPG_ARENA.half
  arpgRun(server, `kill @e[tag=arpg_arena_${slot}]`)
  arpgRun(server, `execute in minecraft:overworld run fill ${p.x - h} ${p.y - 2} ${p.z - h} ${p.x + h} ${p.y + 14} ${p.z + h} minecraft:air`)
  if (removeLoad) arpgRun(server, `execute in minecraft:overworld run forceload remove ${p.x - h} ${p.z - h} ${p.x + h} ${p.z + h}`)
}

const arpgArenaBuild = (server, slot) => {
  const p = arpgArenaPos(slot), h = ARPG_ARENA.half
  const o = 'execute in minecraft:overworld run '
  arpgRun(server, `${o}fill ${p.x - h} ${p.y - 2} ${p.z - h} ${p.x + h} ${p.y + 14} ${p.z + h} minecraft:barrier hollow`)
  arpgRun(server, `${o}fill ${p.x - h + 1} ${p.y - 1} ${p.z - h + 1} ${p.x + h - 1} ${p.y - 1} ${p.z + h - 1} minecraft:polished_deepslate`)
  for (let dx = -12; dx <= 12; dx += 6) for (let dz = -12; dz <= 12; dz += 6)
    arpgRun(server, `${o}setblock ${p.x + dx} ${p.y - 1} ${p.z + dz} minecraft:shroomlight`)
}

const arpgArenaSpawn = (server, slot, layer) => {
  const p = arpgArenaPos(slot)
  const tags = `Tags:["arpg_arena_${slot}"],PersistenceRequired:1b`
  const o = 'execute in minecraft:overworld run '
  const mobs = []
  if (layer === 1) {
    mobs.push(`summon minecraft:wither_skeleton ${p.x} ${p.y} ${p.z + 8} {${tags},CustomName:'"Trial Champion"',Health:300f,` +
      `attributes:[{id:"minecraft:generic.max_health",base:300d},{id:"minecraft:generic.attack_damage",base:14d},{id:"minecraft:generic.armor",base:10d}],` +
      `HandItems:[{id:"minecraft:netherite_sword",count:1},{}]}`)
    mobs.push(`summon minecraft:wither_skeleton ${p.x - 6} ${p.y} ${p.z + 6} {${tags},CustomName:'"Trial Guard"'}`)
    mobs.push(`summon minecraft:wither_skeleton ${p.x + 6} ${p.y} ${p.z + 6} {${tags},CustomName:'"Trial Guard"'}`)
  } else {
    mobs.push(`summon cataclysm:ignis ${p.x} ${p.y} ${p.z + 10} {${tags}}`)
  }
  mobs.forEach(m => arpgRun(server, o + m))
  return mobs.length
}

// Send the player back to where they used the key and tear the arena down.
const arpgArenaExit = (player, teleport) => {
  const pd = player.persistentData
  if (!pd.contains('arpg_arena_slot')) return
  const slot = pd.getInt('arpg_arena_slot')
  const server = player.server
  const back = [pd.getDouble('arpg_arena_rx'), pd.getDouble('arpg_arena_ry'), pd.getDouble('arpg_arena_rz')]
  ;['slot', 'layer', 'left', 'won', 'rx', 'ry', 'rz'].forEach(k => pd.remove('arpg_arena_' + k))
  if (teleport && !player.isRemoved() && arpgDim(player) === 'minecraft:overworld' && player.y > ARPG_ARENA.y - 5)
    player.teleportTo(server.overworld(), back[0], back[1], back[2], player.yaw, player.pitch)
  server.scheduleInTicks(1, () => arpgArenaClear(server, slot, true))
}

// Victory: ascend, then leave two loot chests and an exit pad; the player walks onto the pad when done.
const arpgArenaWin = (player) => {
  const pd = player.persistentData
  const slot = pd.getInt('arpg_arena_slot'), layer = pd.getInt('arpg_arena_layer')
  const server = player.server
  pd.putBoolean('arpg_arena_won', true)
  arpgAscend(player, layer)
  arpgRun(server, `advancement grant ${player.username} only arpg:trial/ascended_${layer}`)
  const p = arpgArenaPos(slot)
  const o = 'execute in minecraft:overworld run '
  const table = layer === 1 ? 'minecraft:chests/ancient_city' : 'minecraft:chests/bastion_treasure'
  arpgRun(server, `${o}setblock ${p.x - 1} ${p.y} ${p.z} minecraft:chest[facing=south]{LootTable:"${table}"}`)
  arpgRun(server, `${o}setblock ${p.x + 1} ${p.y} ${p.z} minecraft:chest[facing=south]{Items:[` +
    `{Slot:0b,id:"minecraft:diamond",count:${4 * layer}},` +
    `{Slot:1b,id:"apotheosis:gem_dust",count:${16 * layer}},` +
    `{Slot:2b,id:"apotheosis:sigil_of_socketing",count:${layer}},` +
    `{Slot:3b,id:"kubejs:respec_scroll",count:1},` +
    `{Slot:4b,id:"minecraft:enchanted_golden_apple",count:${layer}}]}`)
  // exit pad: 3x3 crying obsidian with end rods at the corners
  arpgRun(server, `${o}fill ${p.x - 1} ${p.y - 1} ${p.z - 14} ${p.x + 1} ${p.y - 1} ${p.z - 12} minecraft:crying_obsidian`)
  ;[[-2, -15], [2, -15], [-2, -11], [2, -11]].forEach(([dx, dz]) =>
    arpgRun(server, `${o}setblock ${p.x + dx} ${p.y} ${p.z + dz} minecraft:end_rod`))
  player.tell(Text.gold('The arena falls silent. You have ascended: press K to open your Ascendancy tree.'))
  player.tell(Text.aqua('Loot the chests, then step onto the crying obsidian pad to return to where you used the key.'))
}

// Defeat: return the key and send the player back.
const arpgArenaLose = (player) => {
  const pd = player.persistentData
  if (!pd.contains('arpg_arena_slot')) return
  if (pd.getBoolean('arpg_arena_won')) { arpgArenaExit(player, true); return }
  arpgGive(player, `kubejs:trial_key_${pd.getInt('arpg_arena_layer')}`)
  player.tell(Text.red('The trial is lost. Your key returns to you: try again when ready.'))
  arpgArenaExit(player, true)
}

// Sabeline's letter: the moment a player qualifies for a trial, wherever they are, a letter from her names
// their class challenge and says where the key works. Nobody has to walk back to Lanternfall for it.
const arpgTrialLetterSpec = (cls, layer) => {
  const ch = ARPG_TRIAL_CHALLENGES[cls]
  if (!ch) return null
  const need = ch.need * layer
  const what = ch.schools ? `${ch.text} (${need} of each)` : `${ch.text}: ${need}`
  const pages = [
    `Ninth,\n\nIf this found you, you are ready for your ${layer === 1 ? 'first' : 'second'} trial. I don't need you back in the Yard for it. The Storm is a better teacher than I am.`,
    `Your challenge, as a ${cls}:\n\n${what}.\n\nIt counts wherever you are. When it's done, a Trial Key comes to you.`,
    'The key only turns under the open sky of our world, not in the forest or the realms past it. Step back through your portal and use it there. It brings you back to the same spot.\n\n-S.'
  ].map(t => arpgSnbtStr(JSON.stringify(t))).join(',')
  return `minecraft:written_book[written_book_content={title:"Sabeline's Letter",author:"Sabeline",pages:[${pages}]}]`
}

PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 100 !== 37) return
  const layer = arpgActiveTrial(player)
  if (!layer) return
  const pd = player.persistentData
  const flag = 'arpg_trial_letter_' + layer
  if (pd.getBoolean(flag)) return
  pd.putBoolean(flag, true)
  const spec = arpgTrialLetterSpec(arpgClassOf(player), layer)
  if (spec) arpgGive(player, spec)
  player.tell(Text.gold(`A letter from Sabeline finds you: your ${layer === 1 ? 'First' : 'Second'} Ascension trial has begun. Read it for your challenge.`))
})

// Exit pad check
PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 10 !== 0) return
  const pd = player.persistentData
  if (!pd.getBoolean('arpg_arena_won')) return
  const p = arpgArenaPos(pd.getInt('arpg_arena_slot'))
  if (Math.abs(player.x - (p.x + 0.5)) <= 1.6 && Math.abs(player.z - (p.z - 12.5)) <= 1.6 && Math.abs(player.y - p.y) < 2)
    arpgArenaExit(player, true)
})

const arpgUseKey = (event, layer) => {
  const player = event.player
  const server = player.server
  event.cancel()
  const active = arpgActiveTrial(player)
  if (active !== layer) { player.tell(Text.red(`You are not ready for trial ${layer}.`)); return }
  if (player.persistentData.contains('arpg_arena_slot')) { player.tell(Text.red('You are already in a trial.')); return }
  if (arpgDim(player) !== 'minecraft:overworld') { player.tell(Text.red('Use the key in the overworld.')); return }
  const spd = server.persistentData
  const slot = spd.getInt('arpg_arena_next') % ARPG_ARENA.slots
  spd.putInt('arpg_arena_next', slot + 1)
  event.item.shrink(1)
  const pd = player.persistentData
  pd.putInt('arpg_arena_slot', slot); pd.putInt('arpg_arena_layer', layer)
  pd.putDouble('arpg_arena_rx', player.x); pd.putDouble('arpg_arena_ry', player.y); pd.putDouble('arpg_arena_rz', player.z)
  const p = arpgArenaPos(slot), h = ARPG_ARENA.half
  arpgRun(server, `execute in minecraft:overworld run forceload add ${p.x - h} ${p.z - h} ${p.x + h} ${p.z + h}`)
  player.tell(Text.gold('The key turns. The trial begins...'))
  server.scheduleInTicks(20, () => {
    arpgArenaClear(server, slot, false)
    arpgArenaBuild(server, slot)
    player.teleportTo(server.overworld(), p.x + 0.5, p.y, p.z - 10 + 0.5, 0, 0)
    server.scheduleInTicks(60, () => {
      if (!player.persistentData.contains('arpg_arena_slot')) return
      player.persistentData.putInt('arpg_arena_left', arpgArenaSpawn(server, slot, layer))
    })
  })
}

ItemEvents.rightClicked('kubejs:trial_key_1', event => arpgUseKey(event, 1))
ItemEvents.rightClicked('kubejs:trial_key_2', event => arpgUseKey(event, 2))

// Arena mob deaths and player deaths
EntityEvents.death(event => {
  const entity = event.entity
  if (entity.isPlayer()) {
    if (entity.persistentData.contains('arpg_arena_slot')) arpgArenaLose(entity)
    return
  }
  let tag = null
  entity.tags.forEach(t => { if (String(t).startsWith('arpg_arena_')) tag = String(t) })
  if (!tag) return
  const slot = parseInt(tag.substring('arpg_arena_'.length))
  event.server.players.forEach(p => {
    const pd = p.persistentData
    if (!pd.contains('arpg_arena_slot') || pd.getInt('arpg_arena_slot') !== slot) return
    const left = pd.getInt('arpg_arena_left') - 1
    pd.putInt('arpg_arena_left', left)
    if (left === 0 && !pd.getBoolean('arpg_arena_won')) arpgArenaWin(p)
  })
})

// Logged out mid-trial: send back and return the key
PlayerEvents.loggedIn(event => {
  if (event.player.persistentData.contains('arpg_arena_slot')) arpgArenaLose(event.player)
})
