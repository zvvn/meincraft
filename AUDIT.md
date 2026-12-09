# Dependency audit

Minecraft 1.21.1, NeoForge 21.1.268, 103 mod ids found in 52 jars (nested jars included).

## Result

FAIL: 1 problem(s).

| Problem | Mod (jar) | Needs | Range | Pack has |
| --- | --- | --- | --- | --- |
| incompatible | `alltheleaks` (alltheleaks-1.1.16-1.21.1-neoforge.jar) | `irons_spellbooks` | `(,1.21-3.4.4]` | 1.21.1-3.16.4 (irons_spellbooks-1.21.1-3.16.4.jar) |

## Hand-installed dependencies (not checked)

These come from CurseForge and are added in Prism by hand, so their versions and their own dependencies are not audited. Pick the 1.21.1 NeoForge file that matches the range shown.

- `ftbchunks` needs `ftblibrary` [2101.1.39,): hand-installed (FTB Library), version not checked
- `ftbchunks` needs `ftbteams` [2101.1.9,): hand-installed (FTB Teams), version not checked
- `ftbquests` needs `ftblibrary` [2101.1.40,): hand-installed (FTB Library), version not checked
- `ftbquests` needs `ftbteams` [2101.1.9,): hand-installed (FTB Teams), version not checked
- `ftbteams` needs `ftblibrary` [2101.1.37,): hand-installed (FTB Library), version not checked

## Mods in the pack

| Mod id | Version | Jar |
| --- | --- | --- |
| `accessories` | 1.1.0-beta.34+1.21.1 | aether-1.21.1-1.5.8-neoforge.jar > accessories-neoforge-1.1.0-beta.34+1.21.1.jar |
| `aether` | 1.5.8 | aether-1.21.1-1.5.8-neoforge.jar |
| `alltheleaks` | 1.1.16+1.21.1-neoforge | alltheleaks-1.1.16-1.21.1-neoforge.jar |
| `apotheosis` | 8.9.0 | Apotheosis-1.21.1-8.9.0.jar |
| `apothic_attributes` | 2.11.0 | ApothicAttributes-1.21.1-2.11.0.jar |
| `apothic_enchanting` | 1.6.4 | ApothicEnchanting-1.21.1-1.6.4.jar |
| `apothic_spawners` | 1.4.0 | ApothicSpawners-1.21.1-1.4.0.jar |
| `appleskin` | 3.0.9+mc1.21 | appleskin-neoforge-mc1.21-3.0.9.jar |
| `architectury` | 13.0.12 | architectury-13.0.12-neoforge.jar |
| `balm` | 21.0.68 | balm-neoforge-1.21.1-21.0.68.jar |
| `betteradvancedtooltips` | 2101.1.0-build.5 | better-advanced-tooltips-2101.1.0-build.5.jar |
| `betterdungeons` | 1.21.1-NeoForge-5.1.4 | YungsBetterDungeons-1.21.1-NeoForge-5.1.4.jar |
| `cataclysm` | 3.33 | L_Ender's Cataclysm 1.21.1-3.33.jar |
| `chunky` | 1.4.23 | Chunky-NeoForge-1.4.23.jar |
| `cumulus_menus` | 2.0.5 | aether-1.21.1-1.5.8-neoforge.jar > cumulus_menus-1.21.1-2.0.5-neoforge.jar |
| `curios` | 9.6.1+1.21.1 | curios-neoforge-9.6.1+1.21.1.jar |
| `deeperdarker` | 1.4.1 | deeperdarker-neoforge-1.21.1-1.4.1.jar |
| `dungeons_arise` | 2.1.68 | DungeonsArise-1.21.1-2.1.68-release.jar |
| `easy_npc` | 7.22.2 | easy_npc-neoforge-1.21.1-7.22.2.jar |
| `easy_npc_bundle` | 7.22.2 | easy_npc_bundle-neoforge-1.21.1-7.22.2.jar |
| `easy_npc_config_ui` | 7.22.2 | easy_npc_config_ui-neoforge-1.21.1-7.22.2.jar |
| `efiscompat` | 2.6.0-neoforge-1.21.1-port | efiscompat-2.6.0-neoforge-1.21.1-port.jar |
| `entityculling` | 1.12.2 | entityculling-neoforge-1.12.2-mc1.21.1.jar |
| `epicfight` | 21.17.2 | epic-fight-21.17.2-mc1.21.1-neoforge.jar |
| `fabric_api` | 0.116.15+2.3.6+1.21.1 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar |
| `fabric_api_base` | 0.4.42+d1308ded19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-api-base-0.4.42+d1308ded19.jar |
| `fabric_api_lookup_api_v1` | 1.6.72+6244b11119 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-api-lookup-api-v1-1.6.72+6244b11119.jar |
| `fabric_biome_api_v1` | 13.0.31+1e62d33c19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-biome-api-v1-13.0.31+1e62d33c19.jar |
| `fabric_block_api_v1` | 1.1.0+b0c22bb819 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-block-api-v1-1.1.0+b0c22bb819.jar |
| `fabric_block_view_api_v2` | 1.0.11+e9036fd419 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-block-view-api-v2-1.0.11+e9036fd419.jar |
| `fabric_blockrenderlayer_v1` | 1.1.52+c290471319 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-blockrenderlayer-v1-1.1.52+c290471319.jar |
| `fabric_client_tags_api_v1` | 1.2.0+5adff2d719 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-client-tags-api-v1-1.2.0+5adff2d719.jar |
| `fabric_command_api_v2` | 2.2.28+36d727be19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-command-api-v2-2.2.28+36d727be19.jar |
| `fabric_content_registries_v0` | 8.0.19+5e0d320019 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-content-registries-v0-8.0.19+5e0d320019.jar |
| `fabric_convention_tags_v1` | 2.1.7+7f945d5b19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-convention-tags-v1-2.1.7+7f945d5b19.jar |
| `fabric_convention_tags_v2` | 2.12.0+75d3639619 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-convention-tags-v2-2.12.0+75d3639619.jar |
| `fabric_data_attachment_api_v1` | 1.4.7+26d408aa19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-data-attachment-api-v1-1.4.7+26d408aa19.jar |
| `fabric_data_generation_api_v1` | 20.3.0+3e2bcb4b19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-data-generation-api-v1-20.3.0+3e2bcb4b19.jar |
| `fabric_entity_events_v1` | 1.8.0+e46a02ca19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-entity-events-v1-1.8.0+e46a02ca19.jar |
| `fabric_events_interaction_v0` | 0.7.14+057f5afd19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-events-interaction-v0-0.7.14+057f5afd19.jar |
| `fabric_game_rule_api_v1` | 1.0.53+36d727be19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-game-rule-api-v1-1.0.53+36d727be19.jar |
| `fabric_gametest_api_v1` | 2.0.5+29f188ce19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-gametest-api-v1-2.0.5+29f188ce19.jar |
| `fabric_item_api_v1` | 11.3.0+b24c12f719 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-item-api-v1-11.3.0+b24c12f719.jar |
| `fabric_item_group_api_v1` | 4.1.7+e324903319 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-item-group-api-v1-4.1.7+e324903319.jar |
| `fabric_key_binding_api_v1` | 1.0.47+62cc7ce119 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-key-binding-api-v1-1.0.47+62cc7ce119.jar |
| `fabric_lifecycle_events_v1` | 2.6.0+e40d8add19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-lifecycle-events-v1-2.6.0+e40d8add19.jar |
| `fabric_loot_api_v2` | 3.0.15+a3ee712d19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-loot-api-v2-3.0.15+a3ee712d19.jar |
| `fabric_loot_api_v3` | 1.0.3+333dfad919 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-loot-api-v3-1.0.3+333dfad919.jar |
| `fabric_message_api_v1` | 6.0.14+6a754fce19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-message-api-v1-6.0.14+6a754fce19.jar |
| `fabric_model_loading_api_v1` | 2.1.0+6e8f52c719 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-model-loading-api-v1-2.1.0+6e8f52c719.jar |
| `fabric_networking_api_v1` | 4.3.1+204211bf19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-networking-api-v1-4.3.1+204211bf19.jar |
| `fabric_object_builder_api_v1` | 15.2.1+cc242efd19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-object-builder-api-v1-15.2.1+cc242efd19.jar |
| `fabric_particles_v1` | 4.0.2+824f924c19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-particles-v1-4.0.2+824f924c19.jar |
| `fabric_recipe_api_v1` | 5.0.16+59440bcc19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-recipe-api-v1-5.0.16+59440bcc19.jar |
| `fabric_registry_sync_v0` | 5.3.2+f9aace1619 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-registry-sync-v0-5.3.2+f9aace1619.jar |
| `fabric_renderer_api_v1` | 3.4.1+9125b6dc19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-renderer-api-v1-3.4.1+9125b6dc19.jar |
| `fabric_renderer_indigo` | 1.7.1+9125b6dc19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-renderer-indigo-1.7.1+9125b6dc19.jar |
| `fabric_renderer_registries_v1` | 3.2.69+df3654b319 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-renderer-registries-v1-3.2.69+df3654b319.jar |
| `fabric_rendering_data_attachment_v1` | 0.3.49+73761d2e19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-rendering-data-attachment-v1-0.3.49+73761d2e19.jar |
| `fabric_rendering_fluids_v1` | 3.1.6+ddc51b4719 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-rendering-fluids-v1-3.1.6+ddc51b4719.jar |
| `fabric_rendering_v1` | 5.1.0+1a09bd5a19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-rendering-v1-5.1.0+1a09bd5a19.jar |
| `fabric_resource_conditions_api_v1` | 4.3.0+5bdd099819 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-resource-conditions-api-v1-4.3.0+5bdd099819.jar |
| `fabric_resource_loader_v0` | 1.3.1+4ea8954419 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-resource-loader-v0-1.3.1+4ea8954419.jar |
| `fabric_screen_api_v1` | 2.0.26+9991ca2f19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-screen-api-v1-2.0.26+9991ca2f19.jar |
| `fabric_screen_handler_api_v1` | 1.3.91+8dbc56dd19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-screen-handler-api-v1-1.3.91+8dbc56dd19.jar |
| `fabric_sound_api_v1` | 1.0.23+10b84f8419 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-sound-api-v1-1.0.23+10b84f8419.jar |
| `fabric_tag_api_v1` | 1.3.0+3e2bcb4b19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-tag-api-v1-1.3.0+3e2bcb4b19.jar |
| `fabric_transfer_api_v1` | 5.4.4+6244b11119 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-transfer-api-v1-5.4.4+6244b11119.jar |
| `fabric_transitive_access_wideners_v1` | 6.2.0+6c854b6f19 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar > fabric-transitive-access-wideners-v1-6.2.0+6c854b6f19.jar |
| `ferritecore` | 7.0.3 | ferritecore-7.0.3-neoforge.jar |
| `forgified_fabric_api` | 0.116.15+2.3.6+1.21.1 | forgified-fabric-api-0.116.15+2.3.6+1.21.1.jar |
| `ftbchunks` | 2101.1.24 | ftb-chunks-neoforge-2101.1.24.jar |
| `ftblibrary` | 2101.1.40 | ftb-library-neoforge-2101.1.40.jar |
| `ftbquests` | 2101.1.39 | ftb-quests-neoforge-2101.1.39.jar |
| `ftbteams` | 2101.1.12 | ftb-teams-neoforge-2101.1.12.jar |
| `geckolib` | 4.9.6 | geckolib-neoforge-1.21.1-4.9.6.jar |
| `immediatelyfast` | 1.6.15+1.21.1 | ImmediatelyFast-NeoForge-1.6.15+1.21.1.jar |
| `irons_apothic` | 2.2.8 | irons_apothic-2.2.8.jar |
| `irons_lib` | 1.21.1-2.4.0 | irons_lib-1.21.1-2.4.0.jar |
| `irons_spellbooks` | 1.21.1-3.16.4 | irons_spellbooks-1.21.1-3.16.4.jar |
| `jade` | 15.10.6+neoforge | Jade-1.21.1-NeoForge-15.10.6.jar |
| `jei` | 19.76.1.484 | jei-1.21.1-neoforge-19.76.1.484.jar |
| `kubejs` | 2101.7.2-build.381 | kubejs-neoforge-2101.7.2-build.381.jar |
| `kuma_api` | 21.0.8 | balm-neoforge-1.21.1-21.0.68.jar > kuma-api-neoforge-21.0.8+1.21.jar |
| `lionfishapi` | 3.1 | lionfishapi-3.1.jar |
| `lithium` | 0.15.4+mc1.21.1 | lithium-neoforge-0.15.4+mc1.21.1.jar |
| `mezz_config` | 0.7.1 | mezz_config-1.21.1-neoforge-0.7.1-standalone.jar > mezz_config-1.21.1-neoforge-0.7.1.jar |
| `modernfix` | 5.22.0+mc1.21.1 | modernfix-neoforge-5.22.0+mc1.21.1.jar |
| `mowziesmobs` | 1.8.2 | mowziesmobs-1.21.1-1.8.2.jar |
| `nitrogen_internals` | 1.1.23 | aether-1.21.1-1.5.8-neoforge.jar > nitrogen_internals-1.21.1-1.1.23-neoforge.jar |
| `owo` | 0.12.15.6-beta.1+1.21 | owo-lib-neoforge-0.12.15.6-beta.1+1.21.jar |
| `patchouli` | 1.21.1-93-NEOFORGE | Patchouli-1.21.1-93-NEOFORGE.jar |
| `placebo` | 9.9.4 | Placebo-1.21.1-9.9.4.jar |
| `playeranimator` | 2.0.4+1.21.1 | player-animation-lib-forge-2.0.4+1.21.1.jar |
| `puffish_skills` | 0.19.2 | puffish_skills-0.19.2-1.21-neoforge.jar |
| `rhino` | 2101.2.7-build.85 | rhino-2101.2.7-build.85.jar |
| `sodium` | 0.8.12+mc1.21.1 | sodium-neoforge-0.8.12+mc1.21.1.jar |
| `spark` | 1.10.124 | spark-1.10.124-neoforge.jar |
| `transition` | 1.0.28 | entityculling-neoforge-1.12.2-mc1.21.1.jar > TRansition-1.0.28-1.21.1-neoforge-SNAPSHOT.jar |
| `trender` | 1.0.17 | entityculling-neoforge-1.12.2-mc1.21.1.jar > TRender-1.0.17-1.21.1-neoforge-SNAPSHOT.jar |
| `twilightforest` | 4.8.3345 | twilightforest-1.21.1-4.8.3345-universal.jar |
| `waystones` | 21.1.48 | waystones-neoforge-1.21.1-21.1.48.jar |
| `yungsapi` | 1.21.1-NeoForge-5.1.9 | YungsApi-1.21.1-NeoForge-5.1.9.jar |
