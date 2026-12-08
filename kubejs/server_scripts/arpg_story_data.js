// The Ninth Bell: NPC dialogue and lore books (chapters 1 to 3).
// Story outline: docs/STORY.md. Dialogue is picked by story stage (arpgStoryStage in arpg_story.js):
//   arrive  no class yet
//   ch1     class chosen, chapter 1 not finished
//   ch2     chapter 1 finished (Delve), no Sealkeeper broken yet
//   ch3     a Sealkeeper broken (early gate): the Twilight Forest is open
//   ch3_end the Hydra is dead (its tomb seen), the Ur-Ghast not yet
//   later   the Ur-Ghast is dead (mid gate). Chapter 4 dialogue comes with chapter 4.
// A node can have an action (arpg_story.js, arpgTalkAction), a need (a check it requires, see arpgStoryCheck)
// and opts that only show when a check passes: [label, node, check].
// Each node: text (lines of speech; a line starting with '*' is narration), opts ([label, node] buttons).
// Every NPC needs a 'hello' node per stage, written as '<stage>' (or a plain node name for follow-ups).

const ARPG_NPCS = {
  harrow: {
    name: 'Harrow', title: 'the Bellwright', color: 'gold',
    hand: 'minecraft:lantern',
    nodes: {
      arrive: {
        text: ['Easy. Breathe through it. The first breath after the Storm always tastes like pennies.',
               'You came walking out of the grey at the edge of the fields, same as the other eight this year. I rang, and you walked. That is the whole trick.',
               'Don\'t try to remember who you were. What you keep is a way of fighting. Sabeline, at the Wake Yard, will tell you which one.'],
        opts: [['Who are you?', 'who'], ['What is the Storm?', 'storm'], ['What happens if I die?', 'death'], ['Where do I go?', 'where']]
      },
      who: {
        text: ['Harrow. I keep the bell. Forty years now; it was my father\'s rope before that.',
               'Lanternfall has a council somewhere. People come to me when someone is dead and they would like them back.'],
        opts: [['What is the Storm?', 'storm'], ['Where do I go?', 'where']]
      },
      storm: {
        text: ['Weather that doesn\'t move on. It circles the rim of the world, and everything it passes goes grey and quiet. The Wastes, people call what is left.',
               'Lanternfall is the last town with walls worth the name. So we trade, and we ring, and we wait.',
               '*He glances up at the tower.', 'Some mornings you can see it from up there. Don\'t look too long.'],
        opts: [['What happens if I die?', 'death'], ['Where do I go?', 'where']]
      },
      death: {
        text: ['Then I ring, and you walk back in through the fields, a little lighter.',
               'You lose some of what you\'ve learned each time. Not much. Enough to notice. Try not to make a habit of it.'],
        opts: [['Where do I go?', 'where']]
      },
      where: {
        text: ['North road, past the chapel, to the Wake Yard. Sabeline trains the Stormborn.',
               'Don\'t let her bark put you off. She has died more times than anyone alive.']
      },
      ch1: {
        text: ['Sabeline says you hold a weapon like you\'ve done it before. Good. You\'ll need it before the week is out.',
               'There\'s a woman you should know about. Ilse Marrow. Stormborn, like you, and the best of them.',
               'A year ago she took a crew of eight past the old seals, looking for where the Storm comes from. The bell rang for her three times that first month. Then it stopped.'],
        opts: [['What are the seals?', 'seals'], ['Why did the bell stop?', 'stopped'], ['What should I do?', 'task']]
      },
      seals: {
        text: ['The world used to be one place. Somewhere back there it was cut into rooms: a forest stuck at dusk, a city under the deep dark that never speaks, islands above the clouds.',
               'Every door has something sitting in front of it. We call them Sealkeepers. Brother Fen will give you the long version, with footnotes.'],
        opts: [['Why did the bell stop?', 'stopped'], ['What should I do?', 'task']]
      },
      stopped: {
        text: ['*Harrow looks at the bell, not at you.',
               'Either she stopped dying, or she stopped wanting to come back. I\'d rather not guess which.'],
        opts: [['What should I do?', 'task']]
      },
      task: {
        text: ['Learn the ground. Kill what crawls out of the dark at night. Get Talsin to put iron on you. Then go under.',
               'Marrow\'s crew left supply caches in the old dungeons. Odile pays for anything you bring back. I\'d like to know what Ilse was carrying.']
      },
      ch2: {
        text: ['So that\'s Marrow\'s map. Seven seals, seven marks. Three of them are circled twice, out in the wild country: an iron knight under the hills, a beast in the snow, and the sun temple in the savanna.',
               'Odile wants one of them broken. Fen wants none of them touched. I want you to come back.',
               'Do what you think is right. You will anyway.'],
        opts: [['What do you want?', 'want'], ['Is Fen right?', 'fen']]
      },
      want: { text: ['I want the bell to keep ringing for people who need it. That\'s all a bellwright is for.'] },
      fen: { text: ['Fen is usually right, and nobody likes him for it.'] },
      ch3: {
        text: ['You broke a seal. I heard the forest open from up there. It sounds like a door in an empty house.',
               'The Storm moved closer that night. Two fields\' width. Nobody else will say it to you, so I will: that is not your fault.',
               '*A pause.', 'Not yet.'],
        opts: [['Marrow\'s crew?', 'h_crew']]
      },
      h_crew: {
        text: ['The forest keeps what it takes. Bring back what you can of Ilse\'s people.',
               'Names, if nothing else. The Choir will want names.']
      },
      ch3_end: {
        text: ['Fen tells me you found a tomb in the swamp.',
               '*He keeps his eyes on the bell rope.',
               'Old marks repeat. Bells were common, once. Go to the tower.',
               '*Above you, the great bell rings once. Nobody is touching it.'],
        opts: [['The bell just rang.', 'h_rang']]
      },
      h_rang: { text: ['It does that near the end of a year. Wind in the tower.', '*There is no wind.'] },
      later: {
        text: ['The tower went quiet. I heard it from here, like a held breath let go.',
               'Ilse went down, you say. Into the dark under the world.',
               'Then the Otherside is next. Go quietly. Where she is going, noise is the enemy.']
      }
    }
  },

  sabeline: {
    name: 'Sabeline', title: 'the Trialmaster', color: 'red',
    hand: 'minecraft:iron_sword', offhand: 'minecraft:shield',
    nodes: {
      arrive: {
        text: ['Another one. You\'re shaking. That stops.',
               'The Storm keeps your name and gives back your hands. Whatever you were, your body still knows one way to fight. Press K and find out which.',
               'Pick fast. The dead don\'t get second drafts.'],
        opts: [['What are my choices?', 'classes'], ['Who are you?', 'who']]
      },
      classes: {
        text: ['Warrior: you get hit, and you keep standing. Paladin: you hit, and the light hits with you.',
               'Rogue: you hit first and never twice in the same place. Ranger: you hit from where they can\'t.',
               'Sorcerer: fire, then ice, then lightning, until it stops moving. Necromancer: other things do the hitting. Don\'t ask how.']
      },
      who: {
        text: ['Sabeline. I had a surname once. I died a lot. You can do the arithmetic.',
               'I trained Ilse Marrow. Ask Harrow about her, not me.']
      },
      ch1: {
        text: ['You\'ve got the shape of it now. Good.',
               'The Storm sends things at our walls most nights. Tonight you\'re on the wall. South gate, stand in the arch, and don\'t be clever.'],
        opts: [['I\'m ready.', 'surge'], ['Tell me about the trials.', 'trials']]
      },
      surge: {
        text: ['Go on, then. South gate. When they come, they come from the fields.'],
        action: 'surge_ready'
      },
      trials: {
        text: ['Later. Level thirty and a broken seal, then I put you in the ring with things that remember being people.']
      },
      ch2: {
        text: ['Ilse used to stand right where you\'re standing and ask the same questions, in a worse accent.',
               'She broke her first seal inside a week. You have no reason to be faster. Do it anyway.']
      },
      ch3: {
        text: ['Trials, then. When you have the levels and the seals behind you, a Trial Key will find its way to you.',
               'Come back alive. Or don\'t. I\'ll still be here.'],
        opts: [['Their call signs?', 's_signs']]
      },
      s_signs: {
        text: ['Ash, the loud one. Brannagh, two axes, never blocks. Quell, bow, patient as winter. Tobiah, a shield wall of one. Maren, fire. Sefa, fast and mean.',
               'Corin was the cook. Wren was the scout. If either of them is alive, bring them home.']
      },
      ch3_end: {
        text: ['The tower, then. If you meet my students up there, don\'t hesitate. They won\'t.']
      },
      later: {
        text: ['You came back down. Good. Ilse is ahead of you now, not behind. That is a different kind of hunt.'],
        opts: [['About my trial', 's_trial']]
      },
      s_trial: {
        text: ['You got my letter? Good. Then you know I don\'t need you here for it. Do the work out there, where it counts.',
               'When the key comes, use it under our own sky. It takes you up, and it brings you back to where you stood.']
      }
    }
  },

  odile: {
    name: 'Odile Venn', title: 'of the Ledger', color: 'yellow',
    hand: 'minecraft:gold_ingot',
    nodes: {
      arrive: {
        text: ['A fresh one! Welcome to Lanternfall, the only town where the dead pay rent.',
               'Everything that moves out there carries coin, if you look hard enough. You kill it, the coin is yours, and the Ledger takes a modest tithe when you spend it. A beautiful system. Ask anyone who survives it.'],
        opts: [['Bounties?', 'bounty'], ['What do you want with the seals?', 'seals']]
      },
      ch1: { same: 'arrive' },
      bounty: {
        text: ['The board outside. Ugly jobs, honest pay: elites, bosses, the occasional thing that ate a goat.']
      },
      seals: {
        text: ['Behind every seal is a realm nobody has looted in a thousand years. I\'m a merchant. Finish the sentence yourself.']
      },
      ch2: {
        text: ['Marrow\'s map, Harrow tells me. Lovely. Here is my offer.',
               'Break one Sealkeeper. Any one. The Ledger pays you in gold and in good opinion, and the second lasts longer.',
               'Fen will tell you the world ends. Fen told us the world was ending when we put a second floor on the market.'],
        opts: [['And if Fen is right?', 'fenright']]
      },
      fenright: {
        text: ['Then the world ends a little richer.',
               'Do you know what the Storm takes first? Towns that can\'t pay for walls.']
      },
      ch3: {
        text: ['You broke it! And here you are: still standing, still solvent.',
               'Twilight timber alone will pay for the east wall. Bring me more of everything.'],
        opts: [['A bounty?', 'o_library']]
      },
      o_library: {
        text: ['The Lich keeps a library. Paper doesn\'t rot in there, and paper is worth more than gold if it says the right things.',
               'Bring me anything written. Fen reads it first; I own it after. We have an arrangement.']
      },
      ch3_end: {
        text: ['A throne room at the top of the Dark Tower. Thrones mean treasuries.',
               'And the Ghast weeps, they say. Tears that burn. I already have a buyer.']
      },
      later: {
        text: ['The court is broken, then. Do you know what a broken court is? An empty market.',
               'I will have caravans in that forest by spring.']
      }
    }
  },

  fen: {
    name: 'Brother Fen', title: 'of the Choir', color: 'aqua',
    hand: 'minecraft:book',
    nodes: {
      arrive: {
        text: ['Don\'t touch that. Or that.',
               '*He sniffs.', 'Stormborn. You smell of rain that hasn\'t fallen yet.',
               'I keep the spellbooks and the Inscription Table. If your hands want to make fire, I can teach them where to put it.'],
        opts: [['What is the Choir?', 'choir']]
      },
      choir: {
        text: ['We keep the bell\'s songbook, and the old records. Someone has to read what the dead wrote before they were the dead.']
      },
      ch1: {
        text: ['If you cast, keep your spellbook in its own slot, not in your hand. A book in your hand is a paperweight.',
               'And if you find writing down in the dungeons, bring it to me before you bring it to Odile. She will sell it. I will read it.']
      },
      ch2: {
        text: ['The Sealkeepers are not monsters. Write that down.',
               'Monsters eat. Sealkeepers stand in one place for a thousand years doing one job. The iron knight under the hills, the frost beast, the sun priest: they were built, or bound, to hold a door shut.',
               'Nobody builds a lock for an empty room.'],
        opts: [['What\'s behind the door?', 'behind'], ['So I shouldn\'t break them?', 'dont']]
      },
      behind: {
        text: ['The Twilight Forest. A court frozen in its last evening. I have read the descriptions. I would rather not see it.']
      },
      dont: {
        text: ['I would rather you didn\'t. But Harrow rang for you, and Odile pays you, and I only lecture.',
               'If you must, copy down whatever is written on the seal and bring it here.']
      },
      ch3: {
        text: ['You broke it. Did the Storm move?',
               'Harrow will tell you no. Ask him what he saw from the tower the next morning.'],
        opts: [['Marrow\'s crew', 'f_names'], ['I have the roster.', 'f_roster', 'has_roster']]
      },
      f_names: {
        text: ['Ilse took eight people past the seal. If they died in there, the Choir should sing their names.',
               'If you find a roster, a list, anything with names, bring it to me.'],
        opts: [['I have the roster.', 'f_roster', 'has_roster']]
      },
      f_roster: {
        text: ['*Fen reads the roster twice, his lips moving.',
               'Six crossed out, and "not dead, not them" beside them. I don\'t like that at all.',
               'We will sing them anyway. Go with the Choir\'s blessing.'],
        need: 'has_roster', action: 'names'
      },
      ch3_end: {
        text: ['You saw the tomb. Describe the mark.',
               '*You do. He goes very still.',
               'A bell inside a circle. That is on the oldest page of our hymnbook, older than Lanternfall.',
               'Do me a kindness. Don\'t mention it to Harrow. Not yet. I want to be wrong first.'],
        opts: [['Why not tell Harrow?', 'f_why'], ['I have the roster.', 'f_roster', 'has_roster'], ['I brought the crew\'s tags.', 'f_tags', 'has_tags']]
      },
      f_why: { text: ['Because if I\'m right, he already knows.'] },
      f_tags: {
        text: ['*Fen takes the six tags and reads each name aloud, slowly.',
               'Ash. Brannagh. Quell. Tobiah. Maren. Sefa.',
               'They\'re home. Talsin asked for the metal. Let her make something of them.'],
        need: 'has_tags', action: 'crew_home'
      },
      later: {
        text: ['The tower is quiet, and you look like someone who heard something they can\'t put down.',
               'Write it down. The Choir keeps what people can\'t carry.'],
        opts: [['I brought the crew\'s tags.', 'f_tags', 'has_tags']]
      }
    }
  },

  tamsin: {
    name: 'Talsin Kell', title: 'the Smith', color: 'green',
    hand: 'minecraft:iron_axe',
    nodes: {
      arrive: {
        text: ['Mind the anvil, it bites. Talsin. I make the things that keep you un-dead for longer.',
               'An iron pickaxe and a shield: you\'ll want both before you go underground. If you can\'t make them yet, I\'ll pretend not to watch you try.'],
        opts: [['Gems?', 'gems']]
      },
      ch1: { same: 'arrive' },
      gems: {
        text: ['Later, when you find something that glitters and hums. A gem, a socketed item and a smithing table. Sigils add sockets.',
               'I\'ll trade gossip for gem dust any day.']
      },
      ch2: {
        text: ['Sealkeeper iron, if you get any. I have never worked it. I\'d sell my good hammer to try.',
               'Don\'t tell Odile I said "sell".']
      },
      ch3: {
        text: ['Realm metal! Bring me something from past the seals and I\'ll make you a thing nobody has worn in a thousand years.',
               'Probably for a good reason. We\'ll find out.'],
        opts: [['What do you need?', 't_scales']]
      },
      t_scales: {
        text: ['Naga scale, Hydra blood, anything that doesn\'t burn right. Bring it.',
               'And if you find Corin... he was my apprentice before Ilse took him on as a cook. Tell me.']
      },
      ch3_end: {
        text: ['Corin, then. He mixed his own map ink from soot and fish oil, the idiot.',
               '*She is quiet for a while.',
               'When Fen is done with the crew\'s tags, I want the metal. I\'ll make something worth wearing out of them.']
      },
      later: {
        text: ['Dark Tower stone. Heavy, cold, wants to be a wall. I\'ll find it a better job.']
      }
    }
  },

  // Wren stands at Marrow's burned camp in the Twilight Forest (arpg_camp.js), not in Lanternfall.
  wren: {
    name: 'Wren', title: 'of Marrow\'s crew', color: 'darkAqua',
    hand: 'minecraft:crossbow',
    nodes: {
      arrive: { same: 'ch3' },
      ch1: { same: 'ch3' },
      ch2: { same: 'ch3' },
      ch3: {
        text: ['*A thin figure lowers a crossbow.',
               'You\'re Stormborn. You have the look. Grey at the edges.',
               'Wren. Scout. Ilse Marrow\'s crew, or what\'s left of it, which is me.'],
        opts: [['What happened here?', 'w_what'], ['Where is Ilse?', 'w_ilse'], ['Who was in the crew?', 'w_roster']]
      },
      w_what: {
        text: ['We died. That\'s not the bad part; we\'re Stormborn, we always die. The bad part is that in here, the bell doesn\'t reach.',
               'Six of us came back anyway. Not through the bell. Through the grey. They walked out of the mist with our faces and the Storm\'s voice.',
               'Ilse burned the camp so they couldn\'t use our things. Then she went on.'],
        opts: [['Where is Ilse?', 'w_ilse'], ['Who was in the crew?', 'w_roster']]
      },
      w_ilse: {
        text: ['Up the Dark Tower, then down. Past the Ghast. She said the answer is under the world, in the city that doesn\'t speak.',
               'She told me to wait for the next one the bell sent. I suppose that\'s you.']
      },
      w_roster: {
        text: ['*Wren pulls a charred sheet off the post and hands it to you.',
               'Take it to the Choir. Fen will want the names. I can\'t carry them anymore.'],
        action: 'roster'
      },
      ch3_end: {
        text: ['You\'ve been to the swamp. You have the look of someone who read a wall.',
               'Keep going. The tower is where they\'re strongest. Where she left them.'],
        opts: [['Where is Ilse?', 'w_ilse'], ['Who was in the crew?', 'w_roster']]
      },
      later: {
        text: ['She got past the Ghast, then. And so did you.',
               'I\'ll stay. Someone should keep the camp, for when the others come back right.']
      }
    }
  },

  guard: {
    name: 'Gate Guard', title: '', color: 'gray',
    hand: 'minecraft:iron_sword',
    armor: ['minecraft:iron_boots', 'minecraft:iron_leggings', 'minecraft:iron_chestplate', 'minecraft:iron_helmet'],
    random: [
      'Quiet night. They\'re never quiet.',
      'Storm\'s closer than last year. Don\'t tell Odile I said so.',
      'Going out? Use the gate, not the wall. The captain hates that.',
      'Eight Stormborn this year before you. Three still around. Good odds, for here.',
      'If the bell rings twice, that\'s someone coming back. Three times, that\'s trouble.',
      'There were lights in the forest portal last night. Grey ones. I didn\'t go and look.',
      'Somebody walked out of that portal at dawn, stood there a while, and walked back in. Had a crossbow.',
      'Fen says not to stare into the portal after dark. Fen says a lot of things. I stopped staring anyway.'
    ]
  }
}

// Lore books: /arpg lore <player> <id>. Pages are plain text; keep each under about 230 characters.
const ARPG_LORE = {
  marrow_map: {
    title: 'Marrow\'s Map', author: 'Ilse Marrow',
    pages: [
      'Crew of nine. Supplies for forty days. Harrow says the bell will hold us. Harrow says a lot of things.\n\nSeven seals. Seven keepers. We start with the iron one.',
      'I. Iron knight, under the hills. Stone hall, deep.\nII. White beast, the snow country.\nIII. The sun temple, in the dry grass.\n\nAny one opens the dusk.',
      'IV. Dusk court. A tower that cries.\nV. The silent city, under the deep dark.\nVI. Above the clouds.\nVII. ...\n\nThe last mark is smudged, as if she wrote it and then rubbed it out.',
      'Fen says the keepers were built to hold the doors. Fen is right. What he hasn\'t asked is who they were built to keep OUT.\n\nCache: 2 more, east and under. -I.M.'
    ]
  },
  sealkeeper: {
    title: 'Copied from a Seal', author: 'the Ninth',
    pages: [
      'Words cut into the stone where the Sealkeeper stood, copied out for Brother Fen:',
      '"WE SET THIS ONE HERE TO HOLD THE DUSK. IF IT HAS FALLEN, THE DUSK IS OPEN, AND THE GREY WILL KNOW THE WAY.\n\nDO NOT RING."',
      'Fen\'s note in the margin, in a shakier hand:\n\n"Do not ring WHAT?"'
    ]
  },
  roster: {
    title: 'The Roster', author: 'Ilse Marrow',
    pages: [
      'Crew of the Marrow expedition, as signed at Lanternfall:\n\nIlse Marrow, captain\nWren, scout\nCorin, cook\nAsh\nBrannagh\nQuell\nTobiah\nMaren\nSefa',
      'Six names are crossed out in charcoal: Ash, Brannagh, Quell, Tobiah, Maren, Sefa.\n\nBeside them, in Ilse\'s hand: "Not dead. Not them."',
      'Corin\'s name has a small cross beside it, the kind you draw for the properly dead. Wren\'s is underlined twice.\n\nAt the bottom: "Wait for the Ninth."'
    ]
  },
  corin_map: {
    title: 'Corin\'s Half-Map', author: 'Corin',
    pages: [
      'Half a map, torn down the middle. The ink is brown and smells of fish oil and soot.\n\nA hedge maze, a tower with a skull drawn on it, and a swamp marked "HOT. DO NOT."',
      'On the back, in a cook\'s careful hand:\n\nDay 29. Gardener let us pass if we didn\'t touch the roses. Ash touched the roses.\n\nDay 30. Ration the salt. Nobody listens.',
      'At the bottom, smudged, as if written in a hurry:\n\n"If this gets home, tell Talsin I kept the knife sharp."'
    ]
  },
  last_library: {
    title: 'Pages from the Last Library', author: 'the Court Archivist',
    pages: [
      'Record of the Dusk Court, final entry.\n\nThe doors are cut. The keepers are set. The grey shall not find the way while no bell is rung.',
      'The Queen has gone below to ring the last bell herself, that the grey may follow her down and not out.\n\nWe remain at our posts until relieved.',
      'We remain at our posts until relieved.\nWe remain at our posts until relieved.\nWe remain at our posts until relieved.\nWe remain at our posts until rel'
    ]
  },
  ilse_twilight: {
    title: 'Ilse\'s Journal, Twilight', author: 'Ilse Marrow',
    pages: [
      'Day 31. Ash died at the gardener\'s hedge. The bell didn\'t answer. In here it can\'t. We buried him.\n\nDay 32. Ash came back.',
      'He knew my name. He knew the songs. His eyes were the colour of the Storm, and he asked me, very politely, to ring him home.',
      'By day 40 there were six of them. I burned the camp so they couldn\'t follow our things. Wren stays; someone has to wait for the next one.\n\nI go up. Then down.'
    ]
  },
  tomb_marks: {
    title: 'Marks on the Tomb', author: 'the Ninth',
    pages: [
      'A rubbing from the wall of a tomb in the fire swamp. Dozens of names, too worn to read, in an old script.',
      'Above every name, the same mark: a bell inside a circle.\n\nEvery name has been crossed out, then written again underneath in a newer hand, then crossed out again.',
      'At the bottom, freshly cut: the same mark, and no name yet.'
    ]
  }
}
