// Loot chests in maps. Each map gets one chest in a room (a second at ARPG_MAPS.CHEST_SECOND, always on Rare
// maps), placed when the map is built and filled the first time someone opens it, as that player, so the
// affixed gear follows their World Tier there (the map's).
//
// A chest holds:
//   materials   arpg:chests/map_t<World Tier> rolled CHEST_ROLLS[tier] x (1 + item quantity) times: every mod's
//               materials, potions and elixirs, inks, Apotheosis materials, spell scrolls, a rare sigil or pearl
//   gear        CHEST_GEAR[tier] x (1 + item quantity) affixed items from arpg:chests/map_gear_<band>; item rarity
//               moves each one toward the magic band (uncommon+) and the rare band (rare+, Mythic possible)
//   extras      a jewel and a skill gem, each at its chance x (1 + item quantity)
// Tables and gear modifiers: tools/gen_mob_loot.py. Spots: the layout's room pack markers (arpg_maps.js).

const ArpgMcBlockPos = Java.loadClass('net.minecraft.core.BlockPos')
const ARPG_MC_OFFSETS = [[2, 2], [-2, 2], [2, -2], [-2, -2], [3, 0], [-3, 0], [0, 3], [0, -3]]

const arpgMcRound = (x) => Math.floor(x) + (Math.random() < x - Math.floor(x) ? 1 : 0)

// Chests for a map being built: up to two room spots, far apart, with floor under them. Recorded in rec 'chests'.
const arpgMcPlace = (server, rec, d, plan) => {
  try {
    var level = arpgMpLevel(server), cfg = ARPG_MAPS
    var want = d.rarity === 'rare' || Math.random() < cfg.CHEST_SECOND ? 2 : 1
    var rooms = plan.packs.filter(m => m.t === 'pack')
    // shuffle
    for (var i = rooms.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = rooms[i]; rooms[i] = rooms[j]; rooms[j] = t }
    var list = new ArpgMpListTag(), placed = []
    var faces = ['north', 'south', 'east', 'west']
    for (var k = 0; k < rooms.length && placed.length < want; k++) {
      // next to the room's pack spot (not on it: monsters spawn there)
      var m = null
      for (var o = 0; o < ARPG_MC_OFFSETS.length && !m; o++) {
        var cx = rooms[k].x + ARPG_MC_OFFSETS[o][0], cz = rooms[k].z + ARPG_MC_OFFSETS[o][1], cy = rooms[k].y
        if (String(level.getBlock(cx, cy, cz).id) !== 'minecraft:air') continue
        if (String(level.getBlock(cx, cy - 1, cz).id) === 'minecraft:air') continue
        if (String(level.getBlock(cx, cy + 1, cz).id) !== 'minecraft:air') continue
        m = { x: cx, y: cy, z: cz }
      }
      if (!m || placed.some(p => arpgMpDist2(p, m) < 12 * 12)) continue
      arpgRun(server, `${arpgMpExec(cfg.DIM)}setblock ${m.x} ${m.y} ${m.z} minecraft:chest[facing=${faces[Math.floor(Math.random() * 4)]}]`)
      if (String(level.getBlock(m.x, m.y, m.z).id) !== 'minecraft:chest') continue
      var c = new ArpgMpCompound()
      c.putInt('x', m.x); c.putInt('y', m.y); c.putInt('z', m.z); c.putBoolean('filled', false)
      list.add(c)
      placed.push(m)
    }
    rec.put('chests', list)
    return placed.length
  } catch (e) {
    console.error(`[maps] placing chests failed: ${e}`)
    return 0
  }
}

// Gear band from the map's item rarity (percent).
const arpgMcBand = (iir) => {
  const r = Math.random()
  if (r < Math.min(0.6, iir / ARPG_MAPS.CHEST_IIR_RARE)) return 'rare'
  if (r < Math.min(0.9, iir / ARPG_MAPS.CHEST_IIR_MAGIC)) return 'magic'
  return 'common'
}

// Puts a stack in the chest's first empty slot.
const arpgMcPut = (be, st) => {
  if (!be || !st) return false
  for (var i = 0; i < be.getContainerSize(); i++) {
    if (be.getItem(i).isEmpty()) { be.setItem(i, st); be.setChanged(); return true }
  }
  return false
}

// Fills one chest. player: who opened it (null in the self-test). Returns the number of stacks inside.
const arpgMcFill = (server, rec, x, y, z, player) => {
  const cfg = ARPG_MAPS, tier = rec.getInt('tier'), wt = cfg.TIERS[tier].worldTier
  const q = 1 + rec.getInt('iiq') / 100, iir = rec.getInt('iir')
  const run = (player ? `execute as ${player.uuid} in ${cfg.DIM} run ` : arpgMpExec(cfg.DIM))
  const at = `loot insert ${x} ${y} ${z} loot`
  for (var i = arpgMcRound(cfg.CHEST_ROLLS[tier - 1] * q); i > 0; i--) arpgRun(server, `${run}${at} arpg:chests/map_t${wt}`)
  for (var g = arpgMcRound(cfg.CHEST_GEAR[tier - 1] * q); g > 0; g--) arpgRun(server, `${run}${at} arpg:chests/map_gear_${arpgMcBand(iir)}`)
  const be = arpgMpLevel(server).getBlockEntity(new ArpgMcBlockPos(x, y, z))
  if (be && Math.random() < cfg.CHEST_JEWEL * q) arpgMcPut(be, arpgStack(arpgJewelSpec(wt)))
  if (be && player && Math.random() < cfg.CHEST_GEM * q) {
    var gem = arpgGlRollGem(player, wt, 1)
    if (gem) arpgMcPut(be, arpgStack(arpgGemSpec(gem.spell, gem.level)))
  }
  var n = 0
  if (be) for (var s = 0; s < be.getContainerSize(); s++) if (!be.getItem(s).isEmpty()) n++
  return n
}

// First open of a map chest fills it (before the chest screen opens).
BlockEvents.rightClicked('minecraft:chest', event => {
  const p = event.player, b = event.block
  if (!p || p.level.isClientSide() || String(event.hand) !== 'MAIN_HAND' || !arpgMpIn(p)) return
  try {
    var server = p.server, slot = arpgMpSlotAt(b.x, b.z)
    var rec = slot >= 0 ? arpgMpGet(server, slot) : null
    if (!rec || !rec.contains('chests')) return
    var list = rec.getList('chests', 10)
    for (var i = 0; i < list.size(); i++) {
      var c = list.getCompound(i)
      if (c.getInt('x') !== b.x || c.getInt('y') !== b.y || c.getInt('z') !== b.z || c.getBoolean('filled')) continue
      c.putBoolean('filled', true)
      arpgMcFill(server, rec, b.x, b.y, b.z, p)
      return
    }
  } catch (e) {
    console.error(`[maps] filling a chest for ${p.username} failed: ${e}`)
  }
})

// Called from arpgMapsBuildTest (arpg_maps.js) with a built map's record: its chests stand and fill.
const arpgMapsChestTest = (server, rec, res) => {
  const list = rec.getList('chests', 10)
  if (list.size() < 1) { res.push('no loot chest'); return 'no chests' }
  const level = arpgMpLevel(server), c = list.getCompound(0)
  const x = c.getInt('x'), y = c.getInt('y'), z = c.getInt('z')
  if (String(level.getBlock(x, y, z).id) !== 'minecraft:chest') { res.push('the loot chest is not there'); return 'missing' }
  const n = arpgMcFill(server, rec, x, y, z, null)
  if (n < 2) res.push(`the loot chest filled only ${n} stack(s)`)
  return `${list.size()} chest(s), ${n} stacks in the first`
}
