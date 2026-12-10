// The Ninth Bell: NPC dialogue and lore books (chapters 1 to 6).
// Story outline: docs/STORY.md. Dialogue is picked by story stage (arpgStoryStage in arpg_story.js):
//   arrive  no class yet
//   ch1     class chosen, chapter 1 not finished
//   ch2     chapter 1 finished (Delve), no Sealkeeper broken yet
//   ch3     a Sealkeeper broken (early gate): the Twilight Forest is open
//   ch3_end the Hydra is dead (its tomb seen), the Ur-Ghast not yet
//   later   the Ur-Ghast is dead (mid gate): chapter 4 opens, Ilse is somewhere in an Ancient City
//   ch4_ilse out of the Ancient City with Ilse (arpg:story/escape); she is in the Wake Yard
//   ch5     past the Netherite Monstrosity or the Harbinger (late gate): the Aether is open
//   ch5_truth the Valkyrie Queen is dead: you know what Stormborn are
//   ch6     the Sun Spirit is dead: Ilse has walked into the Storm; Fen rings; the siege (arpg_siege.js)
//   ch6_after you held Lanternfall through the siege (arpg:story/siege)
// Chapter 7 dialogue comes with chapter 7. An NPC with whisper: true speaks in grey (Ilse in the city).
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
      },
      ch4_ilse: {
        text: ['She\'s in the Wake Yard. Sitting in my town, sharpening a knife, staring at my bell.',
               'Ilse Marrow came back without the bell ringing for her. Forty years on that rope, and I have never once seen that.',
               '*His hands don\'t leave the rope.',
               'The Otherside, then the forge under the Nether, or the factory under the hills. Break what you have to. Odile is paying. Fen is praying. I am ringing.'],
        opts: [['She has a question for you.', 'h_question'], ['What is the Harbinger?', 'h_harbinger']]
      },
      h_question: {
        text: ['She has a great many questions. She always did.',
               'Tell her the answer is the same as it was a year ago. The bell rings because the town needs it to. That is all a bell is for.',
               '*It is the second time he has told you what a bell is for. You didn\'t ask.']
      },
      h_harbinger: {
        text: ['A machine under the hills that wakes up angry. The old world built a lot of things that wake up angry.',
               'Whatever it was built for, it has been waiting a long time to do it. Don\'t let it.']
      },
      ch5: {
        text: ['The sky. Ilse said the murals point up.',
               '*He has been on the rope all night. You can see it in his hands.',
               'Go and see. Come back and tell me what they say up there. I would rather hear it from you than from her.']
      },
      ch5_truth: {
        text: ['*Harrow is sitting on the tower steps, not holding the rope. You have never seen him not holding the rope.',
               'You\'ve been to see the Queen.'],
        opts: [['You knew.', 'h_knew'], ['Why ring at all?', 'h_why'], ['The tomb in the swamp.', 'h_tomb']]
      },
      h_knew: {
        text: ['Yes.',
               'My father told me on his last night, the way his father told him. The bell doesn\'t save anyone. It opens a door, and something comes through wearing a face, and it fights for us because it thinks it\'s us.',
               'And every ring, the Storm comes a little nearer. Two fields a year. I measure it. Forty years of measurements, in a box under these stairs.'],
        action: 'harrow_truth',
        opts: [['Why ring at all?', 'h_why'], ['The tomb in the swamp.', 'h_tomb']]
      },
      h_why: {
        text: ['Because without you, Lanternfall falls in a season. With you, it falls in a hundred years.',
               'I chose a hundred years. I chose it every morning. I would choose it again, and I don\'t ask you to forgive me for it.',
               '*His voice cracks on "forgive", and he pretends it didn\'t.']
      },
      h_tomb: {
        text: ['The names under the mark in the swamp are Stormborn from the first bell. Each one crossed out and written again, because they came back, and came back, until there was nothing left of them to come.',
               'That mark is ours. It will be over your name one day. Over mine too, if I\'m lucky enough to have earned it.']
      },
      ch6: {
        text: ['She went at dawn. I watched her go from up here, and I didn\'t ring.',
               'If I ring for her, the Storm hears it. It\'s close enough now to come straight down the sound and through the east wall.',
               '*He has both hands on the rope and is very carefully not pulling it.',
               'So I am not ringing. If someone rings for her, it won\'t be me.'],
        opts: [['Man the walls.', 'h6_walls', 'siege_retry'], ['Let me hold the breach.', 'h6_drill', 'siege_drill']]
      },
      h6_walls: {
        text: ['Then go. Bell Hill. If the bell falls, every Stormborn in this town falls with it.'],
        need: 'siege_retry', action: 'siege_start'
      },
      h6_drill: {
        text: ['The grey still pushes at the breach some nights. Go and hold it. Teach your hands what the others learned the hard way.'],
        need: 'siege_drill', action: 'siege_drill'
      },
      ch6_after: {
        text: ['*Harrow is back on the rope. Holding it, not pulling.',
               'The east wall is open to the fields and Ledger Row is ash. Two dead. Two. It should have been all of us.',
               'Fen rang. I want you to know something: I would have rung for her too, in the end. I was working up to it.'],
        opts: [['Where now?', 'h6_wastes'], ['Let me hold the breach.', 'h6_drill', 'siege_drill']]
      },
      h6_wastes: {
        text: ['The Storm came from the east and went back east. Follow it. Past the deserts and the old fortresses, past the deep water.',
               'There are people out there. Living ones. They call their camp Last Light, and they will not be pleased to see anyone from here.']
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
        text: ['You came back down. Good. Ilse is ahead of you now, not behind. That is a different kind of hunt.']
      },
      ch4_ilse: {
        text: ['*Sabeline is watching Ilse across the yard, and not the way you watch a student.',
               'She came back thinner. Harder. Still holds a knife wrong.',
               'She won\'t let me teach her anything now. So I\'ll teach you instead.'],
        opts: [['Teach me what?', 's_dark'], ['Did you know she was alive?', 's_knew']]
      },
      s_dark: {
        text: ['The Otherside. Everything there hunts by ear. Crouch and they lose you. Swing a sword and every one of them knows your name.',
               'Fight in short, ugly bursts, then go quiet again. And keep moving. Silence that stands still is just a target that hasn\'t been found.']
      },
      s_knew: {
        text: ['I hoped. Hoping is cheap; I\'ve had two hundred lives to save up for it.',
               'She calls the Harbinger "the thing they built for us". I\'d like to know how she knows that. I\'d like to know a lot of things she won\'t say near the bell.']
      },
      ch5: {
        text: ['Up, then. Wings, lances, women who fight each other for medals. You\'ll like them. They hit honestly.',
               'Their Queen won\'t see you until you\'ve beaten ten of her sisters. Good. Practice.']
      },
      ch5_truth: {
        text: ['So it\'s true.',
               '*She sits down on the base of a training dummy, which you have never once seen her do.',
               'You die two hundred times, you start to hear it. In the moment before the bell pulls you back there\'s a crowd, all talking at once, all wanting in.',
               'I told myself it was the bell. I suppose it was.'],
        opts: [['What now?', 's_now']]
      },
      s_now: {
        text: ['Now you train. Knowing what you\'re made of doesn\'t change what your hands can do.',
               'And I watch Ilse. She has the face she had the day before she left last time.']
      },
      ch6: {
        text: ['She left at dawn. Didn\'t say goodbye; she never does.',
               '*Sabeline holds out a folded square of paper without looking at it.',
               'She left this for you. I didn\'t read it. I wanted to.'],
        action: 'ilse_note'
      },
      ch6_after: {
        text: ['She came back. She didn\'t know me.',
               'Two hundred lives, and I have never once had a student forget me.',
               '*Sabeline looks at her own hands for a while.',
               'Then I train her again. From the first stance. I\'ve done it before.']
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
      },
      ch4_ilse: {
        text: ['Ilse Marrow, back in town, eating my bread and frightening my clerks.',
               'She wants the bell quiet. Let me tell you what a quiet bell is, in my book. No new Stormborn. No Stormborn, no realm goods. No realm goods, no walls.',
               'So I am paying double for anything from the Otherside. If she\'s going to be wrong, let her be wrong expensively.'],
        opts: [['What do you want from down there?', 'o_echo']]
      },
      o_echo: {
        text: ['Echo shards, sculk, anything that hums. And their silence, if you can bottle it. A wall that doesn\'t ring when the Storm hits it is worth a fortune.',
               '*She makes a note.', 'I am only half joking. Ask Talsin.']
      },
      ch5: {
        text: ['The sky! Islands of gold, floating about unguarded except for a woman with a stick.',
               'I\'ll be honest with you, since nobody else in this town is. I\'ve sent a crew up. A good one. If the Valkyries won\'t sell, the Ledger will make its offer at the end of a crossbow.',
               'Don\'t look at me like that. You know what the Storm takes first.'],
        opts: [['Call them off.', 'o_off'], ['I fought your crew.', 'o_fought', 'dock_done']]
      },
      o_off: {
        text: ['Call them off? And pay for the walls with what, exactly?',
               'If you want them gone, stop them. I\'ll even pay you for it. I\'m not sentimental about employees.']
      },
      o_fought: {
        text: ['*Odile reads a report while you talk. She doesn\'t put it down.',
               'Brask, dead. Eleven hands, dead or falling through cloud. An expensive afternoon.',
               '*She signs something and slides it across the counter.',
               'Your fee, for showing me which investment was bad. I always pay my debts, Ninth. It\'s the only thing that makes me different from the Storm.'],
        need: 'dock_done', action: 'ledger_price'
      },
      ch6: {
        text: ['The Storm has turned. It\'s coming here. I\'ve moved the ledgers to the cellar and the clerks to the walls.',
               'Don\'t look surprised. I told you what a ledger is: what worked, and what it cost. Walls work.'],
        opts: [['I fought your crew.', 'o_fought', 'dock_done']]
      },
      ch6_after: {
        text: ['Ledger Row is ash. My counting house has no roof. I am doing the accounts in the rain.',
               '*She doesn\'t look up from them.',
               'Two of my clerks died holding the east wall. I\'m paying their families triple, and it doesn\'t add up to anything.'],
        opts: [['Will it be rebuilt?', 'o6_rebuild']]
      },
      o6_rebuild: {
        text: ['Talsin says the walls will take until the end of all things. I told her that was a terrible estimate.',
               'She said she was being optimistic.']
      },
      ch5_truth: {
        text: ['Harrow told you, then. Or the Valkyrie did. You have the look.',
               'Do you want to know what the Ledger knew? Nothing. We knew the bell worked and the walls held. That is all a ledger is: what worked, and what it cost.',
               'Now we know what it cost. I\'m not sure we can pay it. I\'m not sure we can stop.'],
        opts: [['I fought your crew.', 'o_fought', 'dock_done']]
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
      },
      ch4_ilse: {
        text: ['She\'s back.',
               '*He keeps his back to the window that faces the Wake Yard.',
               'Don\'t ask me to go and see her. I have records to keep.'],
        opts: [['You know her.', 'f_know'], ['I copied the murals.', 'f_murals', 'has_murals'], ['I brought the crew\'s tags.', 'f_tags', 'has_tags']]
      },
      f_know: {
        text: ['Everyone in Lanternfall knows Ilse Marrow.',
               '*He sets his pen down, very carefully, as if it might go off.',
               'Ask me again when the Storm is closer. I\'ll have a better lie ready by then.']
      },
      f_murals: {
        text: ['*Fen reads your copy of the murals twice, and then a third time with his finger under each line.',
               'A bell the size of a hill, ringing in every panel while the grey comes in.',
               'The first page of our hymnbook has a line we sing every night and never explain: "Ring once for the lost, and the lost will know the way."',
               'I always thought it meant the lost would find their way home. I never asked whose home.']
      },
      ch5: {
        text: ['Above the clouds. The oldest hymns mention "the ones who went up". I always thought that meant heaven.',
               'Bring back anything written. And see whether Ilse goes with you. Tell me if she does. Don\'t tell her I asked.']
      },
      ch5_truth: {
        text: ['*The hymnbook is open on Fen\'s desk at the first page. He hasn\'t turned it.',
               '"Ring once for the lost, and the lost will know the way." We have been singing instructions.'],
        opts: [['Will you tell the Choir?', 'f_choir'], ['You care about Ilse.', 'f_ilse']]
      },
      f_choir: {
        text: ['The Choir knows. The elders have always known. They call it "the burden". I asked once what the burden was, and they gave me a bigger desk.',
               'I\'m going to read the whole book again, every hymn. If there is a way to unring a bell, someone before us wrote it down.']
      },
      f_ilse: {
        text: ['*He closes the book.', 'Ask me after. Please.']
      },
      ch6: {
        text: ['*Fen is in the doorway of the Choir tower, looking at the bell. His hands are shaking.',
               'She\'s gone. She walked into the grey at dawn. Sabeline watched her go.',
               'I am going to tell you something, and then I am going to do something stupid, and I need one person to know why.'],
        opts: [['Tell me.', 'f6_tell'], ['The bell already rang.', 'f6_past', 'siege_past']]
      },
      f6_tell: {
        text: ['Her name was Ilse Fennick. She was my sister. She drowned in the river when she was nineteen and I was twelve.',
               'Six years later the bell rang and she walked out of the fields, and she didn\'t know me. She didn\'t know anyone. Harrow gave her a new name, the way he does. Marrow: all bone and stubbornness.',
               'I took vows so I could stand near the bell, near her, and never be a stranger she had to be polite to. That\'s all the Choir ever was, for me.'],
        opts: [['What are you going to do?', 'f6_ring'], ['The bell already rang.', 'f6_past', 'siege_past']]
      },
      f6_ring: {
        text: ['Ring it. Once. For the lost.',
               'I know what it does. I know what follows it. I\'ve read every hymn in the book twice now, and there is no way to unring a bell.',
               'But the bell brings Stormborn home. She is Stormborn. I am not losing her to the grey twice.'],
        opts: [['Don\'t.', 'f6_dont'], ['Then ring.', 'f6_go', 'siege_ready']]
      },
      f6_dont: {
        text: ['*He looks at you for a long moment.',
               'You\'d do it too. For anyone on that roster. I\'ve watched you.'],
        opts: [['Then ring.', 'f6_go', 'siege_ready']]
      },
      f6_go: {
        text: ['*Fen climbs the tower steps past Harrow, who doesn\'t stop him. The rope creaks.',
               '*The great bell of Lanternfall rings once, and the whole town goes quiet to listen to it.',
               '*On the eastern horizon, the grey stops moving. Then it turns.'],
        need: 'siege_ready', action: 'fen_rings'
      },
      f6_past: {
        text: ['It did. I rang it.',
               '*He doesn\'t say anything else for a while.',
               'If you want to know why, ask me properly. I owe someone the whole of it.'],
        action: 'fen_rang', opts: [['Tell me.', 'f6_tell']]
      },
      ch6_after: {
        text: ['*Fen sits with his back against the bell tower, his hymnbook closed on his knees.',
               'I rang. The Storm came. Two people died on the east wall, and my sister walked back out of the fields and called me "Brother" like it was my job title.',
               'I\'d do it again. That\'s the part I can\'t forgive.'],
        opts: [['Does she know?', 'f6_know']]
      },
      f6_know: {
        text: ['No. And she won\'t, from me. She has enough to carry. Let her carry the bell.']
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
        text: ['Dark Tower stone. Heavy, cold, wants to be a wall. I\'ll find it a better job.'],
        opts: [['I have Corin\'s knife.', 't_knife', 'has_knife']]
      },
      ch4_ilse: {
        text: ['Ilse brought back half the crew\'s gear and none of the crew. I\'ve been mending coats for people who won\'t be wearing them.',
               'Sculk, echo shards: bring me anything that hums down there. I want to know why it goes so quiet when you hit it.'],
        opts: [['I have Corin\'s knife.', 't_knife', 'has_knife']]
      },
      t_knife: {
        text: ['*Talsin turns the knife over in her hands for a long time. She tests the edge with her thumb.',
               'He kept it sharp. The idiot kept it sharp.',
               '*She doesn\'t look up.', 'Leave it with me. I\'ll put it into something that cuts the right things.'],
        need: 'has_knife', action: 'knife_home'
      },
      ch5: {
        text: ['Gravitite! Rock that falls up! Bring me some and I\'ll make you something that refuses to stay down.'],
        opts: [['I have Corin\'s knife.', 't_knife', 'has_knife']]
      },
      ch5_truth: {
        text: ['*Talsin is working faster than usual, and worse.',
               'Corin was one of you, then. A bit of Storm wearing a cook. He made soup.',
               '*She brings the hammer down hard enough to make the anvil ring.',
               'I don\'t care what you\'re made of. You\'re what you do. Go and do something.'],
        opts: [['I have Corin\'s knife.', 't_knife', 'has_knife']]
      },
      ch6: {
        text: ['If they\'re coming, I\'m making nails. Arrowheads. Hinges for the gates.',
               'Go and stand somewhere useful. Bell Hill, for preference.']
      },
      ch6_after: {
        text: ['The east wall\'s open to the fields. Every hand I can find is hauling stone.',
               'It\'ll take months. Longer, if you keep bringing me interesting metal instead of helping carry.'],
        opts: [['I have Corin\'s knife.', 't_knife', 'has_knife']]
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
      },
      ch4_ilse: {
        text: ['*Wren looks at you for a long moment.', 'You found her. It\'s all over your face.'],
        opts: [['She\'s alive. Herself.', 'w_alive']]
      },
      w_alive: {
        text: ['*Wren doesn\'t say anything. Then she sits down on the log bench, all at once, like someone cut her strings.',
               'Herself. Good. Good.',
               'Tell her I waited. Don\'t tell her I minded.']
      },
      ch5: { same: 'ch4_ilse' },
      ch5_truth: {
        text: ['*Wren is sharpening crossbow bolts.',
               'Grey at the edges. I said that to you, the first day. I didn\'t know I was describing all of us.',
               'Doesn\'t matter. I\'m still waiting for her.']
      },
      ch6: {
        text: ['*Wren is on her feet with her crossbow strung.',
               'I felt it, all the way in here, through the walls of the world. The Storm\'s moving.',
               'She\'s gone into it, hasn\'t she. Go. I\'ll keep the camp.']
      },
      ch6_after: {
        text: ['She came back. You don\'t have to tell me she didn\'t know you. It\'s all over your face.',
               'I\'ll go to her when she\'s ready to be told who I am. Not before.']
      }
    }
  },

  // Ilse in the Ancient City (chapter 4, arpg_otherside.js). She only ever whispers down there.
  ilse_city: {
    name: 'Ilse Marrow', title: '', color: 'gray', whisper: true,
    hand: 'minecraft:iron_sword',
    nodes: {
      arrive: { same: 'later' },
      ch1: { same: 'later' },
      ch2: { same: 'later' },
      ch3: { same: 'later' },
      ch3_end: { same: 'later' },
      later: {
        text: ['*A woman in a grey coat crouches behind the broken wall, a finger to her lips. Her eyes are almost the Storm\'s colour. Almost.',
               'Don\'t talk. Whisper, if you have to. Everything down here listens.',
               'You\'re the Ninth. Wren sent you? No. Wren waited. Wren always waits.'],
        opts: [['Ilse Marrow?', 'i_who'], ['What is this place?', 'i_city'], ['What have you found?', 'i_murals']]
      },
      i_who: {
        text: ['Captain of nothing, these days. I took eight people past the seals. I\'m bringing one of them back, and it isn\'t me.',
               '*She almost smiles.', 'Sabeline would hate that line. She\'d say I was being dramatic in a library.'],
        opts: [['What is this place?', 'i_city'], ['What have you found?', 'i_murals']]
      },
      i_city: {
        text: ['The quiet city. The people here worked out what the Storm hunts by. Not light. Not blood. Sound.',
               'So they stopped making any. Children were born and never cried. Then they stopped being born.',
               'The thing in the deep is the last of their law. It doesn\'t hate you. It just can\'t stand the noise.'],
        opts: [['What have you found?', 'i_murals']]
      },
      i_murals: {
        text: ['*She tilts her lantern at the wall. Carved into the stone, panel after panel: a city under a sky full of rain, and over the city a bell the size of a hill.',
               'In every panel somebody is ringing it. In every panel the grey comes closer. In the last one it\'s all grey, and the bell is still ringing.',
               'I\'ve been reading this wall for a month. It\'s a warning. I think it\'s our warning. Copy it. Show Fen. Watch his face.'],
        action: 'murals',
        opts: [['Let\'s get you out of here.', 'i_go']]
      },
      i_go: {
        text: ['Out? Every time I move, it hears me.',
               '*Far below, something shifts in the sculk: a slow, enormous heartbeat.',
               'Two of us, though. Two of us it might lose. Go wide, go slow, crouch when you can. Don\'t stop for anything shiny.',
               'Ready?'],
        opts: [['Now.', 'i_run', 'escape_ready']]
      },
      i_run: {
        text: ['*She\'s already moving, low along the wall, and the heartbeat under the floor gets louder.'],
        need: 'escape_ready', action: 'escape'
      },
      ch4_ilse: {
        text: ['*She shakes her head and points up, toward the surface and Lanternfall.']
      },
      ch5: { same: 'ch4_ilse' },
      ch5_truth: { same: 'ch4_ilse' },
      ch6: { same: 'ch4_ilse' },
      ch6_after: { same: 'ch4_ilse' }
    }
  },

  // Ilse in Lanternfall's Wake Yard, after the escape (chapter 4 on; arpg_otherside.js places her).
  ilse: {
    name: 'Ilse Marrow', title: 'Captain', color: 'gray',
    hand: 'minecraft:iron_sword',
    nodes: {
      stranger: {
        text: ['*A woman in a grey coat sits on an upturned crate, sharpening a knife. She doesn\'t look up.',
               'Not yet. You haven\'t been underneath. Come back when you\'ve heard how quiet it gets.']
      },
      arrive: { same: 'stranger' },
      ch1: { same: 'stranger' },
      ch2: { same: 'stranger' },
      ch3: { same: 'stranger' },
      ch3_end: { same: 'stranger' },
      later: { same: 'stranger' },
      ch4_ilse: {
        text: ['You walked out. Good. I wasn\'t sure the bell still reached that deep.',
               '*She looks across the yard at the bell tower as if it owes her money.',
               'I came back to ask Harrow one question. He\'s been very busy since I arrived.'],
        opts: [['What question?', 'il_question'], ['What do you want?', 'il_want'], ['Wren is waiting for you.', 'il_wren', 'told_wren'], ['About Corin.', 'il_corin']]
      },
      il_question: {
        text: ['The tomb in the swamp. The murals under the world. The bell on top of the drowned city. Same mark, three places.',
               'So: why does a bell bring the dead back? And who taught one little trade town how to ring it?',
               'He says "faith". Fen says nothing at all. Fen has always been very good at nothing at all.'],
        opts: [['What do you want?', 'il_want']]
      },
      il_want: {
        text: ['To stop it. The bell. Ours, theirs, every one of them, if there are more.',
               'I know what that means for people like us. I\'ve done that arithmetic every night for a year.',
               'I don\'t know why yet. Not properly. The murals point up: at the end, people ran upward. Somebody up there remembers.',
               'Break through down here first. The machine under the hills, or the forge under the Nether. The archivist in the Otherside can tell you which one was built for us.']
      },
      il_wren: {
        text: ['*Something in her face gives way for a moment, and then is put back where it was.',
               'She waited. Of course she did.',
               'I\'ll go to her when this is done. If I go now she\'ll follow me, and I need one of us not standing in the middle of it.'],
        action: 'waited'
      },
      il_corin: {
        text: ['Corin. He made soup out of nothing for forty days and nobody thanked him once.',
               '*She holds out a short kitchen knife with a worn wooden grip, sharp enough to shave with.',
               'He wanted Talsin to have this. I couldn\'t make myself walk into her forge. You do it.'],
        action: 'knife'
      },
      ch5: {
        text: ['Up. I knew it. The people at the end of the murals were climbing.',
               'I\'m not coming. I\'m watching Harrow. Every time someone goes up, he rings a little louder, and I want to know why.'],
        opts: [['Why won\'t Fen look at you?', 'il_fen'], ['About Corin.', 'il_corin']]
      },
      il_fen: {
        text: ['Fen? I don\'t know. I\'ve never known. He\'s been like that since the day I walked out of the fields.',
               '*She shrugs, but she is still looking at the Choir tower.',
               'Some people just don\'t like Stormborn.']
      },
      ch5_truth: {
        text: ['*Ilse has her coat on and a pack at her feet.',
               'So that\'s what we are. Pieces of the drowned, in borrowed faces.',
               'It doesn\'t change what I wanted. It only tells me why. A bell can\'t be unrung from here. Someone has to walk into the Storm and find where it starts.'],
        opts: [['Don\'t go alone.', 'il_alone']]
      },
      il_alone: {
        text: ['Alone is the only way it works. If I take you, the bell follows you, and the Storm follows the bell.',
               'Kill the Sun if you have to. The Ledger will make you, one way or another. When the grey rises, I\'ll already be ahead of it.']
      },
      ch6: { same: 'ch6_after' },
      ch6_after: {
        text: ['*Ilse sits on her crate. She looks at you politely, the way you look at a stranger who knows your name.',
               'They tell me I walked into the Storm. They tell me I\'d been gone a year, then back, then gone again. I don\'t remember any of it.',
               '*She pushes up her sleeve. On her forearm, in her own handwriting, in charcoal gone faint: SILENCE THE BELL. ASK THE NINTH.',
               'Are you the Ninth?'],
        opts: [['Yes.', 'il6_yes'], ['Do you know Brother Fen?', 'il6_fen']]
      },
      il6_yes: {
        text: ['Then I trusted you once. I can tell. I don\'t write names on myself lightly.',
               'I don\'t know why the bell has to be silent. But I wrote it, and I\'ve never lied to myself. Tell me what I knew.'],
        opts: [['Tell her everything.', 'il6_tell']]
      },
      il6_tell: {
        text: ['*You tell her: the murals, the quiet city, the Queen in the silver halls, the drowned. She listens without moving.',
               'So I\'d already decided. Good. That saves time.',
               'Where it starts: the old maps call it the End. Out past the Wastes, past the deep water. Get there. I\'ll find you. I seem to be good at that.'],
        action: 'ilse_told'
      },
      il6_fen: {
        text: ['The Choir brother who rang for me? He came to the yard at dawn and sat with me for an hour and didn\'t say a word.',
               'He cried a bit. I didn\'t know what to do, so I let him.']
      }
    }
  },

  // The mute archivist at the listening post in the Otherside (arpg_outposts.js). She writes; you point.
  archivist: {
    name: 'The Archivist', title: '', color: 'darkGray',
    hand: 'minecraft:book',
    nodes: {
      arrive: { same: 'later' },
      ch1: { same: 'later' },
      ch2: { same: 'later' },
      ch3: { same: 'later' },
      ch3_end: { same: 'later' },
      later: {
        text: ['*A small woman in layered grey wool looks up from her shelves. She presses a finger to her lips, then taps the wool on the wall: it swallows the sound of your boots.',
               '*She writes on a slate in neat chalk: WELCOME. NO VOICES HERE. I WRITE. YOU POINT.'],
        opts: [['Point at her.', 'a_who'], ['Point out into the dark.', 'a_out'], ['Point at the mural outside.', 'a_mural'], ['Mime something huge, with guns.', 'a_harbinger']]
      },
      ch4_ilse: { same: 'later' },
      ch5: { same: 'later' },
      ch5_truth: { same: 'later' },
      ch6: { same: 'later' },
      ch6_after: { same: 'later' },
      a_who: {
        text: ['*ARCHIVIST. THE LAST ONE. THE CITY ABOVE WAS OURS.',
               '*She wipes the slate and writes again: WE CAME THROUGH THE MIRROR WHEN IT GOT TOO LOUD UP THERE. THEN IT GOT LOUD HERE TOO.'],
        opts: [['Point out into the dark.', 'a_out'], ['Point at the mural outside.', 'a_mural']]
      },
      a_out: {
        text: ['*SCULK HEARS. EVERYTHING HEARS. CROUCH. NO RUNNING. NO SHOUTING NAMES.',
               '*Underneath, smaller: THE BIG THINGS ARE FROM THE OLD WORLD. THEY WERE TOOLS ONCE.'],
        opts: [['Mime something huge, with guns.', 'a_harbinger']]
      },
      a_mural: {
        text: ['*She points at the bell on her mural, then at you, then mimes pulling a rope.',
               '*EVERY RING, IT LEARNS THE ROAD. WE STOPPED RINGING. IT CAME ANYWAY. TOO LATE.',
               '*She underlines LEARNS twice, hard enough to snap the chalk.']
      },
      a_harbinger: {
        text: ['*Her face goes still. She takes a folded drawing from a drawer and pushes it across the desk: a machine with a crown of barrels on its back.',
               '*On the slate: HARBINGER. BUILT TO FIND BELL-WALKERS. YOUR KIND.',
               '*Then, much smaller: SORRY.'],
        action: 'harbinger_spec'
      }
    }
  },

  // The Valkyrie envoy at the sky-dock in the Aether (chapter 5, an outpost; the raid is arpg_skyward.js).
  envoy: {
    name: 'Ysolde', title: 'Envoy of the Valkyries', color: 'white',
    hand: 'aether:valkyrie_lance',
    nodes: {
      arrive: { same: 'ch5' },
      ch1: { same: 'ch5' },
      ch2: { same: 'ch5' },
      ch3: { same: 'ch5' },
      ch3_end: { same: 'ch5' },
      later: { same: 'ch5' },
      ch4_ilse: { same: 'ch5' },
      ch5: {
        text: ['*A tall woman in silver armour leans on a lance at the end of the pier, watching the clouds below as if they might try something.',
               'Stormborn. We felt you come up through the floor of the sky. It feels like a draught.',
               'I am Ysolde. I keep the dock for the Queen. Nothing has tied up here in nine hundred years. Then this month, two things: you, and a Ledger ship.'],
        opts: [['What is this place?', 'e_dock'], ['A Ledger ship?', 'e_ledger'], ['Your Queen?', 'e_queen']]
      },
      e_dock: {
        text: ['The lifeboats came in here. Your old world built them when the grey reached its walls. Some of them even made it.',
               '*She nods at the hull moored below the pier, its sail in rags.',
               'That one carried the Queen\'s grandmother. The Sun keeps the grey below the clouds, and we keep the Sun. That is the whole arrangement.'],
        action: 'lifeboat',
        opts: [['A Ledger ship?', 'e_ledger'], ['Your Queen?', 'e_queen']]
      },
      e_ledger: {
        text: ['A trade ship with your town\'s mark on its sail. They asked, very politely, to buy the Sun.',
               'When I said no, they asked how much for the islands instead. Then they sailed off to fetch more crew.',
               'They come back over the far rail. I can hold a pier, or an argument, but not both. Stand with me.'],
        opts: [['I\'ll hold the dock.', 'e_hold']]
      },
      e_hold: {
        text: ['Good. Stand on the pier, at the shore end, when you\'re ready. They\'ll come over the far rail. Don\'t let them push you off; it is a long way down.'],
        action: 'dock_ready'
      },
      e_queen: {
        text: ['Her Majesty sits in the silver halls and will only speak with someone who has earned ten medals from her sisters. It is a rule. It is a stupid rule.',
               'She will tell you what you are, if you win.',
               '*Ysolde looks at you sideways.', 'I would rather she told you. I\'d get it wrong, and you\'d hate me for it.']
      },
      ch5_truth: {
        text: ['So now you know.',
               '*She doesn\'t look away from you, which is its own kindness.',
               'For what it\'s worth, the things that come up through the floor of the sky usually howl. You talked. Whatever you\'re made of, it isn\'t only the grey.'],
        opts: [['Tell me again. Slowly.', 'e_again'], ['What happens if the Sun falls?', 'e_sun'], ['I\'ll hold the dock.', 'e_hold']]
      },
      e_again: {
        text: ['Your old world rang a bell to call its dead home. The dead came. All of them, at once, and kept coming, because the bell kept ringing. That is the Storm: every dead thing that ever answered.',
               'A Stormborn is a handful of it that got through the door first, wearing a person it found inside.',
               'Your Lanternfall has been ringing that door open, one Stormborn at a time, and every ring teaches the rest of it the road. The seals starved it. You have been breaking the seals.']
      },
      e_sun: {
        text: ['The grey comes up through the clouds, and this lifeboat sinks like the others did.',
               '*She grips the lance.',
               'You\'ll go and kill it anyway, I think. Your Ledger has a buyer for its heart. Do me one courtesy: when you do, don\'t stand on my pier.']
      },
      ch6: {
        text: ['The grey rose to the roots of the islands the day the Sun fell. Then it turned and went down again, toward a bell. Yours, I think.',
               'We are still here. Thank you for not standing on my pier.'],
        opts: [['Tell me again. Slowly.', 'e_again']]
      },
      ch6_after: { same: 'ch6' }
    }
  },

  // Marshal Ardith keeps Last Light, the refugee fort out in the Wastes (chapter 6, an outpost).
  marshal: {
    name: 'Marshal Ardith', title: 'of Last Light', color: 'darkGreen',
    hand: 'minecraft:crossbow',
    nodes: {
      arrive: { same: 'ch6' },
      ch1: { same: 'ch6' },
      ch2: { same: 'ch6' },
      ch3: { same: 'ch6' },
      ch3_end: { same: 'ch6' },
      later: { same: 'ch6' },
      ch4_ilse: { same: 'ch6' },
      ch5: { same: 'ch6' },
      ch5_truth: { same: 'ch6' },
      ch6: {
        text: ['*A grey-haired woman in a patched militia coat watches you come in through the gap in the palisade, a crossbow resting on her arm.',
               'Stormborn. We can always tell. You walk like the weather\'s on your side.',
               'This is Last Light. Two hundred people, give or take the ones the grey took last month. I\'m Marshal Ardith. I keep them alive.'],
        opts: [['What happened here?', 'm_what'], ['What\'s that bell?', 'm_bell'], ['Can I help?', 'm_help'], ['Here. Wool.', 'm_wool', 'has_wool']]
      },
      m_what: {
        text: ['We were Hallowmere, once. A river town east of here, with a mill and a fair and no bell worth the name.',
               'Then one autumn the Storm came by on its way to you. It wasn\'t even after us. Your bell rang, and it went past toward the sound, and took everything in its way.',
               'We ran ahead of it. We\'ve been running ahead of it for eleven years.'],
        opts: [['What\'s that bell?', 'm_bell'], ['Can I help?', 'm_help']]
      },
      m_bell: {
        text: ['*She nods at the bell in the middle of the fort, bound in wool and rope so thick it couldn\'t ring if you hit it with an anvil.',
               'Hallowmere\'s chapel bell. We carried it all the way here so nobody could ever ring it again.',
               'We wrap it fresh every morning. Some of us think the Storm can hear it anyway. Some of us think it can hear us thinking about it.'],
        action: 'hallowmere',
        opts: [['Can I help?', 'm_help']]
      },
      m_help: {
        text: ['Wool. Always wool. The bell\'s wrappings rot out here; the grey gets into everything.',
               'Bring me a good bale of it, and you\'ll eat with us tonight.',
               'And when you go to the end of everything, which you will, because your kind always does: break whatever started this.'],
        opts: [['Here. Wool.', 'm_wool', 'has_wool']]
      },
      m_wool: {
        text: ['*Ardith weighs the bale in her arms like it\'s worth more than gold. Out here, it is.',
               'Good. That\'s a month of mornings. Sit. Eat. Nobody here will thank you out loud, but they\'ll remember.'],
        need: 'has_wool', action: 'wool'
      },
      ch6_after: {
        text: ['*Ardith looks at you differently now.',
               'We saw the Storm turn west a few nights back. Toward your town. Your bell rang, didn\'t it.',
               'Lanternfall\'s still standing, I hear. Good for Lanternfall.'],
        opts: [['What happened here?', 'm_what'], ['What\'s that bell?', 'm_bell'], ['Can I help?', 'm_help']]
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
      'Fen says not to stare into the portal after dark. Fen says a lot of things. I stopped staring anyway.',
      'That woman in the Wake Yard came in through the north gate without the bell ringing. I checked the log twice.',
      'Brother Fen rang the bell. Brother Fen. I\'d have bet my pension on anyone else in town first.',
      'They say the bellwright measures how close the Storm gets. I measured it myself last night. Close.',
      'A Ledger crew went out last week with crossbows and climbing hooks. Odile said "survey". Nobody surveys with crossbows.',
      'The bellwright\'s sitting on the tower steps. Forty years I\'ve been on this gate, never seen him sit.',
      'Captain Marrow told me to oil the gate hinges. Said a squeaky gate is a dinner bell. Then she laughed. I didn\'t.'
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
  quiet_murals: {
    title: 'Murals of the Quiet City', author: 'the Ninth',
    pages: [
      'Copied from a wall deep in an Ancient City, by lantern light, for Brother Fen.\n\nPanel one: a city under rain. Over it, a bell the size of a hill. Tiny figures pull the rope.',
      'Panel two: the rope again. At the edge of the city, a grey shape, like weather standing up.\n\nPanel three: the grey at the walls. People on the walls, waving. Waving it in?',
      'Panel four: everything grey. No people. The bell still swinging.\n\nUnder it, cut later and badly, by someone in a hurry: a bell inside a circle.',
      'Ilse\'s note in the margin, in charcoal:\n\n"They thought they were calling their dead home. They were. That was the problem."'
    ]
  },
  ilse_deep: {
    title: 'Ilse\'s Journal, the Deep', author: 'Ilse Marrow',
    pages: [
      'Day 302. The city is quiet the way a held breath is quiet. Every street ends in a wall with a mural on it, and every mural is the same bell.',
      'Day 310. I don\'t sleep. Sleepers snore. I sat by the mural and counted the bell ringers. Nine, in the first panel. Always nine.',
      'Day 331. The thing in the deep walked past me today, close enough to touch. It stopped, and listened, and I thought about Lanternfall\'s bell so hard I was sure it heard.',
      'Day 340. Somebody new is coming. I can feel it the way you feel weather. The ninth. Let them be loud on the way in, so I know where they are.'
    ]
  },
  harbinger_spec: {
    title: 'The Hunter\'s Specification', author: 'the Archivist',
    pages: [
      'A folded drawing in very old ink, of a war machine with a crown of barrels. The writing around it is in the old script; the Archivist has chalked a translation on the back.',
      '"WORK ORDER, FOR THE CHOIR OF THE GREAT BELL. One hunter, to find and end those who walk back out of the grey. It is to listen for the bell, and go where it rings."',
      '"Its frame and its heart to be cast at the forge beneath the fire, by the Smith of Souls, who does not sleep."\n\n(The Netherite Monstrosity. The Harbinger\'s maker.)',
      'At the bottom, in the Archivist\'s chalk:\n\nTHEY RANG. THE BELL-WALKERS CAME. THE GREY CAME AFTER. THEY BUILT THIS TO UNDO IT.\n\nIT DID NOT UNDO IT.'
    ]
  },
  lifeboat_log: {
    title: 'Log of a Lifeboat', author: 'a ship\'s boy',
    pages: [
      'Found under the rotted deck boards of the old lifeboat at the sky-dock, wrapped in oilcloth.\n\nDay 1. The grey is at the walls. The Choir is still ringing. Mother says we are going up.',
      'Day 2. Below us the city is very small. You can still hear the bell. Everyone on deck is crying except the Choir woman, who is ringing a hand-bell, and Captain told her to stop.',
      'Day 3. She did not stop. Captain put her over the side.\n\nDay 4. The grey turned and went back down toward the sound of the big bell. We are higher than birds.',
      'Day 9. Islands! A woman with wings says we may stay if we never ring anything ever again. Mother says that is an easy promise.\n\nI keep hearing the bell.'
    ]
  },
  queen_words: {
    title: 'What the Queen Said', author: 'the Ninth',
    pages: [
      'Written down after the fight in the silver halls, while it was still fresh.\n\nThe Valkyrie Queen yielded with her lance across her knees, and asked if I knew what I was. I said Stormborn.',
      '"That is your town\'s word. Ours is older. You are the drowned, come home early. Your bell opened the door, and a handful of the dead came through it first, and put on a person."',
      '"Every time it rings, the rest of them learn the road. Your old world rang until the road was all there was. We sealed the realms so the grey would forget the way."',
      '"You have been breaking our seals, little drowned one. I do not blame you. Somebody rang for you. Go home and ask him why."'
    ]
  },
  ilse_note: {
    title: 'A Note from Ilse', author: 'Ilse Marrow',
    pages: [
      'Ninth.\n\nDon\'t follow me. If the bell rings while I\'m gone, it isn\'t me asking. Whoever rings it, don\'t let them.',
      'If I come back wrong, tell me what I knew. I\'ll believe you. I\'m writing it on my arm too, in case.\n\nTell Wren I\'m sorry I didn\'t come.',
      'And tell Brother Fen he can stop looking at the floor whenever I walk past. Whatever I did to him, I\'ve forgotten it.\n\n-I.'
    ]
  },
  hallowmere: {
    title: 'The Hallowmere Register', author: 'Marshal Ardith',
    pages: [
      'The register of Hallowmere, a river town of four hundred souls, kept by its marshal since the autumn the grey came past.\n\nThe first page is a list of names. It is a long page.',
      'Year one: 212 walked out ahead of the Storm. Year three: 198. Year seven: we stopped at the old fort and called it Last Light, because it was the last we\'d seen.',
      'Rules of Last Light:\nNo bells.\nNo horns.\nNo shouting names after dark.\nWrap the bell every morning.\nStormborn are served, not welcomed.',
      'Underneath, in a different hand: "Unless they ring it themselves for us. Then they can have the good chair."'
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
