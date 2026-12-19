// Townsfolk shops: gold for goods, and a few NPCs who buy goods for gold. One merchant or more in every town and
// outpost, so each World Tier has somewhere to spend gold:
//   Tier 1 Lanternfall      Odile (Ledger counter), Talsin (forge), Brother Fen (Choir tower)
//   Tier 2 Cinderhold       Wennet (Ledger Exchange: buys and sells), Hesper Coil (foundry), Teodor Gant (Barter Yard)
//   Tier 3 Marrow's camp    Wren; Duskmere Court: Quillon Vey (the Arcade: buys and sells), Magister Aubel
//   Tier 4 Listening post   the Archivist
//   Tier 5 Sky-dock         Ysolde
//   Tier 6 Last Light       Marshal Ardith (also buys wool)
//   Tier 7 Lanternfall      the Cartographer's maps (arpg_maps_shop.js); the gem shop at every Gemcutter's Bench
//
// Talking to a merchant adds a "> Trade" line under their dialogue (arpg_story.js, arpgTalk). It runs /arpg shop <npc>,
// which lists what this player may buy (stock opens with the story: `from` is a story stage, ARPG_STORY_STAGES) and,
// for buyers, what they take. Each line is clickable. Both only work within talking range of that NPC.
//
// /arpg shop <npc>              the list
// /arpg shop <npc> buy <n>      buy line n
// /arpg shop <npc> sell <n>     sell one lot of line n (the NPC takes `count` items and pays `pay` gold)
//
// Prices are in gold (arpg_economy.js). Rough scale for tuning: a Tier 1 zombie pays ~5 gold, an elite ~25, an early boss
// a few thousand; a skill gem costs 250, a stash tab 2,000, a Tier 1 map 1,000. Sell prices stay well under buy prices,
// so nothing can be bought and sold back for profit.

const ARPG_SHOPS = {
  odile: {
    name: 'The Ledger counter',
    stock: [
      { give: '16x minecraft:bread', price: 40, from: 'ch1' },
      { give: '32x minecraft:torch', price: 30, from: 'ch1' },
      { give: '32x minecraft:arrow', price: 60, from: 'ch1' },
      { give: 'minecraft:shield', price: 80, from: 'ch1' },
      { give: '8x minecraft:cooked_beef', price: 60, from: 'ch1' },
      { give: '2x minecraft:potion[potion_contents={potion:"minecraft:healing"}]', label: '2 Potions of Healing', price: 150, from: 'ch2' },
      { give: '4x waystones:warp_scroll', price: 200, from: 'ch2' },
      { give: '8x apotheosis:gem_dust', price: 250, from: 'ch2' },
      { give: 'minecraft:golden_apple', price: 400, from: 'ch3' },
      { give: 'apotheosis:sigil_of_socketing', price: 1500, from: 'ch3' },
      { give: 'kubejs:respec_scroll', price: 3000, from: 'ch3' },
      { give: 'apotheosis:sigil_of_withdrawal', price: 4000, from: 'ch5' },
      { give: 'minecraft:totem_of_undying', price: 6000, from: 'ch5' },
      { give: 'minecraft:enchanted_golden_apple', price: 15000, from: 'ch7' }
    ]
  },
  tamsin: {
    name: 'Talsin\'s forge',
    stock: [
      { give: '8x minecraft:iron_ingot', price: 80, from: 'ch1' },
      { give: '16x minecraft:coal', price: 40, from: 'ch1' },
      { give: 'minecraft:iron_pickaxe', price: 150, from: 'ch1' },
      { give: 'minecraft:diamond', price: 300, from: 'ch2' },
      { give: '16x apotheosis:gem_dust', price: 450, from: 'ch3' },
      { give: 'minecraft:netherite_scrap', price: 2500, from: 'later' },
      { give: 'minecraft:netherite_upgrade_smithing_template', price: 4000, from: 'later' }
    ]
  },
  fen: {
    name: 'The Choir\'s shelves',
    stock: [
      { give: '16x minecraft:lapis_lazuli', price: 60, from: 'ch1' },
      { give: '4x irons_spellbooks:arcane_essence', price: 200, from: 'ch1' },
      { give: 'irons_spellbooks:common_ink', price: 100, from: 'ch1' },
      { give: 'irons_spellbooks:uncommon_ink', price: 300, from: 'ch2' },
      { give: 'irons_spellbooks:oakskin_elixir', price: 250, from: 'ch2' },
      { give: 'irons_spellbooks:rare_ink', price: 900, from: 'ch3' },
      { give: 'irons_spellbooks:evasion_elixir', price: 400, from: 'ch3' },
      { give: 'irons_spellbooks:greater_healing_potion', price: 600, from: 'later' },
      { give: 'irons_spellbooks:epic_ink', price: 3000, from: 'ch5' },
      { give: 'irons_spellbooks:legendary_ink', price: 10000, from: 'ch7' }
    ]
  },
  // Cinderhold (arpg_realm_towns.js): the Ledger Exchange is the one place that buys what you carry.
  wennet: {
    name: 'The Ledger Exchange',
    stock: [
      { give: '8x minecraft:gold_ingot', price: 80, from: 'arrive' },
      { give: '4x minecraft:emerald', price: 60, from: 'arrive' },
      { give: '2x minecraft:potion[potion_contents={potion:"minecraft:long_fire_resistance"}]', label: '2 Potions of Fire Resistance', price: 200, from: 'arrive' }
    ],
    buys: [
      { take: 'minecraft:gold_ingot', count: 8, pay: 40, from: 'arrive' },
      { take: 'minecraft:emerald', count: 4, pay: 30, from: 'arrive' },
      { take: 'minecraft:diamond', count: 1, pay: 60, from: 'arrive' },
      { take: 'minecraft:quartz', count: 32, pay: 40, from: 'arrive' },
      { take: 'minecraft:ancient_debris', count: 1, pay: 400, from: 'arrive' },
      { take: 'minecraft:netherite_scrap', count: 1, pay: 500, from: 'arrive' }
    ]
  },
  hesper: {
    name: 'The Great Foundry',
    stock: [
      { give: '4x minecraft:blaze_rod', price: 160, from: 'arrive' },
      { give: '2x minecraft:iron_block', price: 300, from: 'arrive' },
      { give: '4x minecraft:magma_cream', price: 120, from: 'arrive' },
      { give: 'minecraft:netherite_scrap', price: 2500, from: 'later' },
      { give: 'minecraft:netherite_upgrade_smithing_template', price: 4000, from: 'later' },
      { give: 'minecraft:netherite_ingot', price: 10000, from: 'ch5' }
    ]
  },
  gant: {
    name: 'The Barter Yard',
    stock: [
      { give: '8x minecraft:obsidian', price: 120, from: 'arrive' },
      { give: '32x minecraft:quartz', price: 100, from: 'arrive' },
      { give: '4x minecraft:crying_obsidian', price: 200, from: 'arrive' },
      { give: '4x minecraft:ender_pearl', price: 300, from: 'arrive' },
      { give: '8x minecraft:golden_carrot', price: 120, from: 'arrive' },
      { give: 'minecraft:golden_helmet', label: 'A gold helmet (piglins leave you be)', price: 60, from: 'arrive' }
    ]
  },
  // Marrow's camp in the Twilight Forest (arpg_camp.js)
  wren: {
    name: 'Marrow\'s camp stores',
    stock: [
      { give: '32x minecraft:arrow', price: 50, from: 'ch3' },
      { give: '8x twilightforest:torchberries', price: 80, from: 'ch3' },
      { give: '8x twilightforest:cooked_meef', price: 80, from: 'ch3' },
      { give: '4x twilightforest:raw_ironwood', price: 300, from: 'ch3' },
      { give: '4x twilightforest:steeleaf_ingot', price: 400, from: 'ch3_end' },
      { give: '4x twilightforest:armor_shard', price: 600, from: 'later' }
    ]
  },
  // Outposts (arpg_outposts.js)
  archivist: {
    name: 'The listening post\'s shelves',
    stock: [
      { give: '16x minecraft:white_wool', price: 60, from: 'later' },
      { give: '8x deeperdarker:soul_dust', price: 300, from: 'later' },
      { give: '4x deeperdarker:sculk_bone', price: 400, from: 'later' },
      { give: '2x minecraft:echo_shard', price: 800, from: 'later' },
      { give: 'minecraft:recovery_compass', price: 1500, from: 'later' },
      { give: '2x deeperdarker:resonarium', price: 1200, from: 'ch4_ilse' }
    ]
  },
  envoy: {
    name: 'The sky-dock stores',
    stock: [
      { give: '8x aether:ambrosium_shard', price: 300, from: 'ch5' },
      { give: '8x aether:golden_amber', price: 500, from: 'ch5' },
      { give: 'aether:healing_stone', price: 400, from: 'ch5' },
      { give: 'aether:golden_parachute', price: 300, from: 'ch5' },
      { give: '4x aether:zanite_gemstone', price: 600, from: 'ch5' },
      { give: '2x aether:enchanted_gravitite', price: 3000, from: 'ch5_truth' }
    ]
  },
  marshal: {
    name: 'Last Light\'s quartermaster',
    stock: [
      { give: '64x minecraft:arrow', price: 100, from: 'ch6' },
      { give: '16x minecraft:cooked_beef', price: 100, from: 'ch6' },
      { give: '2x irons_spellbooks:greater_healing_potion', price: 1000, from: 'ch6' },
      { give: '2x minecraft:golden_apple', price: 700, from: 'ch6' },
      { give: 'minecraft:totem_of_undying', price: 5000, from: 'ch6' }
    ],
    // The grey rots the wool round Hallowmere's bell every day.
    buys: [
      { take: 'minecraft:white_wool', count: 16, pay: 40, from: 'ch6' }
    ]
  },
  // Duskmere Court (arpg_realm_towns.js), Tier 3: the court's purveyor and its enchanter.
  court_trader: {
    name: 'The Arcade',
    stock: [
      { give: '8x twilightforest:torchberries', price: 60, from: 'ch3' },
      { give: '4x twilightforest:liveroot', price: 120, from: 'ch3' },
      { give: '4x twilightforest:raven_feather', price: 100, from: 'ch3' },
      { give: '2x twilightforest:ironwood_ingot', price: 300, from: 'ch3' },
      { give: '2x twilightforest:steeleaf_ingot', price: 350, from: 'ch3' },
      { give: '4x twilightforest:naga_scale', price: 600, from: 'ch3_end' },
      { give: '2x twilightforest:knightmetal_ingot', price: 900, from: 'ch3_end' },
      { give: '2x twilightforest:arctic_fur', price: 900, from: 'later' }
    ],
    buys: [
      { take: 'twilightforest:torchberries', count: 16, pay: 20, from: 'ch3' },
      { take: 'twilightforest:raven_feather', count: 8, pay: 25, from: 'ch3' }
    ]
  },
  court_enchanter: {
    name: 'Magister Aubel\'s tower',
    stock: [
      { give: '32x minecraft:lapis_lazuli', price: 100, from: 'ch3' },
      { give: '8x minecraft:experience_bottle', price: 250, from: 'ch3' },
      { give: '4x minecraft:bookshelf', price: 120, from: 'ch3' },
      { give: 'minecraft:enchanting_table', price: 800, from: 'ch3' },
      { give: '16x minecraft:experience_bottle', price: 450, from: 'ch3_end' }
    ]
  }
}

const arpgShopStage = (player) => ARPG_STORY_STAGES.indexOf(arpgStoryStage(player))
const arpgShopOpen = (player, line) => !line.from || arpgShopStage(player) >= ARPG_STORY_STAGES.indexOf(line.from)
const arpgShopId = (spec) => String(spec).replace(/^\d+x /, '').replace(/\[.*$/, '')
const arpgShopCount = (spec) => { var m = /^(\d+)x /.exec(String(spec)); return m ? parseInt(m[1]) : 1 }

// "16 Bread": the line's label, or the count and the item's name.
const arpgShopLabel = (line) => {
  if (line.label) return Text.white(line.label)
  var st = arpgStack(line.give)
  var n = arpgShopCount(line.give)
  return st ? Text.white(n > 1 ? `${n} ` : '').append(st.hoverName) : Text.white(line.give)
}

// What this player can see on the list (lines whose story stage has come). The index is the line's place in the
// full stock list, so a click keeps working when the list grows between showing and clicking.
const arpgShopLines = (player, list) => (list || []).map((l, i) => ({ line: l, i: i })).filter(x => arpgShopOpen(player, x.line))

const arpgShopShow = (player, key) => {
  const shop = ARPG_SHOPS[key], npc = ARPG_NPCS[key]
  if (!shop || !npc) return 0
  if (!arpgNearNpc(player, key)) { player.tell(Text.gray(`Stand next to ${npc.name} to trade.`)); return 0 }
  player.tell(Text.gold(`${shop.name} (you have ${arpgPsNum(arpgGold(player))} gold):`))
  const sell = arpgShopLines(player, shop.stock)
  if (!sell.length) player.tell(Text.gray('  Nothing for you yet. Come back later in the story.'))
  sell.forEach(x => player.tell(Text.of('  ').append(arpgShopLabel(x.line))
    .append(Text.gray(`  ${arpgPsNum(x.line.price)} gold  `))
    .append(Text.green('[Buy]').clickRunCommand(`/arpg shop ${key} buy ${x.i}`).hover(Text.gray(`Click to buy for ${arpgPsNum(x.line.price)} gold.`)))))
  const buy = arpgShopLines(player, shop.buys)
  if (buy.length) {
    player.tell(Text.gold(`${npc.name} buys:`))
    buy.forEach(x => {
      var st = arpgStack(x.line.take)
      player.tell(Text.of('  ').append(Text.white(`${x.line.count} `)).append(st ? st.hoverName : Text.white(x.line.take))
        .append(Text.gray(`  for ${arpgPsNum(x.line.pay)} gold (you have ${arpgShopHave(player, x.line.take)})  `))
        .append(Text.yellow('[Sell]').clickRunCommand(`/arpg shop ${key} sell ${x.i}`).hover(Text.gray(`Click to sell ${x.line.count}.`))))
    })
  }
  return 1
}

const arpgShopBuy = (player, key, n) => {
  const shop = ARPG_SHOPS[key]
  const line = shop && shop.stock ? shop.stock[n] : null
  if (!line) return 0
  if (!arpgNearNpc(player, key)) { player.tell(Text.gray(`Stand next to ${ARPG_NPCS[key].name} to trade.`)); return 0 }
  if (!arpgShopOpen(player, line)) { player.tell(Text.yellow('That isn\'t for sale to you yet.')); return 0 }
  const have = arpgGold(player)
  if (have < line.price) { player.tell(Text.red(`That costs ${arpgPsNum(line.price)} gold and you have ${arpgPsNum(have)}.`)); return 0 }
  const st = arpgStack(line.give)
  if (!st) { player.tell(Text.red('That item is missing from this game. Please report it.')); return 0 }
  arpgAddGold(player, -line.price)
  arpgGive(player, st)
  player.tell(Text.green(`Bought for ${arpgPsNum(line.price)} gold. `).append(Text.gray(`${arpgPsNum(arpgGold(player))} gold left.`)))
  console.info(`[shops] ${player.username} bought ${line.give} from ${key} for ${line.price} gold`)
  return 1
}

// Plain items of that id in the main inventory (no custom name or story item, so nothing special is sold by accident).
const arpgShopPlain = (st, id) => !st.isEmpty() && String(st.id) === id && st.get(ArpgDataComponents.CUSTOM_NAME) == null &&
  st.get(ArpgDataComponents.CUSTOM_DATA) == null
const arpgShopHave = (player, id) => {
  const inv = player.inventory
  var n = 0
  for (var i = 0; i < inv.getContainerSize(); i++) { var st = inv.getItem(i); if (arpgShopPlain(st, id)) n += st.count }
  return n
}

const arpgShopSell = (player, key, n) => {
  const shop = ARPG_SHOPS[key]
  const line = shop && shop.buys ? shop.buys[n] : null
  if (!line) return 0
  if (!arpgNearNpc(player, key)) { player.tell(Text.gray(`Stand next to ${ARPG_NPCS[key].name} to trade.`)); return 0 }
  if (!arpgShopOpen(player, line)) { player.tell(Text.yellow('They aren\'t buying that from you yet.')); return 0 }
  if (arpgShopHave(player, line.take) < line.count) { player.tell(Text.red(`You need ${line.count} to sell.`)); return 0 }
  const inv = player.inventory
  var want = line.count
  for (var i = 0; i < inv.getContainerSize() && want > 0; i++) {
    var st = inv.getItem(i)
    if (!arpgShopPlain(st, line.take)) continue
    var k = Math.min(want, st.count)
    st.shrink(k)
    want -= k
  }
  player.inventoryMenu.broadcastChanges()
  arpgAddGold(player, line.pay)
  player.tell(Text.green(`Sold for ${arpgPsNum(line.pay)} gold. `).append(Text.gray(`You have ${arpgPsNum(arpgGold(player))} gold.`)))
  console.info(`[shops] ${player.username} sold ${line.count}x ${line.take} to ${key} for ${line.pay} gold`)
  return 1
}

// The "> Trade" line under a merchant's dialogue (called from arpgTalk).
const arpgShopTalkLine = (player, key) => {
  const shop = ARPG_SHOPS[key]
  if (!shop || !ARPG_NPCS[key] || ARPG_NPCS[key].random) return
  if (!arpgShopLines(player, shop.stock).length && !arpgShopLines(player, shop.buys).length) return
  player.tell(Text.of(`  > Trade (${shop.name})`).gold().clickRunCommand(`/arpg shop ${key}`).hover(Text.gray('Click to see what they sell')))
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  const safe = (ctx, fn) => {
    const player = ctx.source.playerOrException
    try { return fn(player) } catch (e) {
      console.error(`[shops] /arpg shop failed for ${player.username}: ${e}`)
      player.tell(Text.red(`The shop hit a script error: ${e}. It is in the server log; please report it.`))
      return 0
    }
  }
  const npc = (ctx) => String(Arguments.STRING.getResult(ctx, 'npc'))
  const num = (ctx) => Arguments.INTEGER.getResult(ctx, 'n')
  event.register(
    Commands.literal('arpg')
      .then(Commands.literal('shop')
        .then(Commands.argument('npc', Arguments.STRING.create(event))
          .executes(ctx => safe(ctx, p => arpgShopShow(p, npc(ctx))))
          .then(Commands.literal('buy').then(Commands.argument('n', Arguments.INTEGER.create(event))
            .executes(ctx => safe(ctx, p => arpgShopBuy(p, npc(ctx), num(ctx))))))
          .then(Commands.literal('sell').then(Commands.argument('n', Arguments.INTEGER.create(event))
            .executes(ctx => safe(ctx, p => arpgShopSell(p, npc(ctx), num(ctx))))))))
  )
})

// ---------------------------------------------------------------- self-test (called from arpgStData)
// Every merchant exists and has a body somewhere, every line opens at a real stage and makes a real item,
// and no item is sold back for more than it costs.
const arpgShopsSelftest = (st, check) => {
  const items = ArpgStoryBuiltIn.ITEM
  Object.keys(ARPG_SHOPS).forEach(key => {
    const shop = ARPG_SHOPS[key]
    check('shop', `${key} is an NPC with dialogue`, !!(ARPG_NPCS[key] && ARPG_NPCS[key].nodes))
    ;(shop.stock || []).concat(shop.buys || []).forEach(l => {
      var spec = l.give || l.take
      check('shop', `${key} ${spec} stage ${l.from}`, !l.from || ARPG_STORY_STAGES.indexOf(l.from) >= 0)
      check('shop_item', `${key} ${arpgShopId(spec)}`, items.containsKey(ArpgRL.parse(arpgShopId(spec))))
      if (l.give) check('shop_item', `${key} ${spec} makes an item`, arpgStack(spec) != null)
      if (l.give) check('shop', `${key} ${spec} has a price`, l.price > 0)
    })
    // No buy-low-sell-high loop between any two merchants
    ;(shop.buys || []).forEach(b => Object.keys(ARPG_SHOPS).forEach(k2 => (ARPG_SHOPS[k2].stock || []).forEach(s => {
      if (arpgShopId(s.give) !== b.take) return
      check('shop', `${key} buys ${b.take} for less than ${k2} sells it`, b.pay / b.count < s.price / arpgShopCount(s.give))
    })))
  })
}
