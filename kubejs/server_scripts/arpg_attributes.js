// Strength, Dexterity and Intelligence (Path of Exile 2 style attributes).
// Every travel node in the Character tree gives +5 to an attribute. Each travel node has its own definition and
// adds its own tag, arpg_tv_<s|d|i>_<n> (tools/gen_skill_trees.py): the letter is the attribute of the tree
// section the node sits in, which is what the node gives unless the player moves it. Counting the tags gives the
// default split; the player's moves are kept as a shift per attribute (persistentData arpg_attr_mv_<s|d|i>, adding
// up to 0) and cost gold, like changing a travel node's attribute in PoE 2.
// For now the attributes are only tracked and shown (character sheet, /arpg attributes): they don't change any
// other stat yet.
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

const arpgAttrShow = (player) => {
  const at = arpgAttributes(player)
  player.tell(Text.gold(`Attributes: `)
    .append(Text.red(`Strength ${at.s}`)).append(Text.gray(' · '))
    .append(Text.green(`Dexterity ${at.d}`)).append(Text.gray(' · '))
    .append(Text.aqua(`Intelligence ${at.i}`)))
  player.tell(Text.gray(`From ${at.total} travel node${at.total === 1 ? '' : 's'} in your tree, +${ARPG_ATTR_PER_NODE} each. They don't change your other stats yet.`))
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
