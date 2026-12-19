// The Ninth Bell: Lanternfall's townsfolk, their dialogue, story progress and the chapter 1 gate defense.
// Dialogue and lore text live in arpg_story_data.js. NPC bodies are Easy NPC humanoids (skins and poses
// can be changed in game with Easy NPC's editor); what they say is driven from here, so it can follow the
// player's progress through the story.
//
// Right-click an NPC: their dialogue for your story stage appears in chat, with clickable replies.
// Talking to an NPC grants arpg:story/talk_<npc>_<stage>, which quests use as tasks.
//
// /arpg talk <npc> <node>        any player standing within 8 blocks of that NPC (what the chat buttons run)
// /arpg lore <player> <id>       op: give a lore book (ARPG_LORE), used by quest rewards
// /arpg story <player> <flag>    op: set story flag arpg_story_<flag>, used by quest rewards
// /arpg town info|tp|npcs|build|rebuild|export   op: see arpg_town.js

const ARPG_NPC_ENTITY = 'easy_npc:humanoid'
const ARPG_NPC_FALLBACK = 'minecraft:villager'
const ARPG_STORY_STAGES = ['arrive', 'ch1', 'ch2', 'ch3', 'ch3_end', 'later', 'ch4_ilse', 'ch5', 'ch5_truth', 'ch6', 'ch6_after', 'ch7', 'ch7_bell', 'end_silence', 'end_toll']
const ARPG_TALK_RANGE = 8
const ARPG_STORY_CHECKS = ['has_roster', 'has_tags', 'has_murals', 'has_knife', 'told_wren', 'escape_ready', 'dock_done', 'siege_ready', 'siege_retry', 'siege_drill', 'siege_past', 'has_wool', 'can_choose', 'maps_open', 'brask_here', 'brask_gone', 'ghast_dead', 'ghast_alive', 'purse_offer', 'has_purse', 'has_rivets']
const ARPG_STORY_ACTIONS = ['surge_ready', 'roster', 'names', 'crew_home', 'murals', 'escape', 'waited', 'knife', 'knife_home', 'harbinger_spec', 'lifeboat', 'dock_ready', 'ledger_price', 'harrow_truth', 'ilse_note', 'fen_rings', 'fen_rang', 'siege_start', 'siege_drill', 'ilse_told', 'hallowmere', 'wool', 'old_choir', 'last_ringer', 'end_silence', 'end_toll', 'buy_map', 'ledger_pass', 'companion', 'purse', 'purse_home', 'rivets_msg', 'rivets']
const ArpgStoryBuiltIn = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')

// Which NPC stands on which town spot (spots come from tools/gen_town.py)
const ARPG_NPC_SPOTS = {
  harrow: 'harrow', sabeline: 'sabeline', odile: 'odile', fen: 'fen', tamsin: 'tamsin', market: 'cartographer',
  guard_w: 'guard', guard_e: 'guard'
}

const arpgStoryStage = (player) => {
  // Chapter 7 (arpg_end.js): an ending, once chosen, is the stage for good
  if (player.tags.contains('arpg_end_silence')) return 'end_silence'
  if (player.tags.contains('arpg_end_toll')) return 'end_toll'
  if (player.tags.contains('arpg_gate_endgame')) return arpgAdvDone(player, 'arpg:boss/minecraft_wither') ? 'ch7_bell' : 'ch7'
  if (player.tags.contains('arpg_gate_late') && arpgAdvDone(player, 'arpg:boss/aether_sun_spirit')) return arpgAdvDone(player, 'arpg:story/siege') ? 'ch6_after' : 'ch6'
  if (player.tags.contains('arpg_gate_late')) return arpgAdvDone(player, 'arpg:boss/aether_valkyrie_queen') ? 'ch5_truth' : 'ch5'
  if (player.tags.contains('arpg_gate_mid')) return arpgAdvDone(player, 'arpg:story/escape') ? 'ch4_ilse' : 'later'
  if (player.tags.contains('arpg_gate_early')) return arpgAdvDone(player, 'arpg:boss/twilightforest_hydra') ? 'ch3_end' : 'ch3'
  if (player.tags.contains('arpg_story_ch1')) return 'ch2'
  if (arpgClassOf(player)) return 'ch1'
  return 'arrive'
}

// ---------------------------------------------------------------- NPC bodies
const arpgYaw = (face) => ({ south: 0, west: 90, north: 180, east: -90 })[face] || 0

const arpgNpcSummonNbt = (key, npc, face) => {
  const stack = (id) => id ? '{id:"' + id + '",count:1}' : '{}'
  const items = (a, b) => '[' + stack(a) + ',' + stack(b) + ']'
  const name = npc.title ? `${npc.name}, ${npc.title}` : npc.name
  let nbt = `Tags:["arpg_npc","arpg_npc_${key}"],CustomName:'${JSON.stringify(name).replace(/'/g, "\\'")}',CustomNameVisible:1b,` +
    `Invulnerable:1b,PersistenceRequired:1b,CanPickUpLoot:0b,Silent:1b,Rotation:[${arpgYaw(face)}f,0f]`
  if (npc.hand) nbt += `,HandItems:${items(npc.hand, npc.offhand)}`
  if (npc.armor) nbt += ',ArmorItems:[' + npc.armor.map(stack).join(',') + ']'
  return nbt
}

// One townsperson on their spot (any old body there is removed first). Returns false when the town has no such spot.
const arpgTownSpawnNpc = (server, spot) => {
  const key = ARPG_NPC_SPOTS[spot]
  const s = key ? arpgTownSpot(server, spot) : null
  if (!s) return false
  const level = server.overworld()
  const ent = ArpgStoryBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(ARPG_NPC_ENTITY)) ? ARPG_NPC_ENTITY : ARPG_NPC_FALLBACK
  level.getChunk(s.x >> 4, s.z >> 4)
  arpgRun(server, `execute in minecraft:overworld run kill @e[tag=arpg_npc_${key},x=${s.x},y=${s.y},z=${s.z},distance=..3]`)
  let nbt = arpgNpcSummonNbt(key, ARPG_NPCS[key], s.face)
  if (ent === ARPG_NPC_FALLBACK) nbt += ',NoAI:1b,VillagerData:{profession:"minecraft:none",level:1,type:"minecraft:plains"}'
  arpgRun(server, `execute in minecraft:overworld run summon ${ent} ${s.x + 0.5} ${s.y} ${s.z + 0.5} {${nbt}}`)
  return true
}

const arpgTownSpawnNpcs = (server) => {
  let n = 0
  Object.keys(ARPG_NPC_SPOTS).forEach(spot => { if (arpgTownSpawnNpc(server, spot)) n++ })
  console.info(`[story] spawned ${n} townsfolk`)
  return n
}

// ---------------------------------------------------------------- dialogue
// Checks for opts ([label, node, check]) and nodes with a need.
//   has_roster  carries Marrow's roster (from Wren) and hasn't given the names to Fen yet
//   has_tags    carries all six Hollow Crew dog tags (arpg_hollow.js)
//   has_murals  copied the murals in the Ancient City (Ilse, chapter 4)
//   has_knife   carries Corin's knife (from Ilse in the Wake Yard)
//   told_wren   talked to Wren after getting Ilse out
//   has_wool    carries ARPG_STORY_WOOL wool (any colour) for Last Light, not given yet
//   siege_ready nobody has rung for the siege yet and none is running (Fen, chapter 6; arpg_siege.js)
//   siege_retry the bell rang, the siege was given up, the town hasn't fallen: Harrow restarts it
//   siege_drill the town already fell but this player wasn't there: Harrow lets them hold the breach
//   siege_past  the town already fell (someone else's Fen rang)
//   dock_done   held the sky-dock against the Ledger and hasn't told Odile yet (chapter 5)
//   can_choose  the Wither is dead and no ending chosen yet (chapter 7, arpg_end.js)
//   maps_open   may run Tier 1 maps (level 75 and the endgame gate; arpg_maps.js)
//   escape_ready  next to city Ilse, not out yet and not already running (arpg_otherside.js)
//   brask_here / brask_gone  Factor Brask still runs Cinderhold / died on the sky-dock (arpg_realm_towns.js)
//   ghast_dead / ghast_alive  someone on the server has / nobody has killed the Ur-Ghast yet (Duskmere Court,
//               arpg_duskmere_story.js). A node with `alt: [check, node]` says that node instead when the check passes.
//   purse_offer out of the Ancient City with Ilse, and Ma Sorrel hasn't handed over her winnings yet (side quest)
//   has_purse   carries Ilse's bet slips from Ma Sorrel, not delivered yet
//   has_rivets  carries Hesper's message for Talsin ("your rivets are still too proud"), not delivered yet
const arpgStoryCheck = (player, check) => {
  if (!check) return true
  if (check === 'has_roster') return player.tags.contains('arpg_roster') && !arpgAdvDone(player, 'arpg:story/names')
  if (check === 'has_tags') return arpgCrewTagsHeld(player).length >= ARPG_HOLLOW_CREW.length
  if (check === 'has_murals') return player.tags.contains('arpg_murals')
  if (check === 'has_knife') return arpgStoryItemSlot(player, 'corin_knife') >= 0
  if (check === 'told_wren') return arpgAdvDone(player, 'arpg:story/talk_wren_ch4_ilse')
  if (check === 'escape_ready') return arpgEscapeReady(player)
  if (check === 'has_wool') return !arpgAdvDone(player, 'arpg:story/wool') && arpgStoryWoolCount(player) >= ARPG_STORY_WOOL
  if (check === 'siege_ready') return arpgSiegeReady(player)
  if (check === 'siege_retry') return arpgSiegeRetry(player)
  if (check === 'siege_drill') return arpgSiegeDrill(player)
  if (check === 'siege_past') return arpgSiegeFlag(player.server, 'done')
  if (check === 'can_choose') return arpgEndCanChoose(player)
  if (check === 'maps_open') return arpgMpLocked(player, 1) == null
  if (check === 'dock_done') return arpgAdvDone(player, 'arpg:story/dock') && !arpgAdvDone(player, 'arpg:story/ledger')
  if (check === 'brask_here') return !arpgRtBraskGone(player.server)
  if (check === 'brask_gone') return arpgRtBraskGone(player.server)
  if (check === 'ghast_dead') return arpgDuskmereGhastGone(player.server)
  if (check === 'ghast_alive') return !arpgDuskmereGhastGone(player.server)
  if (check === 'purse_offer') return arpgAdvDone(player, 'arpg:story/escape') && !arpgAdvDone(player, 'arpg:story/purse') && arpgStoryItemSlot(player, 'bet_slips') < 0
  if (check === 'has_purse') return !arpgAdvDone(player, 'arpg:story/purse') && arpgStoryItemSlot(player, 'bet_slips') >= 0
  if (check === 'has_rivets') return player.tags.contains('arpg_hesper_msg') && !arpgAdvDone(player, 'arpg:story/rivets')
  return false
}

// What a node does once its text is shown.
const arpgTalkAction = (player, action) => {
  const server = player.server
  const grant = (id) => arpgRun(server, `advancement grant ${player.username} only arpg:story/${id}`)
  if (action === 'surge_ready') {
    player.tags.add('arpg_surge_ready')
    player.tell(Text.yellow('Quest: go to the south gate of Lanternfall and stand in the arch.'))
  } else if (action === 'roster') {
    if (!player.tags.contains('arpg_roster')) {
      arpgGiveLore(player, 'roster')
      player.tags.add('arpg_roster')
    }
    grant('roster')
    player.tell(Text.yellow('Quest: take the roster to Brother Fen in Lanternfall.'))
  } else if (action === 'names') {
    grant('names')
    arpgRun(server, `effect give ${player.username} minecraft:regeneration 600 0 true`)
    player.tell(Text.aqua('The Choir sings six names, and two more. You feel lighter. (Regeneration, 10 minutes)'))
  } else if (action === 'crew_home') {
    arpgCrewTagsTake(player)
    grant('crew_home')
    player.tell(Text.yellow('Quest: Bring Them Home is done. Talsin will make something of the tags.'))
  } else if (action === 'murals') {
    if (!player.tags.contains('arpg_murals')) {
      arpgGiveLore(player, 'quiet_murals')
      player.tags.add('arpg_murals')
    }
    grant('murals')
  } else if (action === 'escape') {
    arpgEscapeStart(player, false)
  } else if (action === 'waited') {
    grant('waited')
  } else if (action === 'knife') {
    // Again if it was lost, until Talsin has it
    if (!arpgAdvDone(player, 'arpg:story/knife') && arpgStoryItemSlot(player, 'corin_knife') < 0) {
      arpgGive(player, arpgStoryItemSpec('corin_knife'))
      player.tell(Text.yellow('Quest: take Corin\'s knife to Talsin at the forge.'))
    }
  } else if (action === 'knife_home') {
    if (arpgStoryItemTake(player, 'corin_knife')) grant('knife')
  } else if (action === 'harbinger_spec') {
    if (!player.tags.contains('arpg_harbinger_spec')) {
      arpgGiveLore(player, 'harbinger_spec')
      player.tags.add('arpg_harbinger_spec')
    }
    grant('harbinger_spec')
  } else if (action === 'lifeboat') {
    if (!player.tags.contains('arpg_lifeboat')) {
      arpgGiveLore(player, 'lifeboat_log')
      player.tags.add('arpg_lifeboat')
      player.tell(Text.gray('Under a loose board of the lifeboat\'s deck, something wrapped in oilcloth.').italic())
    }
  } else if (action === 'dock_ready') {
    if (!arpgAdvDone(player, 'arpg:story/dock')) {
      player.tags.add('arpg_dock_ready')
      player.tell(Text.yellow('Quest: stand on the shore end of the pier and hold the sky-dock.'))
    }
  } else if (action === 'ledger_pass') {
    if (!player.tags.contains('arpg_ledger_pass')) player.tell(Text.yellow('Quest: walk through the Ledger Gate on the south lane, east of Gate Square, to Cinderhold.'))
    arpgLgGivePass(player)
  } else if (action === 'ledger_price') {
    grant('ledger')
  } else if (action === 'harrow_truth') {
    grant('harrow_truth')
  } else if (action === 'ilse_note') {
    if (!player.tags.contains('arpg_ilse_note')) {
      arpgGiveLore(player, 'ilse_note')
      player.tags.add('arpg_ilse_note')
    }
    grant('ilse_note')
  } else if (action === 'fen_rings') {
    grant('fen_rang')
    arpgSiegeRing(server)
  } else if (action === 'fen_rang') {
    grant('fen_rang')
  } else if (action === 'siege_start') {
    arpgSiegeStart(server, false)
  } else if (action === 'siege_drill') {
    arpgSiegeStart(server, true)
  } else if (action === 'ilse_told') {
    grant('ilse_told')
  } else if (action === 'wool') {
    if (arpgStoryWoolTake(player, ARPG_STORY_WOOL)) grant('wool')
  } else if (action === 'old_choir' || action === 'last_ringer') {
    if (!player.tags.contains('arpg_' + action)) {
      arpgGiveLore(player, action)
      player.tags.add('arpg_' + action)
    }
  } else if (action === 'end_silence') {
    arpgEndChoose(player, 'silence', false)
  } else if (action === 'end_toll') {
    arpgEndChoose(player, 'toll', false)
  } else if (action === 'buy_map') {
    arpgMpShopBuy(player)
  } else if (action === 'purse') {
    // Cinderhold side quest "Six in a Row": Ma Sorrel's slips for Ilse, again if lost, until delivered
    if (!arpgAdvDone(player, 'arpg:story/purse') && arpgStoryItemSlot(player, 'bet_slips') < 0) {
      arpgGive(player, arpgStoryItemSpec('bet_slips'))
      player.tell(Text.yellow('Quest: take the bet slips to Ilse in the Wake Yard.'))
    }
  } else if (action === 'purse_home') {
    if (arpgStoryItemTake(player, 'bet_slips')) grant('purse')
  } else if (action === 'rivets_msg') {
    if (!arpgAdvDone(player, 'arpg:story/rivets')) {
      player.tags.add('arpg_hesper_msg')
      player.tell(Text.yellow('Quest: take Hesper\'s message to Talsin at the forge in Lanternfall.'))
    }
  } else if (action === 'rivets') {
    grant('rivets')
  } else if (action === 'companion') {
    player.tags.add('arpg_companion')
    arpgCoSummon(player, false)
  } else if (action === 'hallowmere') {
    if (!player.tags.contains('arpg_hallowmere')) {
      arpgGiveLore(player, 'hallowmere')
      player.tags.add('arpg_hallowmere')
    }
  }
}

// Wool for Last Light's bell (chapter 6): any colour of wool block.
const ARPG_STORY_WOOL = 32
const arpgStoryIsWool = (st) => !st.isEmpty() && /^minecraft:[a-z_]+_wool$/.test(String(st.id))
const arpgStoryWoolCount = (player) => {
  const inv = player.inventory
  var n = 0
  for (var i = 0; i < inv.getContainerSize(); i++) { var st = inv.getItem(i); if (arpgStoryIsWool(st)) n += st.count }
  return n
}
const arpgStoryWoolTake = (player, want) => {
  if (arpgStoryWoolCount(player) < want) return false
  const inv = player.inventory
  for (var i = 0; i < inv.getContainerSize() && want > 0; i++) {
    var st = inv.getItem(i)
    if (!arpgStoryIsWool(st)) continue
    var k = Math.min(want, st.count)
    st.shrink(k)
    want -= k
  }
  player.inventoryMenu.broadcastChanges()
  return true
}

const arpgNode = (npc, id) => {
  let node = npc.nodes ? npc.nodes[id] : null
  let guard = 0
  while (node && node.same && guard++ < 4) node = npc.nodes[node.same]
  return node
}

const arpgTalk = (player, key, nodeId) => {
  const npc = ARPG_NPCS[key]
  if (!npc) return 0
  const server = player.server
  const stage = arpgStoryStage(player)
  const header = Text.of(npc.name).bold()[npc.color]()
  player.tell(Text.of(' '))
  if (npc.random) {
    player.tell(Text.of('').append(header).append(Text.gray(': ')).append(Text.white(npc.random[Math.floor(Math.random() * npc.random.length)])))
    return 1
  }
  const id = nodeId || stage
  var node = arpgNode(npc, id)
  if (node && node.alt && arpgStoryCheck(player, node.alt[0])) node = arpgNode(npc, node.alt[1])
  if (!node) return 0
  if (node.need && !arpgStoryCheck(player, node.need)) {
    player.tell(Text.gray(`${npc.name} waits. You don't have what this needs yet.`))
    return 0
  }
  player.tell(npc.title ? Text.of('').append(header).append(Text.gray(`, ${npc.title}`)) : header)
  node.text.forEach(line => {
    if (line.startsWith('*')) player.tell(Text.gray(line.substring(1)).italic())
    else if (npc.whisper) player.tell(Text.gray(`"${line}"`))
    else player.tell(Text.white(`"${line}"`))
  })
  // A greeting also shows the NPC's `extra` replies (side quests that run across every stage) and, for merchants,
  // a Trade line (arpg_shops.js).
  ;(node.opts || []).concat(id === stage ? (npc.extra || []) : []).forEach(o => {
    if (!arpgStoryCheck(player, o[2])) return
    player.tell(Text.of(`  > ${o[0]}`)[npc.color]()
      .clickRunCommand(`/arpg talk ${key} ${o[1]}`)
      .hover(Text.gray('Click to ask')))
  })
  if (id === stage) arpgShopTalkLine(player, key)
  // Talking at a stage also counts for every earlier stage, so a quest that wanted an earlier talk
  // can't get stuck when the player moved on first. The two endings don't count for each other.
  if (!nodeId) ARPG_STORY_STAGES.slice(0, ARPG_STORY_STAGES.indexOf(stage) + 1)
    .filter(st => !(stage === 'end_toll' && st === 'end_silence'))
    .forEach(st => arpgRun(server, `advancement grant ${player.username} only arpg:story/talk_${key}_${st}`))
  if (node.action) arpgTalkAction(player, node.action)
  return 1
}

// (Not with an `execute if entity` command: runCommandSilent doesn't return the match count.)
const arpgNearNpc = (player, key) => {
  var found = false
  player.level.getEntitiesWithin(player.getBoundingBox().inflate(ARPG_TALK_RANGE)).forEach(e => {
    if (e.tags.contains('arpg_npc_' + key)) found = true
  })
  return found
}

ItemEvents.entityInteracted(event => {
  if (String(event.hand) !== 'MAIN_HAND') return
  const target = event.target
  if (!target || !target.tags.contains('arpg_npc')) return
  const player = event.player
  const pd = player.persistentData
  const last = pd.getInt('arpg_talk_tick')
  if (player.tickCount >= last && player.tickCount - last < 10) { event.cancel(); return }
  pd.putInt('arpg_talk_tick', player.tickCount)
  let key = null
  target.tags.forEach(t => { const s = String(t); if (s.startsWith('arpg_npc_')) key = s.substring(9) })
  if (key && ARPG_NPCS[key]) {
    arpgTalk(player, key, null)
    event.cancel()
  }
})

// ---------------------------------------------------------------- chapter 1: the gate at night
// Sabeline's "I'm ready" tags the player; standing in the south gate starts three waves from the fields.
const ARPG_SURGE = {
  START_RANGE: 6,
  LEASH: 64,       // leaving this far from the gate cancels the defense
  WAVES: [
    [['minecraft:zombie', 4]],
    [['minecraft:skeleton', 3], ['minecraft:zombie', 2]],
    [['minecraft:spider', 2], ['minecraft:zombie', 2], ['minecraft:husk', 1, 'Stormwrack', 60]]
  ]
}

const arpgSurgeTag = (player) => `arpg_surge_${player.username}`.toLowerCase()

const arpgSurgeSpawn = (player, wave) => {
  const server = player.server
  const level = server.overworld()
  const g = arpgTownSpot(server, 'guard_w')
  const cx = g.x + 5, cz = g.z + 18   // the fields south of the gate, outside the wall
  const tag = arpgSurgeTag(player)
  ARPG_SURGE.WAVES[wave].forEach(spec => {
    for (let i = 0; i < spec[1]; i++) {
      var x = cx + Math.floor(Math.random() * 13) - 6
      var z = cz + Math.floor(Math.random() * 6)
      var y = level.getHeight(ArpgTownHm.MOTION_BLOCKING_NO_LEAVES, x, z)
      var nbt = `Tags:["arpg_surge","${tag}"],PersistenceRequired:1b,ArmorItems:[{},{},{},{id:"minecraft:leather_helmet",count:1}]`
      if (spec[2]) nbt += `,CustomName:'"${spec[2]}"',CustomNameVisible:1b,Health:${spec[3]}f,attributes:[{id:"minecraft:generic.max_health",base:${spec[3]}}]`
      arpgRun(server, `execute in minecraft:overworld run summon ${spec[0]} ${x} ${y} ${z} {${nbt}}`)
    }
  })
  arpgRun(server, `execute in minecraft:overworld run effect give @e[tag=${tag}] minecraft:glowing 600 0 true`)
  player.tell(Text.red(wave === 0 ? 'Shapes in the fields. They\'re coming for the gate!' :
    wave === ARPG_SURGE.WAVES.length - 1 ? 'Something bigger walks behind them: a Stormwrack.' : 'More of them!'))
}

const arpgSurgeEnd = (player, won) => {
  const pd = player.persistentData
  arpgRun(player.server, `kill @e[tag=${arpgSurgeTag(player)}]`)
  pd.remove('arpg_surge_wave')
  if (won) {
    player.tags.remove('arpg_surge_ready')
    arpgRun(player.server, `advancement grant ${player.username} only arpg:story/surge`)
    player.tell(Text.gold('The fields go quiet. Up on Bell Hill, Harrow rings once: the all-clear.'))
  } else {
    player.tell(Text.gray('The defense is over. Talk to Sabeline when you want to try again.'))
  }
}

PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 20 !== 0) return
  const pd = player.persistentData
  const active = pd.contains('arpg_surge_wave')
  if (!active && !player.tags.contains('arpg_surge_ready')) return
  const server = player.server
  const g = arpgTownSpot(server, 'guard_w')
  if (!g || String(player.level.dimension) !== 'minecraft:overworld') return
  const gx = g.x + 5, gz = g.z + 6   // middle of the gate arch (guard_w stands 5 west of the road's centre, inside the gate)
  const dist = Math.hypot(player.x - gx, player.z - gz)
  if (!active) {
    if (dist <= ARPG_SURGE.START_RANGE) {
      pd.putInt('arpg_surge_wave', 0)
      arpgSurgeSpawn(player, 0)
    }
    return
  }
  if (!player.isAlive() || dist > ARPG_SURGE.LEASH) { arpgSurgeEnd(player, false); return }
  const tag = arpgSurgeTag(player)
  let left = 0
  player.level.getEntitiesWithin(player.getBoundingBox().inflate(ARPG_SURGE.LEASH + 16)).forEach(e => {
    if (e.isAlive() && e.tags.contains(tag)) left++
  })
  if (left > 0) return
  const next = pd.getInt('arpg_surge_wave') + 1
  if (next >= ARPG_SURGE.WAVES.length) { arpgSurgeEnd(player, true); return }
  pd.putInt('arpg_surge_wave', next)
  arpgSurgeSpawn(player, next)
})

PlayerEvents.loggedOut(event => {
  if (event.player.persistentData.contains('arpg_surge_wave')) arpgSurgeEnd(event.player, false)
})

// The kill in arpgSurgeEnd only reaches loaded chunks, and the mobs are persistent: one left in a chunk that
// unloaded (or by a crash mid-defense) is removed when it loads again, unless its player's defense is on.
EntityEvents.spawned(event => {
  const e = event.entity
  if (!e.tags.contains('arpg_surge')) return
  let mine = false
  event.server.players.forEach(p => {
    if (e.tags.contains(arpgSurgeTag(p)) && p.persistentData.contains('arpg_surge_wave')) mine = true
  })
  if (!mine) event.server.scheduleInTicks(1, () => { if (!e.isRemoved()) e.discard() })
})

// ---------------------------------------------------------------- lore books
const arpgSnbtStr = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"

const arpgLoreSpec = (id) => {
  const book = ARPG_LORE[id]
  if (!book) return null
  const pages = book.pages.map(p => arpgSnbtStr(JSON.stringify(p))).join(',')
  return `minecraft:written_book[written_book_content={title:${JSON.stringify(book.title)},author:${JSON.stringify(book.author)},pages:[${pages}]}]`
}

const arpgGiveLore = (player, id) => {
  const spec = arpgLoreSpec(id)
  if (!spec) return 0
  return arpgGive(player, spec) ? 1 : 0
}

// ---------------------------------------------------------------- commands
ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('talk')
        .then(Commands.argument('npc', Arguments.STRING.create(event))
          .then(Commands.argument('node', Arguments.STRING.create(event))
            .executes(ctx => {
              const p = ctx.source.playerOrException
              const key = Arguments.STRING.getResult(ctx, 'npc')
              const node = Arguments.STRING.getResult(ctx, 'node')
              const npc = ARPG_NPCS[key]
              if (!npc || !npc.nodes || !npc.nodes[node]) return 0
              if (!arpgNearNpc(p, key)) { p.setStatusMessage(Text.gray(`You are too far away from ${npc.name}.`)); return 0 }
              return arpgTalk(p, key, node)
            }))))
      .then(Commands.literal('lore')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .then(Commands.argument('id', Arguments.STRING.create(event))
            .executes(ctx => arpgGiveLore(Arguments.PLAYER.getResult(ctx, 'target'), Arguments.STRING.getResult(ctx, 'id'))))))
      .then(Commands.literal('story')
        .requires(src => src.hasPermission(2))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .then(Commands.argument('flag', Arguments.STRING.create(event))
            .executes(ctx => {
              Arguments.PLAYER.getResult(ctx, 'target').tags.add('arpg_story_' + Arguments.STRING.getResult(ctx, 'flag'))
              return 1
            }))))
      .then(Commands.literal('town')
        .requires(src => src.hasPermission(2))
        .then(Commands.literal('info').executes(ctx => arpgTownInfo(ctx.source)))
        .then(Commands.literal('tp').executes(ctx => {
          const s = arpgTownSpot(ctx.source.server, 'spawn')
          if (!s) return 0
          arpgRun(ctx.source.server, `execute in minecraft:overworld run tp ${ctx.source.playerOrException.username} ${s.x + 0.5} ${s.y} ${s.z + 0.5}`)
          return 1
        }))
        .then(Commands.literal('npcs').executes(ctx => arpgTownSpawnNpcs(ctx.source.server)))
        .then(Commands.literal('export').executes(ctx => arpgTownExport(ctx.source)))
        .then(Commands.literal('build').executes(ctx => {
          // Place the town centred on you (only if this world has none yet)
          const server = ctx.source.server
          const p = ctx.source.playerOrException
          if (arpgTownState(server)) { p.tell('Lanternfall already exists in this world: /arpg town rebuild re-places it.'); return 0 }
          const y = server.overworld().getHeight(ArpgTownHm.MOTION_BLOCKING_NO_LEAVES, Math.floor(p.x), Math.floor(p.z)) - 1
          const ok = arpgTownBuild(server, { x: Math.floor(p.x) - ARPG_TOWN.size / 2, z: Math.floor(p.z) - ARPG_TOWN.size / 2, y: y, score: 0 })
          arpgTownSpawnNpcs(server)
          return ok ? 1 : 0
        }))
        .then(Commands.literal('rebuild').executes(ctx => {
          const server = ctx.source.server
          const t = arpgTownState(server)
          if (!t) return 0
          ARPG_TOWN.tiles.forEach(tile => arpgRun(server, `execute in minecraft:overworld run place template ${tile.id} ${t.x + tile.dx} ${t.y} ${t.z + tile.dz}`))
          return arpgTownCheck(server) ? 1 : 0
        })))
  )
})

// Called from arpgStData (arpg_selftest.js): every NPC answers at every stage and every reply leads somewhere.
const arpgStorySelftest = (st, check) => {
  Object.keys(ARPG_NPCS).forEach(key => {
    const npc = ARPG_NPCS[key]
    if (!npc.nodes) return
    ARPG_STORY_STAGES.forEach(stage => check('dialogue', `${key}.${stage}`, arpgNode(npc, stage) != null))
    Object.keys(npc.nodes).forEach(id => {
      const n = arpgNode(npc, id)
      ;((n && n.opts) || []).forEach(o => check('dialogue', `${key}.${id} -> ${o[1]}`, npc.nodes[o[1]] != null))
      ;((n && n.opts) || []).forEach(o => { if (o[2]) check('dialogue', `${key}.${id} check ${o[2]}`, ARPG_STORY_CHECKS.indexOf(o[2]) >= 0) })
      if (n && n.alt) check('dialogue', `${key}.${id} alt ${n.alt[0]} -> ${n.alt[1]}`, ARPG_STORY_CHECKS.indexOf(n.alt[0]) >= 0 && npc.nodes[n.alt[1]] != null)
      if (n && n.need) check('dialogue', `${key}.${id} need ${n.need}`, ARPG_STORY_CHECKS.indexOf(n.need) >= 0)
      if (n && n.action) check('dialogue', `${key}.${id} action ${n.action}`, ARPG_STORY_ACTIONS.indexOf(n.action) >= 0)
    })
    ;(npc.extra || []).forEach(o => {
      check('dialogue', `${key} extra -> ${o[1]}`, npc.nodes[o[1]] != null)
      check('dialogue', `${key} extra check ${o[2]}`, !o[2] || ARPG_STORY_CHECKS.indexOf(o[2]) >= 0)
    })
    var colorOk = false
    try { colorOk = Text.of('x')[npc.color]() != null } catch (e) { colorOk = false }
    check('npc_color', `${key} ${npc.color}`, colorOk)
    if (npc.hand) check('npc_item', `${key} ${npc.hand}`, ArpgStoryBuiltIn.ITEM.containsKey(ArpgRL.parse(npc.hand)))
  })
  Object.keys(ARPG_LORE).forEach(id => check('lore', id, ARPG_LORE[id].title.length <= 32))
}
