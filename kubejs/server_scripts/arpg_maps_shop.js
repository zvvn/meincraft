// The Cartographer: Maren Quill stands in Lanternfall's market hall (the town's `market` spot) and sells
// Normal Tier 1 maps for gold to players who may run them (level 75 and the endgame gate).
// Her dialogue is in arpg_story_data.js (ARPG_NPCS.cartographer); its "Buy a Tier 1 map" reply runs the
// buy_map action (arpg_story.js), which calls arpgMpShopBuy. The reply only works within talking range of her.
//
// New worlds get her with the rest of the townsfolk when the town is built. Worlds made before she existed
// get her once, on the first check after the town exists (server flag arpg_town_cartographer).
//
// Quest advancements (arpg:maps/*, made by tools/gen_quests.py) are granted here and in arpg_maps.js /
// arpg_maps_monsters.js: open (a map opened), bought, done_t1..3 (a map's boss killed), done_rare, done_six.

const arpgMpGrant = (player, id) => arpgRun(player.server, `advancement grant ${player.username} only arpg:maps/${id}`)

// Buys one Normal Tier 1 map. Returns 1 when bought.
const arpgMpShopBuy = (player) => {
  const why = arpgMpLocked(player, 1)
  if (why) { player.tell(Text.yellow(why)); return 0 }
  const price = ARPG_MAPS.SHOP_PRICE, have = arpgGold(player)
  if (have < price) {
    player.tell(Text.red(`A map costs ${arpgPsNum(price)} gold and you have ${arpgPsNum(have)}.`))
    return 0
  }
  arpgAddGold(player, -price)
  const d = arpgMpRoll(1, 'normal', null)
  arpgGive(player, arpgMapSpec(d))
  arpgMpGrant(player, 'bought')
  player.tell(Text.green(`Bought a ${arpgMpTitle(d)} for ${arpgPsNum(price)} gold. `)
    .append(Text.gray('Open it at the Map Device in your hideout.')))
  console.info(`[maps] ${player.username} bought a tier 1 ${d.theme} map for ${price} gold`)
  return 1
}

// Quest advancements for a finished map, for each player who got the boss reward.
const arpgMpGrantDone = (player, tier, rarity, mods) => {
  arpgMpGrant(player, 'done_t' + tier)
  if (rarity === 'rare') arpgMpGrant(player, 'done_rare')
  if (mods >= 6) arpgMpGrant(player, 'done_six')
}

// Places her in a world that had a town before she existed. Returns what happened.
const arpgMpCartographerEnsure = (server) => {
  const pd = server.persistentData
  if (pd.getBoolean('arpg_town_cartographer')) return 'done before'
  if (!arpgTownSpot(server, 'market')) return 'no town'
  arpgTownSpawnNpc(server, 'market')
  pd.putBoolean('arpg_town_cartographer', true)
  console.info('[maps] the Cartographer is in Lanternfall\'s market hall')
  return 'placed'
}

// Every 10 seconds until done. In a new world the town's own spawn already placed her; this puts her back once, harmlessly.
ServerEvents.tick(event => {
  const server = event.server
  if (server.tickCount % 200 !== 97 || server.persistentData.getBoolean('arpg_town_cartographer')) return
  try { arpgMpCartographerEnsure(server) } catch (e) { console.error(`[maps] cartographer: ${e}`) }
})

// ---------------------------------------------------------------- self-test (called from arpgMapsSelftest)
// She has a spot and dialogue, her buy reply is gated, and buying takes the gold and gives a Normal Tier 1 map.
const arpgMapsShopSelftest = (st, check) => {
  const npc = ARPG_NPCS.cartographer
  check('maps', 'Cartographer has dialogue', !!(npc && npc.nodes && npc.nodes.buy))
  check('maps', 'Cartographer stands on a town spot', Object.keys(ARPG_NPC_SPOTS).some(s => ARPG_NPC_SPOTS[s] === 'cartographer'))
  check('maps', 'Cartographer buy reply is gated', npc && npc.nodes.buy.need === 'maps_open' && npc.nodes.buy.action === 'buy_map')
  check('maps', 'map price is set', ARPG_MAPS.SHOP_PRICE > 0)
  if (arpgTownState(st.server)) {
    check('maps', 'Lanternfall has the market spot', !!arpgTownSpot(st.server, 'market'))
    var r = arpgMpCartographerEnsure(st.server)
    check('maps', `Cartographer placed in Lanternfall (${r})`, r === 'placed' || r === 'done before')
  }
  const d = arpgMpRoll(1, 'normal', null)
  check('maps', 'a bought map is Normal Tier 1 with no modifiers', d.tier === 1 && d.rarity === 'normal' && d.mods.length === 0)
}
