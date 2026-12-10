// World Tiers by zone, gold from kills, gold-cost respec and jewels.
// Commands used, checked against source: Apotheosis 1.21 `apoth set_world_tier <player> <tier>` (commands/WorldTierCommand.java,
// registered under the /apoth root), Curios 9.x `curios add|remove <slot> <player> [amount]` (server/command/CuriosCommand.java),
// Curios item component curios:attribute_modifiers {modifiers:[{type, id, amount, operation, slot}]} (api/CurioAttributeModifiers.java).

// ---------- World Tiers ----------
// Your tier is the tier of the zone you stand in. Entering a new zone sets your Apotheosis world tier to match.
const arpgApplyZoneTier = (player, force) => {
  const t = arpgZoneTier(player)
  const pd = player.persistentData
  if (!force && pd.getInt('arpg_zone_tier') === t.tier) return
  pd.putInt('arpg_zone_tier', t.tier)
  arpgRun(player.server, `apoth set_world_tier ${player.username} ${t.apoth}`)
  player.setStatusMessage(Text.gold(`World Tier ${t.tier}: ${t.name}`))
}

PlayerEvents.loggedIn(event => arpgApplyZoneTier(event.player, true))

PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 40 !== 7) return
  arpgApplyZoneTier(player, false)
})

// ---------- Gold ----------
const arpgGold = (player) => player.persistentData.getInt('arpg_gold')
const arpgAddGold = (player, amount) => {
  const pd = player.persistentData
  pd.putInt('arpg_gold', Math.max(0, pd.getInt('arpg_gold') + amount))
}

// Gold for one kill: monster health x elite/boss multiplier x zone World Tier. Called by arpg_xp.js for each receiver.
// Magic and Rare pack monsters: their life before the rank bonus x their item quantity (3x / 5x, arpg_mobpacks.js).
const arpgKillGold = (entity, isBoss, isElite) => {
  const cfg = ARPG
  let g = arpgPkBaseHealth(entity) * cfg.GOLD_PER_HEALTH * (isBoss ? 1 : arpgPkQuantity(entity))
  if (isBoss) g *= cfg.GOLD_BOSS
  else if (isElite) g *= cfg.GOLD_ELITE
  g *= 1 + cfg.GOLD_PER_TIER * (arpgZoneTier(entity).tier - 1)
  return Math.max(1, Math.round(g))
}

const arpgRespecCost = (player) => ARPG.RESPEC_GOLD_PER_LEVEL * Math.max(1, arpgLevel(player))

// /arpg respec [confirm]: same as a Scroll of Unlearning, paid in gold.
const arpgRespec = (player, confirm) => {
  const cls = arpgClassOf(player)
  if (!cls) { player.tell(Text.yellow('Choose a class first.')); return 0 }
  const cost = arpgRespecCost(player)
  const have = arpgGold(player)
  if (!confirm) {
    player.tell(Text.gold(`A respec costs ${cost} gold (you have ${have}). Type /arpg respec confirm to pay.`))
    return 1
  }
  if (have < cost) { player.tell(Text.red(`You need ${cost} gold and have ${have}.`)); return 0 }
  arpgAddGold(player, -cost)
  const s = player.server, n = player.username, cat = ARPG.CATEGORY
  arpgRun(s, `puffish_skills skills reset ${n} ${cat}`)
  arpgRun(s, `puffish_skills skills unlock ${n} ${cat} ${cls}_root`)
  player.tell(Text.green(`Paid ${cost} gold. Your talents are reset: spend your points again.`))
  return 1
}

// ---------- Jewels ----------
// Each roll: [attribute, operation, base amount at tier 1, label, percent?]
const ARPG_JEWEL_POOL = [
  ['minecraft:generic.max_health', 'add_value', 3, 'Max Health', false],
  ['minecraft:generic.armor', 'add_value', 2, 'Armor', false],
  ['minecraft:generic.attack_damage', 'add_multiplied_base', 0.04, 'Melee Damage', true],
  ['minecraft:generic.attack_speed', 'add_multiplied_base', 0.03, 'Attack Speed', true],
  ['minecraft:generic.movement_speed', 'add_multiplied_base', 0.03, 'Movement Speed', true],
  ['apothic_attributes:crit_chance', 'add_value', 0.02, 'Crit Chance', true],
  ['apothic_attributes:crit_damage', 'add_value', 0.06, 'Crit Damage', true],
  ['apothic_attributes:life_steal', 'add_value', 0.015, 'Life Steal', true],
  ['apothic_attributes:dodge_chance', 'add_value', 0.015, 'Dodge Chance', true],
  ['apothic_attributes:arrow_damage', 'add_multiplied_total', 0.04, 'Arrow Damage', true],
  ['apothic_attributes:draw_speed', 'add_multiplied_total', 0.03, 'Draw Speed', true],
  ['irons_spellbooks:spell_power', 'add_multiplied_base', 0.03, 'Spell Power', true],
  ['irons_spellbooks:max_mana', 'add_value', 20, 'Max Mana', false],
  ['irons_spellbooks:mana_regen', 'add_multiplied_base', 0.05, 'Mana Regen', true],
  ['irons_spellbooks:cooldown_reduction', 'add_multiplied_base', 0.03, 'Cooldown Reduction', true],
  ['irons_spellbooks:summon_damage', 'add_multiplied_base', 0.04, 'Summon Damage', true],
  ['irons_spellbooks:spell_resist', 'add_multiplied_base', 0.03, 'Spell Resistance', true],
  ['irons_spellbooks:fire_spell_power', 'add_multiplied_base', 0.05, 'Fire Spell Power', true],
  ['irons_spellbooks:ice_spell_power', 'add_multiplied_base', 0.05, 'Ice Spell Power', true],
  ['irons_spellbooks:lightning_spell_power', 'add_multiplied_base', 0.05, 'Lightning Spell Power', true],
  ['irons_spellbooks:holy_spell_power', 'add_multiplied_base', 0.05, 'Holy Spell Power', true],
  ['irons_spellbooks:blood_spell_power', 'add_multiplied_base', 0.05, 'Blood Spell Power', true],
  ['irons_spellbooks:eldritch_spell_power', 'add_multiplied_base', 0.05, 'Eldritch Spell Power', true],
  ['irons_spellbooks:nature_spell_power', 'add_multiplied_base', 0.05, 'Nature Spell Power', true]
]
const ARPG_JEWEL_GRADES = [
  ['Jewel', '#1EFF00'],        // 1 roll
  ['Rare Jewel', '#FFD700'],   // 2 rolls
  ['Prismatic Jewel', '#AF6025'] // 3 rolls
]

// A random jewel's give spec. Higher World Tiers roll more and bigger stats.
const arpgJewelSpec = (tier) => {
  let rolls = 1
  if (Math.random() < 0.25 + 0.08 * tier) rolls++
  if (rolls === 2 && Math.random() < 0.05 * tier) rolls++
  const picked = []
  while (picked.length < rolls) {
    var r = ARPG_JEWEL_POOL[Math.floor(Math.random() * ARPG_JEWEL_POOL.length)]
    if (picked.indexOf(r) < 0) picked.push(r)
  }
  const mods = picked.map((r, i) => {
    const raw = r[2] * (0.6 + 0.1 * tier) * (0.8 + Math.random() * 0.4)
    const amount = r[4] ? Math.round(raw * 1000) / 1000 : Math.max(1, Math.round(raw))
    const id = `arpg:jewel_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e6).toString(36)}_${i}`
    return `{type:"${r[0]}",id:"${id}",amount:${amount}d,operation:"${r[1]}",slot:"jewel"}`
  })
  const grade = ARPG_JEWEL_GRADES[rolls - 1]
  const name = `'{"text":"${grade[0]}","color":"${grade[1]}","italic":false}'`
  return `kubejs:jewel[curios:attribute_modifiers={modifiers:[${mods.join(',')}]},custom_name=${name},lore=[${ARPG_JEWEL_LORE}]]`
}

const arpgGiveJewel = (player, tier) => arpgGive(player, arpgJewelSpec(tier))

// ---------- Socketing ----------
// Jewel slots live in the Curios inventory (press G, or the small button next to your character in the inventory).
// Each Jewel Socket node on the skill tree adds one. Right-clicking a jewel puts it in the first empty socket.
// Curios 9.6.1 API (neoforge/.../api/CuriosApi.java, ICuriosItemHandler, ICurioStacksHandler, IDynamicStackHandler).
const ArpgCuriosApi = Java.loadClass('top.theillusivec4.curios.api.CuriosApi')
const ARPG_JEWEL_LORE = [
  'Right-click to socket it.',
  'Sockets: Jewel Socket nodes on the skill tree.',
  'Socketed jewels: press G (Curios inventory).'
].map(t => `'{"text":"${t}","color":"gray","italic":false}'`).join(',')

// The player's jewel slot handler (IDynamicStackHandler), or null.
const arpgJewelSlots = (player) => {
  var inv = ArpgCuriosApi.getCuriosInventory(player).orElse(null)
  if (!inv) return null
  var h = inv.getStacksHandler('jewel').orElse(null)
  return h ? h.getStacks() : null
}

// Puts one of `stack` into the first empty jewel slot. Returns the slot index, -1 if all are full, -2 if none exist.
const arpgSocketJewel = (player, stack) => {
  var slots = arpgJewelSlots(player)
  if (!slots || slots.getSlots() === 0) return -2
  for (var i = 0; i < slots.getSlots(); i++) {
    if (slots.getStackInSlot(i).isEmpty()) {
      slots.setStackInSlot(i, stack.copyWithCount(1))
      stack.shrink(1)
      return i
    }
  }
  return -1
}

ItemEvents.rightClicked('kubejs:jewel', event => {
  var player = event.player
  var r = arpgSocketJewel(player, event.item)
  if (r >= 0) player.tell(Text.green(`Jewel socketed (socket ${r + 1}). Press G to see your sockets.`))
  else if (r === -1) player.tell(Text.yellow('All your jewel sockets are full. Press G to swap jewels, or allocate another Jewel Socket node.'))
  else player.tell(Text.yellow('You have no jewel sockets yet. Allocate a Jewel Socket node on the skill tree (the middle node of a bridge).'))
  event.cancel()
})

ServerEvents.tags('item', event => {
  event.add('curios:jewel', 'kubejs:jewel')
})
