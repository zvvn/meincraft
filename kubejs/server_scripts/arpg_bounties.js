// Bounties.

// The Scroll of Unlearning recipe was removed: respecs cost gold (/arpg respec, arpg_economy.js).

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
