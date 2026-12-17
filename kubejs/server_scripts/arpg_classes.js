// Class change, respec and ascendancy trials.
// A class is the root skill a player unlocks in the Character tree (it adds the tag arpg_class_<id>).

const ARPG_SKILLS = 'puffish_skills'

// Scroll of Unlearning: refund all talent points, keep class and level.
ItemEvents.rightClicked('kubejs:respec_scroll', event => {
  const player = event.player
  const cls = arpgClassOf(player)
  if (!cls) { player.tell(Text.yellow('Choose a class first.')); return }
  const s = event.server, n = player.username, cat = ARPG.CATEGORY
  arpgRun(s, `${ARPG_SKILLS} skills reset ${n} ${cat}`)
  arpgRun(s, `${ARPG_SKILLS} skills unlock ${n} ${cat} ${cls}_root`)
  event.item.count--
  player.tell(Text.green('Your talents are reset. Spend your points again.'))
})

// Tome of Rebirth: drop your class and ascendancy, keep your level. Then pick a new class in the tree.
ItemEvents.rightClicked('kubejs:tome_of_rebirth', event => {
  const player = event.player
  const cls = arpgClassOf(player)
  if (!cls) { player.tell(Text.yellow('You have no class to give up.')); return }
  const s = event.server, n = player.username
  arpgRun(s, `${ARPG_SKILLS} category erase ${n} arpg:asc_${cls}`)
  arpgRun(s, `${ARPG_SKILLS} category lock ${n} arpg:asc_${cls}`)
  arpgRun(s, `${ARPG_SKILLS} skills reset ${n} ${ARPG.CATEGORY}`)
  player.persistentData.remove('arpg_asc_class')   // the next class gets the trials already earned
  event.item.count--
  player.tell(Text.gold('You are reborn. Open the Character tree and choose a new class.'))
})

// /arpg ascend <player> <layer>   (run by FTB Quests trial rewards, needs op level 2)
const arpgAscend = (player, layer) => {
  const cfg = ARPG.ASCENDANCY[layer]
  if (!cfg) return 0
  if (!arpgClassOf(player)) { player.tell(Text.red('Choose a class first.')); return 0 }
  if (arpgLevel(player) < cfg.level) { player.tell(Text.red(`Ascendancy trial ${layer} needs level ${cfg.level}.`)); return 0 }
  if (!player.tags.contains('arpg_gate_' + cfg.gate)) { player.tell(Text.red('Defeat the tier boss first.')); return 0 }
  const have = player.persistentData.getInt('arpg_asc_layers')
  if (have >= layer) return 0
  player.persistentData.putInt('arpg_asc_layers', layer)
  player.persistentData.remove('arpg_asc_class')   // the tick below grants the points
  player.tell(Text.gold(`Ascendancy trial ${layer} complete.`))
  return 1
}

// Keeps the ascendancy tree in step with the player's class and earned trials.
PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 40 !== 0) return
  const layers = player.persistentData.getInt('arpg_asc_layers')
  if (layers <= 0) return
  const cls = arpgClassOf(player)
  if (!cls) return
  if (player.persistentData.getString('arpg_asc_class') === cls + ':' + layers) return
  const s = player.server, n = player.username, cat = `arpg:asc_${cls}`
  arpgRun(s, `${ARPG_SKILLS} category unlock ${n} ${cat}`)
  let points = 0
  for (let l = 1; l <= layers; l++) points += ARPG.ASCENDANCY[l].points
  arpgRun(s, `${ARPG_SKILLS} points set ${n} ${cat} ${points}`)
  player.persistentData.putString('arpg_asc_class', cls + ':' + layers)
})

// One-time refund when the Character tree layout changes (skill ids change, so old picks no longer fit).
// Bump ARPG_TREE_VERSION whenever tools/gen_skill_trees.py moves or renames character skills.
// 7 (PoE 2 rebuild) also: drops tags of nodes that no longer exist (masteries, old keystones), resets jewel
// slots (the old Jewel Socket nodes are gone, so their refund can't take the slots back; socketed jewels come
// back to the inventory), and moves finished trials to the four-trial numbering (old trial 2 at level 60 is now
// trial 3; trial 2 at level 45 counts as done for them).
// 8 (sprawling layout) refunds the character tree only, again clearing its stale tags and jewel slots.
const ARPG_TREE_VERSION = 8   // 2: web tree, 3: ascendancy mechanics, 4: jewel sockets, 5: notable rules, 2-point keystones, masteries, 6: fourth ring, links only at ring 2, 7: PoE 2 structure, 8: sprawling trunks and spurs
const ARPG_TREE_TAGS = ['arpg_ks_', 'arpg_nt_', 'arpg_ms_', 'arpg_tv_', 'arpg_ax_']
PlayerEvents.loggedIn(event => {
  const player = event.player
  const pd = player.persistentData
  const was = pd.getInt('arpg_tree_version')
  // Version 7 used the old class:1 cache even though trial 1 changed from 5 to 3 points.
  // Repair already migrated characters too, without running the full tree refund again.
  if (pd.getInt('arpg_asc_layers') === 1 && !pd.getBoolean('arpg_trial1_repriced')) {
    // A root plus two already-spent majors costs 5. Refund only over-budget builds.
    var oldClass = arpgClassOf(player)
    var majors = 0
    player.tags.forEach(t => { if (String(t).startsWith('arpg_ax_')) majors++ })
    if (was === 7 && oldClass && majors > 1) {
      arpgRun(player.server, `${ARPG_SKILLS} skills reset ${player.username} arpg:asc_${oldClass}`)
      player.tell(Text.gold('Trial 1 grants three points. Your overspent Ascendancy has been refunded.'))
    }
    pd.remove('arpg_asc_class')
    pd.putBoolean('arpg_trial1_repriced', true)
  }
  if (was >= ARPG_TREE_VERSION) return
  pd.putInt('arpg_tree_version', ARPG_TREE_VERSION)
  const s = player.server, n = player.username, cat = ARPG.CATEGORY
  if (was < 7 && pd.getInt('arpg_asc_layers') >= 2) {
    pd.putInt('arpg_asc_layers', 3)
    pd.remove('arpg_asc_class')
    ;['challenge_3', 'ascended_3'].forEach(a => arpgRun(s, `advancement grant ${n} only arpg:trial/${a}`))
  }
  const cls = arpgClassOf(player)
  if (!cls) return
  arpgRun(s, `${ARPG_SKILLS} skills reset ${n} ${cat}`)
  arpgRun(s, `${ARPG_SKILLS} skills unlock ${n} ${cat} ${cls}_root`)
  // 8 only moved character skills: ascendancy trees built on 7 stay as they are
  if (was < 7) arpgRun(s, `${ARPG_SKILLS} skills reset ${n} arpg:asc_${cls}`)
  // skill ids changed, so a reset may not run the old nodes' lock commands: clear their tags and jewel slots here
  var stale = []
  var prefixes = was < 7 ? ARPG_TREE_TAGS : ARPG_TREE_TAGS.filter(p => p !== 'arpg_ax_')
  player.tags.forEach(t => { const x = String(t); if (prefixes.some(p => x.startsWith(p))) stale.push(x) })
  stale.forEach(t => player.tags.remove(t))
  arpgRun(s, `curios set jewel ${n} 0`)
  player.tell(Text.gold(was < 7 ? 'The talent and ascendancy trees have been rebuilt: all your points are refunded. Press K to spend them.'
    : 'The talent tree has a new layout: your talent points are refunded. Press K to spend them.'))
})
