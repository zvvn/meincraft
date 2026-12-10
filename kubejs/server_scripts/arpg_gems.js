// Skill gems: every active skill is a gem (an Iron's Spells spell and its level). Socket it at a Gemcutter's
// Bench into a weapon (1 skill) or a spellbook (one per book slot); the skill then shows on the spell bar like
// any Iron's spell. Design: the "Active skill gems" plan. Gem table: arpg_gems_data.js (tools/gen_gems.py).
//
// At a Gemcutter's Bench (one stands next to every Stash):
//   weapon or spellbook in your main hand, gem in your off hand, right-click  socket the gem
//   weapon or spellbook in your main hand, off hand empty, right-click       list its gems; click [Take out]
//   two identical gems (same skill and level), one in each hand, right-click combine into one gem a level higher
// /gems take <n>        take gem n out of the held weapon or book (only while you stand at a Bench)
//
// Iron's spell scrolls turn into gems as soon as they land in a player's inventory (loot, quests, kits, old
// worlds), so there is one system: gems. Scrolls are no longer read or cast.
//
// How it stays safe in multiplayer:
//  - Every change is one server-side step on the stacks in the player's own hands: the gem is taken from the
//    off hand and written into the held item in the same tick, and a gem taken out is written out of the item
//    before it is given. There is no shared container or open screen, so nothing can be in two places.
//  - The gem keeps its level inside the item (Iron's spell_container), so taking it out gives back the same gem.
//  - Spells Iron's builds into an item (locked, e.g. its magic swords) and Iron's unique items are never touched.
// Iron's API used (checked in Iron's Spells 1.21.1-3.16.4): ISpellContainer.get/set/create/remove,
// ISpellContainerMutable.addSpellAtIndex/removeSpellAtIndex, SpellRegistry.getSpell, SpellBook.getMaxSpellSlots,
// Utils.getPlayerSpellbookStack. A weapon's skill is in its main/off hand slot of Iron's spell bar
// (SpellSelectionManager reads both hands when the container has spellWheel on and mustEquip off).

const ArpgGmContainer = Java.loadClass('io.redspace.ironsspellbooks.api.spells.ISpellContainer')
const ArpgGmSpells = Java.loadClass('io.redspace.ironsspellbooks.api.registry.SpellRegistry')
const ArpgGmSpellBook = Java.loadClass('io.redspace.ironsspellbooks.item.SpellBook')
const ArpgGmUnique = Java.loadClass('io.redspace.ironsspellbooks.item.UniqueItem')
const ArpgGmCasting = Java.loadClass('io.redspace.ironsspellbooks.item.CastingItem')
const ArpgGmIronsUtils = Java.loadClass('io.redspace.ironsspellbooks.api.util.Utils')
const ArpgGmTiered = Java.loadClass('net.minecraft.world.item.TieredItem')
const ArpgGmPickaxe = Java.loadClass('net.minecraft.world.item.PickaxeItem')
const ArpgGmShovel = Java.loadClass('net.minecraft.world.item.ShovelItem')
const ArpgGmHoe = Java.loadClass('net.minecraft.world.item.HoeItem')
const ArpgGmRanged = Java.loadClass('net.minecraft.world.item.ProjectileWeaponItem')
const ArpgGmTrident = Java.loadClass('net.minecraft.world.item.TridentItem')
const ArpgGmShield = Java.loadClass('net.minecraft.world.item.ShieldItem')
const ArpgGmDC = Java.loadClass('net.minecraft.core.component.DataComponents')

const ARPG_GM = {
  BLOCK: 'kubejs:gem_bench',
  ITEM: 'kubejs:skill_gem',
  SCROLL: 'irons_spellbooks:scroll',
  REACH: 6,               // blocks from the Bench you used: /gems take works
  WEAPON_SKILLS: 1        // active gems on a weapon (supports come later)
}

// In memory only: uuid -> { dim, x, y, z } of the last Bench the player used; uuids waiting for a scroll check.
const ARPG_GM_NEAR = arpgShared('gem_near', {})
const ARPG_GM_SCAN = arpgShared('gem_scan', {})

// ---------------------------------------------------------------- gems
// 'irons_spellbooks:fireball' -> 'fireball' (the ARPG_GEMS key); other namespaces keep their full id.
const arpgGmKey = (spellId) => String(spellId).startsWith('irons_spellbooks:') ? String(spellId).substring(17) : String(spellId)
const arpgGmFull = (spell) => String(spell).indexOf(':') >= 0 ? String(spell) : 'irons_spellbooks:' + spell
const arpgGmInfo = (spellId) => ARPG_GEMS[arpgGmKey(spellId)] || null

// The registered Iron's spell, or null (unknown ids give Iron's "none" spell).
const arpgGmSpell = (spellId) => {
  try {
    var s = ArpgGmSpells.getSpell(ArpgRL.parse(arpgGmFull(spellId)))
    return s && String(s.getSpellId()) !== 'irons_spellbooks:none' ? s : null
  } catch (e) { return null }
}

// A gem level as a plain number between 1 and the spell's max level (Iron's data-driven MAX_LEVEL, built on the
// first datapack sync to a player, which has always happened by the time a player uses a Bench).
const arpgGmMaxLevel = (spell) => {
  var m = Number(spell.getMaxLevel())
  return m > 0 ? m : 10
}
const arpgGmClamp = (spell, level) => Math.max(1, Math.min(Math.floor(Number(level)), arpgGmMaxLevel(spell)))

// Character level needed to socket a gem of this level.
const arpgGmReq = (level) => ARPG_GEM_LEVELS[Math.max(1, Math.min(level, ARPG_GEM_LEVELS.length)) - 1]

const arpgGmCap = (s) => s.charAt(0).toUpperCase() + s.substring(1)
const arpgGmJson = (text, color) => `'${JSON.stringify({ text: text, color: color || 'gray', italic: false }).replace(/'/g, "\\'")}'`

// Give spec of a gem: kubejs:skill_gem with the spell and level in custom data, the spell's name + " Gem",
// and lore with its level requirement, classes and tags.
const arpgGemSpec = (spellId, level, count) => {
  const full = arpgGmFull(spellId), info = arpgGmInfo(full)
  const ns = full.split(':')[0], path = full.split(':')[1]
  const name = JSON.stringify({ translate: `spell.${ns}.${path}`, color: 'aqua', italic: false, extra: [{ text: ' Gem' }] }).replace(/'/g, "\\'")
  const lore = [arpgGmJson(`Level ${level}  (needs character level ${arpgGmReq(level)})`, 'yellow')]
  if (info) {
    lore.push(arpgGmJson(info.classes.length ? info.classes.map(arpgGmCap).join(', ') : 'Any class', 'gold'))
    lore.push(arpgGmJson(info.tags.map(arpgGmCap).join(', ')))
  }
  lore.push(arpgGmJson('Socket it at a Gemcutter’s Bench: weapon or spellbook'))
  lore.push(arpgGmJson('in your main hand, this gem in your off hand.'))
  return `${count && count > 1 ? count + 'x ' : ''}${ARPG_GM.ITEM}[custom_data={arpg_gem:{spell:"${full}",level:${level}}},item_name='${name}',lore=[${lore.join(',')}]]`
}

// { spell: 'irons_spellbooks:fireball', level: 3 } for a skill gem stack, else null.
const arpgGemOf = (stack) => {
  if (!stack || stack.isEmpty() || String(stack.id) !== ARPG_GM.ITEM) return null
  const cd = stack.get(ArpgGmDC.CUSTOM_DATA)
  if (!cd) return null
  const t = cd.copyTag().getCompound('arpg_gem')
  const spell = String(t.getString('spell'))
  if (!spell || !arpgGmSpell(spell)) return null
  return { spell: spell, level: Math.max(1, t.getInt('level')) }
}

// ---------------------------------------------------------------- holders
// 'weapon', 'book', 'unique' (never touched) or null. Mining tools are not weapons; axes are (Epic Fight uses them).
const arpgGmKind = (stack) => {
  if (!stack || stack.isEmpty()) return null
  const it = stack.getItem()
  if (it instanceof ArpgGmUnique) return 'unique'
  if (it instanceof ArpgGmSpellBook) return 'book'
  if (it instanceof ArpgGmPickaxe || it instanceof ArpgGmShovel || it instanceof ArpgGmHoe) return null
  if (it instanceof ArpgGmTiered || it instanceof ArpgGmRanged || it instanceof ArpgGmTrident ||
      it instanceof ArpgGmShield || it instanceof ArpgGmCasting) return 'weapon'
  return null
}

const arpgGmSlotsOf = (stack, kind) => {
  if (kind === 'weapon') return ARPG_GM.WEAPON_SKILLS
  const c = ArpgGmContainer.get(stack)
  return c ? c.getMaxSpellCount() : stack.getItem().getMaxSpellSlots()
}

// The gems in a holder: [{ index, spell, level, locked }].
const arpgGmList = (stack) => {
  const out = []
  const c = ArpgGmContainer.isSpellContainer(stack) ? ArpgGmContainer.get(stack) : null
  if (!c) return out
  c.getActiveSpells().forEach(slot => {
    out.push({ index: slot.index(), spell: String(slot.getSpell().getSpellId()), level: slot.getLevel(), locked: slot.isLocked() })
  })
  return out
}

// Socket `gem` ({spell, level}) into `holder`. Changes the holder stack only; the caller removes the gem item
// and gives back what was popped. Returns { ok, msg, popped: [{spell, level}] }.
const arpgGmSocket = (holder, gem) => {
  const kind = arpgGmKind(holder)
  if (kind === 'unique') return { ok: false, msg: 'Unique items keep their own skills.' }
  if (!kind) return { ok: false, msg: 'Only weapons (swords, axes, Epic Fight weapons, bows, crossbows, tridents, shields, staves) and spellbooks take skill gems.' }
  const spell = arpgGmSpell(gem.spell)
  if (!spell) return { ok: false, msg: `Unknown skill ${gem.spell}.` }
  const level = arpgGmClamp(spell, gem.level)
  const old = arpgGmList(holder)
  if (old.some(g => g.locked)) return { ok: false, msg: 'This item’s skill is built in and cannot be changed.' }
  if (kind === 'weapon') {
    var w = ArpgGmContainer.create(ARPG_GM.WEAPON_SKILLS, true, false).mutableCopy()
    w.addSpellAtIndex(spell, level, 0, false)
    ArpgGmContainer.set(holder, w.toImmutable())
    return { ok: true, popped: old.map(g => ({ spell: g.spell, level: g.level })), msg: '' }
  }
  if (old.some(g => g.spell === String(spell.getSpellId()))) return { ok: false, msg: 'That skill is already in this spellbook.' }
  const base = ArpgGmContainer.isSpellContainer(holder) ? ArpgGmContainer.get(holder) : ArpgGmContainer.create(arpgGmSlotsOf(holder, kind), true, true)
  const b = base.mutableCopy()
  const idx = b.getNextAvailableIndex()
  if (idx < 0) return { ok: false, msg: `This spellbook is full (${b.getMaxSpellCount()} skills). Take one out first.` }
  b.addSpellAtIndex(spell, level, idx, false)
  ArpgGmContainer.set(holder, b.toImmutable())
  return { ok: true, popped: [], msg: '' }
}

// Take the gem at `index` out of `holder`. Returns { ok, msg, gem: {spell, level} }.
const arpgGmTake = (holder, index) => {
  const g = arpgGmList(holder).filter(x => x.index === index)[0]
  if (!g) return { ok: false, msg: 'There is no gem in that socket.' }
  if (g.locked) return { ok: false, msg: 'That skill is built in and cannot be taken out.' }
  const m = ArpgGmContainer.get(holder).mutableCopy()
  m.removeSpellAtIndex(index)
  if (arpgGmKind(holder) === 'weapon' && m.getActiveSpellCount() === 0) ArpgGmContainer.remove(holder)
  else ArpgGmContainer.set(holder, m.toImmutable())
  return { ok: true, gem: { spell: g.spell, level: g.level }, msg: '' }
}

// ---------------------------------------------------------------- the Bench
const arpgGmIsBench = (level, x, y, z) => String(level.getBlock(x, y, z).id) === ARPG_GM.BLOCK

const arpgGmName = (spellId) => Text.translate(`spell.${arpgGmFull(spellId).replace(':', '.')}`)

const arpgGmHelp = (player) => {
  player.tell(Text.gold('Gemcutter’s Bench: ').append(Text.gray(
    'hold a weapon or spellbook in your main hand and a skill gem in your off hand, then right-click the Bench to socket it. ' +
    'Right-click with an empty off hand to see and take out its gems. Two identical gems, one in each hand, combine into one a level higher.')))
}

// The held item's gems in chat, each with a [Take out] button.
const arpgGmPanel = (player, holder) => {
  const kind = arpgGmKind(holder)
  const gems = arpgGmList(holder)
  var msg = Text.gold(`${kind === 'book' ? 'Spellbook' : 'Weapon'} skills (${gems.length}/${arpgGmSlotsOf(holder, kind)}): `)
  if (!gems.length) msg = msg.append(Text.gray('none yet.'))
  gems.forEach(g => {
    msg = msg.append(arpgGmName(g.spell).aqua()).append(Text.gray(` ${g.level} `))
    if (g.locked) msg = msg.append(Text.darkGray('[built in] '))
    else msg = msg.append(Text.yellow('[Take out]').clickRunCommand(`/gems take ${g.index + 1}`).hover(Text.gray('Gives the gem back at its level.'))).append(' ')
  })
  player.tell(msg)
}

const arpgGmResync = (player) => { player.inventoryMenu.broadcastChanges() }

const arpgGmCombine = (player, main, off) => {
  const a = arpgGemOf(main), b = arpgGemOf(off)
  if (!a || !b || a.spell !== b.spell || a.level !== b.level) {
    player.tell(Text.yellow('Only two identical gems (same skill, same level) combine.'))
    return 0
  }
  const spell = arpgGmSpell(a.spell)
  if (a.level >= arpgGmMaxLevel(spell)) { player.tell(Text.yellow(`That gem is already at its highest level (${arpgGmMaxLevel(spell)}).`)); return 0 }
  main.shrink(1)
  off.shrink(1)
  arpgGive(player, arpgGemSpec(a.spell, a.level + 1))
  arpgGmResync(player)
  player.tell(Text.green('Combined into ').append(arpgGmName(a.spell).aqua()).append(Text.green(` level ${a.level + 1}.`)))
  console.info(`[gems] ${player.username} combined two ${a.spell} ${a.level} gems`)
  return 1
}

const arpgGmUseBench = (player) => {
  const main = player.getMainHandItem(), off = player.getOffhandItem()
  if (arpgGemOf(main) && arpgGemOf(off)) return arpgGmCombine(player, main, off)
  const kind = arpgGmKind(main)
  if (!kind) { arpgGmHelp(player); return 0 }
  const gem = arpgGemOf(off)
  if (!gem) { arpgGmPanel(player, main); return 1 }
  const need = arpgGmReq(gem.level)
  if (arpgLevel(player) < need && !player.isCreative()) {
    player.tell(Text.red(`A level ${gem.level} gem needs character level ${need}.`))
    return 0
  }
  // Iron's keeps only one copy of a spell between your book and your weapons, so never put the same one in both.
  if (kind === 'weapon') {
    var book = ArpgGmIronsUtils.getPlayerSpellbookStack(player)
    if (book && !book.isEmpty() && arpgGmList(book).some(g => g.spell === gem.spell)) {
      player.tell(Text.yellow('That skill is already in your equipped spellbook. Take it out of the book first.'))
      return 0
    }
  }
  const r = arpgGmSocket(main, gem)
  if (!r.ok) { player.tell(Text.yellow(r.msg)); return 0 }
  off.shrink(1)
  r.popped.forEach(g => arpgGive(player, arpgGemSpec(g.spell, g.level)))
  arpgGmResync(player)
  var msg = Text.green('Socketed ').append(arpgGmName(gem.spell).aqua()).append(Text.green(` level ${gem.level}.`))
  if (r.popped.length) msg = msg.append(Text.gray(' The old gem is back in your inventory.'))
  player.tell(msg)
  if (kind === 'book') player.tell(Text.gray('Equip the book in its spellbook slot to use its skills.'))
  console.info(`[gems] ${player.username} socketed ${gem.spell} ${gem.level} into ${main.id}`)
  return 1
}

BlockEvents.rightClicked(ARPG_GM.BLOCK, event => {
  const p = event.player, b = event.block
  if (!p || p.level.isClientSide()) return
  if (String(event.hand) === 'MAIN_HAND') {
    ARPG_GM_NEAR[String(p.uuid)] = { dim: String(b.level.dimension), x: b.x, y: b.y, z: b.z }
    try {
      arpgGmUseBench(p)
    } catch (e) {
      console.error(`[gems] bench for ${p.username} failed: ${e}${e && e.stack ? '\n' + e.stack : ''}`)
      p.tell(Text.red(`The Gemcutter's Bench hit a script error: ${e}. It is in the server log; please report it.`))
    }
  }
  event.cancel()
})

// Players never place a Bench (they never hold one); ops in creative can, for new towns.
BlockEvents.placed(ARPG_GM.BLOCK, event => {
  const p = event.player
  if (p && p.isPlayer() && !(p.hasPermissions(2) && p.isCreative())) event.cancel()
})

const arpgGmAtBench = (player) => {
  const at = ARPG_GM_NEAR[String(player.uuid)]
  if (!at || String(player.level.dimension) !== at.dim) return false
  const dx = player.x - (at.x + 0.5), dy = player.y - (at.y + 0.5), dz = player.z - (at.z + 0.5)
  return dx * dx + dy * dy + dz * dz <= ARPG_GM.REACH * ARPG_GM.REACH && arpgGmIsBench(player.level, at.x, at.y, at.z)
}

const arpgGmCmdTake = (player, n) => {
  if (!arpgGmAtBench(player)) { player.tell(Text.gray('Stand at a Gemcutter’s Bench first: there is one next to every Stash.')); return 0 }
  const held = player.getMainHandItem()
  if (!arpgGmKind(held)) { player.tell(Text.gray('Hold the weapon or spellbook in your main hand.')); return 0 }
  const r = arpgGmTake(held, n - 1)
  if (!r.ok) { player.tell(Text.yellow(r.msg)); return 0 }
  arpgGive(player, arpgGemSpec(r.gem.spell, r.gem.level))
  arpgGmResync(player)
  player.tell(Text.green('Took out ').append(arpgGmName(r.gem.spell).aqua()).append(Text.green(` level ${r.gem.level}.`)))
  console.info(`[gems] ${player.username} took ${r.gem.spell} ${r.gem.level} out of ${held.id}`)
  arpgGmPanel(player, held)
  return 1
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  const safe = (ctx, fn) => {
    const player = ctx.source.playerOrException
    try { return fn(player) } catch (e) {
      console.error(`[gems] /gems failed for ${player.username}: ${e}${e && e.stack ? '\n' + e.stack : ''}`)
      player.tell(Text.red(`/gems hit a script error: ${e}. It is in the server log; please report it.`))
      return 0
    }
  }
  event.register(
    Commands.literal('gems')
      .executes(ctx => safe(ctx, p => { arpgGmHelp(p); return 1 }))
      .then(Commands.literal('take')
        .then(Commands.argument('socket', Arguments.INTEGER.create(event))
          .executes(ctx => safe(ctx, p => arpgGmCmdTake(p, Arguments.INTEGER.getResult(ctx, 'socket'))))))
  )
})

// ---------------------------------------------------------------- scrolls become gems
// The gem spec for a scroll stack (same spell, level and count), or null if it holds no known spell.
const arpgGmFromScroll = (stack) => {
  if (!stack || stack.isEmpty() || String(stack.id) !== ARPG_GM.SCROLL || !ArpgGmContainer.isSpellContainer(stack)) return null
  const d = ArpgGmContainer.get(stack).getSpellAtIndex(0)
  const id = String(d.getSpell().getSpellId())
  if (id === 'irons_spellbooks:none') return null
  return arpgGemSpec(id, Math.max(1, d.getLevel()), stack.count)
}

// Turns every scroll in the player's inventory (bags, hotbar, armor, off hand) into gems, in place.
const arpgGmConvertScrolls = (player) => {
  if (player.isCreative()) return 0
  const inv = player.inventory
  var n = 0
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var st = inv.getItem(i)
    if (st.isEmpty() || String(st.id) !== ARPG_GM.SCROLL) continue
    var spec = arpgGmFromScroll(st)
    var gem = spec ? arpgStack(spec) : null
    if (!gem) continue
    inv.setItem(i, gem)
    n += gem.count
  }
  if (n > 0) {
    arpgGmResync(player)
    player.tell(Text.aqua(`${n} spell scroll${n > 1 ? 's' : ''} became skill gem${n > 1 ? 's' : ''}. `)
      .append(Text.gray('Socket gems into a weapon or spellbook at a Gemcutter’s Bench.')))
  }
  return n
}

PlayerEvents.inventoryChanged(ARPG_GM.SCROLL, event => { ARPG_GM_SCAN[String(event.player.uuid)] = true })
PlayerEvents.loggedIn(event => { ARPG_GM_SCAN[String(event.player.uuid)] = true })

// A scroll is never cast or read: using one converts it.
ItemEvents.rightClicked(ARPG_GM.SCROLL, event => {
  const p = event.player
  if (!p || p.level.isClientSide() || p.isCreative()) return
  ARPG_GM_SCAN[String(p.uuid)] = true
  event.cancel()
})

ServerEvents.tick(event => {
  const keys = Object.keys(ARPG_GM_SCAN)
  if (!keys.length) return
  const online = {}
  event.server.players.forEach(p => { online[String(p.uuid)] = p })
  keys.forEach(u => {
    delete ARPG_GM_SCAN[u]
    var p = online[u]
    if (!p) return
    try { arpgGmConvertScrolls(p) } catch (e) { console.error(`[gems] scroll conversion for ${p.username} failed: ${e}`) }
  })
})

// ---------------------------------------------------------------- where Benches stand
// Next to a Stash at (sx, sy, sz): the first free spot of the four sides, then two blocks out. Never replaces a block.
const arpgGmPlaceNear = (level, sx, sy, sz) => {
  const spots = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]
  for (var i = 0; i < spots.length; i++) {
    var x = sx + spots[i][0], z = sz + spots[i][1]
    if (arpgGmIsBench(level, x, sy, z)) return { x: x, y: sy, z: z }
  }
  for (var j = 0; j < spots.length; j++) {
    var x2 = sx + spots[j][0], z2 = sz + spots[j][1]
    if (!arpgPsFreeSpot(level, x2, sy, z2)) continue
    level.getBlock(x2, sy, z2).set(ARPG_GM.BLOCK)
    if (arpgGmIsBench(level, x2, sy, z2)) return { x: x2, y: sy, z: z2 }
  }
  return null
}

// Every hideout plot with a Stash gets a Bench beside it (called from arpg_hideout.js on each visit).
const arpgGmHideoutEnsure = (server, level, slot) => {
  const done = arpgHoTag(server, 'arpg_hideout_bench')
  if (done.getBoolean(String(slot))) return 'done before'
  const st = arpgPsHoTag(server)
  if (!st.contains(String(slot))) return 'no stash'
  const s = st.getCompound(String(slot))
  const at = arpgGmPlaceNear(level, s.getInt('x'), s.getInt('y'), s.getInt('z'))
  done.putBoolean(String(slot), true)
  if (!at) { console.warn(`[gems] plot ${slot}: no free spot for the Bench next to the Stash`); return 'no room' }
  console.info(`[gems] plot ${slot}: Bench at ${at.x} ${at.y} ${at.z}`)
  return 'placed'
}

// Lanternfall: beside the Gate Square Stash, once, after the Stash is placed.
const arpgGmTown = (server) => {
  const pd = server.persistentData
  if (pd.getBoolean('arpg_town_bench')) return 'done before'
  if (!pd.getBoolean('arpg_town_stash')) return 'waiting for the stash'
  const s = arpgTownSpot(server, 'stash_spot')
  if (!s) return 'no town'
  const level = server.overworld()
  level.getChunk(s.x >> 4, s.z >> 4)
  pd.putBoolean('arpg_town_bench', true)
  if (!arpgPsIsStash(level, s.x, s.y, s.z)) return 'no stash on its spot'
  const at = arpgGmPlaceNear(level, s.x, s.y, s.z)
  if (!at) { console.warn('[gems] Lanternfall: no free spot for the Bench next to the Stash'); return 'no room' }
  console.info(`[gems] Lanternfall Bench at ${at.x} ${at.y} ${at.z}`)
  return 'placed'
}

ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 200 !== 97 || server.persistentData.getBoolean('arpg_town_bench')) return
  var r
  try { r = arpgGmTown(server) } catch (e) { r = 'error ' + e; console.error(`[gems] town: ${e}`) }
  server.persistentData.putString('arpg_town_bench_result', r)
})

// ---------------------------------------------------------------- self-test (called from arpgStData)
const arpgGemsSelftest = (st, check) => {
  const server = st.server
  const step = (name, fn) => {
    console.info(`[gems] self-test step: ${name}`)
    try { fn() } catch (e) { check('gems', `${name} (crashed: ${arpgPsErr(e)})`, false) }
  }
  step('registry', () => {
    check('gems', 'block ' + ARPG_GM.BLOCK, ArpgStBuiltIn.BLOCK.containsKey(ArpgRL.parse(ARPG_GM.BLOCK)))
    check('gems', 'item ' + ARPG_GM.ITEM, ArpgStBuiltIn.ITEM.containsKey(ArpgRL.parse(ARPG_GM.ITEM)))
  })
  step('gem table', () => {
    Object.keys(ARPG_GEMS).forEach(k => check('gem_spell', 'irons_spellbooks:' + k, !!arpgGmSpell(k)))
  })
  step('gem round trip', () => {
    var g = arpgStack(arpgGemSpec('fireball', 3))
    var r = arpgGemOf(g)
    check('gems', 'a gem keeps its spell and level', !!r && r.spell === 'irons_spellbooks:fireball' && r.level === 3)
  })
  step('holder kinds', () => {
    var kinds = { 'epicfight:stone_greatsword': 'weapon', 'minecraft:iron_sword': 'weapon', 'minecraft:bow': 'weapon', 'minecraft:shield': 'weapon',
      'irons_spellbooks:copper_spell_book': 'book', 'minecraft:iron_pickaxe': null, 'minecraft:bread': null }
    Object.keys(kinds).forEach(id => check('gems', `${id} is ${kinds[id] || 'not a holder'}`, arpgGmKind(Item.of(id)) === kinds[id]))
  })
  step('weapon socket', () => {
    // Iron's builds its spell configs (max levels) on the first datapack sync to a player, so with no player
    // online (CI) every max level reads 1. Socket at the max level the game reports, whatever it is.
    var top = arpgGmMaxLevel(arpgGmSpell('flaming_strike'))
    var w = Item.of('minecraft:iron_sword')
    var r1 = arpgGmSocket(w, { spell: 'irons_spellbooks:flaming_strike', level: top })
    var r2 = arpgGmSocket(w, { spell: 'irons_spellbooks:shadow_slash', level: 1 })
    var l = arpgGmList(w)
    var got = `first ${r1.ok ? 'ok' : r1.msg}, second ${r2.ok ? 'ok' : r2.msg}, holds ${l.map(g => g.spell + ' ' + g.level).join(', ')}, ` +
      `gave back ${r2.ok ? r2.popped.map(g => g.spell + ' ' + g.level).join(', ') : '-'}, flaming_strike max level ${top}`
    check('gems', `a weapon holds one skill and gives back the old gem at its level (${got})`, r1.ok && r2.ok && l.length === 1 &&
      l[0].spell === 'irons_spellbooks:shadow_slash' && r2.popped.length === 1 && r2.popped[0].level === top)
    var c = ArpgGmContainer.get(w)
    check('gems', 'a weapon skill shows on the spell bar from the hand', c.isSpellWheel() && !c.mustEquip())
    var t = arpgGmTake(w, 0)
    check('gems', 'taking it out leaves a plain weapon', t.ok && t.gem.level === 1 && !ArpgGmContainer.isSpellContainer(w))
  })
  step('book socket', () => {
    var b = Item.of('irons_spellbooks:copper_spell_book')
    var ok = 0
    ;['firebolt', 'icicle', 'heal', 'wisp', 'scorch'].forEach(s => { if (arpgGmSocket(b, { spell: s, level: 1 }).ok) ok++ })
    var full = arpgGmSocket(b, { spell: 'fireball', level: 1 })
    var dup = arpgGmSocket(b, { spell: 'firebolt', level: 2 })
    check('gems', `a copper book takes 5 gems, refuses a 6th and a duplicate (${ok})`, ok === 5 && !full.ok && !dup.ok)
    var t = arpgGmTake(b, 2)
    check('gems', 'taking one out frees its slot', t.ok && t.gem.spell === 'irons_spellbooks:heal' && arpgGmList(b).length === 4 &&
      arpgGmSocket(b, { spell: 'fireball', level: 1 }).ok)
  })
  step('scroll conversion', () => {
    var s = Item.of('irons_spellbooks:scroll')
    ArpgGmContainer.createScrollContainer(arpgGmSpell('fireball'), 4, s)
    s.setCount(2)
    var g = arpgStack(arpgGmFromScroll(s))
    var r = arpgGemOf(g)
    check('gems', 'a scroll becomes a gem of the same spell, level and count', !!r && r.spell === 'irons_spellbooks:fireball' && r.level === 4 && g.count === 2)
  })
  step('town', () => {
    var s = arpgTownSpot(server, 'stash_spot')
    if (!s) { check('gems', 'Lanternfall Bench (no town)', false); return }
    if (!server.persistentData.getBoolean('arpg_town_bench')) server.persistentData.putString('arpg_town_bench_result', arpgGmTown(server))
    const level = server.overworld()
    const near = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(d => arpgGmIsBench(level, s.x + d[0], s.y, s.z + d[1]))
    check('gems', `Lanternfall Bench next to the Stash (last try: ${server.persistentData.getString('arpg_town_bench_result')})`, near)
  })
}
