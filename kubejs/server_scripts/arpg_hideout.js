// Hideouts: every player's own private 64x64 plot in a void dimension (arpg:hideouts), like Path of Exile.
//
// /hideout                  go to your hideout (made the first time: a 64x64 grass island in the void)
// /hideout leave            back to where you were before you came in (Lanternfall's plaza if that place is gone)
// /hideout invite <player>  asks a player over; they have 2 minutes to answer
// /hideout accept|decline   answers the latest invite
// /hideout kick [player]    sends one guest (or all of them) home
// /hideout setspawn         where you and your guests arrive (stand on it in your own hideout)
// /hideout movestash        moves your Stash to the block in front of you (arpg_stash.js; it also puts one back)
//
// Where: the dimension is data/arpg/dimension/hideouts.json (flat generator with no layers in the_void biome:
// nothing spawns, no weather, always noon). Plot n is centred on x = (n % 32) * 1024, z = floor(n / 32) * 1024,
// so neighbours are far out of view distance. The owner -> plot list lives in the server's persistent data.
//
// Rules inside the dimension (ops in creative and spectators are exempt from all of them):
//  - Only the owner breaks or places blocks, right-clicks blocks (chests, doors, buttons, crafting stations)
//    and entities (item frames, armor stands, animals), or hurts anything there. Owners can't build past the edge.
//  - Guests can't cast spells, empty buckets, use fire or spawn eggs. Nobody can hurt another player.
//    Explosions do nothing. Guests may pick up items the owner drops, so trading works.
//  - A guest may stay while the owner is online and hasn't kicked them. Anyone else found in a plot
//    (logged out and back in, owner logged off, an op's /tp) is sent back where they came from.
//  - Falling off the island or flying past the edge puts you back at the hideout's spawn.
//  - /hideout and /hideout accept don't work in a trial arena or within 5 seconds of being hit by a monster.

const ArpgHoCompound = Java.loadClass('net.minecraft.nbt.CompoundTag')
const ArpgHoBlockPos = Java.loadClass('net.minecraft.core.BlockPos')
const ArpgHoBlocks = Java.loadClass('net.minecraft.world.level.block.Blocks')

const ARPG_HO = {
  DIM: 'arpg:hideouts',
  SIZE: 64,            // plot is SIZE x SIZE, centred on the plot's centre block
  SPACING: 1024,       // blocks between plot centres
  COLS: 32,            // plots per row (x); rows go on in +z
  FLOOR_Y: 64,         // grass layer of the starter island
  VOID_Y: -70,         // below this (dimension floor is -64) you are put back on the island
  INVITE_TICKS: 2400,  // 2 minutes to accept
  TEST_SLOT: 1023      // self-test plot (row 31, column 31); real plots are handed out from 0
}

// In memory only (a restart or /reload clears them, which sends every guest home on the next check).
const ARPG_HO_INVITES = arpgShared('hideout_invites', {})   // guest uuid -> { host: uuid, name: host name, until: server tick }
const ARPG_HO_VISIT = arpgShared('hideout_visit', {})     // guest uuid -> host uuid while the guest is allowed in that host's plot
const ARPG_HO_CACHE = arpgShared('hideout_cache', { owner: null })  // owner: slot -> owner uuid
ARPG_HO_CACHE.owner = null   // rebuilt from the saved plots after every load
const ARPG_HO_HOOKS = { attack: false, spell: false }

// ---------------------------------------------------------------- plots
const arpgHoCentre = (slot) => ({ x: (slot % ARPG_HO.COLS) * ARPG_HO.SPACING, z: Math.floor(slot / ARPG_HO.COLS) * ARPG_HO.SPACING })

// Plot slot that contains block column (x, z), or -1 between plots.
const arpgHoSlotAt = (x, z) => {
  const gx = Math.round(x / ARPG_HO.SPACING), gz = Math.round(z / ARPG_HO.SPACING)
  if (gx < 0 || gx >= ARPG_HO.COLS || gz < 0) return -1
  const h = ARPG_HO.SIZE / 2
  const cx = gx * ARPG_HO.SPACING, cz = gz * ARPG_HO.SPACING
  if (x < cx - h || x >= cx + h || z < cz - h || z >= cz + h) return -1
  return gz * ARPG_HO.COLS + gx
}

const arpgHoTag = (server, key) => {
  const pd = server.persistentData
  if (!pd.contains(key)) pd.put(key, new ArpgHoCompound())
  return pd.getCompound(key)
}
const arpgHoSlots = (server) => arpgHoTag(server, 'arpg_hideouts')        // uuid -> slot
const arpgHoNames = (server) => arpgHoTag(server, 'arpg_hideout_names')   // uuid -> last known name
const arpgHoBuilt = (server) => arpgHoTag(server, 'arpg_hideout_built')   // slot -> true

const arpgHoOwnerOf = (server, slot) => {
  if (slot < 0) return null
  if (!ARPG_HO_CACHE.owner) {
    ARPG_HO_CACHE.owner = {}
    var tag = arpgHoSlots(server)
    tag.getAllKeys().forEach(k => { ARPG_HO_CACHE.owner[tag.getInt(k)] = String(k) })
  }
  return ARPG_HO_CACHE.owner[slot] || null
}

const arpgHoNameOf = (server, uuid) => {
  const n = arpgHoNames(server)
  return n.contains(uuid) ? String(n.getString(uuid)) : 'someone'
}

const arpgHoLevel = (server) => {
  let found = null
  server.getAllLevels().forEach(l => { if (String(l.dimension) === ARPG_HO.DIM) found = l })
  return found
}

const arpgHoInHideout = (entity) => String(entity.level.dimension) === ARPG_HO.DIM

// Ops in creative mode and spectators ignore every hideout rule.
const arpgHoExempt = (player) => player.isSpectator() || (player.hasPermissions(2) && player.isCreative())

const arpgHoOnline = (server, uuid) => {
  let found = null
  server.players.forEach(p => { if (String(p.uuid) === uuid) found = p })
  return found
}

// Places the starter island of a plot centred on (cx, cz). Returns true when its centre block is grass.
// Blocks are set directly (flag 2: no neighbour updates) rather than with /fill, which refuses positions in
// chunks that are still loading; Level.setBlock loads the chunk itself.
const arpgHoBuildAt = (server, level, cx, cz) => {
  const h = ARPG_HO.SIZE / 2, y = ARPG_HO.FLOOR_Y
  const x0 = cx - h, z0 = cz - h, x1 = cx + h - 1, z1 = cz + h - 1
  const layers = [[y - 3, ArpgHoBlocks.STONE], [y - 2, ArpgHoBlocks.DIRT], [y - 1, ArpgHoBlocks.DIRT], [y, ArpgHoBlocks.GRASS_BLOCK]]
  layers.forEach(([ly, block]) => {
    var state = block.defaultBlockState()
    for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) level.setBlock(new ArpgHoBlockPos(x, ly, z), state, 2)
  })
  // lanterns on posts at the four corners mark the edge
  ;[[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1]].forEach(([x, z]) => {
    level.setBlock(new ArpgHoBlockPos(x, y + 1, z), ArpgHoBlocks.SPRUCE_FENCE.defaultBlockState(), 3)
    level.setBlock(new ArpgHoBlockPos(x, y + 2, z), ArpgHoBlocks.LANTERN.defaultBlockState(), 3)
  })
  const got = String(level.getBlock(cx, y, cz).id)
  if (got !== 'minecraft:grass_block') console.error(`[hideout] island at ${cx} ${cz}: centre block is ${got}`)
  return got === 'minecraft:grass_block'
}

// The player's plot slot, assigning and building one if needed. -1 if the dimension is missing, -2 if the
// island could not be placed (nobody is sent into the void).
const arpgHoEnsure = (server, uuid, name) => {
  const level = arpgHoLevel(server)
  if (!level) return -1
  const slots = arpgHoSlots(server)
  if (name) arpgHoNames(server).putString(uuid, name)
  let slot
  if (slots.contains(uuid)) slot = slots.getInt(uuid)
  else {
    var pd = server.persistentData
    slot = pd.getInt('arpg_hideout_next')
    if (slot === ARPG_HO.TEST_SLOT) slot++
    pd.putInt('arpg_hideout_next', slot + 1)
    slots.putInt(uuid, slot)
    ARPG_HO_CACHE.owner = null
    console.info(`[hideout] plot ${slot} assigned to ${name || uuid}`)
  }
  const built = arpgHoBuilt(server)
  if (!built.getBoolean(String(slot))) {
    var c = arpgHoCentre(slot)
    if (!arpgHoBuildAt(server, level, c.x, c.z)) { console.error(`[hideout] plot ${slot} at ${c.x} ${c.z}: the island was not placed`); return -2 }
    built.putBoolean(String(slot), true)
  }
  // every plot gets a Stash, older plots included (arpg_stash.js); a failure here never blocks the hideout
  try { arpgPsHideoutEnsure(server, level, slot) } catch (e) { console.error(`[hideout] plot ${slot} stash: ${e}`) }
  // and a Gemcutter's Bench beside the Stash (arpg_gems.js)
  try { arpgGmHideoutEnsure(server, level, slot) } catch (e) { console.error(`[hideout] plot ${slot} bench: ${e}`) }
  // and a Map Device near it (arpg_maps.js)
  try { arpgMpHideoutEnsure(server, level, slot) } catch (e) { console.error(`[hideout] plot ${slot} map device: ${e}`) }
  return slot
}

// Where people arrive in the plot of `slot` owned by `owner` (a player, online): their /hideout setspawn
// if it is still inside the plot, else the first free spot above the centre.
const arpgHoSpawn = (level, slot, owner) => {
  const c = arpgHoCentre(slot)
  const pd = owner ? owner.persistentData : null
  if (pd && pd.contains('arpg_ho_spawn')) {
    var s = pd.getCompound('arpg_ho_spawn')
    if (s.getInt('slot') === slot) return { x: s.getDouble('x'), y: s.getDouble('y'), z: s.getDouble('z'), yaw: s.getFloat('yaw') }
  }
  const free = (y) => !level.getBlockState(new ArpgHoBlockPos(c.x, y, c.z)).blocksMotion()
  let y = ARPG_HO.FLOOR_Y + 1
  while (y < 310 && !(free(y) && free(y + 1))) y++
  return { x: c.x + 0.5, y: y, z: c.z + 0.5, yaw: 0 }
}

// Uses vanilla /tp (run as the server) rather than a Java teleportTo overload picked by the script engine.
// Returns true when the player ended up in that level.
const arpgHoTeleport = (player, level, s) => {
  if (player.isPassenger()) player.stopRiding()
  player.fallDistance = 0
  const dim = String(level.dimension)
  arpgRun(player.server, `execute in ${dim} run tp ${player.uuid} ${Number(s.x).toFixed(2)} ${Number(s.y).toFixed(2)} ${Number(s.z).toFixed(2)} ${Number(s.yaw).toFixed(1)} 0`)
  return String(player.level.dimension) === dim
}

// Remembers where to send the player back to, unless they are already in a hideout.
const arpgHoSaveReturn = (player) => {
  if (arpgHoInHideout(player)) return
  const t = new ArpgHoCompound()
  t.putString('dim', String(player.level.dimension))
  t.putDouble('x', player.x); t.putDouble('y', player.y); t.putDouble('z', player.z)
  t.putFloat('yaw', player.yaw)
  player.persistentData.put('arpg_ho_ret', t)
}

// Sends the player back to where they entered the hideouts from (Lanternfall's plaza if unknown).
const arpgHoSendBack = (player, msg) => {
  const server = player.server
  delete ARPG_HO_VISIT[String(player.uuid)]
  const pd = player.persistentData
  let level = null, s = null
  if (pd.contains('arpg_ho_ret')) {
    var r = pd.getCompound('arpg_ho_ret')
    var dim = String(r.getString('dim'))
    server.getAllLevels().forEach(l => { if (String(l.dimension) === dim && dim !== ARPG_HO.DIM) level = l })
    s = { x: r.getDouble('x'), y: r.getDouble('y'), z: r.getDouble('z'), yaw: r.getFloat('yaw') }
  }
  if (!level) {
    level = server.overworld()
    var sp = arpgTownSpot(server, 'spawn')
    var w = level.sharedSpawnPos
    s = sp ? { x: sp.x + 0.5, y: sp.y, z: sp.z + 0.5, yaw: 0 } : { x: w.x + 0.5, y: w.y, z: w.z + 0.5, yaw: 0 }
  }
  pd.remove('arpg_ho_ret')
  arpgHoTeleport(player, level, s)
  if (msg) player.tell(msg)
}

// Why the player can't leave for a hideout right now, or null.
const arpgHoBlocked = (player) => {
  if (!player.isAlive()) return 'You are dead.'
  if (player.persistentData.contains('arpg_arena_slot')) return 'Finish your trial first.'
  if (arpgMpIn(player)) return 'Leave the map first: step back onto its portal pad, or use /map leave.'
  if (!arpgHoInHideout(player) && player.getLastHurtByMob() != null) return 'You are in combat. Get clear of monsters for a few seconds first.'
  return null
}

// ---------------------------------------------------------------- commands
const arpgHoNoDim = (player, slot) => {
  if (slot === -2) { player.tell(Text.red('Your hideout could not be built. Try again, and tell an admin if it keeps failing.')); return 0 }
  player.tell(Text.red('The hideout realm is not loaded on this server. Tell an admin (see the server log).'))
  console.error(`[hideout] dimension ${ARPG_HO.DIM} is missing: is kubejs/data/arpg/dimension/hideouts.json on the server?`)
  return 0
}

const arpgHoGo = (player) => {
  const server = player.server
  const why = arpgHoBlocked(player)
  if (why) { player.tell(Text.red(why)); return 0 }
  const me = String(player.uuid)
  const slot = arpgHoEnsure(server, me, player.username)
  if (slot < 0) return arpgHoNoDim(player, slot)
  arpgHoSaveReturn(player)
  delete ARPG_HO_VISIT[me]
  const level = arpgHoLevel(server)
  arpgHoTeleport(player, level, arpgHoSpawn(level, slot, player))
  player.tell(Text.gold('Welcome to your hideout. ').append(Text.gray('Only you can build or open things here. '))
    .append(Text.yellow('[Leave]').clickRunCommand('/hideout leave')).append(Text.gray(' or invite a friend with '))
    .append(Text.yellow('/hideout invite <name>').clickSuggestCommand('/hideout invite ')))
  return 1
}

const arpgHoLeave = (player) => {
  if (!arpgHoInHideout(player)) { player.tell(Text.gray('You are not in a hideout.')); return 0 }
  arpgHoSendBack(player, Text.gray('You leave the hideout.'))
  return 1
}

const arpgHoInvite = (player, target) => {
  const server = player.server
  if (target === player || String(target.uuid) === String(player.uuid)) { player.tell(Text.gray('That is you.')); return 0 }
  const me = String(player.uuid), them = String(target.uuid)
  if (ARPG_HO_VISIT[them] === me) { player.tell(Text.gray(`${target.username} is already in your hideout.`)); return 0 }
  ARPG_HO_INVITES[them] = { host: me, name: player.username, until: server.tickCount + ARPG_HO.INVITE_TICKS }
  target.tell(Text.gold(`${player.username} invites you to their hideout. `)
    .append(Text.green('[Accept]').clickRunCommand('/hideout accept')).append(' ')
    .append(Text.red('[Decline]').clickRunCommand('/hideout decline'))
    .append(Text.gray(' (or type /hideout accept, within 2 minutes)')))
  player.tell(Text.gray(`Invite sent to ${target.username}. It lasts 2 minutes.`))
  return 1
}

const arpgHoAccept = (player) => {
  const server = player.server
  const me = String(player.uuid)
  const inv = ARPG_HO_INVITES[me]
  if (!inv || inv.until < server.tickCount) { delete ARPG_HO_INVITES[me]; player.tell(Text.gray('You have no hideout invite waiting.')); return 0 }
  const host = arpgHoOnline(server, inv.host)
  if (!host) { delete ARPG_HO_INVITES[me]; player.tell(Text.gray(`${inv.name} is not online any more.`)); return 0 }
  const why = arpgHoBlocked(player)
  if (why) { player.tell(Text.red(why)); return 0 }   // the invite stays: accept again when clear
  delete ARPG_HO_INVITES[me]
  const slot = arpgHoEnsure(server, inv.host, host.username)
  if (slot < 0) return arpgHoNoDim(player, slot)
  arpgHoSaveReturn(player)
  ARPG_HO_VISIT[me] = inv.host
  const level = arpgHoLevel(server)
  arpgHoTeleport(player, level, arpgHoSpawn(level, slot, host))
  player.tell(Text.gold(`You are a guest in ${host.username}'s hideout. `).append(Text.gray('Look, but only they can touch. '))
    .append(Text.yellow('[Leave]').clickRunCommand('/hideout leave')))
  host.tell(Text.gold(`${player.username} joined your hideout.`))
  return 1
}

const arpgHoDecline = (player) => {
  const me = String(player.uuid)
  const inv = ARPG_HO_INVITES[me]
  if (!inv) { player.tell(Text.gray('You have no hideout invite waiting.')); return 0 }
  delete ARPG_HO_INVITES[me]
  player.tell(Text.gray('Invite declined.'))
  const host = arpgHoOnline(player.server, inv.host)
  if (host) host.tell(Text.gray(`${player.username} declined your hideout invite.`))
  return 1
}

const arpgHoKick = (player, target) => {
  const server = player.server
  const me = String(player.uuid)
  let n = 0
  server.players.forEach(p => {
    var u = String(p.uuid)
    if (target && u !== String(target.uuid)) return
    if (ARPG_HO_INVITES[u] && ARPG_HO_INVITES[u].host === me) delete ARPG_HO_INVITES[u]
    if (ARPG_HO_VISIT[u] !== me) return
    if (arpgHoInHideout(p)) arpgHoSendBack(p, Text.gray(`${player.username} asked you to leave their hideout.`))
    delete ARPG_HO_VISIT[u]
    n++
  })
  player.tell(Text.gray(n ? `${n} guest(s) sent home.` : 'Nobody to send home.'))
  return n
}

const arpgHoSetSpawn = (player) => {
  const slot = arpgHoSlotAt(Math.floor(player.x), Math.floor(player.z))
  if (!arpgHoInHideout(player) || slot < 0 || arpgHoOwnerOf(player.server, slot) !== String(player.uuid)) {
    player.tell(Text.red('Stand in your own hideout to set where people arrive.'))
    return 0
  }
  const t = new ArpgHoCompound()
  t.putInt('slot', slot)
  t.putDouble('x', player.x); t.putDouble('y', player.y); t.putDouble('z', player.z)
  t.putFloat('yaw', player.yaw)
  player.persistentData.put('arpg_ho_spawn', t)
  player.tell(Text.green('You and your guests now arrive here.'))
  return 1
}

// Runs a /hideout subcommand. A script error is logged with its stack and reported to the player in plain
// words, instead of Brigadier's bare "An unexpected error occurred".
const arpgHoSafe = (name, ctx, fn) => {
  const player = ctx.source.playerOrException
  try {
    return fn(player)
  } catch (e) {
    console.error(`[hideout] /hideout ${name} failed for ${player.username}: ${e}${e && e.stack ? '\n' + e.stack : ''}`)
    player.tell(Text.red(`/hideout ${name} hit a script error: ${e}. It is in the server log; please report it.`))
    return 0
  }
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  event.register(
    Commands.literal('hideout')
      .executes(ctx => arpgHoSafe('', ctx, arpgHoGo))
      .then(Commands.literal('leave').executes(ctx => arpgHoSafe('leave', ctx, arpgHoLeave)))
      .then(Commands.literal('accept').executes(ctx => arpgHoSafe('accept', ctx, arpgHoAccept)))
      .then(Commands.literal('decline').executes(ctx => arpgHoSafe('decline', ctx, arpgHoDecline)))
      .then(Commands.literal('setspawn').executes(ctx => arpgHoSafe('setspawn', ctx, arpgHoSetSpawn)))
      .then(Commands.literal('movestash').executes(ctx => arpgHoSafe('movestash', ctx, arpgPsMoveHideoutStash)))
      .then(Commands.literal('invite')
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .executes(ctx => arpgHoSafe('invite', ctx, p => arpgHoInvite(p, Arguments.PLAYER.getResult(ctx, 'target'))))))
      .then(Commands.literal('kick')
        .executes(ctx => arpgHoSafe('kick', ctx, p => arpgHoKick(p, null)))
        .then(Commands.argument('target', Arguments.PLAYER.create(event))
          .executes(ctx => arpgHoSafe('kick', ctx, p => arpgHoKick(p, Arguments.PLAYER.getResult(ctx, 'target'))))))
  )
})

// ---------------------------------------------------------------- who may be where
// Twice a second: everyone in the hideout dimension must be in their own plot or a plot they were invited to.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 10 !== 3) return
  const level = arpgHoLevel(server)
  if (!level) return
  const here = {}
  level.players.forEach(p => { here[String(p.uuid)] = true })
  Object.keys(ARPG_HO_VISIT).forEach(u => { if (!here[u]) delete ARPG_HO_VISIT[u] })   // left (or logged out)
  Object.keys(ARPG_HO_INVITES).forEach(u => { if (ARPG_HO_INVITES[u].until < server.tickCount) delete ARPG_HO_INVITES[u] })
  level.players.forEach(p => {
    if (arpgHoExempt(p)) return
    var me = String(p.uuid)
    var slot = arpgHoSlotAt(Math.floor(p.x), Math.floor(p.z))
    var owner = arpgHoOwnerOf(server, slot)
    var visiting = ARPG_HO_VISIT[me]
    if (p.y < ARPG_HO.VOID_Y || slot < 0 || !owner) {
      // fell off or flew past the edge: back to the spawn of the plot they belong in
      var home = visiting || me
      var slots = arpgHoSlots(server)
      var hs = slots.contains(home) ? slots.getInt(home) : -1
      if (hs < 0) { arpgHoSendBack(p, null); return }
      arpgHoTeleport(p, level, arpgHoSpawn(level, hs, arpgHoOnline(server, home)))
      p.setStatusMessage(Text.gray('That is the edge of the hideout.'))
      return
    }
    if (owner === me) { delete ARPG_HO_VISIT[me]; return }
    if (visiting === owner && arpgHoOnline(server, owner)) return
    arpgHoSendBack(p, Text.gray(arpgHoOnline(server, owner)
      ? `You are not invited to ${arpgHoNameOf(server, owner)}'s hideout.`
      : `${arpgHoNameOf(server, owner)} is offline, so you were sent back.`))
  })
})

// ---------------------------------------------------------------- protection
// True when this player may change or use things at (x, z) of a hideout: only inside their own plot.
const arpgHoMayTouch = (player, x, z) => {
  if (arpgHoExempt(player)) return true
  return arpgHoOwnerOf(player.server, arpgHoSlotAt(Math.floor(x), Math.floor(z))) === String(player.uuid)
}

const arpgHoDeny = (player, x, z) => {
  const owner = arpgHoOwnerOf(player.server, arpgHoSlotAt(Math.floor(x), Math.floor(z)))
  player.setStatusMessage(Text.gray(owner ? `Only ${arpgHoNameOf(player.server, owner)} can do that here.` : 'That is outside the hideout.'))
}

BlockEvents.broken(event => {
  const b = event.block, p = event.player
  if (!p || !arpgHoInHideout(p) || arpgHoMayTouch(p, b.x, b.z)) return
  arpgHoDeny(p, b.x, b.z)
  event.cancel()
})

BlockEvents.placed(event => {
  const b = event.block, p = event.player
  if (!p || !p.isPlayer() || !arpgHoInHideout(p) || arpgHoMayTouch(p, b.x, b.z)) return
  arpgHoDeny(p, b.x, b.z)
  event.cancel()
})

// Chests, barrels, doors, buttons, levers, crafting stations, beds, and using any item on a block.
BlockEvents.rightClicked(event => {
  const b = event.block, p = event.player
  if (!p || !arpgHoInHideout(p) || arpgHoMayTouch(p, b.x, b.z)) return
  arpgHoDeny(p, b.x, b.z)
  event.cancel()
})

// Items used in the air that change the world.
const arpgHoGuestBanned = (id) => (id.endsWith('_bucket') && id !== 'minecraft:milk_bucket') || id.endsWith('_spawn_egg') ||
  id.endsWith('_boat') || id.endsWith('_raft') || ['minecraft:flint_and_steel', 'minecraft:fire_charge'].indexOf(id) >= 0

ItemEvents.rightClicked(event => {
  const p = event.player
  if (!p || !arpgHoInHideout(p) || arpgHoMayTouch(p, p.x, p.z)) return
  if (!arpgHoGuestBanned(String(event.item.id))) return
  arpgHoDeny(p, p.x, p.z)
  event.cancel()
})

// Item frames, armor stands, animals, villagers, minecarts...
ItemEvents.entityInteracted(event => {
  const p = event.player, t = event.target
  if (!p || !t || t.isPlayer() || !arpgHoInHideout(p) || arpgHoMayTouch(p, t.x, t.z)) return
  arpgHoDeny(p, t.x, t.z)
  event.cancel()
})

// No player hurts another player in a hideout; guests hurt nothing there.
EntityEvents.beforeHurt(event => {
  const victim = event.entity
  if (!arpgHoInHideout(victim)) return
  const attacker = event.source.getActual()
  if (!attacker || !attacker.isPlayer() || attacker === victim) return
  if (victim.isPlayer() || !arpgHoMayTouch(attacker, victim.x, victim.z)) event.cancel()
})

LevelEvents.beforeExplosion(event => {
  if (String(event.level.dimension) === ARPG_HO.DIM) event.cancel()
})

// Hitting entities that aren't alive (item frames, paintings, minecarts, boats) and spells cast by guests go
// through NeoForge / Iron's Spellbooks events. Registered only if this KubeJS has NativeEvents and the class
// exists; the self-test reports whether both hooks are live.
if (typeof NativeEvents !== 'undefined') {
  try {
    NativeEvents.onEvent('net.neoforged.neoforge.event.entity.player.AttackEntityEvent', e => {
      const p = e.entity, t = e.target
      if (!p || !t || !arpgHoInHideout(p)) return
      if (t.isPlayer() ? !arpgHoExempt(p) : !arpgHoMayTouch(p, t.x, t.z)) e.setCanceled(true)
    })
    ARPG_HO_HOOKS.attack = true
  } catch (err) { console.warn(`[hideout] could not hook AttackEntityEvent: ${err}`) }
  try {
    NativeEvents.onEvent('io.redspace.ironsspellbooks.api.events.SpellPreCastEvent', e => {
      const p = e.entity
      if (!p || !p.isPlayer() || !arpgHoInHideout(p) || arpgHoMayTouch(p, p.x, p.z)) return
      p.setStatusMessage(Text.gray('Guests can\'t cast spells in someone else\'s hideout.'))
      e.setCanceled(true)
    })
    ARPG_HO_HOOKS.spell = true
  } catch (err) { console.warn(`[hideout] could not hook SpellPreCastEvent: ${err}`) }
}

// ---------------------------------------------------------------- self-test
// Data part (called from arpgStData): the dimension exists, the plot math round-trips, a test island builds.
const arpgHideoutSelftest = (st, check) => {
  const server = st.server
  const level = arpgHoLevel(server)
  check('hideout', `dimension ${ARPG_HO.DIM}`, level != null)
  check('hideout', 'NeoForge AttackEntityEvent hook', ARPG_HO_HOOKS.attack)
  check('hideout', 'Iron\'s Spellbooks SpellPreCastEvent hook', ARPG_HO_HOOKS.spell)
  const h = ARPG_HO.SIZE / 2
  ;[0, 1, 31, 32, 33, 1000].forEach(s => {
    var c = arpgHoCentre(s)
    var ok = arpgHoSlotAt(c.x, c.z) === s && arpgHoSlotAt(c.x - h, c.z - h) === s && arpgHoSlotAt(c.x + h - 1, c.z + h - 1) === s &&
      arpgHoSlotAt(c.x + h, c.z) === -1 && arpgHoSlotAt(c.x, c.z - h - 1) === -1
    check('hideout', `plot ${s} bounds`, ok)
  })
  check('hideout', 'between plots', arpgHoSlotAt(ARPG_HO.SPACING / 2, 0) === -1 && arpgHoSlotAt(-40, 0) === -1)
  if (!level) return
  const c = arpgHoCentre(ARPG_HO.TEST_SLOT)
  check('hideout', 'island builds', arpgHoBuildAt(server, level, c.x, c.z))
}

// Live part: a fake player breaks a block and hits a cow in a plot that isn't theirs (both must fail), then
// breaks the block in their own plot (must work).
// Uses the test plot (slot 1023), owned for the moment by a made-up player, and leaves it empty afterwards.
const arpgHideoutBreakTest = (ctx, done) => {
  const server = ctx.server
  const level = arpgHoLevel(server)
  if (!level) { done(['FAIL', 'no hideout dimension']); return }
  const slot = ARPG_HO.TEST_SLOT, c = arpgHoCentre(slot), y = ARPG_HO.FLOOR_Y + 1
  const slots = arpgHoSlots(server)
  const stranger = '00000000-0000-0000-0000-00000000a4b0'
  const fp = ArpgStFakePlayers.getMinecraft(level)
  const fpId = String(fp.uuid)
  const hadSlot = slots.contains(fpId) ? slots.getInt(fpId) : null
  const pos = new ArpgHoBlockPos(c.x, y, c.z)
  const res = []
  try {
    arpgHoBuildAt(server, level, c.x, c.z)
    fp.setPos(c.x + 0.5, y, c.z + 2.5)
    slots.putInt(stranger, slot); ARPG_HO_CACHE.owner = null
    arpgRun(server, `execute in ${ARPG_HO.DIM} run setblock ${c.x} ${y} ${c.z} minecraft:stone`)
    fp.gameMode.destroyBlock(pos)
    var guestBlocked = String(level.getBlock(c.x, y, c.z).id) === 'minecraft:stone'
    var cow = level.createEntity('minecraft:cow')
    cow.setPos(c.x + 3.5, y, c.z + 0.5)
    cow.setNoAi(true)
    arpgStTrack(cow)
    cow.spawn()
    cow.invulnerableTime = 0
    cow.attack(arpgStDamageSource(server, 'minecraft:player_attack', fp, fp), 4)
    var guestHurt = cow.health < cow.maxHealth
    cow.discard()
    slots.remove(stranger); slots.putInt(fpId, slot); ARPG_HO_CACHE.owner = null
    fp.gameMode.destroyBlock(pos)
    var ownerBroke = String(level.getBlock(c.x, y, c.z).id) === 'minecraft:air'
    if (!guestBlocked) res.push('a guest broke the block')
    if (guestHurt) res.push('a guest hurt an animal')
    if (!ownerBroke) res.push('the owner could not break the block')
  } catch (e) {
    res.push(`crashed: ${e}`)
  }
  slots.remove(stranger)
  if (hadSlot != null) slots.putInt(fpId, hadSlot); else slots.remove(fpId)
  ARPG_HO_CACHE.owner = null
  arpgRun(server, `execute in ${ARPG_HO.DIM} run fill ${c.x - 32} ${ARPG_HO.FLOOR_Y - 3} ${c.z - 32} ${c.x + 31} ${ARPG_HO.FLOOR_Y + 3} ${c.z + 31} minecraft:air`)
  done(res.length ? ['FAIL', res.join('; ')] : ['PASS', 'guest could not break a block or hurt an animal; owner could break it'])
}

// Live part: every step /hideout takes for a player, one at a time, so a script error names its step.
// The overworld fake player stands in for the player (teleported in place, so it never changes dimension);
// its plot assignment is removed afterwards.
const arpgHideoutCommandTest = (ctx, done) => {
  const server = ctx.server, p = ctx.player
  const level = arpgHoLevel(server)
  if (!level) { done(['FAIL', 'no hideout dimension']); return }
  const me = String(p.uuid)
  const slots = arpgHoSlots(server)
  const had = slots.contains(me) ? slots.getInt(me) : null
  const before = { x: p.x, y: p.y, z: p.z }
  const steps = []
  var slot = -1, spawn = null
  const step = (name, fn) => {
    try { fn() } catch (e) { steps.push(`${name}: ${e}`) }
  }
  step('blocked check', () => { arpgHoBlocked(p) })
  step('plot', () => { slot = arpgHoEnsure(server, me, String(p.username)); if (slot < 0) throw `no plot (${slot})` })
  step('return point', () => { arpgHoSaveReturn(p); if (!p.persistentData.contains('arpg_ho_ret')) throw 'not saved' })
  step('spawn spot', () => { spawn = arpgHoSpawn(level, Math.max(slot, 0), p); if (!(spawn.y > ARPG_HO.FLOOR_Y)) throw `y ${spawn.y}` })
  step('teleport', () => arpgHoTeleport(p, p.level, { x: before.x, y: before.y, z: before.z, yaw: 0 }))
  step('welcome message', () => {
    p.tell(Text.gold('Welcome to your hideout. ').append(Text.gray('Only you can build or open things here. '))
      .append(Text.yellow('[Leave]').clickRunCommand('/hideout leave')).append(Text.gray(' or invite a friend with '))
      .append(Text.yellow('/hideout invite <name>').clickSuggestCommand('/hideout invite ')))
  })
  p.persistentData.remove('arpg_ho_ret')
  if (had != null) slots.putInt(me, had); else slots.remove(me)
  ARPG_HO_CACHE.owner = null
  done(steps.length ? ['FAIL', steps.join('; ')] : ['PASS', 'every step of /hideout ran'])
}
