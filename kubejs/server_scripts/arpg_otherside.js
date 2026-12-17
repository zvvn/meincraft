// Chapter 4, The Otherside (docs/STORY.md): Ilse Marrow, alive, hiding in an Ancient City.
//
//   - The quiet woman: a player past the Ur-Ghast (mid gate) who walks into an Ancient City finds Ilse there
//     (NPC 'ilse_city'). She whispers, shows the murals, and asks to be got out.
//   - The escape: "Now." starts it. The city's Warden rises nearby, already uneasy (anger below attack level:
//     noise tips it over). Ilse follows the player who started it. Everyone who gets ESCAPE.DIST blocks
//     from where it started, alive, is out. Killing the Warden counts too. Dying, logging out or running
//     out of time ends it for that player; Ilse is back in the city a minute later to try again.
//   - Ilse in Lanternfall: after the first escape in a world, Ilse (NPC 'ilse') stands in the Wake Yard.
//   - The mute archivist's listening post in the Otherside is an outpost (arpg_outposts.js).
//
// /arpg ilse city       op: summon city Ilse next to you (testing; any dimension)
// /arpg ilse town       op: (re)place Ilse in the Wake Yard
// /arpg ilse escape     op: start the escape where you stand (testing)

const ArpgOsUUID = Java.loadClass('net.minecraft.core.UUIDUtil')

const ARPG_ESCAPE = {
  STRUCTURE: 'minecraft:ancient_city',
  DIST: 72,                    // blocks (horizontal) from the start that count as "out"
  JOIN: 16,                    // players this close to Ilse when it starts join the escape
  TIMEOUT: 20 * 60 * 5,        // ticks
  RETRY: 20 * 60,              // ticks before Ilse is back in the city after a failed escape
  WARDEN_MIN: 14, WARDEN_MAX: 22,
  ANGER: 55,                   // Warden anger toward each runner at the start: 40-79 is "agitated", 80 attacks
  ILSE_RANGE: 3,               // how close Ilse keeps to her lead
  ILSE_CATCH_UP: 20            // further than this, or stuck, she slips up behind them
}
// Ilse's spot in the Wake Yard, in town-local coordinates (like ARPG_TOWN.spots; kept here so a town
// re-export from tools/gen_town.py doesn't drop it). Open floor east of Sabeline.
const ARPG_ILSE_TOWN_SPOT = { x: 76, y: 5, z: 15, face: 'west' }

const ARPG_ESCAPES = {}
const arpgDist3 = (dx, dy, dz) => Math.sqrt(dx * dx + dy * dy + dz * dz)
var arpgEscapeSeq = 0

const arpgOsStructure = (server) => {
  const reg = server.registryAccess().registryOrThrow(ArpgCmpRegistries.STRUCTURE)
  const rl = ArpgRL.parse(ARPG_ESCAPE.STRUCTURE)
  if (!reg.containsKey(rl)) return null
  return reg.getHolderOrThrow(ArpgCmpResourceKey.create(ArpgCmpRegistries.STRUCTURE, rl)).value()
}

const arpgInAncientCity = (player) => {
  if (arpgDim(player) !== 'minecraft:overworld' || player.y > 0) return false
  const st = arpgOsStructure(player.server)
  if (!st) return false
  const start = player.level.structureManager().getStructureAt(player.blockPosition(), st)
  return !!(start && start.isValid())
}

const arpgEscapeDone = (player) => arpgAdvDone(player, 'arpg:story/escape')
const arpgEscapeOf = (player) => {
  var found = null
  Object.keys(ARPG_ESCAPES).forEach(id => { if (ARPG_ESCAPES[id].runners.indexOf(player.username) >= 0) found = id })
  return found
}

// ---------------------------------------------------------------- Ilse's bodies
const arpgIlseSummon = (server, dim, key, x, y, z, face, extraTags) => {
  const ent = ArpgStoryBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(ARPG_NPC_ENTITY)) ? ARPG_NPC_ENTITY : ARPG_NPC_FALLBACK
  var nbt = arpgNpcSummonNbt(key, ARPG_NPCS[key], face)
  if (extraTags && extraTags.length) nbt = nbt.replace('Tags:["arpg_npc",', 'Tags:["arpg_npc",' + extraTags.map(t => `"${t}"`).join(',') + ',')
  if (ent === ARPG_NPC_FALLBACK) nbt += ',NoAI:1b,VillagerData:{profession:"minecraft:none",level:1,type:"minecraft:plains"}'
  arpgRun(server, `execute in ${dim} run summon ${ent} ${x} ${y} ${z} {${nbt}}`)
}

const arpgIlseCityNear = (player, r) => {
  var found = null
  player.level.getEntitiesWithin(player.getBoundingBox().inflate(r)).forEach(e => { if (e.tags.contains('arpg_npc_ilse_city')) found = e })
  return found
}

const arpgIlseCitySpawn = (player) => {
  const s = arpgHollowSpot(player.level, player.x, player.y, player.z, 5, 9)
  arpgIlseSummon(player.server, 'minecraft:overworld', 'ilse_city', s.x, s.y, s.z, 'south', [])
  player.tell(Text.gray('Somewhere close, in the dark, someone is breathing very quietly. Then a hand, beckoning.').italic())
}

const arpgIlseTownSpawn = (server) => {
  const t = arpgTownState(server)
  if (!t) return false
  const s = ARPG_ILSE_TOWN_SPOT
  const x = t.x + s.x, y = t.y + s.y, z = t.z + s.z
  server.overworld().getChunk(x >> 4, z >> 4)
  arpgRun(server, `execute in minecraft:overworld run kill @e[tag=arpg_npc_ilse,x=${x},y=${y},z=${z},distance=..6]`)
  arpgIlseSummon(server, 'minecraft:overworld', 'ilse', x + 0.5, y, z + 0.5, s.face, [])
  server.persistentData.putBoolean('arpg_ilse_town', true)
  return true
}

// ---------------------------------------------------------------- the escape
const arpgWardenAnger = (players) => players.map(p => {
  const a = ArpgOsUUID.uuidToIntArray(p.uuid)
  return `{uuid:[I;${a[0]},${a[1]},${a[2]},${a[3]}],anger:${ARPG_ESCAPE.ANGER}}`
}).join(',')

// Can this player start an escape here? (Ilse's "Now." reply needs it.)
const arpgEscapeReady = (player) => !arpgEscapeDone(player) && !arpgEscapeOf(player) && arpgIlseCityNear(player, ARPG_TALK_RANGE) != null

const arpgEscapeStart = (player, force) => {
  const server = player.server
  if (!force && !arpgEscapeReady(player)) return false
  const ilse = arpgIlseCityNear(player, ARPG_TALK_RANGE)
  const ox = ilse ? ilse.x : player.x, oy = ilse ? ilse.y : player.y, oz = ilse ? ilse.z : player.z
  const id = String(++arpgEscapeSeq)
  const tag = 'arpg_escape_' + id
  const runners = []
  server.players.forEach(p => {
    if (arpgDim(p) !== arpgDim(player) || !p.isAlive() || arpgEscapeOf(p)) return
    if (p.username !== player.username && (arpgEscapeDone(p) || !p.tags.contains('arpg_gate_mid'))) return
    if (arpgDist3(p.x - ox, p.y - oy, p.z - oz) <= ARPG_ESCAPE.JOIN) runners.push(p)
  })
  if (!runners.length) runners.push(player)
  ARPG_ESCAPES[id] = { id: id, tag: tag, x: ox, y: oy, z: oz, lead: player.username, runners: runners.map(p => p.username),
    level: player.level, start: arpgNow(server), killed: false }
  if (ilse) { ilse.addTag(tag); ilse.addTag('arpg_escape_ilse') }
  // The Warden comes up out of the sculk somewhere behind you
  const w = arpgHollowSpot(player.level, ox, oy, oz, ARPG_ESCAPE.WARDEN_MIN, ARPG_ESCAPE.WARDEN_MAX)
  arpgRun(server, `execute in ${arpgDim(player)} run summon minecraft:warden ${w.x} ${w.y} ${w.z} ` +
    `{Tags:["arpg_escape","${tag}","arpg_escape_warden"],anger:{suspects:[${arpgWardenAnger(runners)}]}}`)
  arpgRun(server, `execute in ${arpgDim(player)} positioned ${w.x} ${w.y} ${w.z} run playsound minecraft:entity.warden.emerge hostile @a ~ ~ ~ 2 1`)
  runners.forEach(p => {
    arpgRun(server, `effect give ${p.username} minecraft:darkness 20 0 true`)
    p.tell(Text.red('The floor shudders. Something enormous is climbing up out of the sculk.'))
    p.tell(Text.gray(`Get out: ${ARPG_ESCAPE.DIST} blocks from here, alive. Crouch. Don't run unless you have to.`).italic())
  })
  return true
}

const arpgEscapeRunners = (server, run) => {
  const out = []
  run.runners.forEach(n => { const p = server.getPlayer(n); if (p) out.push(p) })
  return out
}

const arpgEscapeWarden = (run) => {
  var found = null
  run.level.getEntitiesWithin(new ArpgTownAABB(run.x - 160, run.y - 64, run.z - 160, run.x + 160, run.y + 64, run.z + 160)).forEach(e => {
    if (e.tags.contains(run.tag) && e.tags.contains('arpg_escape_warden') && e.isAlive()) found = e
  })
  return found
}

const arpgEscapeIlse = (run) => {
  var found = null
  run.level.getEntitiesWithin(new ArpgTownAABB(run.x - 160, run.y - 64, run.z - 160, run.x + 160, run.y + 64, run.z + 160)).forEach(e => {
    if (e.tags.contains(run.tag) && e.tags.contains('arpg_npc_ilse_city')) found = e
  })
  return found
}

const arpgEscapeWin = (player, how) => {
  const server = player.server
  arpgRun(server, `advancement grant ${player.username} only arpg:story/escape`)
  arpgRun(server, `effect clear ${player.username} minecraft:darkness`)
  player.tell(Text.gold(how === 'warden'
    ? 'The Warden goes down like a building. Ilse stares at it, then at you, as if you have done something unforgivable in a church.'
    : 'The heartbeat fades behind you. Ilse sags against the rock, shaking with laughter she won\'t let make a sound.'))
  player.tell(Text.gray('"Lanternfall," she mouths. "I\'ll find you there. I want a word with your bellwright."').italic())
  // (Not while she is out in the Storm in chapter 6: she comes back after the siege, arpg_siege.js)
  if (!server.persistentData.getBoolean('arpg_ilse_town')) {
    if (server.persistentData.getBoolean('arpg_siege_ilse_gone')) server.persistentData.putBoolean('arpg_ilse_town', true)
    else arpgIlseTownSpawn(server)
  }
}

const arpgEscapeEnd = (server, id) => {
  const run = ARPG_ESCAPES[id]
  if (!run) return
  delete ARPG_ESCAPES[id]
  const w = arpgEscapeWarden(run)
  if (w) {
    arpgRun(server, `execute in ${String(run.level.dimension)} positioned ${w.x} ${w.y} ${w.z} run playsound minecraft:entity.warden.dig hostile @a ~ ~ ~ 2 1`)
    w.discard()
  }
  const ilse = arpgEscapeIlse(run)
  if (ilse) { arpgNpcStop(ilse); ilse.discard() }
}

const arpgEscapeFail = (player, why) => {
  player.persistentData.putLong('arpg_escape_retry', arpgNow(player.server) + ARPG_ESCAPE.RETRY)
  player.tell(Text.gray(why).italic())
}

const arpgEscapeTick = (server) => {
  Object.keys(ARPG_ESCAPES).forEach(id => {
    const run = ARPG_ESCAPES[id]
    const now = arpgNow(server)
    const warden = arpgEscapeWarden(run)
    const timedOut = now - run.start > ARPG_ESCAPE.TIMEOUT
    run.runners.slice().forEach(n => {
      const p = server.getPlayer(n)
      const drop = () => { run.runners.splice(run.runners.indexOf(n), 1) }
      if (!p) { drop(); return }
      if (!p.isAlive()) { drop(); arpgEscapeFail(p, 'The bell drags you home. Ilse is still down there, waiting very quietly for someone to try again.'); return }
      if (String(p.level.dimension) !== String(run.level.dimension)) { drop(); arpgEscapeFail(p, 'You left the city behind, and Ilse with it.'); return }
      if (warden == null && now - run.start > 40) { drop(); arpgEscapeWin(p, run.killed ? 'warden' : 'out'); return }
      if (Math.hypot(p.x - run.x, p.z - run.z) >= ARPG_ESCAPE.DIST) { drop(); arpgEscapeWin(p, 'out'); return }
      if (timedOut) { drop(); arpgEscapeFail(p, 'The city closes back over its silence. Ilse is gone into it again. She\'ll be back where you found her.') }
    })
    if (!run.runners.length) { arpgEscapeEnd(server, id); return }
    // Ilse keeps close to her lead, or the nearest runner left
    const ilse = arpgEscapeIlse(run)
    if (!ilse) return
    var lead = server.getPlayer(run.lead)
    if (!lead || run.runners.indexOf(run.lead) < 0) lead = server.getPlayer(run.runners[0])
    if (!lead) return
    const d = arpgDist3(ilse.x - lead.x, ilse.y - lead.y, ilse.z - lead.z)
    const st = arpgNpcStatus(ilse)
    if (d > ARPG_ESCAPE.ILSE_CATCH_UP || st === 'stuck' || st === 'unreachable') {
      var s = arpgHollowSpot(lead.level, lead.x, lead.y, lead.z, 2, 4)
      arpgNpcStop(ilse)
      ilse.teleportTo(s.x, s.y, s.z)
    } else if (d > ARPG_ESCAPE.ILSE_RANGE && st !== 'moving') {
      arpgNpcChase(ilse, lead, { speed: 'run', range: ARPG_ESCAPE.ILSE_RANGE })
    }
  })
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 20 !== 5) return
  if (Object.keys(ARPG_ESCAPES).length) arpgEscapeTick(server)
  // Every 30 seconds: city Ilse with nobody left to meet her slips back into the dark
  if (server.tickCount % 600 !== 5) return
  server.overworld().getAllEntities().forEach(e => {
    if (e == null || !e.tags.contains('arpg_npc_ilse_city') || e.tags.contains('arpg_escape_ilse')) return
    var wanted = false
    server.players.forEach(p => { if (arpgDim(p) === 'minecraft:overworld' && arpgDist3(p.x - e.x, p.y - e.y, p.z - e.z) < 64 && !arpgEscapeDone(p)) wanted = true })
    if (!wanted) e.discard()
  })
})

// City Ilse turns up for a player who is past the Ur-Ghast and inside an Ancient City.
PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 100 !== 61 || p.y > 0 || arpgDim(p) !== 'minecraft:overworld') return
  if (!p.tags.contains('arpg_gate_mid') || p.isSpectator() || arpgEscapeDone(p) || arpgEscapeOf(p)) return
  if (arpgNow(p.server) < p.persistentData.getLong('arpg_escape_retry')) return
  if (!arpgInAncientCity(p) || arpgIlseCityNear(p, 48)) return
  arpgIlseCitySpawn(p)
})

// Town Ilse: put her back if a world that should have her doesn't (killed by a command, a town rebuild)
PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 1200 !== 77 || arpgDim(p) !== 'minecraft:overworld') return
  const server = p.server
  if (!server.persistentData.getBoolean('arpg_ilse_town') || server.persistentData.getBoolean('arpg_siege_ilse_gone')) return
  const t = arpgTownState(server)
  if (!t) return
  const s = ARPG_ILSE_TOWN_SPOT
  if (Math.hypot(p.x - (t.x + s.x), p.z - (t.z + s.z)) > 48) return
  var seen = false
  p.level.getEntitiesWithin(p.getBoundingBox().inflate(64)).forEach(e => { if (e.tags.contains('arpg_npc_ilse')) seen = true })
  if (!seen) arpgIlseTownSpawn(server)
})

// The escape's Warden died (rather than sinking back into the sculk at the end)
EntityEvents.death(event => {
  const e = event.entity
  if (!e || !e.tags.contains('arpg_escape_warden')) return
  Object.keys(ARPG_ESCAPES).forEach(id => { if (e.tags.contains(ARPG_ESCAPES[id].tag)) ARPG_ESCAPES[id].killed = true })
})

PlayerEvents.loggedOut(event => {
  const id = arpgEscapeOf(event.player)
  if (!id) return
  const run = ARPG_ESCAPES[id]
  run.runners.splice(run.runners.indexOf(event.player.username), 1)
  if (!run.runners.length) arpgEscapeEnd(event.server, id)
})

// ---------------------------------------------------------------- story items
// Quest items carried between NPCs: custom_data {arpg_story_item:"<id>"}.
const ARPG_STORY_ITEMS = {
  corin_knife: { item: 'minecraft:iron_sword', name: 'Corin\'s Knife', lore: 'A cook\'s knife. Kept sharp.', hint: 'For Talsin, at the forge in Lanternfall.' },
  // Cinderhold side quest "Six in a Row" (Ma Sorrel to Ilse)
  bet_slips: { item: 'minecraft:paper', name: 'Marrow\'s Bet Slips', lore: 'Six fights in the Pit, six wins. Paid out in full.', hint: 'For Ilse, in the Wake Yard in Lanternfall.' }
}

const arpgStoryItemSpec = (id) => {
  const d = ARPG_STORY_ITEMS[id]
  const q = (s) => s.replace(/'/g, "\\'")
  const name = `'{"text":"${q(d.name)}","color":"gold","italic":false}'`
  const lore = `['{"text":"${q(d.lore)}","color":"dark_gray","italic":true}','{"text":"${q(d.hint)}","color":"gray","italic":false}']`
  return `${d.item}[custom_name=${name},lore=${lore},custom_data={arpg_story_item:"${id}"},rarity="uncommon"]`
}

const arpgStoryItemSlot = (player, id) => {
  const inv = player.inventory
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (st.isEmpty() || String(st.id) !== ARPG_STORY_ITEMS[id].item) continue
    var data = st.get(ArpgDataComponents.CUSTOM_DATA)
    if (data && String(data.copyTag().getString('arpg_story_item')) === id) return i
  }
  return -1
}

const arpgStoryItemTake = (player, id) => {
  const i = arpgStoryItemSlot(player, id)
  if (i < 0) return false
  player.inventory.getItem(i).shrink(1)
  player.inventoryMenu.broadcastChanges()
  return true
}

// ---------------------------------------------------------------- commands
ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('ilse')
        .requires(src => src.hasPermission(2))
        .then(Commands.literal('city').executes(ctx => { arpgIlseCitySpawn(ctx.source.playerOrException); return 1 }))
        .then(Commands.literal('town').executes(ctx => arpgIlseTownSpawn(ctx.source.server) ? 1 : 0))
        .then(Commands.literal('escape').executes(ctx => arpgEscapeStart(ctx.source.playerOrException, true) ? 1 : 0)))
  )
})

// Self-test (data part)
const arpgOthersideSelftest = (st, check) => {
  check('otherside', `structure ${ARPG_ESCAPE.STRUCTURE}`, arpgOsStructure(st.server) != null)
  check('otherside', 'npc ilse_city', !!ARPG_NPCS.ilse_city)
  check('otherside', 'npc ilse', !!ARPG_NPCS.ilse)
  Object.keys(ARPG_STORY_ITEMS).forEach(id => check('story_item', id, ArpgStoryBuiltIn.ITEM.containsKey(ArpgRL.parse(ARPG_STORY_ITEMS[id].item))))
}
