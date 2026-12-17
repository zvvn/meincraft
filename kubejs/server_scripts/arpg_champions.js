// Zone Champions: named elite monsters, three per World Tier (roster and numbers: arpg_champions_data.js).
//
// Every EVERY ticks per player (staggered), from chapter 2 and level 8, a CHANCE roll (by World Tier) places one
// of the zone's Champions 40-64 blocks away, where packs may appear (not in towns, camps, outposts, hideouts,
// maps or claims), with its retinue. A Champion is a Rare monster from arpg_mobpacks.js (Rare life, damage,
// modifiers, yellow outline, item quantity and rarity), plus:
//   - its own name (orange), its two signature modifiers always, LIFE more life, DAMAGE more damage, bigger
//   - a boss bar for everyone within BAR_RANGE
//   - it doesn't despawn while someone is near; with nobody within 128 blocks for 3 minutes it leaves
// Rewards for everyone within ARPG.PARTY_RANGE: gold (GOLD x World Tier), extra XP, a jewel at the full zone
// tier, a chance at a Scroll of Unlearning, and the advancements arpg:realm/champion_first, champion_ten and
// champion_all_zones (one Champion from every World Tier).
//
// /arpg champions                 the roster, with the ones you've slain ticked
// /arpg champions spawn [key]     op: place a Champion of your zone (or that one) near you now

const ARPG_CH_LIVE = arpgShared('champions', [])   // Champion entities loaded right now

const arpgChAll = () => {
  const out = []
  Object.keys(ARPG_CHAMPIONS).forEach(t => ARPG_CHAMPIONS[t].forEach(c => out.push({ tier: Number(t), c: c })))
  return out
}
const arpgChByKey = (key) => { var f = arpgChAll().filter(x => x.c[0] === key); return f.length ? f[0] : null }
const arpgChColor = 0xFF8C1A
const arpgChName = (c) => ArpgPkComponent.literal(c[1]).withColor(arpgChColor)
const arpgChOf = (e) => (e && e.tags && e.tags.contains('arpg_champion')) ? String(e.persistentData.getString('arpg_champ')) : ''

const arpgChPrune = () => {
  for (var i = ARPG_CH_LIVE.length - 1; i >= 0; i--) {
    var e = ARPG_CH_LIVE[i]
    if (!e || e.isRemoved() || !e.isAlive()) {
      if (e) arpgRun(e.server, `bossbar remove arpg:champ_${e.persistentData.getInt('arpg_champ_slot')}`)
      ARPG_CH_LIVE.splice(i, 1)
    }
  }
}
const arpgChFreeSlot = () => {
  for (var s = 0; s < 16; s++) {
    if (!ARPG_CH_LIVE.some(e => e.persistentData.getInt('arpg_champ_slot') === s)) return s
  }
  return 15
}
const arpgChTrack = (e) => {
  if (ARPG_CH_LIVE.indexOf(e) >= 0) return
  var slot = arpgChFreeSlot()
  e.persistentData.putInt('arpg_champ_slot', slot)
  ARPG_CH_LIVE.push(e)
  var c = arpgChByKey(arpgChOf(e))
  arpgRun(e.server, `bossbar remove arpg:champ_${slot}`)
  arpgRun(e.server, `bossbar add arpg:champ_${slot} ${JSON.stringify({ text: c ? c.c[1] : 'Champion', color: 'gold' })}`)
  arpgRun(e.server, `bossbar set arpg:champ_${slot} color yellow`)
}

// Makes a fresh monster into Champion c (an ARPG_CHAMPIONS row) of World Tier `tier`. Returns true on success.
const arpgChMake = (mob, c, tier, party) => {
  if (!arpgPkPromote(mob, 'rare', tier, party)) return false
  const pd = mob.persistentData, server = mob.server, u = mob.uuid
  pd.putString('arpg_champ', c[0])
  pd.putInt('arpg_champ_tier', tier)
  mob.addTag('arpg_champion')
  mob.addTag('arpg_no_ladder')
  // Signature modifiers on top of the rolled ones
  var mods = arpgPkMods(mob)
  c[3].forEach(k => {
    var m = ARPG_PK_MODS[k]
    if (!m || mods.indexOf(k) >= 0) return
    mods.push(k)
    if (m.attr) m.attr.forEach((a, i) => arpgRun(server, `attribute ${u} ${a[0]} modifier add arpg:pk_${k}_${i} ${a[1]} ${a[2]}`))
    if (m.effect) arpgRun(server, `effect give ${u} ${m.effect[0]} infinite ${m.effect[1]} true`)
  })
  pd.putString('arpg_pk_mods', mods.join(','))
  arpgRun(server, `attribute ${u} minecraft:generic.max_health modifier add arpg:champ_life ${ARPG_CHAMP.LIFE} add_multiplied_total`)
  arpgRun(server, `attribute ${u} minecraft:generic.scale modifier add arpg:champ_size ${ARPG_CHAMP.SIZE} add_multiplied_base`)
  mob.health = mob.maxHealth
  mob.setCustomName(arpgChName(c))
  mob.setCustomNameVisible(true)
  mob.setPersistenceRequired()
  arpgPkTrack(mob)
  arpgChTrack(mob)
  return true
}

// Places a Champion near player p. force: skip the gates and the chance; key: a particular Champion.
const arpgChTry = (p, force, key) => {
  const level = p.level, cfg = ARPG_CHAMP
  if (!force) {
    if (arpgPkTesting() || p.isSpectator() || p.isCreative() || String(level.getDifficulty()) === 'PEACEFUL') return 0
    if (arpgPkChapter(p) < cfg.MIN_CHAPTER || arpgLevel(p) < cfg.MIN_LEVEL) return 0
  }
  arpgChPrune()
  if (!force && ARPG_CH_LIVE.length >= cfg.MAX_ALIVE) return 0
  if (!force && ARPG_CH_LIVE.some(e => e.level === level && e.distanceToEntity(p) < cfg.NO_SECOND)) return 0
  const zone = arpgZoneTier(p), tier = zone.tier
  if (!force && Math.random() >= (cfg.CHANCE[tier - 1] || 0)) return 0
  var pick = null
  if (key) { var k = arpgChByKey(key); pick = k ? k.c : null }
  else {
    var list = (ARPG_CHAMPIONS[tier] || []).filter(c => arpgPkType(c[2]) && ARPG_PK.DENY.indexOf(c[2]) < 0)
    pick = list.length ? arpgPkPick(list) : null
  }
  if (!pick || !arpgPkType(pick[2])) return 0
  var spot = null
  for (var tries = 0; tries < 16 && !spot; tries++) {
    var a = Math.random() * Math.PI * 2, r = cfg.MIN_DIST + Math.random() * (cfg.MAX_DIST - cfg.MIN_DIST)
    if (force) r = 8 + Math.random() * 6
    var s = arpgPkGround(level, p.x + Math.cos(a) * r, p.y, p.z + Math.sin(a) * r)
    if (!s || (!force && arpgPkKeptOut(level, s.x, s.z))) continue
    if (!force && arpgPkList(level.players).some(q => Math.hypot(q.x - s.x, q.z - s.z) < ARPG_PK.PLAYER_CLEAR)) continue
    spot = s
  }
  if (!spot) return 0
  var party = 0
  level.players.forEach(q => { if (q !== p && q.distanceToEntity(p) <= ARPG_PK.PARTY_RANGE) party++ })
  const lead = arpgPkSpawnOne(level, pick[2], spot)
  if (!lead) return 0
  if (!arpgChMake(lead, pick, tier, party)) { lead.discard(); return 0 }
  const packId = 1 + Math.floor(Math.random() * 1e9)
  lead.persistentData.putInt('arpg_pk_pack', packId)
  // Retinue: half Magic, the rest Normal
  const ret = pick[4]
  if (ret && arpgPkType(ret[0])) {
    for (var i = 0; i < ret[1]; i++) {
      var rs = arpgPkGround(level, spot.x + (Math.random() - 0.5) * 2 * ARPG_PK.SPREAD, spot.y, spot.z + (Math.random() - 0.5) * 2 * ARPG_PK.SPREAD)
      var m = rs ? arpgPkSpawnOne(level, ret[0], rs) : null
      if (!m) continue
      m.persistentData.putInt('arpg_pk_pack', packId)
      if (i % 2 === 0 && arpgPkPromote(m, 'magic', tier, party)) continue
      arpgPkMarkNormal(m)
    }
  }
  level.players.forEach(q => {
    if (q.distanceToEntity(lead) > 128) return
    q.tell(Text.gold(cfg.ANNOUNCE).append(arpgChName(pick)).append(Text.gray(` (World Tier ${tier})`)))
    arpgRun(q.server, `execute as ${q.username} at @s run playsound minecraft:event.raid.horn hostile @s ~ ~ ~ 0.6 1.4`)
  })
  return 1
}

PlayerEvents.tick(event => {
  const p = event.player
  const stagger = Math.abs(String(p.uuid).charCodeAt(0) * 37) % ARPG_CHAMP.EVERY
  if ((p.tickCount + stagger) % ARPG_CHAMP.EVERY !== 0) return
  try { arpgChTry(p, false, null) } catch (e) { console.warn(`[champions] placing failed: ${e}`) }
})

// Adopt Champions loaded again (after a restart or a chunk reload).
EntityEvents.spawned(event => {
  const e = event.entity
  if (!e.isLiving() || !e.tags.contains('arpg_champion')) return
  event.server.scheduleInTicks(2, () => { if (e.isAlive()) arpgChTrack(e) })
})

ServerEvents.loaded(event => {
  for (var s = 0; s < 16; s++) arpgRun(event.server, `bossbar remove arpg:champ_${s}`)
})

// Boss bars and leaving, once a second.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 20 !== 3 || !ARPG_CH_LIVE.length) return
  arpgChPrune()
  ARPG_CH_LIVE.slice().forEach(e => {
    var pd = e.persistentData, slot = pd.getInt('arpg_champ_slot'), dim = arpgDim(e)
    arpgRun(server, `bossbar set arpg:champ_${slot} max ${Math.max(1, Math.ceil(e.maxHealth))}`)
    arpgRun(server, `bossbar set arpg:champ_${slot} value ${Math.max(0, Math.ceil(e.health))}`)
    arpgRun(server, `execute in ${dim} positioned ${e.x} ${e.y} ${e.z} run bossbar set arpg:champ_${slot} players @a[distance=..${ARPG_CHAMP.BAR_RANGE}]`)
    var near = arpgPkList(e.level.players).some(p => p.distanceToEntity(e) <= 128)
    var alone = near ? 0 : pd.getInt('arpg_champ_alone') + 20
    pd.putInt('arpg_champ_alone', alone)
    if (alone >= 3600) {
      arpgRun(server, `bossbar remove arpg:champ_${slot}`)
      e.discard()
    }
  })
})

// More damage on top of Rare.
EntityEvents.beforeHurt(event => {
  const att = event.source.getActual()
  if (!att || att === event.entity || !arpgChOf(att)) return
  event.setDamage(event.damage * (1 + ARPG_CHAMP.DAMAGE))
})

// Rewards.
EntityEvents.death(event => {
  const e = event.entity, server = event.server
  const key = arpgChOf(e)
  if (!key) return
  arpgRun(server, `bossbar remove arpg:champ_${e.persistentData.getInt('arpg_champ_slot')}`)
  const found = arpgChByKey(key)
  const tier = e.persistentData.getInt('arpg_champ_tier') || arpgZoneTier(e).tier
  const cfg = ARPG_CHAMP
  const killer = event.source.player
  const receivers = []
  server.players.forEach(p => {
    if (arpgDim(p) === arpgDim(e) && p.distanceToEntity(e) <= ARPG.PARTY_RANGE && !p.isSpectator()) receivers.push(p)
  })
  if (!receivers.length) return
  const hp = e.persistentData.getFloat('arpg_pk_hp') || 20
  const xp = Math.max(1, Math.floor(hp * cfg.XP_HEALTH * arpgZoneXp(e) * (ARPG.XP_MULT || 1) / receivers.length))
  const gold = cfg.GOLD * tier
  const cat = arpgCat(ARPG.CATEGORY)
  receivers.forEach(p => {
    var pd = p.persistentData
    arpgSkills().addExperience(p, cat, Math.floor(xp * (p.tags.contains('arpg_hardcore') ? ARPG.HARDCORE_XP : 1)))
    arpgAddGold(p, gold)
    arpgGiveJewel(p, tier)
    if (Math.random() < cfg.RESPEC_CHANCE) arpgGive(p, 'kubejs:respec_scroll')
    var n = pd.getInt('arpg_champ_kills') + 1
    pd.putInt('arpg_champ_kills', n)
    var seen = String(pd.getString('arpg_champ_seen'))
    if (seen.split(',').indexOf(key) < 0) pd.putString('arpg_champ_seen', seen ? seen + ',' + key : key)
    var zones = pd.getInt('arpg_champ_zones') | (1 << (tier - 1))
    pd.putInt('arpg_champ_zones', zones)
    arpgRun(server, `advancement grant ${p.username} only arpg:realm/champion_first`)
    if (n >= 10) arpgRun(server, `advancement grant ${p.username} only arpg:realm/champion_ten`)
    if (zones === 127) arpgRun(server, `advancement grant ${p.username} only arpg:realm/champion_all_zones`)
    p.tell(Text.gold('Champion slain: ').append(arpgChName(found ? found.c : [key, key])).append(Text.gray(` · +${gold} gold, a jewel`)))
  })
  if (killer) server.players.forEach(p => {
    if (receivers.indexOf(p) < 0) p.tell(Text.gray(`${killer.username} has slain `).append(arpgChName(found ? found.c : [key, key])).append(Text.gray('.')))
  })
})

const arpgChList = (player) => {
  const seen = String(player.persistentData.getString('arpg_champ_seen')).split(',')
  var n = 0
  player.tell(Text.gold('Zone Champions').append(Text.gray(` (${player.persistentData.getInt('arpg_champ_kills')} slain in all)`)))
  Object.keys(ARPG_CHAMPIONS).forEach(t => {
    var zone = ARPG.WORLD_TIERS.filter(w => w.tier === Number(t))[0]
    var line = Text.yellow(`World Tier ${t} (${zone ? zone.name : '?'}): `)
    ARPG_CHAMPIONS[t].forEach((c, i) => {
      var got = seen.indexOf(c[0]) >= 0
      if (got) n++
      line = line.append(got ? Text.green('✔ ' + c[1]) : Text.darkGray('○ ' + c[1]))
      if (i < ARPG_CHAMPIONS[t].length - 1) line = line.append(Text.gray(', '))
    })
    player.tell(line)
  })
  player.tell(Text.gray(`${n} of ${arpgChAll().length} different Champions slain.`))
  return 1
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(Commands.literal('arpg')
    .then(Commands.literal('champions')
      .executes(ctx => arpgChList(ctx.source.playerOrException))
      .then(Commands.literal('spawn')
        .requires(src => src.hasPermission(2))
        .executes(ctx => {
          const p = ctx.source.playerOrException
          if (!arpgChTry(p, true, null)) p.tell(Text.red('No Champion could be placed here.'))
          return 1
        })
        .then(Commands.argument('key', Arguments.STRING.create(event))
          .executes(ctx => {
            const p = ctx.source.playerOrException
            if (!arpgChTry(p, true, Arguments.STRING.getResult(ctx, 'key'))) p.tell(Text.red('Unknown Champion, or no room here.'))
            return 1
          })))))
})
