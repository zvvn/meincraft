// Where skill and support gems come from (step 3 of the skill gem plan). Gems and sockets: arpg_gems.js.
//
// Drops go straight into the inventory, like jewels (called from arpg_xp.js for every player who gets kill XP):
//   normal monsters  killer only, not from spawners: a class gem and a support gem, chances by World Tier
//   elites          killer only
//   bosses          every player in range: one gem for sure (a level higher), and often a support
// A dropped skill gem is from the player's own class (ARPG_GL.OWN_CLASS) or else any gem; its tier (S, E, M, L)
// and level follow the zone's World Tier. Iron's scrolls from the zone loot tables still drop and turn into gems
// of any class, so class gems are the extra, targeted part.
//
// The shop: /gems shop at a Gemcutter's Bench sells level-1 gems of your class (starter and early ones, mid ones
// from character level 24), Lesser supports and Linking Sigils for gold.

const ARPG_GL = {
  OWN_CLASS: 0.6,
  // per World Tier 1-7
  GEM_NORMAL: [0.004, 0.005, 0.006, 0.007, 0.008, 0.009, 0.010],
  SUPPORT_NORMAL: [0.003, 0.004, 0.005, 0.006, 0.007, 0.008, 0.009],
  GEM_ELITE: 0.12,
  SUPPORT_ELITE: 0.08,
  SUPPORT_BOSS: 0.5,
  SIGIL_BOSS: 0.15,       // Linking Sigil, per player in range
  SIGIL_ELITE: 0.01,
  // gem tiers that drop in each World Tier
  TIERS: [['S', 'E'], ['E'], ['E', 'M'], ['M'], ['M', 'L'], ['M', 'L'], ['L']],
  // shop prices in gold
  PRICE: { S: 250, E: 250, M: 1500 },
  PRICE_SUPPORT: 400,
  PRICE_SIGIL: 5000,
  SHOP_MID_LEVEL: 24
}

const arpgGlPick = (arr) => arr[Math.floor(Math.random() * arr.length)]

// Gem keys of a class (or every gem if cls is null) whose tier is in `tiers`.
const arpgGlPool = (cls, tiers) => Object.keys(ARPG_GEMS).filter(k => {
  const g = ARPG_GEMS[k]
  if (tiers.indexOf(g.tier) < 0) return false
  return !cls || g.classes.indexOf(cls) >= 0 || !g.classes.length
})

// A random gem for this player in World Tier `tier`: { spell, level }. bonus = extra levels (bosses).
const arpgGlRollGem = (player, tier, bonus) => {
  const tiers = ARPG_GL.TIERS[Math.max(1, Math.min(7, tier)) - 1]
  const cls = arpgClassOf(player)
  var pool = cls && Math.random() < ARPG_GL.OWN_CLASS ? arpgGlPool(cls, tiers) : arpgGlPool(null, tiers)
  if (!pool.length) pool = arpgGlPool(null, tiers)
  const key = arpgGlPick(pool)
  const spell = arpgGmSpell(key)
  if (!spell) return null
  const level = arpgGmClamp(spell, 1 + Math.floor(Math.random() * (1 + Math.floor((tier - 1) / 2))) + (bonus || 0))
  return { spell: 'irons_spellbooks:' + key, level: level }
}

// Support grade by World Tier: Lesser up to 3, normal from 4, Greater sometimes in 7. Bosses one grade up.
const arpgGlGrade = (tier, boss) => {
  var g = tier <= 3 ? 1 : 2
  if (tier >= 7 && Math.random() < 0.35) g = 3
  return Math.min(3, g + (boss ? 1 : 0))
}

const arpgGlGiveGem = (player, tier, bonus) => {
  const g = arpgGlRollGem(player, tier, bonus)
  if (!g) return
  arpgGive(player, arpgGemSpec(g.spell, g.level))
  player.tell(Text.aqua('Found a skill gem: ').append(arpgGmName(g.spell).aqua()).append(Text.aqua(` level ${g.level}.`)))
}

const arpgGlGiveSupport = (player, tier, boss) => {
  const id = arpgGlPick(Object.keys(ARPG_SUPPORTS)), grade = arpgGlGrade(tier, boss)
  arpgGive(player, arpgSupportSpec(id, grade))
  player.tell(Text.white(`Found a support gem: ${arpgSupName(id, grade)}.`))
}

const arpgGlGiveSigil = (player) => {
  arpgGive(player, ARPG_GM.SIGIL)
  player.tell(Text.lightPurple('Found a Linking Sigil! Use it at a Gemcutter’s Bench for +1 support link on a weapon.'))
}

// Called from arpg_xp.js for each player that gets XP from a kill. pack = 'magic' / 'rare' for pack monsters
// (arpg_mobpacks.js): item quantity multiplies the chances, item rarity gives gems +1 level (Rare always, Magic half).
const arpgGemDrops = (player, isKiller, isBoss, isElite, fromSpawner, tier, pack) => {
  try {
    if (isBoss) {
      arpgGlGiveGem(player, tier, 1)
      if (Math.random() < ARPG_GL.SUPPORT_BOSS) arpgGlGiveSupport(player, tier, true)
      if (Math.random() < ARPG_GL.SIGIL_BOSS) arpgGlGiveSigil(player)
      return
    }
    if (!isKiller || fromSpawner) return
    var q = pack ? 1 + ARPG_PK.RANKS[pack].quantity : 1
    var gemChance = isElite ? ARPG_GL.GEM_ELITE : ARPG_GL.GEM_NORMAL[tier - 1] * q
    var supChance = isElite ? ARPG_GL.SUPPORT_ELITE : ARPG_GL.SUPPORT_NORMAL[tier - 1] * q
    if (Math.random() < gemChance) arpgGlGiveGem(player, tier, arpgPkGemBonus(pack))
    if (Math.random() < supChance) arpgGlGiveSupport(player, tier, false)
    if (isElite && Math.random() < ARPG_GL.SIGIL_ELITE) arpgGlGiveSigil(player)
  } catch (e) { console.error(`[gems] drop for ${player.username} failed: ${e}`) }
}

// ---------------------------------------------------------------- the shop
// What this player may buy: [{ kind: 'skill'|'support', key, price }].
const arpgGlShopList = (player) => {
  const out = []
  const cls = arpgClassOf(player)
  const tiers = arpgLevel(player) >= ARPG_GL.SHOP_MID_LEVEL ? ['S', 'E', 'M'] : ['S', 'E']
  if (cls) arpgGlPool(cls, tiers).forEach(k => out.push({ kind: 'skill', key: k, price: ARPG_GL.PRICE[ARPG_GEMS[k].tier] }))
  Object.keys(ARPG_SUPPORTS).forEach(k => out.push({ kind: 'support', key: k, price: ARPG_GL.PRICE_SUPPORT }))
  out.push({ kind: 'sigil', key: 'linking_sigil', price: ARPG_GL.PRICE_SIGIL })
  return out
}

const arpgGlShow = (player) => {
  if (!arpgGmAtBench(player)) { player.tell(Text.gray('The gem shop is at every Gemcutter’s Bench, next to each Stash.')); return 0 }
  const list = arpgGlShopList(player)
  const cls = arpgClassOf(player)
  player.tell(Text.gold(`Gem shop (you have ${arpgPsNum(arpgGold(player))} gold):`))
  var skills = Text.gold('Skill gems, level 1: ')
  if (!cls) skills = skills.append(Text.gray('pick a class first (press K).'))
  list.filter(x => x.kind === 'skill').forEach(x => {
    skills = skills.append(arpgGmName(x.key).aqua().clickRunCommand(`/gems buy skill ${x.key}`)
      .hover(Text.gray(`${ARPG_GEMS[x.key].tags.map(arpgGmCap).join(', ')}. Click to buy for ${arpgPsNum(x.price)} gold.`))).append(Text.gray(` ${arpgPsNum(x.price)}  `))
  })
  player.tell(skills)
  var sups = Text.gold('Lesser supports: ')
  list.filter(x => x.kind === 'support').forEach(x => {
    sups = sups.append(Text.white(ARPG_SUPPORTS[x.key].name).clickRunCommand(`/gems buy support ${x.key}`)
      .hover(Text.gray(`${arpgGmCap(arpgSupText(x.key, 1))}. Click to buy for ${arpgPsNum(x.price)} gold.`))).append(Text.gray(` ${arpgPsNum(x.price)}  `))
  })
  player.tell(sups)
  player.tell(Text.gold('Linking Sigil (+1 support link on a weapon, up to 5): ')
    .append(Text.lightPurple('Buy').clickRunCommand('/gems buy sigil').hover(Text.gray(`Click to buy for ${arpgPsNum(ARPG_GL.PRICE_SIGIL)} gold.`)))
    .append(Text.gray(` ${arpgPsNum(ARPG_GL.PRICE_SIGIL)}`)))
  if (cls && arpgLevel(player) < ARPG_GL.SHOP_MID_LEVEL) player.tell(Text.gray(`Mid-tier gems are sold from character level ${ARPG_GL.SHOP_MID_LEVEL}.`))
  return 1
}

const arpgGlBuy = (player, kind, key) => {
  if (!arpgGmAtBench(player)) { player.tell(Text.gray('Stand at a Gemcutter’s Bench to buy gems.')); return 0 }
  const item = arpgGlShopList(player).filter(x => x.kind === kind && x.key === key)[0]
  if (!item) { player.tell(Text.red('That gem is not for sale to you.')); return 0 }
  const have = arpgGold(player)
  if (have < item.price) { player.tell(Text.red(`You need ${arpgPsNum(item.price)} gold and have ${arpgPsNum(have)}.`)); return 0 }
  arpgAddGold(player, -item.price)
  if (kind === 'skill') arpgGive(player, arpgGemSpec(key, 1))
  else if (kind === 'sigil') arpgGive(player, ARPG_GM.SIGIL)
  else arpgGive(player, arpgSupportSpec(key, 1))
  player.tell(Text.green(`Bought for ${arpgPsNum(item.price)} gold.`))
  console.info(`[gems] ${player.username} bought ${kind} ${key} for ${item.price} gold`)
  return 1
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands, arguments: Arguments } = event
  const safe = (ctx, fn) => {
    const player = ctx.source.playerOrException
    try { return fn(player) } catch (e) {
      console.error(`[gems] shop failed for ${player.username}: ${e}`)
      player.tell(Text.red(`The gem shop hit a script error: ${e}. It is in the server log; please report it.`))
      return 0
    }
  }
  event.register(
    Commands.literal('gems')
      .then(Commands.literal('shop').executes(ctx => safe(ctx, arpgGlShow)))
      .then(Commands.literal('buy')
        .then(Commands.literal('skill').then(Commands.argument('spell', Arguments.STRING.create(event))
          .executes(ctx => safe(ctx, p => arpgGlBuy(p, 'skill', String(Arguments.STRING.getResult(ctx, 'spell')))))))
        .then(Commands.literal('support').then(Commands.argument('id', Arguments.STRING.create(event))
          .executes(ctx => safe(ctx, p => arpgGlBuy(p, 'support', String(Arguments.STRING.getResult(ctx, 'id')))))))
        .then(Commands.literal('sigil').executes(ctx => safe(ctx, p => arpgGlBuy(p, 'sigil', 'linking_sigil')))))
  )
})

// ---------------------------------------------------------------- self-test (called from arpgStData)
const arpgGemLootSelftest = (st, check) => {
  for (var t = 1; t <= 7; t++) {
    check('gem_loot', `World Tier ${t} has gems for every class`, ARPG.CLASSES.every(c => arpgGlPool(c, ARPG_GL.TIERS[t - 1]).length > 0))
  }
  check('gem_loot', 'every class has starter or early gems in the shop', ARPG.CLASSES.every(c => arpgGlPool(c, ['S', 'E']).length >= 3))
  var ok = true
  for (var i = 0; i < 50; i++) {
    var g = arpgGlGrade(7, true)
    if (g < 1 || g > 3) ok = false
  }
  check('gem_loot', 'support grades stay 1 to 3', ok && arpgGlGrade(1, false) === 1)
}
