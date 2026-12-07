// Marks mobs that come out of a spawner (vanilla, Apothic Spawners, trial spawners) with the tag 'arpg_spawner'.
// Marked mobs give no ARPG normal-mob loot (tools/gen_mob_loot.py checks the tag in its loot conditions, arpg_xp.js
// skips their jewel and scroll rolls), so AFK mob farms can't farm gear. Vanilla loot, gold and XP are unchanged.
// NeoForge 1.21.1 FinalizeSpawnEvent.getSpawnType(); KubeJS 2101 NativeEvents.onEvent(class, handler).
// Startup script so the listener is registered once (server scripts would add another one on every /reload).
const ArpgFinalizeSpawn = Java.loadClass('net.neoforged.neoforge.event.entity.living.FinalizeSpawnEvent')

NativeEvents.onEvent(ArpgFinalizeSpawn, event => {
  try {
    var type = String(event.getSpawnType())
    if (type === 'SPAWNER' || type === 'TRIAL_SPAWNER') event.entity.addTag('arpg_spawner')
  } catch (e) {
    console.warn('[arpg] spawner tag failed: ' + e)
  }
})
