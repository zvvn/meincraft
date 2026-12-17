// The Forsaken Wastes: World Tier 6, the overworld from ARPG.WASTES.dist blocks out from Lanternfall's centre.
// The zone itself is arpgZoneTier (00_arpg_config.js): monsters, packs, loot, gold, jewels and Apotheosis tier
// all follow it. This script only tells players where the line is:
//   - a warning the first time you come within EDGE_WARN blocks of it, if you are below the recommended level
//   - a title when you cross into the Wastes or back out of them
//   - the advancement arpg:realm/wastes the first time you stand in them (for quests)
//   - the tag arpg_wastes on monsters that spawn there (for the World Tier 6 loot modifiers)
// /arpg wastes   how far you are from the line, and which way Lanternfall is

// Monsters that appear in the Wastes carry the tag arpg_wastes: the World Tier 6 loot modifiers
// (tools/gen_mob_loot.py) need it, since a loot condition can't measure distance from Lanternfall.
EntityEvents.spawned(event => {
  const e = event.entity
  if (!e.isLiving() || e.isPlayer() || !e.isMonster()) return
  if (e.tags.contains('arpg_wastes') || arpgWastesDist(e) < ARPG.WASTES.dist) return
  e.addTag('arpg_wastes')
})

const arpgWastesTitle = (player, title, sub, color) => {
  const n = player.username
  arpgRun(player.server, `title ${n} times 10 60 20`)
  arpgRun(player.server, `title ${n} subtitle ${JSON.stringify({ text: sub, color: 'gray' })}`)
  arpgRun(player.server, `title ${n} title ${JSON.stringify({ text: title, color: color })}`)
}

PlayerEvents.tick(event => {
  const player = event.player
  if (player.tickCount % 40 !== 23) return
  if (player.isSpectator()) return
  const d = arpgWastesDist(player)
  const pd = player.persistentData
  const was = pd.getBoolean('arpg_in_wastes')
  if (d < 0) {   // left the overworld: forget the side, so coming back out of a portal in the Wastes shows the title
    if (was) pd.putBoolean('arpg_in_wastes', false)
    return
  }
  const cfg = ARPG.WASTES
  const inside = d >= cfg.dist
  const lvl = arpgLevel(player)
  if (!inside && d >= cfg.dist - cfg.EDGE_WARN && lvl < cfg.LEVEL && !pd.getBoolean('arpg_wastes_warned')) {
    pd.putBoolean('arpg_wastes_warned', true)
    player.tell(Text.gray('The grass ahead is the colour of ash. Nothing sings past it. ').append(
      Text.red(`The Forsaken Wastes begin ${Math.max(1, Math.round(cfg.dist - d))} blocks on: World Tier 6, made for level ${cfg.LEVEL} and up.`)))
  }
  if (inside === was) return
  pd.putBoolean('arpg_in_wastes', inside)
  if (inside) {
    arpgWastesTitle(player, 'The Forsaken Wastes', lvl < cfg.LEVEL
      ? `World Tier 6. Recommended level ${cfg.LEVEL}. You are ${lvl}.` : 'World Tier 6. The Storm passed here.', 'dark_gray')
    arpgRun(player.server, `execute as ${player.username} at @s run playsound minecraft:ambient.basalt_deltas.mood ambient @s ~ ~ ~ 1 0.6`)
    arpgRun(player.server, `advancement grant ${player.username} only arpg:realm/wastes`)
  } else {
    arpgWastesTitle(player, 'Green again', 'Back toward Lanternfall. World Tier 1.', 'green')
  }
})

const arpgWastesInfo = (player) => {
  const d = arpgWastesDist(player)
  if (d < 0) { player.tell(Text.gray('The Forsaken Wastes are in the overworld, far out from Lanternfall.')); return 1 }
  const t = arpgTownState(player.server)
  const cx = t.x + ARPG_TOWN.size / 2, cz = t.z + ARPG_TOWN.size / 2
  // Compass direction from you toward Lanternfall (Minecraft: -z is north)
  const ang = Math.atan2(cx - player.x, -(cz - player.z)) * 180 / Math.PI
  const dirs = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
  const toward = dirs[Math.round(((ang + 360) % 360) / 45) % 8]
  const line = ARPG.WASTES.dist
  player.tell(d >= line
    ? Text.gray(`You are in the Forsaken Wastes, ${Math.round(d - line)} blocks past the line. Lanternfall is ${Math.round(d)} blocks ${toward}.`)
    : Text.gray(`The Forsaken Wastes begin ${Math.round(line - d)} blocks further out (${line} from Lanternfall, which is ${Math.round(d)} blocks ${toward}).`))
  return 1
}

ServerEvents.commandRegistry(event => {
  const { commands: Commands } = event
  event.register(Commands.literal('arpg')
    .then(Commands.literal('wastes').executes(ctx => arpgWastesInfo(ctx.source.playerOrException))))
})
