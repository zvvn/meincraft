// The boss ladder (data and tuning: arpg_ladder_data.js).
//   - When a ladder boss first appears, its maximum life is raised to its rung's floor (or by `more`), and it
//     remembers its damage multiplier. Party scaling (arpg_bosses.js) multiplies on top of the floor, because
//     the floor is an add_value modifier and party scaling is add_multiplied_base.
//   - Every hit a ladder boss causes (melee, its projectiles, spells, explosions) deals its damage multiplier.
//   - The first time you hit a boss more than WARN_BELOW levels above you, the action bar says so.
//   - /arpg ladder lists every rung and boss, its level and where it lives, with the ones you have killed ticked.
// Set pieces and arenas (trials, maps, siege, dock, the Warden escape) are never touched: SKIP_TAGS / SKIP_DIMS.

const ArpgLadderBuiltIn = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const ArpgLadderAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')

const arpgLadderEntry = (entity) => {
  var found = null
  entity.tags.forEach(t => { if (!found && ARPG_LADDER.BOSSES['tag:' + t]) found = ARPG_LADDER.BOSSES['tag:' + t] })
  return found || ARPG_LADDER.BOSSES[arpgTypeId(entity)] || null
}

const arpgLadderSkip = (entity) => {
  if (ARPG_LADDER.SKIP_DIMS.indexOf(arpgDim(entity)) >= 0) return true
  var skip = false
  entity.tags.forEach(t => {
    var s = String(t)
    if (ARPG_LADDER.SKIP_TAGS.indexOf(s) >= 0) skip = true
    ARPG_LADDER.SKIP_TAG_PREFIX.forEach(pre => { if (s.indexOf(pre) === 0) skip = true })
  })
  return skip
}

// Raises a boss to its rung. Safe to call more than once: the flag stops a second pass, and a modifier with the
// same id would replace the first anyway.
const arpgLadderApply = (entity, spawnLife) => {
  const pd = entity.persistentData
  if (pd.getBoolean('arpg_ladder') || !entity.isAlive() || arpgLadderSkip(entity)) return
  const e = arpgLadderEntry(entity)
  if (!e) return
  pd.putBoolean('arpg_ladder', true)
  pd.putFloat('arpg_ladder_dmg', e.damage || 1.0)
  pd.putInt('arpg_ladder_level', e.level)
  if (e.noLife) return
  const u = entity.uuid, server = entity.server
  // The base the floor compares against: max life without our modifier and without party scaling.
  var base = 0
  try { base = Number(entity.getAttributeBaseValue(ArpgLadderAttributes.MAX_HEALTH)) } catch (err) { base = spawnLife || entity.maxHealth }
  // ratio: life before the ladder / life after it, so XP and gold stay based on the boss's own life
  // (arpgPkBaseHealth in arpg_mobpacks.js).
  if (e.more) {
    arpgRun(server, `attribute ${u} minecraft:generic.max_health modifier add arpg:ladder_life ${e.more} add_multiplied_total`)
    pd.putFloat('arpg_ladder_ratio', 1 / (1 + e.more))
  } else if (e.life && base > 0 && e.life > base) {
    arpgRun(server, `attribute ${u} minecraft:generic.max_health modifier add arpg:ladder_life ${e.life - base} add_value`)
    pd.putFloat('arpg_ladder_ratio', base / e.life)
  }
  entity.health = entity.maxHealth
}

EntityEvents.spawned(event => {
  const entity = event.entity
  if (!entity.isLiving() || entity.isPlayer()) return
  if (entity.persistentData.getBoolean('arpg_ladder')) return
  // Cheap check first: a type on the ladder, or any entity a script tags as a ladder boss (checked again later).
  if (!ARPG_LADDER.BOSSES[arpgTypeId(entity)]) return
  // 2 ticks: after tags set by the summoning script and after arpg_bosses.js's party scaling (1 tick), so the
  // full heal at the end covers both.
  const spawnLife = entity.maxHealth
  event.server.scheduleInTicks(2, () => arpgLadderApply(entity, spawnLife))
})

// Damage: every hit caused by a ladder boss. Also warns an under-level player on their first hit.
EntityEvents.beforeHurt(event => {
  const victim = event.entity, src = event.source
  const att = src.getActual()
  if (att && att !== victim && att.isLiving && att.isLiving()) {
    var mult = att.persistentData.getFloat('arpg_ladder_dmg')
    if (mult > 0 && mult !== 1) event.setDamage(event.damage * mult)
  }
  if (att && att.isPlayer() && victim.persistentData.getInt('arpg_ladder_level') > 0) {
    var pd = victim.persistentData, key = String(att.uuid).substring(0, 8)
    var seen = String(pd.getString('arpg_ladder_seen'))
    if (seen.indexOf(key) >= 0) return
    pd.putString('arpg_ladder_seen', seen + key + ',')
    var need = pd.getInt('arpg_ladder_level'), lvl = arpgLevel(att)
    var e = arpgLadderEntry(victim)
    var rung = e ? ARPG_LADDER.RUNGS[e.rung - 1] : null
    if (lvl < need - ARPG_LADDER.WARN_BELOW) {
      att.setStatusMessage(Text.red(`This boss is made for level ${need}. You are level ${lvl}.`))
    } else if (rung) {
      att.setStatusMessage(Text.gold(`Boss ladder, rung ${rung.rung}: ${rung.name} (level ${need})`))
    }
  }
})

// /arpg ladder: the whole ladder, with your kills ticked.
const arpgLadderAdv = (key) => key === 'tag:arpg_listener' ? 'arpg:realm/the_listener' : 'arpg:boss/' + key.replace(':', '_')
const arpgLadderName = (key, e) => {
  if (e.name) return e.name
  try {
    var t = ArpgLadderBuiltIn.ENTITY_TYPE.getOptional(ArpgRL.parse(key))
    if (t.isPresent()) return String(t.get().getDescription().getString())
  } catch (err) { /* fall through */ }
  return key.split(':')[1].replace(/_/g, ' ')
}

const arpgLadderList = (player) => {
  const keys = Object.keys(ARPG_LADDER.BOSSES)
  var done = 0
  player.tell(Text.gold('The boss ladder').append(Text.gray(` (your level: ${arpgLevel(player)})`)))
  ARPG_LADDER.RUNGS.forEach(r => {
    var gate = r.gate ? ` · ${r.gate} gate` : ''
    player.tell(Text.yellow(`Rung ${r.rung}: ${r.name}`).append(Text.gray(` · chapter ${r.chapter > 7 ? 'after the story' : r.chapter} · World Tier ${r.tier}${gate}`)))
    keys.filter(k => ARPG_LADDER.BOSSES[k].rung === r.rung)
      .sort((a, b) => ARPG_LADDER.BOSSES[a].level - ARPG_LADDER.BOSSES[b].level)
      .forEach(k => {
        var e = ARPG_LADDER.BOSSES[k]
        var killed = false
        try { killed = arpgAdvDone(player, arpgLadderAdv(k)) } catch (err) { killed = false }
        if (killed) done++
        var gateBoss = ARPG.BOSSES[k] ? ` [${ARPG.BOSSES[k]} gate]` : ''
        player.tell((killed ? Text.green('  ✔ ') : Text.darkGray('  ○ '))
          .append(Text.white(arpgLadderName(k, e))).append(Text.gray(` · level ${e.level} · ${e.where}`))
          .append(Text.gold(gateBoss)))
      })
  })
  player.tell(Text.gray(`${done} of ${keys.length} bosses killed.`))
  return 1
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(Commands.literal('arpg')
    .then(Commands.literal('ladder').executes(ctx => arpgLadderList(ctx.source.playerOrException))))
})
