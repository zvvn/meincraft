// Marrow's Compass: points at the player's next story objective.
//
// Every player with a class gets one (with the starter kit, or once at login for older characters);
// /arpg compass gives another if it is lost. Right-click it to find the nearest structure that holds the
// current objective in the dimension you're standing in. The compass then points there like a lodestone
// compass. If the objective is in another realm, it says where to go instead.
//
// Objectives come in groups, in story order. The first group with something left to do is the current
// one; within a group any unfinished objective counts (e.g. the three Sealkeepers). An objective is done
// when the player holds its gate tag or its boss advancement.

const ArpgCmpRegistries = Java.loadClass('net.minecraft.core.registries.Registries')
const ArpgCmpResourceKey = Java.loadClass('net.minecraft.resources.ResourceKey')
const ArpgCmpHolderSet = Java.loadClass('net.minecraft.core.HolderSet')
const ArpgCmpList = Java.loadClass('java.util.ArrayList')

const ARPG_COMPASS = {
  RADIUS: 64,          // chunks searched around you (the same search /locate does)
  COOLDOWN: 100,       // ticks between searches per player
  DIM_NAMES: {
    'minecraft:overworld': 'the overworld', 'minecraft:the_nether': 'the Nether', 'minecraft:the_end': 'the End',
    'twilightforest:twilight_forest': 'the Twilight Forest', 'deeperdarker:otherside': 'the Otherside',
    'aether:the_aether': 'the Aether'
  },
  // group, label, done-check (gate:<tier> or adv:<id>), dimension, structures, hint shown when you're elsewhere
  GOALS: [
    { g: 'seal', label: 'the Ferrous Wroughtnaut', done: 'gate:early', dim: 'minecraft:overworld',
      st: ['mowziesmobs:wrought_chamber'], hint: 'Marrow marked three Sealkeepers in the wild country.' },
    { g: 'seal', label: 'Umvuthi', done: 'gate:early', dim: 'minecraft:overworld', st: ['mowziesmobs:umvuthana_grove'] },
    { g: 'seal', label: 'Frostmaw', done: 'gate:early', dim: 'minecraft:overworld', st: ['mowziesmobs:frostmaw_spawn'] },
    { g: 'tf1', label: 'the Naga Courtyard', done: 'adv:arpg:boss/twilightforest_naga', dim: 'twilightforest:twilight_forest',
      st: ['twilightforest:naga_courtyard'], hint: 'Break a seal, then build the Twilight portal: a 2x2 pool ringed with flowers, and a diamond.' },
    { g: 'tf2', label: 'the Lich Tower', done: 'adv:arpg:boss/twilightforest_lich', dim: 'twilightforest:twilight_forest', st: ['twilightforest:lich_tower'] },
    { g: 'tf3', label: 'the Labyrinth', done: 'adv:arpg:boss/twilightforest_minoshroom', dim: 'twilightforest:twilight_forest', st: ['twilightforest:labyrinth'] },
    { g: 'tf4', label: 'the Hydra\'s lair', done: 'adv:arpg:boss/twilightforest_hydra', dim: 'twilightforest:twilight_forest', st: ['twilightforest:hydra_lair'] },
    { g: 'tf5', label: 'the Goblin Knight Stronghold', done: 'adv:arpg:boss/twilightforest_knight_phantom', dim: 'twilightforest:twilight_forest', st: ['twilightforest:knight_stronghold'] },
    { g: 'tf6', label: 'the Dark Tower', done: 'gate:mid', dim: 'twilightforest:twilight_forest', st: ['twilightforest:dark_tower'] },
    { g: 'deep', label: 'an Ancient City', done: 'adv:arpg:boss/minecraft_warden', dim: 'minecraft:overworld',
      st: ['minecraft:ancient_city'], hint: 'The Warden waits in an Ancient City, deep under the overworld.' },
    { g: 'forge', label: 'the Soul Black Smith', done: 'gate:late', dim: 'minecraft:the_nether', st: ['cataclysm:soul_black_smith'],
      hint: 'The Netherite Monstrosity forges in the Nether; the Harbinger guards a factory in the overworld.' },
    { g: 'forge', label: 'the Ancient Factory', done: 'gate:late', dim: 'minecraft:overworld', st: ['cataclysm:ancient_factory'] },
    { g: 'sky1', label: 'the Bronze Dungeon', done: 'adv:arpg:boss/aether_slider', dim: 'aether:the_aether',
      st: ['aether:bronze_dungeon'], hint: 'Light a glowstone portal with water to reach the Aether.' },
    { g: 'sky2', label: 'the Silver Dungeon', done: 'adv:arpg:boss/aether_valkyrie_queen', dim: 'aether:the_aether', st: ['aether:silver_dungeon'] },
    { g: 'sky3', label: 'the Gold Dungeon', done: 'adv:arpg:boss/aether_sun_spirit', dim: 'aether:the_aether', st: ['aether:gold_dungeon'] },
    { g: 'waste', label: 'an ocean monument', done: 'adv:arpg:boss/minecraft_elder_guardian', dim: 'minecraft:overworld',
      st: ['minecraft:monument'], hint: 'Three old powers wait in the overworld oceans and deserts, and one in the Nether.' },
    { g: 'waste', label: 'the Cursed Pyramid', done: 'adv:arpg:boss/cataclysm_ancient_remnant', dim: 'minecraft:overworld', st: ['cataclysm:cursed_pyramid'] },
    { g: 'waste', label: 'the Burning Arena', done: 'adv:arpg:boss/cataclysm_ignis', dim: 'minecraft:the_nether', st: ['cataclysm:burning_arena'] },
    { g: 'deepsea', label: 'the Sunken City', done: 'gate:endgame', dim: 'minecraft:overworld',
      st: ['cataclysm:sunken_city'], hint: 'The Leviathan sleeps in a Sunken City, under a deep ocean.' },
    { g: 'end', label: 'a stronghold', done: 'adv:arpg:boss/minecraft_ender_dragon', dim: 'minecraft:overworld',
      st: ['minecraft:stronghold'], hint: 'The End portal lies in a stronghold under the overworld.' },
    { g: 'end2', label: 'the Ruined Citadel', done: 'adv:arpg:boss/cataclysm_ender_guardian', dim: 'minecraft:the_end',
      st: ['cataclysm:ruined_citadel'], hint: 'The Ender Guardian holds the Ruined Citadel in the outer End islands.' },
    { g: 'post', label: 'the Frosted Prison', done: 'adv:arpg:boss/cataclysm_maledictus', dim: 'minecraft:overworld',
      st: ['cataclysm:frosted_prison'], hint: 'After the story: Maledictus and Scylla.' },
    { g: 'post', label: 'the Acropolis', done: 'adv:arpg:boss/cataclysm_scylla', dim: 'minecraft:overworld', st: ['cataclysm:acropolis'] }
  ]
}

const arpgAdvDone = (player, id) => {
  const h = player.server.getAdvancements().get(ArpgRL.parse(id))
  return h != null && player.getAdvancements().getOrStartProgress(h).isDone()
}

const arpgGoalDone = (player, goal) => {
  const [kind, id] = [goal.done.split(':')[0], goal.done.substring(goal.done.indexOf(':') + 1)]
  return kind === 'gate' ? player.tags.contains('arpg_gate_' + id) : arpgAdvDone(player, id)
}

// The unfinished objectives of the current group (empty when the story is done).
const arpgCompassGoals = (player) => {
  const goals = ARPG_COMPASS.GOALS
  for (var i = 0; i < goals.length; i++) {
    if (arpgGoalDone(player, goals[i])) continue
    var g = goals[i].g
    return goals.filter(x => x.g === g && !arpgGoalDone(player, x))
  }
  return []
}

const arpgStructHolders = (server, ids) => {
  const reg = server.registryAccess().registryOrThrow(ArpgCmpRegistries.STRUCTURE)
  const out = new ArpgCmpList()
  ids.forEach(id => {
    var rl = ArpgRL.parse(id)
    if (reg.containsKey(rl)) out.add(reg.getHolderOrThrow(ArpgCmpResourceKey.create(ArpgCmpRegistries.STRUCTURE, rl)))
  })
  return out
}

// Nearest structure of these ids to `pos` in `level`, as {x, y, z} or null.
const arpgLocate = (level, ids, pos) => {
  const hs = arpgStructHolders(level.server, ids)
  if (hs.isEmpty()) return null
  const res = level.getChunkSource().getGenerator().findNearestMapStructure(level, ArpgCmpHolderSet['direct(java.util.List)'](hs), pos, ARPG_COMPASS.RADIUS, false)
  if (!res) return null
  const p = res.getFirst()
  return { x: p.x, y: p.y, z: p.z }
}

const arpgCompassSpec = (label, dim, at) => {
  const name = `'{"text":"Marrow\\'s Compass","color":"gold","italic":false}'`
  const lore = at
    ? `['{"text":"Points to ${label.replace(/'/g, "\\'")}","color":"gray","italic":false}','{"text":"Right-click to search again","color":"dark_gray","italic":false}']`
    : `['{"text":"Right-click to find your next objective","color":"gray","italic":false}']`
  let comps = `custom_data={arpg_compass:1b},custom_name=${name},lore=${lore}`
  if (at) comps += `,lodestone_tracker={target:{dimension:"${dim}",pos:[I;${at.x},${at.y},${at.z}]},tracked:false}`
  return `minecraft:compass[${comps}]`
}

const arpgIsCompass = (stack) => {
  if (!stack || stack.isEmpty() || String(stack.id) !== 'minecraft:compass') return false
  const data = stack.get(ArpgDataComponents.CUSTOM_DATA)
  return !!data && data.copyTag().getBoolean('arpg_compass')
}

const arpgHasCompass = (player) => {
  const inv = player.inventory
  for (var i = 0; i < inv.getContainerSize(); i++) if (arpgIsCompass(inv.getItem(i))) return true
  return false
}

const arpgGiveCompass = (player) => {
  arpgGive(player, arpgCompassSpec(null, null, null))
  player.addTag('arpg_compass_given')
}

// Searches and re-points the compass in `hand`. Returns a short result for messages and tests.
const arpgHoldsTrialKey = (player) => {
  const inv = player.inventory
  for (var i = 0; i < inv.getContainerSize(); i++) if (String(inv.getItem(i).id).indexOf('kubejs:trial_key_') === 0) return true
  return false
}

const arpgCompassUse = (player, hand) => {
  if (arpgDim(player) !== 'minecraft:overworld' && arpgHoldsTrialKey(player))
    player.tell(Text.gold('You carry a Trial Key. It only turns in the overworld: step back through your portal to use it.'))
  const goals = arpgCompassGoals(player)
  if (!goals.length) { player.tell(Text.gray('The needle spins. Marrow\'s map has nothing left on it.')); return 'none' }
  const dim = arpgDim(player)
  const here = goals.filter(g => g.dim === dim)
  if (!here.length) {
    var g = goals[0]
    var hint = goals.map(x => x.hint).filter(h => h)[0] || ''
    player.tell(Text.gold(`Your next objective, ${g.label}, lies in ${ARPG_COMPASS.DIM_NAMES[g.dim] || g.dim}. `).append(Text.gray(hint)))
    return 'elsewhere'
  }
  player.setStatusMessage(Text.gray('The needle shivers...'))
  var best = null
  here.forEach(g => {
    var at = arpgLocate(player.level, g.st, player.blockPosition())
    if (!at) return
    var d = Math.hypot(at.x - player.x, at.z - player.z)
    if (!best || d < best.d) best = { g: g, at: at, d: d }
  })
  if (!best) {
    player.tell(Text.gray(`No sign of ${here.map(g => g.label).join(' or ')} within ${ARPG_COMPASS.RADIUS * 16} blocks. Travel further and try again.`))
    return 'notfound'
  }
  player.setItemInHand(hand, arpgStack(arpgCompassSpec(best.g.label, dim, { x: best.at.x, y: 64, z: best.at.z })))
  player.tell(Text.gold(`The needle settles: ${best.g.label}, about ${Math.round(best.d)} blocks away.`))
  return 'found'
}

ItemEvents.rightClicked(event => {
  const p = event.player
  if (!p || p.level.isClientSide() || !arpgIsCompass(event.item)) return
  const pd = p.persistentData
  const now = p.server.tickCount
  if (now - pd.getLong('arpg_compass_used') < ARPG_COMPASS.COOLDOWN && now >= pd.getLong('arpg_compass_used')) {
    p.setStatusMessage(Text.gray('The needle is still settling.'))
    return
  }
  pd.putLong('arpg_compass_used', now)
  try { arpgCompassUse(p, event.hand) } catch (e) {
    console.error(`[compass] ${e}`)
    p.tell(Text.red('The compass jams. Please report this.'))
  }
})

// Older characters with a class get one compass once.
PlayerEvents.loggedIn(event => {
  const p = event.player
  if (!arpgClassOf(p) || p.tags.contains('arpg_compass_given')) return
  arpgGiveCompass(p)
  p.tell(Text.gold('Harrow left something with your things: Marrow\'s Compass. Right-click it to find your next objective.'))
})

// ---------------------------------------------------------------- self-test (data part, from arpgStData)
// Every structure id the compass looks for exists in this game, and the compass item parses.
const arpgCompassSelftest = (st, check) => {
  const reg = st.server.registryAccess().registryOrThrow(ArpgCmpRegistries.STRUCTURE)
  const all = []
  reg.keySet().forEach(k => all.push(String(k)))
  ARPG_COMPASS.GOALS.forEach(g => g.st.forEach(id => {
    var ok = all.indexOf(id) >= 0
    if (!ok) console.error(`[compass] structure ${id} is missing; ${id.split(':')[0]} has: ` + all.filter(a => a.split(':')[0] === id.split(':')[0]).join(', '))
    check('compass structure', id, ok)
  }))
  const s = arpgStack(arpgCompassSpec('a test', 'minecraft:overworld', { x: 1, y: 64, z: 2 }))
  check('compass', 'item parses with a target', s != null && arpgIsCompass(s))
  check('compass', 'blank item parses', arpgIsCompass(arpgStack(arpgCompassSpec(null, null, null))))
}

// Live: the fake player (no class, so the Sealkeepers are its objective) searches from spawn.
// Passes if the search ran without an error; 'notfound' is fine in a small test world.
const arpgCompassLiveTest = (ctx, done) => {
  const p = ctx.player
  p.inventory.clearContent()
  p.setItemInHand(ArpgSafeHand.MAIN_HAND, arpgStack(arpgCompassSpec(null, null, null)))
  const r = arpgCompassUse(p, ArpgSafeHand.MAIN_HAND)
  const held = p.getItemInHand(ArpgSafeHand.MAIN_HAND)
  p.inventory.clearContent()
  if (r === 'found' && !arpgIsCompass(held)) { done(['FAIL', 'found a target but the compass was replaced by something else']); return }
  done(['PASS', `search result: ${r}`])
}

const arpgCompassCommand = (player) => {
  if (arpgHasCompass(player)) { player.tell(Text.gray('You already carry Marrow\'s Compass. Right-click it to find your next objective.')); return 0 }
  arpgGiveCompass(player)
  player.tell(Text.gold('Marrow\'s Compass. Right-click it to find your next objective.'))
  return 1
}
