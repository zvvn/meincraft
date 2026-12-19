// Item safety: items are never lost because an inventory is full or because they were dropped inside a
// protected region (Lanternfall and the realm towns).
//
// arpgGive(player, spec)  gives an item from a give-style spec ('8x minecraft:bread',
//                         'minecraft:written_book[written_book_content={...}]'). What doesn't fit goes to
//                         the player's Lost & Found stash instead of the ground. Every scripted reward
//                         (kits, quest rewards, boss drops, trial keys, jewels, uniques, lore books) uses it.
// Lost & Found            a list of saved stacks in the player's persistent data. It is delivered back into
//                         the inventory as soon as there is room (checked every 5 seconds and on login), and
//                         /arpg lostfound shows it or claims it by hand.
// Protected regions       ARPG_PROTECTED below. Inside one, an item a (non-builder) player drops goes straight
//                         back to their inventory (or the stash), and loose items there last 30 minutes
//                         instead of 5 (ARPG_KEPT_LIFESPAN). They used to never despawn, which let items pile
//                         up in chunks that stay loaded; items kept that way by an older version are moved
//                         onto the 30-minute clock the next time the check runs.
//
// /arpg lostfound             show what is waiting, and claim what fits

const ArpgSafeItemStack = Java.loadClass('net.minecraft.world.item.ItemStack')
const ArpgSafeListTag = Java.loadClass('net.minecraft.nbt.ListTag')
const ArpgSafeAABB = Java.loadClass('net.minecraft.world.phys.AABB')
const ArpgSafeHit = Java.loadClass('net.minecraft.world.phys.BlockHitResult')
const ArpgSafeVec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
const ArpgSafeDirection = Java.loadClass('net.minecraft.core.Direction')
const ArpgSafeHand = Java.loadClass('net.minecraft.world.InteractionHand')
const ArpgSafeBlockPos = Java.loadClass('net.minecraft.core.BlockPos')

// ---------------------------------------------------------------- protected regions
// Each region: id, a name for messages, and box(server) -> {dim, x0, z0, x1, z1} (x1/z1 exclusive), or null
// while the region doesn't exist in this world. Block, explosion, fire and mob rules for the town live in
// arpg_town.js and use arpgProtectedAt too.
const ARPG_PROTECTED = [
  {
    id: 'lanternfall', name: 'Lanternfall',
    box: (server) => {
      const t = arpgTownState(server)
      if (!t) return null
      return { dim: 'minecraft:overworld', x0: t.x, z0: t.z, x1: t.x + ARPG_TOWN.size, z1: t.z + ARPG_TOWN.size,
        y0: t.y - 8, y1: t.y + ARPG_TOWN.height + 16 }
    }
  },
  // The realm towns (arpg_realm_towns.js). Their outlines aren't square: `inside` keeps the rules to the tiles.
  {
    id: 'cinderhold', name: 'Cinderhold',
    box: (server) => arpgRtBox(server, 'cinderhold'),
    inside: (server, x, z, pad) => { const c = arpgRtState(server, 'cinderhold'); return !!c && arpgRtOnTiles('cinderhold', c, x, z, pad) }
  },
  {
    id: 'duskmere', name: 'Duskmere Court',
    box: (server) => arpgRtBox(server, 'duskmere'),
    inside: (server, x, z, pad) => { const c = arpgRtState(server, 'duskmere'); return !!c && arpgRtOnTiles('duskmere', c, x, z, pad) }
  }
]

// The protected region at this spot (pad widens it), or null.
const arpgProtectedAt = (level, x, z, pad) => {
  const dim = String(level.dimension)
  const p = pad || 0
  for (var i = 0; i < ARPG_PROTECTED.length; i++) {
    var r = ARPG_PROTECTED[i]
    var b = r.box(level.server)
    if (b && b.dim === dim && x >= b.x0 - p && x < b.x1 + p && z >= b.z0 - p && z < b.z1 + p &&
      (!r.inside || r.inside(level.server, x, z, p))) return r
  }
  return null
}

// ---------------------------------------------------------------- stacks and the stash
// An ItemStack from a give-style spec, or null if the spec doesn't parse.
const arpgStack = (spec) => {
  try {
    var st = Item.of(spec)
    return (st && !st.isEmpty()) ? st.copy() : null
  } catch (e) {
    console.error(`[safety] could not read item '${spec}': ${e}`)
    return null
  }
}

const arpgStashList = (player) => {
  const pd = player.persistentData
  if (!pd.contains('arpg_stash')) pd.put('arpg_stash', new ArpgSafeListTag())
  return pd.getList('arpg_stash', 10)
}

const arpgStashCount = (player) => player.persistentData.contains('arpg_stash') ? arpgStashList(player).size() : 0

const arpgStashPut = (player, stack, quiet) => {
  if (!stack || stack.isEmpty()) return
  arpgStashList(player).add(stack.save(player.server.registryAccess()))
  console.info(`[safety] ${player.username}: ${stack.count}x ${stack.id} kept in Lost & Found`)
  if (!quiet) {
    player.tell(Text.gold(`Your inventory is full: ${stack.count}x `).append(stack.hoverName).append(Text.gold(
      ' is waiting in your Lost & Found. It comes back as soon as you have room, or use ')).append(
      Text.yellow('/arpg lostfound').clickRunCommand('/arpg lostfound')))
  }
}

// Puts as much of `stack` into the inventory as fits. Returns what is left (possibly empty).
const arpgInvAdd = (player, stack) => {
  player.inventory.add(stack)   // vanilla Inventory.add shrinks the stack by what it placed
  return stack
}

// Gives `spec` (string) or an ItemStack. Never drops anything on the ground.
const arpgGive = (player, spec) => {
  const stack = typeof spec === 'string' ? arpgStack(spec) : spec.copy()
  if (!stack) { player.tell(Text.red(`Could not create item ${spec}. Please report this.`)); return false }
  const left = arpgInvAdd(player, stack)
  if (!left.isEmpty()) arpgStashPut(player, left, false)
  player.inventoryMenu.broadcastChanges()
  return true
}

// Gives back an ItemStack the player put somewhere a tick ago (the button screens). If the player logged out
// in between, their data is already saved: drop it where they stood instead, as vanilla does on logout.
const arpgGiveBack = (player, stack) => {
  const now = player.isRemoved() ? arpgHoOnline(player.server, String(player.uuid)) : player
  if (now) arpgGive(now, stack)
  else player.drop(stack, false)
}

// Moves stash entries into the inventory while they fit. Returns [delivered, still waiting].
const arpgStashDeliver = (player) => {
  if (arpgStashCount(player) === 0) return [0, 0]
  const reg = player.server.registryAccess()
  const list = arpgStashList(player)
  const keep = []
  var got = 0
  for (var i = 0; i < list.size(); i++) {
    var st = ArpgSafeItemStack.parse(reg, list.get(i)).orElse(ArpgSafeItemStack.EMPTY)
    if (st.isEmpty()) { keep.push(list.get(i)); continue }   // unreadable (mod removed?): keep it, never drop it
    var before = st.count
    arpgInvAdd(player, st)
    if (st.count < before) got++
    if (!st.isEmpty()) keep.push(st.save(reg))
  }
  list.clear()
  keep.forEach(t => list.add(t))
  if (got) player.inventoryMenu.broadcastChanges()
  return [got, keep.length]
}

PlayerEvents.tick(event => {
  const p = event.player
  if (p.tickCount % 100 !== 13 || !p.isAlive() || arpgStashCount(p) === 0) return
  if (p.inventory.getFreeSlot() < 0) return
  const r = arpgStashDeliver(p)
  if (r[0]) p.tell(Text.green(`Lost & Found: ${r[0]} item stack(s) returned to your inventory.` + (r[1] ? ` ${r[1]} still waiting.` : '')))
})

PlayerEvents.loggedIn(event => {
  const n = arpgStashCount(event.player)
  if (n) event.player.tell(Text.gold(`${n} item stack(s) wait in your Lost & Found: `).append(Text.yellow('/arpg lostfound').clickRunCommand('/arpg lostfound')))
})

const arpgStashCommand = (player) => {
  const n = arpgStashCount(player)
  if (!n) { player.tell(Text.gray('Your Lost & Found is empty.')); return 0 }
  const r = arpgStashDeliver(player)
  player.tell(Text.gold(`Lost & Found: ${r[0]} returned, ${r[1]} still waiting.`))
  if (r[1]) {
    var reg = player.server.registryAccess()
    var list = arpgStashList(player)
    for (var i = 0; i < list.size(); i++) {
      var st = ArpgSafeItemStack.parse(reg, list.get(i)).orElse(ArpgSafeItemStack.EMPTY)
      player.tell(Text.gray(' - ').append(st.isEmpty() ? Text.gray('(an item from a missing mod)') : Text.of(`${st.count}x `).append(st.hoverName)))
    }
    player.tell(Text.gray('Free up some inventory space and run it again (or wait: it is checked every few seconds).'))
  }
  return 1
}

// ---------------------------------------------------------------- dropping items in protected regions
// Ops in creative mode (builders) may drop items as usual.
const arpgSafeExempt = (player) => player.hasPermissions(2) && player.isCreative()

const arpgReturnDrop = (player, ie) => {
  if (!ie || ie.isRemoved()) return
  // Vanilla drops the cursor item and the 2x2 crafting grid when a player logs out (after their data is saved)
  // or respawns (the old entity goes away). Give it to the player as they are now; if they are offline, leave
  // it on the ground (it lasts 30 minutes here), since anything put in the old entity's data would be lost.
  if (player.isRemoved()) player = arpgHoOnline(player.server, String(player.uuid))
  if (!player) return
  const stack = ie.item.copy()
  ie.discard()
  if (!player.isAlive() || player.isRemoved()) { arpgStashPut(player, stack, false); return }
  const left = arpgInvAdd(player, stack)
  if (!left.isEmpty()) arpgStashPut(player, left, false)
  player.inventoryMenu.broadcastChanges()
}

ItemEvents.dropped(event => {
  const p = event.player
  const ie = event.itemEntity
  if (!p || !ie || p.level.isClientSide() || arpgSafeExempt(p)) return
  const r = arpgProtectedAt(p.level, ie.x, ie.z, 2)
  if (!r) return
  p.setStatusMessage(Text.gray(`Items can't be dropped in ${r.name}: it went back to your inventory.`))
  p.server.scheduleInTicks(1, () => arpgReturnDrop(p, ie))
})

// Every 5 seconds: loose items inside a protected region (mob loot from a fight in town, a death) last
// ARPG_KEPT_LIFESPAN ticks there, counted from when they dropped. NeoForge's ItemEntity.lifespan (6000 by
// default) is the age at which an item despawns; it is set again on every pass, because a restart may reset it.
const ARPG_KEPT_LIFESPAN = 36000   // 30 minutes
const ARPG_ITEM_FROZEN_AGE = -32768  // ItemEntity.setUnlimitedLifetime(): the age never advances

// Puts one item entity on the protected-region clock. Returns true when it changed anything.
const arpgKeepItem = (e, dim) => {
  var changed = false
  if (e.getAge() === ARPG_ITEM_FROZEN_AGE) {
    // kept forever by an older version: restart its clock (age is private; the save data key is Age)
    arpgRun(e.server, `execute in ${dim} run data merge entity ${e.uuid} {Age:0s}`)
    changed = true
  }
  if (e.lifespan !== ARPG_KEPT_LIFESPAN) { e.lifespan = ARPG_KEPT_LIFESPAN; changed = true }
  if (!e.persistentData.getBoolean('arpg_kept')) { e.persistentData.putBoolean('arpg_kept', true); changed = true }
  return changed
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 100 !== 41) return
  ARPG_PROTECTED.forEach(r => {
    var b = r.box(server)
    if (!b) return
    var level = null
    server.getAllLevels().forEach(l => { if (String(l.dimension) === b.dim) level = l })
    if (!level) return
    level.getEntitiesWithin(new ArpgSafeAABB(b.x0, b.y0, b.z0, b.x1, b.y1, b.z1)).forEach(e => {
      if (arpgTypeId(e) !== 'minecraft:item') return
      try { arpgKeepItem(e, b.dim) } catch (err) { console.error(`[safety] keeping an item in ${r.name} failed: ${err}`) }
    })
  })
})

// ---------------------------------------------------------------- self-test (called from arpgStData)
// Every give-style spec the scripts use must parse into the right item, and the stash must round-trip.
const arpgSafetySelftest = (st, check) => {
  const server = st.server
  const reg = server.registryAccess()
  const specs = {
    bread: '8x minecraft:bread',
    book: arpgBookSpec(['firebolt', 'icicle']),
    jewel: arpgJewelSpec(1),
    lore: arpgLoreSpec(Object.keys(ARPG_LORE)[0])
  }
  Object.keys(ARPG_UNIQUES).forEach(id => { specs['unique ' + id] = ARPG_UNIQUES[id].give })
  Object.keys(specs).forEach(k => {
    var sp = specs[k]
    var s = arpgStack(sp)
    var want = String(sp).replace(/^\d+x /, '').split('[')[0]
    var ok = s != null && String(s.id) === want
    if (ok && sp.indexOf('[') >= 0) ok = s.getComponentsPatch().size() > 0   // the components were read
    check('give spec', k, ok)
  })
  const bread = arpgStack('8x minecraft:bread')
  check('give spec', 'bread count 8', bread != null && bread.count === 8)
  // Stash round trip through NBT, and a full-inventory give on a fake player.
  const unique = arpgStack(ARPG_UNIQUES[Object.keys(ARPG_UNIQUES)[0]].give)
  const back = ArpgSafeItemStack.parse(reg, unique.save(reg)).orElse(ArpgSafeItemStack.EMPTY)
  check('stash', 'round trip keeps components', ArpgSafeItemStack.isSameItemSameComponents(unique, back))
  try {
    var fp = ArpgStFakePlayers.getMinecraft(server.overworld())
    var inv = fp.inventory
    inv.clearContent()
    fp.persistentData.remove('arpg_stash')
    for (var i = 0; i < 36; i++) inv.setItem(i, Item.of('minecraft:stick'))   // full of single sticks
    arpgGive(fp, '3x minecraft:diamond')
    check('stash', 'full inventory: give goes to Lost & Found', arpgStashCount(fp) === 1)
    inv.setItem(5, ArpgSafeItemStack.EMPTY)
    var r = arpgStashDeliver(fp)
    check('stash', 'delivered when there is room', r[0] === 1 && r[1] === 0 && String(inv.getItem(5).id) === 'minecraft:diamond' && inv.getItem(5).count === 3)
    inv.clearContent()
    fp.persistentData.remove('arpg_stash')
  } catch (e) {
    check('stash', 'fake player give (' + e + ')', false)
  }
  const sp = arpgTownSpot(server, 'spawn')
  check('protected', 'lanternfall region', sp != null && arpgProtectedAt(server.overworld(), sp.x, sp.z, 0) != null)
}

// Live test (fake player only, it empties the inventory): an item dropped in town comes back.
const arpgSafetyDropTest = (ctx, done) => {
  var p = ctx.player
  if (!arpgProtectedAt(p.level, p.x, p.z, 0)) { done(['SKIP', 'the test player is not inside a protected region']); return }
  p.inventory.clearContent()
  var ie = p.drop(Item.of('minecraft:emerald'), false)
  if (!ie) { done(['FAIL', 'the drop was cancelled before the item entity existed']); return }
  ctx.server.scheduleInTicks(5, () => {
    var n = 0
    for (var i = 0; i < 36; i++) { var it = p.inventory.getItem(i); if (String(it.id) === 'minecraft:emerald') n += it.count }
    var left = ie.isRemoved() ? 0 : 1
    p.inventory.clearContent()
    if (n === 1 && !left) done(['PASS', 'the dropped emerald went back to the inventory'])
    else done(['FAIL', `emeralds in inventory: ${n}, item entity still on the ground: ${left ? 'yes' : 'no'}`])
  })
}

// Live test: a loose item (not dropped by a player) lying in town is still there 3 seconds later.
// Before 0.4.1 items in town vanished as they landed; this catches whatever removed them.
const arpgSafetyLooseItemTest = (ctx, done) => {
  var p = ctx.player
  if (!arpgProtectedAt(p.level, p.x, p.z, 0)) { done(['SKIP', 'the test player is not inside a protected region']); return }
  var ie = ctx.level.createEntity('minecraft:item')
  ie.setItem(Item.of('minecraft:emerald'))
  ie.setPos(ctx.x, ctx.y + 2, ctx.z)
  ie.spawn()
  // the 30-minute clock: an item kept forever by an older version is moved onto it too
  ie.setUnlimitedLifetime()
  var dim = String(ctx.level.dimension)
  var keptErr = ''
  try { arpgKeepItem(ie, dim) } catch (e) { keptErr = String(e) }
  ctx.server.scheduleInTicks(60, () => {
    var alive = !ie.isRemoved()
    var onGround = ie.onGround()
    var life = alive ? ie.lifespan : -1, age = alive ? ie.getAge() : 0
    ie.discard()
    if (!alive) { done(['FAIL', 'a loose item in town was removed within 3 seconds']); return }
    if (keptErr) { done(['FAIL', `the item is still there, but putting it on the 30-minute clock failed: ${keptErr}`]); return }
    if (life !== ARPG_KEPT_LIFESPAN || age === ARPG_ITEM_FROZEN_AGE || age < 0) {
      done(['FAIL', `the item is still there, but its despawn clock is wrong: lifespan ${life} (want ${ARPG_KEPT_LIFESPAN}), age ${age}`]); return
    }
    done(['PASS', `the item is still there${onGround ? ', on the ground' : ' (it has not landed)'}, despawning at age ${life} (now ${age})`])
  })
}

// Live test (fake player): placing a block in town is refused and the item stays in the hand. Uses the
// caster kit's Inscription Table (two blocks wide), which was lost this way in 0.4.1, and a plain block.
const arpgSafetyPlaceTest = (ctx, id, done) => {
  var p = ctx.player
  var sp = arpgTownSpot(ctx.server, 'spawn')
  if (!sp || !arpgProtectedAt(p.level, sp.x, sp.z, 0)) { done(['SKIP', 'the town is not placed']); return }
  p.inventory.clearContent()
  p.setItemInHand(ArpgSafeHand.MAIN_HAND, Item.of(id))
  var below = new ArpgSafeBlockPos(sp.x, sp.y - 1, sp.z)
  var hit = new ArpgSafeHit(new ArpgSafeVec3(sp.x + 0.5, sp.y, sp.z + 0.5), ArpgSafeDirection.UP, below, false)
  var before = String(ctx.level.getBlock(sp.x, sp.y, sp.z).id)
  p.gameMode.useItemOn(p, ctx.level, p.getItemInHand(ArpgSafeHand.MAIN_HAND), ArpgSafeHand.MAIN_HAND, hit)
  ctx.server.scheduleInTicks(4, () => {
    var held = p.getItemInHand(ArpgSafeHand.MAIN_HAND)
    var after = String(ctx.level.getBlock(sp.x, sp.y, sp.z).id)
    var ok = String(held.id) === id && held.count === 1 && after === before
    p.inventory.clearContent()
    done(ok ? ['PASS', 'refused, and the item is still in hand'] : ['FAIL', `hand holds ${held.count}x ${held.id}; block at the spot ${before} -> ${after}`])
  })
}
