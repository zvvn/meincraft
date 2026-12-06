# Skill tree Jewel Socket node: adds one jewel slot to the Curios inventory and says where it is.
curios add jewel @s 1
tellraw @s [{"text":"Jewel socket opened. ","color":"gold"},{"text":"Right-click a jewel to socket it, or press G to open your jewel slots.","color":"gray"}]
