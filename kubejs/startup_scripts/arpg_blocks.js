// Custom blocks for the ARPG pack. Startup scripts need a full game restart to change.
// Textures: kubejs/assets/kubejs/textures/block/, drawn by tools/gen_item_textures.py.
StartupEvents.registry('block', event => {
  // The Stash (server_scripts/arpg_stash.js): opens the player's own stash tabs. One stands in every hideout
  // and in Lanternfall. It can't be broken or moved in survival (/hideout movestash moves your hideout's one).
  event.create('stash')
    .displayName('Stash')
    .soundType('wood')
    .unbreakable()
    .noDrops()
    .texture('up', 'kubejs:block/stash_top')
    .texture('down', 'kubejs:block/stash_bottom')
    .texture('north', 'kubejs:block/stash_side')
    .texture('south', 'kubejs:block/stash_side')
    .texture('east', 'kubejs:block/stash_side')
    .texture('west', 'kubejs:block/stash_side')
})
