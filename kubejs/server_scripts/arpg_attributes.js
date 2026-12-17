// Strength, Dexterity and Intelligence (Path of Exile 2 style attributes).
// Every travel node in the Character tree gives +5 to an attribute. Each travel node has its own definition and
// adds its own tag, arpg_tv_<s|d|i>_<n> (tools/gen_skill_trees.py): the letter is the attribute of the tree
// section the node sits in, which is what the node gives unless the player moves it. Counting the tags gives the
// default split; the player's moves are kept as a shift per attribute (persistentData arpg_attr_mv_<s|d|i>, adding
// up to 0) and cost gold, like changing a travel node's attribute in PoE 2.
// Each point raises other stats (ARPG.ATTR_BONUS in 00_arpg_config.js): Strength gives life and melee damage,
// Dexterity arrow damage and attack speed, Intelligence mana and spell power. They are permanent attribute
// modifiers (ids arpg:attr_<s|d|i>_<n>) on the same stat sheet as talents, gear and jewels, re-synced every
// 5 seconds, on login and when a node is moved.
//
// /arpg attributes                    - your attributes, with buttons to move points
// /arpg attributes move <from> <to>   - move one travel node (5 points) from one attribute to another, for gold

const ARPG_ATTRS = ['s', 'd', 'i']
const ARPG_ATTR_NAME = { s: 'Strength', d: 'Dexterity', i: 'Intelligence' }
const ARPG_ATTR_WORD = { s: 'str', d: 'dex', i: 'int' }
const ARPG_ATTR_PER_NODE = 5

// Travel nodes the player has, by the attribute of their tree section.
const arpgAttrBase = (player) => {
  const base = { s: 0, d: 0, i: 0 }
  player.tags.forEach(t => {
    var s = String(t)
    if (s.startsWith('arpg_tv_')) {
      var a = s.charAt(8)
      if (base[a] !== undefined) base[a]++
    }
  })
  return base
}

// { s, d, i } attribute values, { nodes } per attribute, and the total number of travel nodes.
// A refund can leave a moved point pointing at a node that is gone; the shift is trimmed back so no attribute
// drops below 0 (taken from the attributes that gained the most).
const arpgAttributes = (player) => {
  const pd = player.persistentData
  const base = arpgAttrBase(player)
  const mv = {}
  ARPG_ATTRS.forEach(a => { mv[a] = pd.getInt('arpg_attr_mv_' + a) })
  let changed = false
  ARPG_ATTRS.forEach(a => {
    while (base[a] + mv[a] < 0) {
      mv[a]++
      var giver = ARPG_ATTRS.filter(b => b !== a && mv[b] > 0).sort((x, y) => mv[y] - mv[x])[0]
      if (giver) mv[giver]--
      changed = true
    }
  })
  const sum = ARPG_ATTRS.reduce((t, a) => t + mv[a], 0)
  if (sum !== 0) {   // shouldn't happen; start over from the tree's own split
    ARPG_ATTRS.forEach(a => { mv[a] = 0 })
    changed = true
  }
  if (changed) ARPG_ATTRS.forEach(a => pd.putInt('arpg_attr_mv_' + a, mv[a]))
  const nodes = {}, out = { nodes: nodes, total: 0 }
  ARPG_ATTRS.forEach(a => {
    nodes[a] = base[a] + mv[a]
    out[a] = nodes[a] * ARPG_ATTR_PER_NODE
    out.total += nodes[a]
  })
  return out
}

const arpgAttrMoveCost = () => ARPG.ATTR_MOVE_GOLD

// ---------- What the attributes do ----------
const ArpgAtBuiltIn = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
const ArpgAtModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const ArpgAtOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const ARPG_AT_OPS = {
  add_value: ArpgAtOperation.ADD_VALUE,
  add_multiplied_base: ArpgAtOperation.ADD_MULTIPLIED_BASE,
  add_multiplied_total: ArpgAtOperation.ADD_MULTIPLIED_TOTAL
}
const ARPG_AT_HOLDERS = {}
const arpgAtHolder = (id) => {
  if (ARPG_AT_HOLDERS[id] === undefined) {
    var h = null
    try { h = ArpgAtBuiltIn.ATTRIBUTE.getHolder(ArpgRL.parse(id)).orElse(null) } catch (e) { h = null }
    if (!h) console.warn(`[attributes] attribute ${id} is missing; its attribute bonus is skipped`)
    ARPG_AT_HOLDERS[id] = h
  }
  return ARPG_AT_HOLDERS[id]
}

// The bonus one row gives for `points`. Flat bonuses are whole numbers (no half hearts from 5 Strength).
const arpgAttrBonusAmount = (row, points) => {
  const v = row[2] * points
  return row[4] ? Math.round(v * 10000) / 10000 : Math.floor(v)
}

// Sets every attribute modifier to match `at` (from arpgAttributes). Returns how many changed.
const arpgApplyAttrBonuses = (player, at) => {
  let changed = 0
  ARPG_ATTRS.forEach(a => {
    (ARPG.ATTR_BONUS[a] || []).forEach((row, n) => {
      var h = arpgAtHolder(row[0])
      if (!h) return
      var inst = player.getAttribute(h)
      if (!inst) return
      var id = ArpgRL.parse(`arpg:attr_${a}_${n}`)
      var want = arpgAttrBonusAmount(row, at[a])
      var have = inst.getModifier(id)
      if (have && Math.abs(have.amount() - want) < 1e-9) return
      // A bonus of 0 stays as a 0 modifier: Rhino can't pick between the removeModifier overloads.
      inst.addOrReplacePermanentModifier(new ArpgAtModifier(id, want, ARPG_AT_OPS[row[1]]))
      changed++
    })
  })
  if (changed && player.health > player.maxHealth) player.setHealth(player.maxHealth)
  return changed
}
const arpgSyncAttrBonuses = (player) => arpgApplyAttrBonuses(player, arpgAttributes(player))

// "+12 Max Health, +6% Melee Damage" for one attribute's value.
const arpgAttrBonusText = (a, value) => (ARPG.ATTR_BONUS[a] || []).map(row => {
  var v = arpgAttrBonusAmount(row, value)
  return row[4] ? `+${Math.round(v * 1000) / 10}% ${row[3]}` : `+${v} ${row[3]}`
}).join(', ')

PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 100 === 53) arpgSyncAttrBonuses(player)
})
PlayerEvents.loggedIn(event => arpgSyncAttrBonuses(event.player))
PlayerEvents.respawned(event => arpgSyncAttrBonuses(event.player))

// Self-test: 100 Strength, Dexterity and Intelligence give the configured bonuses, and 0 takes them away again.
const arpgAttrBonusSelftest = (p) => {
  const read = (id) => { var h = arpgAtHolder(id); return h ? Number(p.getAttributeValue(h)) : NaN }
  const ids = []
  ARPG_ATTRS.forEach(a => ARPG.ATTR_BONUS[a].forEach(r => { if (ids.indexOf(r[0]) < 0) ids.push(r[0]) }))
  const missing = ids.filter(id => !arpgAtHolder(id))
  if (missing.length) return ['FAIL', `missing attributes: ${missing.join(', ')}`]
  arpgApplyAttrBonuses(p, { s: 0, d: 0, i: 0 })
  const base = {}
  ids.forEach(id => { base[id] = read(id) })
  arpgApplyAttrBonuses(p, { s: 100, d: 100, i: 100 })
  const up = {}
  ids.forEach(id => { up[id] = read(id) })
  arpgApplyAttrBonuses(p, { s: 0, d: 0, i: 0 })
  const back = ids.filter(id => Math.abs(read(id) - base[id]) > 1e-6)
  try { arpgSyncAttrBonuses(p) } catch (e) { return ['FAIL', `syncing attribute bonuses crashed: ${e}`] }
  const flat = ARPG.ATTR_BONUS.s[0]
  const wantHp = arpgAttrBonusAmount(flat, 100)
  if (Math.abs(up[flat[0]] - base[flat[0]] - wantHp) > 0.01) return ['FAIL', `max health ${base[flat[0]]} -> ${up[flat[0]]} with 100 Strength, wanted +${wantHp}`]
  const flat2 = ARPG.ATTR_BONUS.i[0]
  const wantMana = arpgAttrBonusAmount(flat2, 100)
  if (Math.abs(up[flat2[0]] - base[flat2[0]] - wantMana) > 0.01) return ['FAIL', `max mana ${base[flat2[0]]} -> ${up[flat2[0]]} with 100 Intelligence, wanted +${wantMana}`]
  const flatUp = ids.filter(id => !(up[id] > base[id]))
  if (flatUp.length) return ['FAIL', `100 points did not raise: ${flatUp.join(', ')}`]
  if (back.length) return ['FAIL', `did not go back to base: ${back.join(', ')}`]
  return ['PASS', ids.map(id => `${id.split(':')[1]} ${arpgCsNum(base[id], 3)} -> ${arpgCsNum(up[id], 3)}`).join('; ')]
}

const arpgAttrShow = (player) => {
  const at = arpgAttributes(player)
  player.tell(Text.gold(`Attributes: `)
    .append(Text.red(`Strength ${at.s}`)).append(Text.gray(' · '))
    .append(Text.green(`Dexterity ${at.d}`)).append(Text.gray(' · '))
    .append(Text.aqua(`Intelligence ${at.i}`)))
  player.tell(Text.gray(`From ${at.total} travel node${at.total === 1 ? '' : 's'} in your tree, +${ARPG_ATTR_PER_NODE} each.`))
  player.tell(Text.red('  Strength: ').append(Text.gray(arpgAttrBonusText('s', at.s))))
  player.tell(Text.green('  Dexterity: ').append(Text.gray(arpgAttrBonusText('d', at.d))))
  player.tell(Text.aqua('  Intelligence: ').append(Text.gray(arpgAttrBonusText('i', at.i))))
  if (!at.total) return 1
  player.tell(Text.gray(`Move one node (${ARPG_ATTR_PER_NODE} points) for ${arpgAttrMoveCost()} gold (you have ${arpgGold(player)}):`))
  ARPG_ATTRS.forEach(from => {
    if (!at.nodes[from]) return
    var line = Text.gray(`  From ${ARPG_ATTR_NAME[from]}: `)
    ARPG_ATTRS.filter(to => to !== from).forEach(to => {
      line = line.append(Text.yellow(`[to ${ARPG_ATTR_NAME[to]}]`)
        .clickRunCommand(`/arpg attributes move ${ARPG_ATTR_WORD[from]} ${ARPG_ATTR_WORD[to]}`)).append(' ')
    })
    player.tell(line)
  })
  return 1
}

const arpgAttrMove = (player, from, to) => {
  const at = arpgAttributes(player)
  if (!at.nodes[from]) { player.tell(Text.red(`You have no ${ARPG_ATTR_NAME[from]} to move.`)); return 0 }
  const cost = arpgAttrMoveCost()
  if (arpgGold(player) < cost) { player.tell(Text.red(`Moving a node costs ${cost} gold and you have ${arpgGold(player)}.`)); return 0 }
  arpgAddGold(player, -cost)
  const pd = player.persistentData
  pd.putInt('arpg_attr_mv_' + from, pd.getInt('arpg_attr_mv_' + from) - 1)
  pd.putInt('arpg_attr_mv_' + to, pd.getInt('arpg_attr_mv_' + to) + 1)
  player.tell(Text.green(`Moved ${ARPG_ATTR_PER_NODE} points from ${ARPG_ATTR_NAME[from]} to ${ARPG_ATTR_NAME[to]} for ${cost} gold.`))
  arpgSyncAttrBonuses(player)
  return arpgAttrShow(player)
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  let move = Commands.literal('move')
  ARPG_ATTRS.forEach(from => {
    var f = Commands.literal(ARPG_ATTR_WORD[from])
    ARPG_ATTRS.filter(to => to !== from).forEach(to => {
      f = f.then(Commands.literal(ARPG_ATTR_WORD[to]).executes(ctx => arpgAttrMove(ctx.source.playerOrException, from, to)))
    })
    move = move.then(f)
  })
  event.register(Commands.literal('arpg')
    .then(Commands.literal('attributes')
      .executes(ctx => arpgAttrShow(ctx.source.playerOrException))
      .then(move)))
})
