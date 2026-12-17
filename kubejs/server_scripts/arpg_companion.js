// Companions: a Wake hound that fights at your side (required system: companions / recruitable NPCs).
//
// Every Stormborn who has stood the Night Watch (tag arpg_story_ch1) can call one hound with /arpg companion.
// Sabeline keeps the Wake's kennel and explains it in chapter 2 (arpg_story_data.js, node s_hound).
// The hound is a vanilla tamed wolf, so vanilla AI does the work that is hard to script well: following,
// teleporting to its owner when left behind, attacking what you attack and what attacks you, sitting on
// command (right-click it). The pack adds:
//   - stats that grow with your level, multiplied by your Summon Damage (talents, jewels and gear that raise
//     summon damage make the hound hit harder too), and slow regeneration out of combat;
//   - credit: its kills give you XP, gold, gems and player-kill loot (arpgKiller in 00_arpg_config.js);
//   - one hound per player, kept across dimensions, logouts and restarts: it is put away when you log out and
//     comes back when you log in; if you change dimension or it is left in an unloaded area, it rejoins you
//     within a few seconds. A copy left behind in an unloaded chunk is removed when that chunk loads again;
//   - if it dies, it can be called again after ARPG_COMP.DEAD_TICKS (2 minutes);
//   - it stays out of hideouts and ascendancy trial arenas, and rejoins you when you leave them.
//
// /arpg companion            call your hound to you (or tell you why not)
// /arpg companion dismiss    send it home until you call it again
//
// The owner -> hound record is in the server's persistent data (compound arpg_comp: owner uuid -> hound uuid),
// so a copy can be recognised as stale even when its owner is offline.

const ARPG_COMP = {
  HP_BASE: 30, HP_PER_LEVEL: 1.5,      // max health 30 at level 0, 180 at level 100
  DMG_BASE: 4, DMG_PER_LEVEL: 0.16,    // attack damage 4 at level 0, 20 at level 100, x Summon Damage
  REGEN: 0.03,                         // of max health every 5 s, when not hurt in the last 5 s
  DEAD_TICKS: 2400,                    // a fallen hound can be called again after 2 minutes
  CALL_TICKS: 100,                     // at most one call every 5 seconds
  NO_FOLLOW_DIMS: ['arpg:hideouts']    // it waits outside hideouts (other players' islands are private)
}

const ArpgCoUUID = Java.loadClass('java.util.UUID')
const ArpgCoAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const ArpgCoTag = Java.loadClass('net.minecraft.nbt.CompoundTag')

const arpgCoMap = (server, key) => {
  const pd = server.persistentData
  if (!pd.contains(key)) pd.put(key, new ArpgCoTag())
  return pd.getCompound(key)
}
const arpgCoId = (server, player) => String(arpgCoMap(server, 'arpg_comp').getString(String(player.uuid)))
// Why the hound can't come here, or null. Trials are fought alone (the sky arenas, arpg_trials.js).
const arpgCoBlocked = (player) => {
  if (ARPG_COMP.NO_FOLLOW_DIMS.indexOf(arpgDim(player)) >= 0) return 'Your hound waits outside. Call it again once you are back in the world.'
  const a = ARPG_ARENA, half = a.spacing / 2
  if (arpgDim(player) === 'minecraft:overworld' && Math.abs(player.z - a.z) <= half && player.x >= a.x - half &&
      player.x <= a.x + a.slots * a.spacing + half) return 'A trial is fought alone. Your hound waits for you outside.'
  return null
}
const arpgCoUnlocked = (player) => player.tags.contains('arpg_story_ch1') || player.tags.contains('arpg_companion')

// The player's hound if it is loaded anywhere, else null.
const arpgCoFind = (server, player) => {
  const id = arpgCoId(server, player)
  if (!id) return null
  let uuid = null
  try { uuid = ArpgCoUUID.fromString(id) } catch (e) { return null }
  let found = null
  server.getAllLevels().forEach(l => {
    if (found) return
    var e = l.getEntity(uuid)
    if (e && e.isAlive() && !e.isRemoved()) found = e
  })
  return found
}

// Health and damage for an owner of `level` with Summon Damage `summon` (1 = +0%).
const arpgCoStats = (level, summon) => ({
  hp: Math.round(ARPG_COMP.HP_BASE + ARPG_COMP.HP_PER_LEVEL * level),
  dmg: Math.round((ARPG_COMP.DMG_BASE + ARPG_COMP.DMG_PER_LEVEL * level) * Math.max(0.1, summon) * 10) / 10
})
const arpgCoSummonDamage = (player) => {
  try { var h = arpgAtHolder('irons_spellbooks:summon_damage'); return h ? Number(player.getAttributeValue(h)) : 1 } catch (e) { return 1 }
}

// Sets the hound's stats from its owner. Keeps its health fraction when max health changes.
const arpgCoApplyStats = (wolf, player) => {
  const st = arpgCoStats(arpgLevel(player), arpgCoSummonDamage(player))
  const hp = wolf.getAttribute(ArpgCoAttributes.MAX_HEALTH)
  const dmg = wolf.getAttribute(ArpgCoAttributes.ATTACK_DAMAGE)
  if (hp && Math.abs(hp.getBaseValue() - st.hp) > 0.01) {
    var frac = wolf.maxHealth > 0 ? wolf.health / wolf.maxHealth : 1
    hp.setBaseValue(st.hp)
    wolf.setHealth(Math.max(1, st.hp * frac))
  }
  if (dmg && Math.abs(dmg.getBaseValue() - st.dmg) > 0.01) dmg.setBaseValue(st.dmg)
  return st
}

// A new hound for `player` at (x, y, z) in `level`. Not recorded as theirs: arpgCoSummon does that.
const arpgCoBuild = (level, player, x, y, z) => {
  const wolf = level.createEntity('minecraft:wolf')
  wolf.setPos(x, y, z)
  // Tamed without TamableAnimal.tame(player), which also fires the vanilla taming advancement and needs a real player.
  wolf.setTame(true, true)
  wolf.setOwnerUUID(player.uuid)
  wolf.addTag('arpg_companion')
  wolf.persistentData.putString('arpg_owner', String(player.uuid))
  wolf.setCustomName(Text.gold(`${player.username}'s Hound`))
  wolf.setPersistenceRequired()
  arpgCoApplyStats(wolf, player)
  wolf.spawn()
  wolf.setHealth(wolf.maxHealth)
  return wolf
}

const arpgCoDeadLeft = (server, player) => {
  const until = Number(arpgCoMap(server, 'arpg_comp_dead').getLong(String(player.uuid)))
  return Math.max(0, until - arpgNow(server))
}

// Calls the hound to the player: moves it if it is loaded in the player's dimension, otherwise makes a new one
// (any old copy is removed, now or when its chunk loads). quiet: no chat unless it fails for a reason worth telling.
const arpgCoSummon = (player, quiet) => {
  const server = player.server
  if (!arpgCoUnlocked(player)) {
    if (!quiet) player.tell(Text.yellow('Stand the Night Watch first. Sabeline keeps the Wake\'s hounds for Stormborn who have held the wall.'))
    return 0
  }
  const blocked = arpgCoBlocked(player)
  if (blocked) {
    if (!quiet) player.tell(Text.yellow(blocked))
    return 0
  }
  const dead = arpgCoDeadLeft(server, player)
  if (dead > 0) {
    if (!quiet) player.tell(Text.yellow(`Your hound is still licking its wounds. Call it again in ${Math.ceil(dead / 20)} s.`))
    return 0
  }
  const pd = player.persistentData
  const now = arpgNow(server)
  if (!quiet && now - Number(pd.getLong('arpg_comp_call')) < ARPG_COMP.CALL_TICKS) {
    player.tell(Text.yellow('Your hound is on its way.'))
    return 0
  }
  pd.putLong('arpg_comp_call', now)
  pd.putBoolean('arpg_comp_out', true)
  const old = arpgCoFind(server, player)
  if (old && arpgDim(old) === arpgDim(player)) {
    old.teleportTo(player.x, player.y, player.z)
    try { old.setOrderedToSit(false) } catch (e) { /* not sitting */ }
    arpgCoApplyStats(old, player)
    if (!quiet) player.tell(Text.green('Your hound bounds over to you.'))
    return 1
  }
  if (old) old.discard()
  const wolf = arpgCoBuild(player.level, player, player.x, player.y, player.z)
  arpgCoMap(server, 'arpg_comp').putString(String(player.uuid), String(wolf.uuid))
  if (!quiet) {
    var st = arpgCoStats(arpgLevel(player), arpgCoSummonDamage(player))
    player.tell(Text.green('Your hound joins you. ').append(Text.gray(`${st.hp} health, ${st.dmg} damage. Right-click it to make it sit or follow; /arpg companion dismiss sends it home.`)))
  }
  return 1
}

const arpgCoDismiss = (player) => {
  const old = arpgCoFind(player.server, player)
  if (old) old.discard()
  player.persistentData.putBoolean('arpg_comp_out', false)
  player.tell(Text.gray('Your hound trots home to the Wake Yard. /arpg companion calls it back.'))
  return 1
}

// Keeps the hound with its owner: stats, regeneration, and rejoining after a dimension change or when left in an
// unloaded area. Every 5 seconds per player.
PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 100 !== 71) return
  if (!player.persistentData.getBoolean('arpg_comp_out')) return
  const server = player.server
  const wolf = arpgCoFind(server, player)
  if (wolf && arpgCoBlocked(player)) { wolf.discard(); return }
  if (wolf && arpgDim(wolf) === arpgDim(player)) {
    arpgCoApplyStats(wolf, player)
    if (wolf.health < wolf.maxHealth && wolf.tickCount - wolf.getLastHurtByMobTimestamp() > 100) wolf.heal(wolf.maxHealth * ARPG_COMP.REGEN)
    return
  }
  if (player.isSpectator() || arpgCoBlocked(player)) return
  if (arpgCoDeadLeft(server, player) > 0) return
  arpgCoSummon(player, true)
})

// Put away on logout, back on login.
PlayerEvents.loggedOut(event => {
  const old = arpgCoFind(event.server, event.player)
  if (old) old.discard()
})
PlayerEvents.loggedIn(event => {
  const player = event.player
  if (player.persistentData.getBoolean('arpg_comp_out')) event.server.scheduleInTicks(40, () => { if (player.isAlive()) arpgCoSummon(player, true) })
})

// A hound that isn't its owner's current one (a copy left in a chunk that just loaded) is removed.
EntityEvents.spawned('minecraft:wolf', event => {
  const wolf = event.entity
  if (!wolf.tags.contains('arpg_companion')) return
  const server = event.server
  server.scheduleInTicks(1, () => {
    if (wolf.isRemoved()) return
    var owner = String(wolf.persistentData.getString('arpg_owner'))
    if (!owner || String(arpgCoMap(server, 'arpg_comp').getString(owner)) !== String(wolf.uuid)) wolf.discard()
  })
})

EntityEvents.death('minecraft:wolf', event => {
  const wolf = event.entity
  if (!wolf.tags.contains('arpg_companion')) return
  const server = event.server
  const owner = String(wolf.persistentData.getString('arpg_owner'))
  if (!owner || String(arpgCoMap(server, 'arpg_comp').getString(owner)) !== String(wolf.uuid)) return
  arpgCoMap(server, 'arpg_comp_dead').putLong(owner, arpgNow(server) + ARPG_COMP.DEAD_TICKS)
  server.players.forEach(p => {
    if (String(p.uuid) === owner) p.tell(Text.red('Your hound has fallen. ').append(Text.gray(`It can be called again in ${ARPG_COMP.DEAD_TICKS / 20 / 60} minutes (/arpg companion).`)))
  })
})

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  const safe = (ctx, fn) => {
    const player = ctx.source.playerOrException
    try { return fn(player) } catch (e) {
      console.error(`[companion] ${player.username}: ${e}`)
      player.tell(Text.red(`The companion command hit a script error: ${e}. It is in the server log; please report it.`))
      return 0
    }
  }
  event.register(Commands.literal('arpg')
    .then(Commands.literal('companion')
      .executes(ctx => safe(ctx, p => arpgCoSummon(p, false)))
      .then(Commands.literal('dismiss').executes(ctx => safe(ctx, arpgCoDismiss)))))
})

// Self-test: a hound is built next to the player with stats from its level, and its kills are credited to its
// owner (arpgKiller). The fake test player can't own a pet the vanilla way, so ownership is only checked in game.
const arpgCompanionSelftest = (ctx) => {
  const p = ctx.player
  let wolf = null
  try {
    wolf = arpgCoBuild(p.level, p, p.x + 2, p.y, p.z)
    var want = arpgCoStats(arpgLevel(p), arpgCoSummonDamage(p))
    var hp = wolf.getAttribute(ArpgCoAttributes.MAX_HEALTH).getBaseValue()
    var dmg = wolf.getAttribute(ArpgCoAttributes.ATTACK_DAMAGE).getBaseValue()
    if (Math.abs(hp - want.hp) > 0.01 || Math.abs(dmg - want.dmg) > 0.01) return ['FAIL', `hound has ${hp} health / ${dmg} damage, wanted ${want.hp} / ${want.dmg}`]
    if (!wolf.tags.contains('arpg_companion')) return ['FAIL', 'hound is missing its tag']
    if (ctx.fake) return ['PASS', `${hp} health, ${dmg} damage (ownership needs a real player)`]
    var owner = null
    try { owner = wolf.getOwner() } catch (e) { owner = null }
    if (!owner || String(owner.uuid) !== String(p.uuid)) return ['FAIL', 'hound is not tamed to the player']
    var credited = arpgAttacker(wolf)[0]
    if (!credited || String(credited.uuid) !== String(p.uuid)) return ['FAIL', 'a hit by the hound is not credited to its owner']
    return ['PASS', `${hp} health, ${dmg} damage, tamed and credited`]
  } catch (e) {
    return ['FAIL', `building a hound crashed: ${e}`]
  } finally {
    if (wolf) wolf.discard()
  }
}
