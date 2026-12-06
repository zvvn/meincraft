// Bounties and the Scroll of Unlearning recipe.

// Scroll of Unlearning: paper, 4 gold ingots, 1 Apotheosis gem dust (shapeless).
ServerEvents.recipes(event => {
  event.shapeless('kubejs:respec_scroll', [
    'minecraft:paper',
    'minecraft:gold_ingot', 'minecraft:gold_ingot', 'minecraft:gold_ingot', 'minecraft:gold_ingot',
    'apotheosis:gem_dust'
  ]).id('arpg:respec_scroll')
})

// Elite bounty kill tasks filter on the entity tag "arpg_elite". Apotheosis sets its flags while the
// mob spawns, so the tag is added a tick later.
EntityEvents.spawned(event => {
  const entity = event.entity
  if (!entity.isLiving() || entity.isPlayer()) return
  event.server.scheduleInTicks(2, () => {
    if (entity.isRemoved()) return
    if (arpgIsElite(entity) && !entity.tags.contains('arpg_elite')) entity.tags.add('arpg_elite')
  })
})
