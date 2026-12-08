// The Hollow Crew (chapter 3): six of Ilse Marrow's crew who died in the Twilight Forest and walked back out
// of the grey wearing their old faces. Story: docs/STORY.md, dialogue: arpg_story_data.js.
//
// They show up three ways:
//   - the Labyrinth: two of them stand with the Minoshroom when it appears
//   - the Dark Tower run: walking into the Dark Tower starts three waves of the crew (optional quest
//     "Up the Dark Tower"; tune or switch it off with ARPG_HOLLOW.TOWER below)
//   - after chapter 3 (Ur-Ghast dead), rarely as elites in the forest carrying a crew relic (a jewel)
// Every crew member drops their dog tag to each player who fought nearby. All six, handed to Brother Fen,
// finish "Bring Them Home".
//
// /arpg hollow spawn <id>   op: summon one crew member in front of you (testing)
// /arpg hollow tags         op: give yourself all six dog tags (testing)
// /arpg hollow tower        op: start the Dark Tower run where you stand (testing)

const ARPG_HOLLOW = {
  HP: 45,              // per crew member; elites get ELITE_HP_MULT times this
  DAMAGE: 7,           // base attack damage of the melee ones
  ELITE_HP_MULT: 2,
  TAG_RANGE: 32,       // players this close when one dies get its dog tag
  TOWER: {
    ENABLED: true,
    STRUCTURE: 'twilightforest:dark_tower',
    WAVES: [['ash', 'quell'], ['brannagh', 'maren'], ['tobiah', 'sefa']],
    LEASH: 48,         // a run ends when no participant is within this of where it started
    COOLDOWN: 20 * 60 * 10   // ticks before a failed run can start again for the same player
  },
  ELITE: { CHANCE: 0.04, EVERY: 600, MIN: 18, MAX: 30 },
  LABYRINTH_PAIR: 2
}

// id, name, call sign (Sabeline's words), mob, hand, offhand, extra NBT
const ARPG_HOLLOW_CREW = [
  { id: 'ash', name: 'Ash', sign: 'the loud one', mob: 'minecraft:zombie', hand: 'minecraft:iron_sword' },
  { id: 'brannagh', name: 'Brannagh', sign: 'two axes, never blocks', mob: 'minecraft:zombie', hand: 'minecraft:iron_axe', off: 'minecraft:iron_axe' },
  { id: 'quell', name: 'Quell', sign: 'bow, patient as winter', mob: 'minecraft:stray', hand: 'minecraft:bow' },
  { id: 'tobiah', name: 'Tobiah', sign: 'a shield wall of one', mob: 'minecraft:zombie', hand: 'minecraft:iron_sword', off: 'minecraft:shield', armor: 6 },
  { id: 'maren', name: 'Maren', sign: 'fire', mob: 'minecraft:skeleton', hand: 'minecraft:bow', flame: true },
  { id: 'sefa', name: 'Sefa', sign: 'fast and mean', mob: 'minecraft:husk', hand: 'minecraft:stone_sword', fast: true }
]
const ARPG_HOLLOW_GREY = 0x8A8F94   // the crew's dyed coats

const arpgHollowDef = (id) => ARPG_HOLLOW_CREW.filter(c => c.id === id)[0] || null

// ---------------------------------------------------------------- dog tags
const arpgCrewTagSpec = (id) => {
  const c = arpgHollowDef(id)
  if (!c) return null
  const name = `'{"text":"${c.name}\\'s Dog Tag","color":"gray","italic":false}'`
  const lore = `['{"text":"Marrow\\'s crew: ${c.sign}.","color":"dark_gray","italic":true}','{"text":"Bring all six to Brother Fen.","color":"gray","italic":false}']`
  return `minecraft:iron_nugget[custom_name=${name},lore=${lore},custom_data={arpg_crew_tag:"${id}"},max_stack_size=1,rarity="uncommon"]`
}

const arpgCrewTagOf = (stack) => {
  if (!stack || stack.isEmpty() || String(stack.id) !== 'minecraft:iron_nugget') return null
  const data = stack.get(ArpgDataComponents.CUSTOM_DATA)
  if (!data) return null
  const id = String(data.copyTag().getString('arpg_crew_tag'))
  return id && arpgHollowDef(id) ? id : null
}

// The distinct crew ids whose tags the player carries.
const arpgCrewTagsHeld = (player) => {
  const inv = player.inventory
  const seen = []
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var id = arpgCrewTagOf(inv.getItem(i))
    if (id && seen.indexOf(id) < 0) seen.push(id)
  }
  return seen
}

// Takes one tag of each crew member.
const arpgCrewTagsTake = (player) => {
  const inv = player.inventory
  const taken = []
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    var id = arpgCrewTagOf(st)
    if (id && taken.indexOf(id) < 0) { taken.push(id); st.shrink(1) }
  }
  player.inventoryMenu.broadcastChanges()
  return taken.length
}

// ---------------------------------------------------------------- spawning
const arpgHollowNbt = (c, tags, hpMult) => {
  const hp = Math.round(ARPG_HOLLOW.HP * (hpMult || 1))
  const coat = (id) => `{id:"${id}",count:1,components:{"minecraft:dyed_color":{rgb:${ARPG_HOLLOW_GREY}}}}`
  const item = (id, extra) => id ? `{id:"${id}",count:1${extra || ''}}` : '{}'
  const bowExtra = c.flame ? ',components:{"minecraft:enchantments":{levels:{"minecraft:flame":1,"minecraft:power":2}}}' : ''
  const name = JSON.stringify({ text: c.name, color: 'gray', italic: false }).replace(/'/g, "\\'")
  const attrs = [`{id:"minecraft:generic.max_health",base:${hp}d}`, `{id:"minecraft:generic.attack_damage",base:${ARPG_HOLLOW.DAMAGE}d}`,
    `{id:"minecraft:generic.follow_range",base:40d}`, `{id:"minecraft:generic.armor",base:${c.armor || 2}d}`]
  if (c.fast) attrs.push('{id:"minecraft:generic.movement_speed",base:0.33d}')
  return `Tags:[${tags.map(t => '"' + t + '"').join(',')}],CustomName:'${name}',CustomNameVisible:1b,` +
    `Health:${hp}f,attributes:[${attrs.join(',')}],` +
    `HandItems:[${item(c.hand, c.hand === 'minecraft:bow' ? bowExtra : '')},${item(c.off)}],HandDropChances:[0f,0f],` +
    `ArmorItems:[${coat('minecraft:leather_boots')},${coat('minecraft:leather_leggings')},${coat('minecraft:leather_chestplate')},${coat('minecraft:leather_helmet')}],` +
    'ArmorDropChances:[0f,0f,0f,0f],CanPickUpLoot:0b,IsBaby:0b'
}

// Summons crew member `id` at x y z in `level`. Extra tags mark where it came from.
const arpgHollowSpawn = (level, id, x, y, z, extraTags, hpMult) => {
  const c = arpgHollowDef(id)
  if (!c) return false
  const tags = ['arpg_hollow', 'arpg_hollow_' + id].concat(extraTags || [])
  const dim = String(level.dimension)
  arpgRun(level.server, `execute in ${dim} run summon ${c.mob} ${x} ${y} ${z} {${arpgHollowNbt(c, tags, hpMult)}}`)
  // The Storm's grey in their eyes: a faint glow, and smoke where they stand
  arpgRun(level.server, `execute in ${dim} run particle minecraft:ash ${x} ${y + 1} ${z} 0.4 0.8 0.4 0.02 40 force`)
  return true
}

// A standable spot near (x, y, z): solid floor, two blocks of air. Falls back to the point itself.
const arpgHollowSpot = (level, x, y, z, minR, maxR) => {
  for (var tries = 0; tries < 24; tries++) {
    var a = Math.random() * Math.PI * 2
    var r = minR + Math.random() * (maxR - minR)
    var sx = Math.floor(x + Math.cos(a) * r), sz = Math.floor(z + Math.sin(a) * r)
    for (var dy = 3; dy >= -4; dy--) {
      var sy = Math.floor(y) + dy
      if (!level.getBlock(sx, sy - 1, sz).blockState.isAir() &&
          level.getBlock(sx, sy, sz).blockState.isAir() && level.getBlock(sx, sy + 1, sz).blockState.isAir()) {
        return { x: sx + 0.5, y: sy, z: sz + 0.5 }
      }
    }
  }
  return { x: x, y: y, z: z }
}

const arpgHollowSay = (level, x, z, text) => {
  level.players.forEach(p => {
    if (Math.hypot(p.x - x, p.z - z) < 40) p.tell(Text.gray(text).italic())
  })
}

// ---------------------------------------------------------------- dog tags on death
EntityEvents.death(event => {
  const e = event.entity
  if (!e.tags.contains('arpg_hollow') || e.tags.contains('arpg_hollow_test')) return
  var id = null
  ARPG_HOLLOW_CREW.forEach(c => { if (e.tags.contains('arpg_hollow_' + c.id)) id = c.id })
  if (!id) return
  const spec = arpgCrewTagSpec(id)
  const elite = e.tags.contains('arpg_hollow_elite')
  e.level.players.forEach(p => {
    if (p.distanceToEntity(e) > ARPG_HOLLOW.TAG_RANGE) return
    if (!arpgAdvDone(p, 'arpg:story/crew_home') && arpgCrewTagsHeld(p).indexOf(id) < 0) {
      arpgGive(p, spec)
      p.tell(Text.gray(`You take ${arpgHollowDef(id).name}'s dog tag. The grey leaves their eyes at the end.`))
    }
    if (elite) arpgGive(p, arpgJewelSpec(3))
  })
})

// ---------------------------------------------------------------- the Labyrinth
EntityEvents.spawned(event => {
  const e = event.entity
  if (arpgTypeId(e) !== 'twilightforest:minoshroom') return
  if (e.persistentData.getBoolean('arpg_hollow_pair')) return
  e.persistentData.putBoolean('arpg_hollow_pair', true)
  const level = e.level
  const x = e.x, y = e.y, z = e.z
  event.server.scheduleInTicks(20, () => {
    const pool = ARPG_HOLLOW_CREW.map(c => c.id).filter(id => arpgHollowDef(id).mob !== 'minecraft:stray')
    for (var i = 0; i < ARPG_HOLLOW.LABYRINTH_PAIR && pool.length > 0; i++) {
      var id = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]
      var s = arpgHollowSpot(level, x, y, z, 2, 5)
      arpgHollowSpawn(level, id, s.x, s.y, s.z, ['arpg_hollow_maze'], 1)
    }
    arpgHollowSay(level, x, z, 'Two figures in grey coats stand beside the Minoshroom. "Ring us home," they say, in one voice that isn\'t theirs.')
  })
})

// ---------------------------------------------------------------- the Dark Tower run
// One run per tower at a time; everyone inside joins it.
const ARPG_TOWER_RUNS = {}

const arpgTowerStructure = (server) => {
  const reg = server.registryAccess().registryOrThrow(ArpgCmpRegistries.STRUCTURE)
  const rl = ArpgRL.parse(ARPG_HOLLOW.TOWER.STRUCTURE)
  if (!reg.containsKey(rl)) return null
  return reg.getHolderOrThrow(ArpgCmpResourceKey.create(ArpgCmpRegistries.STRUCTURE, rl)).value()
}

// The Dark Tower start the player stands in, as a key string, or null.
const arpgInDarkTower = (player) => {
  const st = arpgTowerStructure(player.server)
  if (!st) return null
  const start = player.level.structureManager().getStructureAt(player.blockPosition(), st)
  if (!start || !start.isValid()) return null
  const c = start.getChunkPos()
  return `${c.x},${c.z}`
}

const arpgTowerTag = (key) => 'arpg_tower_' + key.replace(/[^0-9]/g, (ch) => ch === '-' ? 'm' : '_')

const arpgTowerStart = (player, key) => {
  ARPG_TOWER_RUNS[key] = { wave: -1, x: player.x, y: player.y, z: player.z, dim: arpgDim(player), level: player.level, tag: arpgTowerTag(key), wait: 0 }
  arpgHollowSay(player.level, player.x, player.z, 'Footsteps on the stairs above. Six sets, in step. Somebody laughs, and it sounds like Ash.')
  arpgTowerNext(player.server, key)
}

const arpgTowerNext = (server, key) => {
  const run = ARPG_TOWER_RUNS[key]
  run.wave++
  const level = run.level
  if (run.wave >= ARPG_HOLLOW.TOWER.WAVES.length) { arpgTowerEnd(server, key, true); return }
  const near = arpgTowerPlayers(server, key)
  const anchor = near.length ? near[Math.floor(Math.random() * near.length)] : null
  const ax = anchor ? anchor.x : run.x, ay = anchor ? anchor.y : run.y, az = anchor ? anchor.z : run.z
  ARPG_HOLLOW.TOWER.WAVES[run.wave].forEach(id => {
    var s = arpgHollowSpot(level, ax, ay + 2, az, 4, 9)
    arpgHollowSpawn(level, id, s.x, s.y, s.z, ['arpg_tower_run', run.tag], 1 + 0.5 * Math.max(0, near.length - 1))
  })
  const names = ARPG_HOLLOW.TOWER.WAVES[run.wave].map(id => arpgHollowDef(id).name).join(' and ')
  near.forEach(p => p.tell(Text.red(`${names} come down the stairs. (${run.wave + 1}/${ARPG_HOLLOW.TOWER.WAVES.length})`)))
}

const arpgTowerPlayers = (server, key) => {
  const run = ARPG_TOWER_RUNS[key]
  const out = []
  if (!run) return out
  server.players.forEach(p => {
    if (arpgDim(p) === run.dim && p.isAlive() && Math.hypot(p.x - run.x, p.z - run.z) <= ARPG_HOLLOW.TOWER.LEASH) out.push(p)
  })
  return out
}

const arpgTowerEnd = (server, key, won) => {
  const run = ARPG_TOWER_RUNS[key]
  if (!run) return
  const near = arpgTowerPlayers(server, key)
  delete ARPG_TOWER_RUNS[key]
  if (won) {
    near.forEach(p => {
      arpgRun(server, `advancement grant ${p.username} only arpg:story/tower_run`)
      p.tell(Text.gold('The stairs go quiet. Whatever wore Marrow\'s crew has let them go. The Ur-Ghast is weeping above you.'))
    })
  } else {
    arpgRun(server, `kill @e[tag=${run.tag}]`)
    server.players.forEach(p => {
      if (arpgDim(p) !== run.dim || Math.hypot(p.x - run.x, p.z - run.z) > ARPG_HOLLOW.TOWER.LEASH * 2) return
      p.persistentData.putLong('arpg_tower_retry', p.level.gameTime + ARPG_HOLLOW.TOWER.COOLDOWN)
      p.tell(Text.gray('The crew melts back into the grey. They\'ll be waiting when you come back.'))
    })
  }
}

const arpgTowerLeft = (server, key) => {
  const run = ARPG_TOWER_RUNS[key]
  const seen = {}
  var left = 0
  arpgTowerPlayers(server, key).forEach(p => {
    p.level.getEntitiesWithin(p.getBoundingBox().inflate(ARPG_HOLLOW.TOWER.LEASH)).forEach(e => {
      if (e.isAlive() && e.tags.contains(run.tag) && !seen[String(e.uuid)]) { seen[String(e.uuid)] = true; left++ }
    })
  })
  return left
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 20 !== 0) return
  Object.keys(ARPG_TOWER_RUNS).forEach(key => {
    var run = ARPG_TOWER_RUNS[key]
    if (arpgTowerPlayers(server, key).length === 0) { arpgTowerEnd(server, key, false); return }
    if (arpgTowerLeft(server, key) > 0) return
    if (++run.wait < 3) return   // a short breath between waves
    run.wait = 0
    arpgTowerNext(server, key)
  })
})

PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 40 !== 0 || !ARPG_HOLLOW.TOWER.ENABLED) return
  if (arpgDim(p) !== 'twilightforest:twilight_forest' || p.isCreative() || p.isSpectator()) return
  if (!p.tags.contains('arpg_gate_early') || p.tags.contains('arpg_gate_mid')) return
  if (arpgAdvDone(p, 'arpg:story/tower_run')) return
  if (p.level.gameTime < p.persistentData.getLong('arpg_tower_retry')) return
  const key = arpgInDarkTower(p)
  if (!key || ARPG_TOWER_RUNS[key]) return
  arpgTowerStart(p, key)
})

// Run mobs don't outlive a restart: the run itself is gone.
ServerEvents.loaded(event => {
  arpgRun(event.server, 'kill @e[tag=arpg_tower_run]')
})

// ---------------------------------------------------------------- after the chapter: rare elites
PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % ARPG_HOLLOW.ELITE.EVERY !== 0) return
  if (arpgDim(p) !== 'twilightforest:twilight_forest' || !p.tags.contains('arpg_gate_mid')) return
  if (Math.random() >= ARPG_HOLLOW.ELITE.CHANCE) return
  var near = false
  p.level.getEntitiesWithin(p.getBoundingBox().inflate(64)).forEach(e => { if (e.tags.contains('arpg_hollow')) near = true })
  if (near) return
  const c = ARPG_HOLLOW_CREW[Math.floor(Math.random() * ARPG_HOLLOW_CREW.length)]
  const s = arpgHollowSpot(p.level, p.x, p.y, p.z, ARPG_HOLLOW.ELITE.MIN, ARPG_HOLLOW.ELITE.MAX)
  arpgHollowSpawn(p.level, c.id, s.x, s.y, s.z, ['arpg_hollow_elite'], ARPG_HOLLOW.ELITE_HP_MULT)
  p.tell(Text.gray(`Somewhere in the trees, ${c.name} is calling your name.`).italic())
})

// ---------------------------------------------------------------- op commands
ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('hollow')
        .requires(src => src.hasPermission(2))
        .then(Commands.literal('spawn')
          .then(Commands.argument('id', Arguments.STRING.create(event))
            .executes(ctx => {
              const p = ctx.source.playerOrException
              const look = p.getLookAngle()
              return arpgHollowSpawn(p.level, Arguments.STRING.getResult(ctx, 'id'), p.x + look.x * 4, p.y, p.z + look.z * 4, [], 1) ? 1 : 0
            })))
        .then(Commands.literal('tags').executes(ctx => {
          const p = ctx.source.playerOrException
          ARPG_HOLLOW_CREW.forEach(c => arpgGive(p, arpgCrewTagSpec(c.id)))
          return 1
        }))
        .then(Commands.literal('tower').executes(ctx => {
          const p = ctx.source.playerOrException
          const key = 'test_' + Math.floor(p.x) + '_' + Math.floor(p.z)
          if (ARPG_TOWER_RUNS[key]) return 0
          arpgTowerStart(p, key)
          return 1
        })))
  )
})

// ---------------------------------------------------------------- self-tests
// Data: every dog tag parses and reads back, every crew mob type exists.
const arpgHollowSelftest = (st, check) => {
  ARPG_HOLLOW_CREW.forEach(c => {
    var s = arpgStack(arpgCrewTagSpec(c.id))
    check('hollow', `dog tag ${c.id}`, s != null && arpgCrewTagOf(s) === c.id)
    check('hollow', `mob ${c.mob}`, ArpgStoryBuiltIn.ENTITY_TYPE.containsKey(ArpgRL.parse(c.mob)))
  })
  check('hollow', 'tower structure', arpgTowerStructure(st.server) != null)
}

// Live: all six summon with their names, health and tags.
const arpgHollowSpawnTest = (ctx, done) => {
  const x = ctx.x + 0.5, y = ctx.y, z = ctx.z + 6.5
  // Not tagged arpg_selftest: the self-test removes those unless they carry the run id, which a summon
  // command can't set. This test removes its own mobs below.
  ARPG_HOLLOW_CREW.forEach((c, i) => arpgHollowSpawn(ctx.level, c.id, x + (i - 2.5) * 1.5, y, z, ['arpg_hollow_test'], 1))
  ctx.server.scheduleInTicks(3, () => {
    const found = {}
    var bad = ''
    ctx.level.getEntitiesWithin(ctx.player.getBoundingBox().inflate(24)).forEach(e => {
      if (!e.tags.contains('arpg_hollow')) return
      ARPG_HOLLOW_CREW.forEach(c => {
        if (!e.tags.contains('arpg_hollow_' + c.id)) return
        found[c.id] = true
        if (Math.abs(e.maxHealth - ARPG_HOLLOW.HP) > 0.5) bad += ` ${c.id} max health ${e.maxHealth}`
        if (String(e.customName ? e.customName.string : '') !== c.name) bad += ` ${c.id} name ${e.customName}`
      })
      e.discard()
    })
    arpgRun(ctx.server, 'kill @e[tag=arpg_hollow_test]')
    const missing = ARPG_HOLLOW_CREW.filter(c => !found[c.id]).map(c => c.id)
    if (missing.length) { done(['FAIL', `not summoned: ${missing.join(', ')}`]); return }
    done(bad ? ['FAIL', bad.trim()] : ['PASS', 'six crew members, named, with their health'])
  })
}

// Live (fake player): six tags make Fen's "has_tags" check pass, and handing them over takes them.
const arpgHollowTagsTest = (ctx, done) => {
  const p = ctx.player
  p.inventory.clearContent()
  ARPG_HOLLOW_CREW.slice(0, 5).forEach(c => arpgGive(p, arpgCrewTagSpec(c.id)))
  const five = arpgStoryCheck(p, 'has_tags')
  arpgGive(p, arpgCrewTagSpec(ARPG_HOLLOW_CREW[5].id))
  arpgGive(p, arpgCrewTagSpec(ARPG_HOLLOW_CREW[0].id))   // a spare stays
  const six = arpgStoryCheck(p, 'has_tags')
  const taken = arpgCrewTagsTake(p)
  const after = arpgCrewTagsHeld(p)
  p.inventory.clearContent()
  if (five) { done(['FAIL', 'five tags already counted as all six']); return }
  if (!six) { done(['FAIL', 'six tags did not pass has_tags']); return }
  if (taken !== 6 || after.length !== 1) { done(['FAIL', `took ${taken}, left ${after.join(',')}`]); return }
  done(['PASS', 'has_tags needs all six; handing them in takes one of each'])
}

// Live: the camp template places and its roster sign and cache chest are where ARPG_CAMP says. In the sky
// above the test spot, cleared afterwards.
const arpgCampPlaceTest = (ctx, done) => {
  const n = ARPG_CAMP.size, h = ARPG_CAMP.height
  const x0 = Math.floor(ctx.x) - Math.floor(n / 2), y0 = Math.min(ctx.level.maxBuildHeight - h - 2, Math.floor(ctx.y) + 60), z0 = Math.floor(ctx.z) - Math.floor(n / 2)
  const dim = String(ctx.level.dimension)
  arpgRun(ctx.server, `execute in ${dim} run place template ${ARPG_CAMP.id} ${x0} ${y0} ${z0}`)
  const at = (m) => String(ctx.level.getBlock(x0 + ARPG_CAMP.marks[m].dx, y0 + ARPG_CAMP.marks[m].dy, z0 + ARPG_CAMP.marks[m].dz).id)
  const sign = at('roster'), chest = at('cache'), fire = String(ctx.level.getBlock(x0 + (n >> 1), y0 + 1, z0 + (n >> 1)).id)
  arpgRun(ctx.server, `execute in ${dim} run fill ${x0} ${y0} ${z0} ${x0 + n - 1} ${y0 + h - 1} ${z0 + n - 1} minecraft:air`)
  const ok = sign.indexOf('sign') >= 0 && chest === 'minecraft:chest' && fire === 'minecraft:campfire'
  done(ok ? ['PASS', 'camp placed: roster sign, cache chest, campfire'] : ['FAIL', `roster ${sign}, cache ${chest}, fire ${fire}`])
}
