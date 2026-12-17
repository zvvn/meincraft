// priority: 100
// Shared settings and helpers for every ARPG script. Loaded first because of the priority line above.
// Everything marked VERIFY should be checked in game once (see README, "Verify on first boot").

const ARPG = {
  CATEGORY: 'arpg:character',          // Pufferfish's Skills category that holds level, class and talents
  CLASSES: ['warrior', 'paladin', 'rogue', 'ranger', 'sorcerer', 'necromancer'],

  // ---- XP from kills (all XP is granted here, not by Pufferfish's own sources) ----
  // XP = mob max health x dimension multiplier x rank multiplier x XP_MULT
  XP_MULT: 2.0,         // global kill XP multiplier: 2.0 puts level 100 at about 290 h instead of 580 h
  DIMENSION_XP: {
    'minecraft:overworld': 1.0,
    'minecraft:the_nether': 1.5,
    'twilightforest:twilight_forest': 2.0,   // VERIFY dimension id
    'deeperdarker:otherside': 4.0,           // VERIFY dimension id
    'aether:the_aether': 7.0,                // VERIFY dimension id
    'minecraft:the_end': 7.0,
    'arpg:maps': 7.0                         // maps (arpg_maps.js)
  },
  ELITE_XP: 3.0,        // named mobs (Apotheosis elites and invaders carry custom names)
  BOSS_XP: 20.0,
  PARTY_RANGE: 100,     // blocks: XP sharing, elite kills, boss health scaling
  BOSS_RANGE: 100,      // blocks: everyone this close to a boss when it dies gets the kill (gate, loot, quest)
  PARTY_BONUS: 0.10,    // +10% total XP per extra party member in range
  HARDCORE_XP: 1.25,    // +25% XP while hardcore

  // ---- Death ----
  DEATH_XP_LOSS: 0.15,  // 15% of the XP needed for the current level

  // ---- Bosses (VERIFY every id with /summon tab-complete) ----
  // gate: the tag every nearby player gets when this boss dies
  BOSSES: {
    'mowziesmobs:ferrous_wroughtnaut': 'early',
    'mowziesmobs:frostmaw': 'early',
    'mowziesmobs:umvuthi': 'early',
    'twilightforest:naga': null,
    'twilightforest:lich': null,
    'twilightforest:minoshroom': null,
    'twilightforest:hydra': null,
    'twilightforest:knight_phantom': null,
    'twilightforest:ur_ghast': 'mid',
    'twilightforest:alpha_yeti': null,
    'twilightforest:snow_queen': null,
    'cataclysm:ignis': null,
    'cataclysm:netherite_monstrosity': 'late',
    'cataclysm:the_harbinger': 'late',
    'cataclysm:ender_guardian': null,
    'cataclysm:the_leviathan': 'endgame',
    'cataclysm:ancient_remnant': null,
    'cataclysm:maledictus': null,          // post-story (Frosted Prison), level 88+
    'cataclysm:scylla': null,              // post-story (Acropolis), level 88+
    'aether:slider': null,
    'aether:valkyrie_queen': null,
    'aether:sun_spirit': null,
    'minecraft:wither': null,
    'minecraft:ender_dragon': null,
    'minecraft:elder_guardian': null,
    'minecraft:warden': null
  },
  BOSS_HP_PER_PLAYER: 0.6,   // +60% boss health per extra player within PARTY_RANGE when it spawns

  // ---- Dimension gates: entering without the tag sends you back to spawn ----
  DIMENSION_GATES: {
    'twilightforest:twilight_forest': 'early',
    'deeperdarker:otherside': 'mid',
    'aether:the_aether': 'late',
    'minecraft:the_end': 'endgame'
  },

  // ---- Apotheosis World Tiers ----
  // Fill these with the advancement ids that unlock each tier (see README). Empty = Apotheosis defaults stay.
  APOTH_TIER_ADVANCEMENTS: { early: '', mid: '', late: '', endgame: '' },

  // ---- ARPG World Tiers: one per quest chapter, set by the zone (dimension) you are in ----
  // apoth = the Apotheosis world tier (loot rarity and monster augments) applied while you are in the zone.
  // region = a zone that is part of a dimension instead of all of it: the Forsaken Wastes are the overworld
  // from WASTES.dist blocks out from Lanternfall's centre (arpgZoneTier below); xp = its kill XP multiplier in place
  // of DIMENSION_XP. Unlisted dimensions count as tier 1.
  WORLD_TIERS: [
    { tier: 1, name: 'Awakening', apoth: 'haven', dims: ['minecraft:overworld'] },
    { tier: 2, name: 'The Wilds', apoth: 'frontier', dims: ['minecraft:the_nether'] },
    { tier: 3, name: 'Twilight', apoth: 'frontier', dims: ['twilightforest:twilight_forest'] },
    { tier: 4, name: 'The Otherside', apoth: 'ascent', dims: ['deeperdarker:otherside'] },
    { tier: 5, name: 'Skyward', apoth: 'summit', dims: ['aether:the_aether'] },
    { tier: 6, name: 'The Forsaken Wastes', apoth: 'summit', dims: [], region: { dim: 'minecraft:overworld' }, xp: 6.0 },
    { tier: 7, name: 'The End of All Things', apoth: 'pinnacle', dims: ['minecraft:the_end'] }
  ],

  // ---- The Forsaken Wastes: the grey the Storm left behind (World Tier 6, arpg_wastes.js) ----
  // The overworld this far (blocks, flat distance) from Lanternfall's centre and beyond is World Tier 6.
  // Last Light (arpg_outposts.js) is placed past the same line. Pre-generate past it (docs/SERVER.md).
  WASTES: {
    dist: 1500,
    LEVEL: 58,          // recommended level, shown when you cross into the Wastes below it
    EDGE_WARN: 100      // blocks before the line: a warning the first time you come this close
  },

  // ---- Gold: earned per kill, spent on respecs ----
  GOLD_PER_HEALTH: 0.25,     // gold per point of the monster's max health
  GOLD_ELITE: 5,             // x for elites (Apotheosis elites and named mobs)
  GOLD_BOSS: 50,             // x for bosses
  GOLD_PER_TIER: 0.5,        // +50% per World Tier above 1 (tier 7 = x4)
  RESPEC_GOLD_PER_LEVEL: 50, // /arpg respec costs this x your level

  // ---- Jewels: socketed in jewel slots from the skill tree's jewel nodes (Curios slot 'jewel') ----
  JEWEL_ELITE_CHANCE: 0.15,  // per elite kill, for the killer
  JEWEL_BOSS_CHANCE: 1.0,    // per boss kill, for each player in range
  // Normal monsters, for the killer, by World Tier 1-7. Their jewels roll stats one tier lower than the zone.
  JEWEL_NORMAL_CHANCE: [0.004, 0.006, 0.008, 0.010, 0.012, 0.013, 0.015],

  // ---- Normal-mob loot ----
  // Gear, consumables and materials are data files written by tools/gen_mob_loot.py (rates are at the top of it).
  RESPEC_NORMAL_CHANCE: 0.001,   // Scroll of Unlearning per normal monster kill, World Tier 2 and up

  // ---- Ascendancy trials ----
  // Four trials, PoE 2 style: 2 ascendancy points each (the first also pays the root's point). challenge: how
  // many times the class challenge count (ARPG_TRIAL_CHALLENGES in arpg_trials.js) the trial needs.
  ASCENDANCY: {
    1: { level: 30, gate: 'mid', points: 3, challenge: 1 },
    2: { level: 45, gate: 'mid', points: 2, challenge: 1.5 },
    3: { level: 60, gate: 'late', points: 2, challenge: 2 },
    4: { level: 75, gate: 'endgame', points: 2, challenge: 3 }
  },

  // Attributes (arpg_attributes.js): gold to move one travel node's 5 points to another attribute
  ATTR_MOVE_GOLD: 25,
  // What each point of an attribute gives (PoE 2 style: Strength feeds melee and life, Dexterity bows and speed,
  // Intelligence spells and mana). [attribute id, operation, amount per point, label, percent?]. A travel node
  // (5 points) is worth about half a minor talent node. Applied as permanent modifiers arpg:attr_<s|d|i>_<n>.
  ATTR_BONUS: {
    s: [['minecraft:generic.max_health', 'add_value', 0.1, 'Max Health', false],
        ['minecraft:generic.attack_damage', 'add_multiplied_base', 0.002, 'Melee Damage', true]],
    d: [['apothic_attributes:arrow_damage', 'add_multiplied_base', 0.002, 'Arrow Damage', true],
        ['minecraft:generic.attack_speed', 'add_multiplied_base', 0.001, 'Attack Speed', true]],
    i: [['irons_spellbooks:max_mana', 'add_value', 1, 'Max Mana', false],
        ['irons_spellbooks:spell_power', 'add_multiplied_base', 0.002, 'Spell Power', true]]
  },

  // ---- Gear level locks (tiers and items: arpg_gear_tiers_data.js, from tools/gen_progression.py) ----
  // Armor, shields and spellbooks above your level can't be worn. Holding a weapon or staff above your level
  // scales all damage you deal; holding a tool above your level slows mining.
  GEAR_LOCK_DAMAGE: 0.5,       // x damage while holding an under-level weapon, staff or tool
  GEAR_LOCK_MINING: -0.3,      // block break speed while holding an under-level tool (-30%)

  // ---- Boss loot ----
  RESPEC_DROP_CHANCE: 0.25,  // per player, from any gate boss
  REBIRTH_DROP_CHANCE: 0.10  // per player, from 'late' and 'endgame' gate bosses and anything in the End
}

// ---------- helpers ----------
const ArpgRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const ArpgSkills = Java.loadClass('net.puffish.skillsmod.SkillsMod')   // VERIFY: Pufferfish's Skills public API

const arpgCat = (id) => ArpgRL.parse(id)
const arpgSkills = () => ArpgSkills.getInstance()

const arpgLevel = (player) => {
  const opt = arpgSkills().getExperienceLevel(player, arpgCat(ARPG.CATEGORY))
  return opt.isPresent() ? opt.get() : 0
}

const arpgClassOf = (player) => {
  for (const c of ARPG.CLASSES) {
    if (player.tags.contains('arpg_class_' + c)) return c
  }
  return null
}

const arpgRun = (server, cmd) => server.runCommandSilent(cmd)

const arpgDim = (entity) => String(entity.level.dimension)

// Game clock in ticks, for timers and cooldowns. Level.getGameTime() is hidden in KubeJS and level.gameTime
// reads as undefined (NaN once you add to it, which putLong refuses), so the pack keeps its own: the server's
// tick count since start, plus where the clock stood when the server last stopped (saved in the server's
// persistent data once a second). Like game time it carries over restarts and only runs while the server does.
// Maps use it too (arpgMpNow in arpg_maps.js).
const arpgNow = (server) => Number(server.persistentData.getLong('arpg_clock_base')) + Number(server.tickCount)
ServerEvents.loaded(event => {
  const pd = event.server.persistentData
  pd.putLong('arpg_clock_base', Number(pd.getLong('arpg_clock')) - Number(event.server.tickCount))
})
ServerEvents.tick(event => {
  if (event.server.tickCount % 20 === 0) event.server.persistentData.putLong('arpg_clock', arpgNow(event.server))
})

// The player who gets credit for a kill or hit: the player themself, or the owner of the Iron's summon or tamed
// pet (a companion hound, arpg_companion.js) that dealt it. Kill XP, gold, gems, map drops and pack loot all use
// this, so a Necromancer's minions and a hound earn for their owner. arpgAttacker is in arpg_ascendancy_fx.js.
const arpgKiller = (source) => {
  if (!source) return null
  let p = null
  try { p = source.player } catch (e) { p = null }
  if (p) return p
  try { return arpgAttacker(source.getActual())[0] } catch (e) { return null }
}

// World Tier (1-7) of the zone an entity is in.
const arpgZoneTier = (entity) => {
  const dim = arpgDim(entity)
  if (dim === 'arpg:maps') {   // a map counts as its own World Tier (arpg_maps_monsters.js)
    try { var mt = arpgMpZoneTier(entity); if (mt) return mt } catch (e) { console.warn(`[maps] zone tier lookup failed: ${e}`) }
  }
  // Region zones first (the Wastes are part of the overworld), then whole dimensions.
  for (const t of ARPG.WORLD_TIERS) {
    if (t.region && t.region.dim === dim && arpgWastesDist(entity) >= ARPG.WASTES.dist) return t
  }
  for (const t of ARPG.WORLD_TIERS) { if (t.dims.indexOf(dim) >= 0) return t }
  return ARPG.WORLD_TIERS[0]
}

// Kill XP multiplier for where an entity stands: a region zone's own xp (the Wastes), else DIMENSION_XP.
const arpgZoneXp = (entity) => {
  const z = arpgZoneTier(entity)
  if (z.region && z.xp) return z.xp
  return ARPG.DIMENSION_XP[arpgDim(entity)] || 1.0
}

// Flat distance from Lanternfall's centre (arpg_town.js), or -1 before the town exists / outside the overworld.
// Cached per server for the town's position (it never moves once built).
let ARPG_WASTES_CENTRE = null
const arpgWastesDist = (entity) => {
  if (arpgDim(entity) !== 'minecraft:overworld') return -1
  if (!ARPG_WASTES_CENTRE) {
    try {
      var t = arpgTownState(entity.server)
      if (!t) return -1
      ARPG_WASTES_CENTRE = { x: t.x + ARPG_TOWN.size / 2, z: t.z + ARPG_TOWN.size / 2 }
    } catch (e) { return -1 }
  }
  return Math.hypot(entity.x - ARPG_WASTES_CENTRE.x, entity.z - ARPG_WASTES_CENTRE.z)
}

// Registry id of an entity's type, e.g. 'minecraft:arrow'. Vanilla getEncodeId() gives the id for every saved
// entity type (null for players), so it doesn't depend on how the script engine prints an EntityType.
const arpgTypeId = (entity) => {
  if (!entity) return ''
  let id = null
  try { id = entity.getEncodeId() } catch (e) { id = null }
  return id ? String(id) : String(entity.type)
}

// The Aether's accessory slots (gloves, rings, pendants, capes, shields) belong to Accessories, which the Aether
// bundles. They are a separate set of slots from Curios (charms, spellbooks), so anything that clears or checks
// worn gear has to visit both. Accessories 1.1.0-beta (1.21.1) API: AccessoriesCapability.get(entity) is null
// when the entity has no slots; getContainers() maps slot name -> AccessoriesContainer, whose getAccessories()
// and getCosmeticAccessories() are SimpleContainers; markChanged(false) syncs a container after a change.
const ArpgAccEmpty = Java.loadClass('net.minecraft.world.item.ItemStack')
let ARPG_ACC_CAP = null
const arpgAccessoriesApi = () => {
  if (ARPG_ACC_CAP === null) {
    try { ARPG_ACC_CAP = Java.loadClass('io.wispforest.accessories.api.AccessoriesCapability') }
    catch (e) { ARPG_ACC_CAP = false; console.error(`[arpg] Accessories API not found, Aether accessory slots are not handled: ${e}`) }
  }
  return ARPG_ACC_CAP || null
}

// Calls fn(container, inventory, index, stack, cosmetic) for every filled Accessories slot of the entity
// (cosmetic slots only when withCosmetic). Returns how many filled slots it saw.
const arpgAccessoriesEach = (entity, withCosmetic, fn) => {
  const api = arpgAccessoriesApi()
  const cap = api ? api.get(entity) : null
  if (!cap) return 0
  var n = 0
  cap.getContainers().values().forEach(c => {
    var invs = withCosmetic ? [[c.getAccessories(), false], [c.getCosmeticAccessories(), true]] : [[c.getAccessories(), false]]
    invs.forEach(pair => {
      var inv = pair[0]
      if (!inv) return
      for (var i = 0; i < inv.getContainerSize(); i++) {
        var st = inv.getItem(i)
        if (st.isEmpty()) continue
        n++
        fn(c, inv, i, st, pair[1])
      }
    })
  })
  return n
}

// Empties every Accessories slot, cosmetic ones too. Returns how many stacks it removed.
const arpgAccessoriesClear = (entity) => {
  const touched = []
  const n = arpgAccessoriesEach(entity, true, (c, inv, i) => {
    inv.setItem(i, ArpgAccEmpty.EMPTY)
    if (touched.indexOf(c) < 0) touched.push(c)
  })
  touched.forEach(c => c.markChanged(false))
  return n
}

// Runtime state that commands and event handlers both use (NPC orders, hideout invites, ...) must be
// declared with arpgShared, not as a plain top-level {}. On a new world the game loads these scripts twice
// (a second time when it finds a new built-in data pack, e.g. the Aether's accessories pack): the commands
// stay bound to the first load and the event handlers to the second, so a plain {} is two different
// objects and a command's change never reaches the tick handler. KubeJS's `global` is the same object
// for every load; server scripts may not assign to it, so the container itself is made by the startup
// script arpg_shared_state.js. (Pure caches built from data can stay per load.)
const ARPG_SHARED = global.arpgShared || {}
if (!global.arpgShared) console.error('[arpg] global.arpgShared is missing (startup script arpg_shared_state.js did not run): state is per load')
const arpgShared = (key, init) => {
  if (ARPG_SHARED[key] === undefined || ARPG_SHARED[key] === null) ARPG_SHARED[key] = init
  return ARPG_SHARED[key]
}
