// priority: 100
// Shared settings and helpers for every ARPG script. Loaded first because of the priority line above.
// Everything marked VERIFY should be checked in game once (see README, "Verify on first boot").

const ARPG = {
  CATEGORY: 'arpg:character',          // Pufferfish's Skills category that holds level, class and talents
  CLASSES: ['warrior', 'paladin', 'rogue', 'ranger', 'sorcerer', 'necromancer'],

  // ---- XP from kills (all XP is granted here, not by Pufferfish's own sources) ----
  // XP = mob max health x dimension multiplier x rank multiplier
  DIMENSION_XP: {
    'minecraft:overworld': 1.0,
    'minecraft:the_nether': 1.5,
    'twilightforest:twilight_forest': 2.0,   // VERIFY dimension id
    'deeperdarker:otherside': 4.0,           // VERIFY dimension id
    'aether:the_aether': 7.0,                // VERIFY dimension id
    'minecraft:the_end': 7.0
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

  // ---- Ascendancy trials ----
  ASCENDANCY: {
    1: { level: 30, gate: 'mid', points: 5 },
    2: { level: 60, gate: 'late', points: 3 }
  },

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

// Registry id of an entity's type, e.g. 'minecraft:arrow'. Vanilla getEncodeId() gives the id for every saved
// entity type (null for players), so it doesn't depend on how the script engine prints an EntityType.
const arpgTypeId = (entity) => {
  if (!entity) return ''
  let id = null
  try { id = entity.getEncodeId() } catch (e) { id = null }
  return id ? String(id) : String(entity.type)
}
