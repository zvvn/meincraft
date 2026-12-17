// Base health per level: +1 Max Health every ARPG_HP_LEVELS levels, as a permanent attribute modifier
// (id arpg:level_health), so health nodes in the tree are a defensive choice rather than a tax.
// (The free respec when the tree changes is ARPG_TREE_VERSION in arpg_classes.js.)

const ARPG_HP_LEVELS = 5
const ArpgTrAttributes = Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes')
const ArpgTrModifier = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier')
const ArpgTrOperation = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation')
const ARPG_HP_ID = ArpgRL.parse('arpg:level_health')

const arpgLevelHealth = (player) => Math.floor(arpgLevel(player) / ARPG_HP_LEVELS)

// Sets the level health modifier to `want`. Returns true if it changed anything. A bonus of 0 stays as a
// 0 modifier: Rhino can't choose between the two removeModifier overloads, and addOrReplace needs none.
const arpgApplyLevelHealth = (player, want) => {
  const inst = player.getAttribute(ArpgTrAttributes.MAX_HEALTH)
  if (!inst) return false
  const have = inst.getModifier(ARPG_HP_ID)
  if ((have ? have.amount() : 0) === want) return false
  inst.addOrReplacePermanentModifier(new ArpgTrModifier(ARPG_HP_ID, want, ArpgTrOperation.ADD_VALUE))
  return true
}
const arpgSyncLevelHealth = (player) => arpgApplyLevelHealth(player, arpgLevelHealth(player))

// Self-test: +3 health is added and taken away again on the given player.
// The base is measured with the modifier at 0, so a player whose real level already gives bonus health
// (in game, level 5 and up) doesn't skew it.
const arpgLevelHealthSelftest = (p) => {
  arpgApplyLevelHealth(p, 0)
  const base = p.maxHealth
  arpgApplyLevelHealth(p, 3)
  const up = p.maxHealth
  arpgApplyLevelHealth(p, 0)
  const down = p.maxHealth
  try { arpgSyncLevelHealth(p) } catch (e) { return ['FAIL', `syncing level health crashed: ${e}`] }
  if (Math.abs(up - base - 3) > 0.01) return ['FAIL', `max health ${base} -> ${up} with +3 level health`]
  if (Math.abs(down - base) > 0.01) return ['FAIL', `max health did not go back (${down}, was ${base})`]
  return ['PASS', `${base} -> ${up} -> ${down}`]
}

PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 100 === 37) arpgSyncLevelHealth(player)
})

PlayerEvents.loggedIn(event => arpgSyncLevelHealth(event.player))

// A respawned player starts with only base max health (the game copies base values, not modifiers, to the new
// player) and is healed to that; put the bonus back at once and fill it, instead of respawning short of full.
PlayerEvents.respawned(event => {
  const player = event.player
  if (arpgSyncLevelHealth(player)) player.setHealth(player.maxHealth)
})
