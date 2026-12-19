// The Ninth Bell: NPC dialogue and lore books (chapters 1 to 7).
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
//   ch7     past the Leviathan (endgame gate): the End is open, Ilse waits at the first bell
//   ch7_bell the Wither (the old Choir) is dead: Silence or Toll, chosen with Ilse at the bell (arpg_end.js)
//   end_silence / end_toll  the ending this player chose, for good: every NPC has an epilogue for each
// An NPC with whisper: true speaks in grey (Ilse in the city).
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
      },
      ch7: {
        text: ['*Harrow has his measuring cord out on the tower steps, knotted every yard. He doesn\'t look up.',
                     'The Storm hasn\'t moved since the siege. Not a field nearer, not a field back. Forty years of measurements and I have never once seen it hold still.',
                     'It\'s listening. For whatever is out at the end of the world, or for you.'],
        opts: [['What\'s out there?', 'h7_out'], ['Will you ring for me?', 'h7_ring']]
      },
      h7_out: {
        text: ['My father said the first bell is still hanging somewhere past the deep water, in a place with no sky. Every bell since was cast from a drawing of it. Ours too.',
                     'He said the bellwright who rang it is still there, keeping it company. I always thought he meant a grave.']
      },
      h7_ring: {
        text: ['If you die out there? Yes. Every time. That\'s the job, and you\'re the last one I\'ll have to do it for, one way or another.',
                     '*He winds the cord back up, slowly.',
                     'Whatever you choose at the end, Ninth: I rang for you. That part was mine. Don\'t carry it for me.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['*The bell rope has been cut and coiled neatly on the steps. Harrow sits next to it with his hands in his lap.',
                     'It doesn\'t ring. I tried at dawn, out of habit. The clapper swung and nothing came out at all. Not a sound.',
                     'I\'ve given the tower to Sabeline. She has plans for it.',
                     'I\'m going to walk out to the edge of the fields and measure the Storm one more time. If it hasn\'t moved, I\'m going to stop measuring.'],
        opts: [['Do you regret it?', 'h_end_regret']]
      },
      h_end_regret: {
        text: ['Ringing? No. Stopping? No. I get to have both, it turns out. That\'s the surprise of being old.',
                     '*He almost smiles.',
                     'Go and see Sabeline. And come back now and then. I\'ll be the one on the steps, not holding anything.']
      },
      end_toll: {
        text: ['*Harrow is ringing the bell. Not the slow call for the dead: quick and ragged and far too loud, like a wedding.',
                     'They\'re coming out of the fields! Hundreds of them, and they know their own names. Nobody has to give them new ones.',
                     '*He lets go of the rope, and his hands are shaking.',
                     'One of them stopped at the gate and asked for me by name. He had my father\'s coat on.'],
        opts: [['What happens now?', 'h_end_now']]
      },
      h_end_now: {
        text: ['Now Lanternfall is the biggest town in the world, and I have no idea how to feed it.',
                     'I don\'t care. Let it ring. It\'s never going to be quiet again, and I don\'t care.']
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
               'She broke her first seal inside a week. You have no reason to be faster. Do it anyway.'],
        opts: [['The hounds in the yard?', 's_hound']]
      },
      s_hound: {
        text: ['The Wake keeps hounds. They can smell the Storm on a thing before it moves, and they don\'t care how many times you\'ve died.',
               'You held the wall. That buys you one. Take the grey one. It bites the right people.',
               '*Whistle for it anywhere with /arpg companion. It gets stronger as you do, and anything that makes your summons hit harder works on it too.'],
        action: 'companion'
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
      },
      ch7: {
        text: ['*Sabeline is drilling Ilse in the yard, first stance, the way she would a new arrival. Ilse is very good at it, and doesn\'t know why.',
                     'You\'re going to the end of the world. Good. Go the way I taught you: slowly at the door, quickly through it.',
                     'Two hundred lives I\'ve trained. The only trial I care about now is whether you come back the same person who left.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['Harrow gave me the tower. I\'m making it a memorial.',
                     'Every Stormborn who ever walked out of those fields gets a name on the stairs. One per step, their old name if anyone remembers it, the one Harrow gave them if not.',
                     '*She looks up at the tower.',
                     'It\'s going to be a very tall tower. Yours goes at the top. The last step.']
      },
      end_toll: {
        text: ['*The Wake Yard is empty. The practice dummies stand in their rows with nobody to hit them.',
                     'They all went out to the fields this morning. Every Stormborn I ever trained, gone to meet somebody.',
                     '*Sabeline buckles her sword belt and looks at the gate.',
                     'I\'m going too. I\'d like to know if anyone out there is looking for me.']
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
        opts: [['And if Fen is right?', 'fenright'], ['How do I reach the Nether?', 'o_road']]
      },
      o_road: {
        text: ['The Ledger\'s road. We keep a gate on the south lane, just east of Gate Square: obsidian, gold on top, you can\'t miss it. It opens on Cinderhold, our town in the Nether.',
               '*She writes a line in her book, tears it out and stamps it.',
               'Your pass. Show it to nobody; the gate already knows. Factor Brask runs Cinderhold for me. Be polite to him. He counts.'],
        action: 'ledger_pass'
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
      },
      ch7: {
        text: ['*Odile has a new map pinned to the counting house wall. It ends in a black circle labelled, in her neat hand, NOT YET PRICED.',
                     'The Ledger has a professional interest in the end of all things. Mostly in what\'s left over afterwards.',
                     'Whatever you do out there, try to leave me something to sell.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['No more Stormborn means no more expeditions. No more realm metals, no more cloud-silver, no more salvage. Half my book closed overnight.',
                     '*She turns a page.',
                     'The Ledger is in wool now. Last Light is my best customer. Apparently the grey still gets into it.',
                     'It isn\'t a very exciting ledger. I find I sleep better.']
      },
      end_toll: {
        text: ['Four thousand people have walked in from the fields this week. Every one of them hungry, and every one of them with opinions about who owned which field a thousand years ago.',
                     '*She has three ledgers open at once, and she is smiling.',
                     'The Ledger is going to be very, very busy. Sit down. I\'m hiring.']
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
      },
      ch7: {
        text: ['*Fen is in the Choir tower with every hymnbook it owns open on the floor around him.',
                     'The oldest hymn in the book isn\'t a hymn. It\'s a warning set to music, so people would keep singing it after they forgot what it meant.',
                     'Three voices. Sing over the bell, never let it ring. The old Choir sang it until there was nothing left of them but the song.'],
        opts: [['If I see Ilse out there?', 'f7_ilse']]
      },
      f7_ilse: {
        text: ['Don\'t tell her. Please. Let her get to the end of it with nothing extra to carry.',
                     'If she comes home, I\'ll decide then. I have been deciding for twenty years. I can do it a little longer.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['*Fen sits on Ilse\'s crate in the Wake Yard. He isn\'t wearing his Choir robe.',
                     'I told her. You cracked the bell, and nothing is ever going to bring back what she forgot, so I sat down here and told her all of it. The river. The fields. The vows.',
                     'She listened to the whole thing without a word. Then she said "Fen". Not "Brother". Just Fen.',
                     '*He wipes his face with the back of his hand.',
                     'I took my vows off this morning. Turns out I only ever made them to one person.']
      },
      end_toll: {
        text: ['She remembered.',
                     'She came across the yard at a run and punched me in the arm, hard, the way she did when I was twelve and following her everywhere.',
                     '*He is grinning, and crying, and doesn\'t seem to know about either.',
                     'The Choir is going to need a new hymn. I\'m writing it. So far it\'s mostly her name.']
      }
    }
  },

  tamsin: {
    name: 'Talsin Kell', title: 'the Smith', color: 'green',
    hand: 'minecraft:iron_axe',
    // Side quests that can come up at any stage (shown under every greeting while their check passes)
    extra: [['Hesper Coil says your rivets are still too proud.', 't_rivets', 'has_rivets']],
    nodes: {
      t_rivets: {
        text: ['*Talsin stops with the hammer in the air. Then she laughs, properly, for the first time since you met her.',
               'Eleven years, and that\'s her first word to me. Not "how are you". Not "sorry about the window".',
               '*She picks a rivet out of the tray and turns it so it catches the light.',
               'They sit proud because a proud rivet you can see. A flat one you have to trust. Tell her that. No, don\'t. She knows.',
               'Here. For carrying it all that way. Don\'t spend it on anything she made.'],
        need: 'has_rivets', action: 'rivets'
      },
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
      },
      ch7: {
        text: ['The east wall won\'t stay up. Every night the grey sits in the fields, and every morning the new stones are on the ground again.',
                     'Ilse says something out at the end of the world is still keeping it there. A ringer, she says. Stop that, and I\'ll have the wall closed in a day.'],
        opts: [['I have Corin\'s knife.', 't_knife', 'has_knife']]
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['*Talsin is polishing a bronze plaque. A short kitchen knife is set into it, blade down, like a sword in a stone.',
                     'For Sabeline\'s stairs. Corin gets the first step. He\'d have hated that, so it\'s only fair.',
                     'You can\'t have him back, and I can\'t have him back, and the stairs will be there when we\'re both gone. That\'ll do.']
      },
      end_toll: {
        text: ['*A young man is at the second anvil, burning a pot of soup on the forge coals. Talsin is very carefully not watching him.',
                     'Corin. He walked in this morning and asked me where his knife was, like he\'d left it on the bench yesterday.',
                     'I gave it him. I\'ll make you one of your own.',
                     '*She lowers her voice.',
                     'Don\'t tell him I cried. He\'ll never let it go.']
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
      },
      ch7: {
        text: ['*Wren has packed the camp. Everything she owns is in one bag, and the bag is by her feet.',
                     'Whatever you decide out there, I\'m going to Lanternfall afterwards. I\'ve waited a year in this forest for her to come to me.',
                     'Turns out I can walk too.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['She came. Ilse. She walked through that portal and sat down on the stump next to me, and said "Fen says you waited".',
                     'She doesn\'t remember me. Not one day of it.',
                     '*Wren looks at her hands.',
                     'She stayed anyway. We\'re going to start over. I\'m good at waiting. Turns out I\'m good at starting over too.']
      },
      end_toll: {
        text: ['I remember my name. My real one, from before the Storm. I had a mother who sang badly and a dog called Button.',
                     '*She laughs, and the grey at the edges of her has gone.',
                     'I\'m still going to answer to Wren. Ilse gave me that one. I like it better.']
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
      ch6_after: { same: 'ch4_ilse' },
      ch7: { same: 'ch4_ilse' },
      ch7_bell: { same: 'ch4_ilse' },
      end_silence: { same: 'ch4_ilse' },
      end_toll: { same: 'ch4_ilse' }
    }
  },

  // Ilse in Lanternfall's Wake Yard, after the escape (chapter 4 on; arpg_otherside.js places her).
  ilse: {
    name: 'Ilse Marrow', title: 'Captain', color: 'gray',
    hand: 'minecraft:iron_sword',
    extra: [['Ma Sorrel kept your winnings from the Pit.', 'il_purse', 'has_purse']],
    nodes: {
      il_purse: {
        text: ['*Ilse turns the slips over one by one. Six of them, in Ma Sorrel\'s square hand, every one marked WON.',
               'Six in a row. Whoever won these had a good left hook and no sense.',
               '*She folds them into her coat, over the heart, and holds the purse out to you.',
               'The Sweat House patched up every one of those fights, theirs and mine. Take it to them. Keep a cut for the walk; you\'ve earned it, and the Pit would want it spent.'],
        need: 'has_purse', action: 'purse_home'
      },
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
      },
      ch7: {
        text: ['*Ilse has her coat on and a pack at her feet. The charcoal on her arm is fresh: she\'s gone over it again.',
                     'I\'m going ahead. The old maps call it the End, and I mean to be standing at the bell before you get there.',
                     'Sabeline\'s taught me to fight again, from the first stance. Apparently I was already very good. That\'s irritating.'],
        opts: [['Do you know Brother Fen?', 'il6_fen']]
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['*Ilse is back on her crate in the Wake Yard, sharpening a knife. She looks up and smiles at you, and this time she knows exactly who you are.',
                     'Fen told me. He sat down right here and told me, start to finish. I don\'t remember a word of it, and I believe every one.',
                     'I called him Fen. He cried again. I\'m getting used to it.',
                     '*She pushes up her sleeve. SILENCE THE BELL. ASK THE NINTH. She\'s left it there.',
                     'I\'m keeping it. I did what it said.']
      },
      end_toll: {
        text: ['I remember.',
                     'The river in spring. How cold it was. A boy of twelve on the bank with a stick, trying to reach me, and not reaching.',
                     '*Across the yard, Fen is standing very still in the door of the Choir tower. Ilse waves. He waves back like he\'s forgotten how.',
                     'Ilse Fennick. Marrow will do for the crew. Fennick is for him.']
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
      },
      ch7: {
        text: ['*The Archivist has a new drawing pinned above her desk: a bell, huge and cracked, on a pale island in the dark.',
                     '*Slate: THE FIRST BELL. WE RAN FROM IT. WE NEVER WENT BACK.',
                     '*Underneath: SOMEONE STILL RINGS IT. THE ONE WITH WINGS.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['*The Archivist is writing in the last ledger of the quiet city. She turns the book so you can read it.',
                     '*IT IS QUIET EVERYWHERE NOW. NOT ONLY HERE.',
                     '*She closes the book, then wipes her slate and writes, very small: THANK YOU. I THINK.']
      },
      end_toll: {
        text: ['*The Archivist puts down her chalk. She stands, and takes a breath, and opens her mouth.',
                     'Hello.',
                     '*Her voice cracks on it, from a lifetime of not being used. Nothing in the dark outside comes to listen.',
                     '*She sits down again, very fast, and writes on the slate: THAT WAS LOUD. DO IT AGAIN TOMORROW.']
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
      ch6_after: { same: 'ch6' },
      ch7: {
        text: ['The Queen says you are going to the island of the first bell. Our lifeboat cast off from its shore, the day the old world drowned.',
                     'If the one with wings is still circling it: she was a bellwright once. She would not stop ringing. Be kinder to her than we were.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['The grey below the clouds has stopped rising. It doesn\'t fall, either. It simply stays.',
                     'The lifeboat stays tied up, then. We will keep the dock, and the clouds will keep the grey.',
                     'It is not home. It is not drowning. I will take it.']
      },
      end_toll: {
        text: ['*Ysolde is at the end of the pier, looking down through the clouds. For once she has put her lance down.',
                     'The grey is gone below us. There is green under it. Fields. A river.',
                     'The Queen has ordered the lifeboat lowered. After a thousand years tied to this pier, we are going home.']
      }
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
      },
      ch7: {
        text: ['You\'re going to the end of everything. I can see it on you.',
                     'Break whatever\'s out there. And then come back and tell me it\'s broken, because I won\'t believe it from anyone else.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['The grey hasn\'t moved in nine days. It just sits on the horizon, like a dog that\'s been told to stay.',
                     '*Behind her, the people of Last Light are unwinding the wool from the bell, slowly, all of them together.',
                     'We\'re unwrapping it. Not to ring it. Just to look at it. Half the children here have never seen it.',
                     'Sit down. You can have the good chair.']
      },
      end_toll: {
        text: ['*Hallowmere\'s bell stands unwrapped in the middle of the fort, and a child is ringing it, badly, on purpose. Nobody stops her.',
                     'They came out of the grey at dawn. The miller. The fair-keeper. My mother, in the apron she was wearing the day it came.',
                     'Four hundred names on the first page of that register. I\'ve been crossing them out all morning, and I have never been so happy to ruin a book.',
                     '*She pulls a chair out for you.',
                     'The good chair. As promised.']
      }
    }
  },

  // Ilse at the old bell in the End (chapter 7; the old_bell outpost, arpg_outposts.js). The ending is chosen
  // with her (arpg_end.js).
  ilse_end: {
    name: 'Ilse Marrow', title: 'Captain', color: 'gray',
    hand: 'minecraft:iron_sword',
    nodes: {
      ch7: {
        text: ['*Ilse sits on the steps under the bell, her coat pale with the dust of the island. She looks up as if you\'re late.',
                     'You came. I said I\'d find you. As it turns out, I found it first.',
                     '*Above her the old world\'s bell hangs between two pillars, green with age, a crack running up its lip.'],
        opts: [['What is this place?', 'e_bell'], ['The Dragon.', 'e_dragon'], ['What do we do?', 'e_do'], ['Brother Fen.', 'e_fen']]
      },
      e_bell: {
        text: ['The first bell. Every other bell in the world is a copy of this one, cast from somebody\'s drawing of somebody\'s drawing. Lanternfall\'s too.',
                     'The old world rang it to bring its dead home. It worked. Then it worked too well, and kept working, and the road it opened became the Storm.',
                     'This is where the road starts. Where we all start, you and me.'],
        opts: [['The Dragon.', 'e_dragon'], ['What do we do?', 'e_do']]
      },
      e_dragon: {
        text: ['The last ringer. The old world\'s bellwright, or what\'s left of her. When everyone else ran, she stayed and kept ringing.',
                     'She came back every time she died. She\'s Stormborn, Ninth. The first one. Look at the crystals on those pillars: those are her candles.',
                     '*Ilse hands you a bundle of brittle pages tied with wire.',
                     'Her log. I found it under the steps. She\'ll keep the bell ringing as long as she flies. Bring her down.'],
        action: 'last_ringer',
        opts: [['What do we do?', 'e_do']]
      },
      e_do: {
        text: ['There are two ways to end it. I\'ve had a long time to think about both, and I don\'t remember thinking about either.',
                     'Silence: crack it, properly. Every bell that learned from this one goes deaf with it. The road closes. The Storm stops where it stands, and nobody ever walks out of it again. Not you. Not anyone after you.',
                     'Toll: ring it. All the way, the way nobody ever dared. Call every one of them home at once. Not a handful of pieces in borrowed faces: all of them, as themselves.',
                     '*She tilts her head. Under the silence of the island there is a low hum, three voices, never quite in tune.',
                     'Either way, the old Choir has to stop singing first.'],
        opts: [['The Choir?', 'e_choir']]
      },
      e_choir: {
        text: ['They sang over the bell, to drown it out. Three voices, day and night, for years. They sang until there was nothing left of them but the song.',
                     'It has a body still, if you build one for it. Soul sand, and three of the skulls their bones left behind. Wake the Wither and end the hymn. Then come back.',
                     '*She gives you a hymn sheet in a hand you half recognise.',
                     'This was in Fen\'s book. I took it. I\'m sure he won\'t mind.'],
        action: 'old_choir'
      },
      e_fen: {
        text: ['The Choir brother? He gave me a hymnbook when I left and told me to read page ninety.',
                     'Page ninety is blank. Except someone wrote my name at the top, and then crossed it out, very carefully.',
                     '*She looks at you for a long moment.',
                     'I\'ll ask him when this is over. Whichever way it goes.']
      },
      ch7_bell: {
        text: ['*The hum is gone. The island is quieter than the city under the world was. Ilse is standing, her hand flat on the cold side of the bell.',
                     'The Choir\'s finished. It\'s just us and the bell now.',
                     'So. Silence, or Toll.'],
        opts: [['Silence it.', 'e_silence_ask', 'can_choose'], ['Toll it.', 'e_toll_ask', 'can_choose'], ['Tell me again.', 'e_do'], ['What do you want?', 'e_want']]
      },
      e_want: {
        text: ['A year ago I wanted it silent. I wrote it on my own arm, so I must have meant it.',
                     'But I\'ve met the people I\'d be silencing since then. I\'ve met the ones it would bring home. I don\'t know any more.',
                     'I\'m the one who forgot. You\'re the one who remembers. Choose, and I\'ll stand by it.'],
        opts: [['Silence it.', 'e_silence_ask', 'can_choose'], ['Toll it.', 'e_toll_ask', 'can_choose']]
      },
      e_silence_ask: {
        text: ['Then the road closes behind you. You\'re the last Stormborn. The last one ever.',
                     'The Storm stops where it is. The Wastes stay grey. Nobody comes home: not Corin, not Hallowmere, not anyone Harrow ever lost.',
                     'And what I forgot stays forgotten. There\'s nothing left to bring it back.',
                     'This can\'t be undone. Are you sure?'],
        need: 'can_choose',
        opts: [['Silence it. I\'m sure.', 'e_silence', 'can_choose'], ['Not yet.', 'e_wait']]
      },
      e_silence: {
        text: ['*Ilse puts her knife in your hand and her hand over yours. Together you set the point into the crack in the bell\'s lip, and lean.',
                     '*The crack runs up through the bronze with a sound like ice on a river. The bell tries to ring, once, and the sound goes into it instead of out.',
                     '*Somewhere very far west, a great bell swings on Bell Hill and nothing comes out.',
                     'There. Quiet.',
                     '*Ilse sits down on the steps.',
                     'Go home, Ninth. I\'ll follow you down. I\'m good at that.'],
        need: 'can_choose',
        action: 'end_silence'
      },
      e_toll_ask: {
        text: ['Then you ring for all of them. Every drowned soul in that Storm, home at once, as themselves.',
                     'Nobody knows what that looks like. Lanternfall will have to make room for a whole world. Hallowmere will have to make room for itself.',
                     'And it can never be silent again. Every bell will always answer this one.',
                     'This can\'t be undone. Are you sure?'],
        need: 'can_choose',
        opts: [['Toll it. I\'m sure.', 'e_toll', 'can_choose'], ['Not yet.', 'e_wait']]
      },
      e_toll: {
        text: ['*Ilse finds the old rope where it lies coiled at the foot of the pillar and puts it in your hands. You pull.',
                     '*The first bell rings. The sound goes out across the void, and goes on, and does not stop, and somewhere in it there are voices answering.',
                     '*On every horizon, the grey begins to walk.',
                     '*Ilse grabs your arm hard enough to hurt.',
                     'Fen. My brother\'s name is Fen.'],
        need: 'can_choose',
        action: 'end_toll'
      },
      e_wait: {
        text: ['It\'s waited a thousand years. It can wait for you.']
      },
      end_silence: {
        text: ['*Ilse sits beside the cracked bell with her back against it. The island is utterly still.',
                     'I thought it would feel like winning.',
                     'It feels like the end of a long shift. That\'s fine. That\'s better, maybe.',
                     'Go home, Ninth. I\'ll be along.']
      },
      end_toll: {
        text: ['*Ilse is laughing. She hasn\'t stopped since the bell.',
                     'I remember everything. The river. My brother. Every one of the eight I took past the seals, and their mothers\' names.',
                     'Go home, Ninth. Go and see who\'s waiting for you.']
      },
      arrive: { same: 'ch7' },
      ch1: { same: 'ch7' },
      ch2: { same: 'ch7' },
      ch3: { same: 'ch7' },
      ch3_end: { same: 'ch7' },
      later: { same: 'ch7' },
      ch4_ilse: { same: 'ch7' },
      ch5: { same: 'ch7' },
      ch5_truth: { same: 'ch7' },
      ch6: { same: 'ch7' },
      ch6_after: { same: 'ch7' }
    }
  },

  // The Cartographer (arpg_maps_shop.js): sells Normal Tier 1 maps for gold in the market hall, once maps are open to you.
  cartographer: {
    name: 'Maren Quill', title: 'the Cartographer', color: 'aqua',
    hand: 'minecraft:map',
    nodes: {
      arrive: {
        text: ['*A woman in an ink-stained coat is pinning a half-finished chart to a market post. Most of it is grey.',
               'Mind the wet ones. I map what the Storm has eaten. It is mostly blank, and it is getting blanker.',
               'Come back when you can walk into the grey and out again. Then we can talk business.'],
        opts: [['What do you sell?', 'wares'], ['How do maps work?', 'howto']]
      },
      ch1: { same: 'arrive' }, ch2: { same: 'arrive' }, ch3: { same: 'arrive' }, ch3_end: { same: 'arrive' },
      later: { same: 'arrive' }, ch4_ilse: { same: 'arrive' }, ch5: { same: 'arrive' }, ch5_truth: { same: 'arrive' },
      ch6: {
        text: ['The Storm is closer every week. My charts of the coast are wrong by Tuesday.',
               '*She scratches out a village with one stroke of her pen.',
               'When you\'ve stood where the old world ended, come and see me. I\'ll have something for you.'],
        opts: [['What do you sell?', 'wares'], ['How do maps work?', 'howto']]
      },
      ch6_after: { same: 'ch6' },
      ch7: {
        text: ['There you are. You\'ve been past the edge, then. Good. Then you can read these.',
               'The Storm keeps whole places inside it: crypts, fortresses, halls that drowned with their owners still inside. A map of one is a door to it.',
               'Open one at the Map Device in your hideout, clear it, kill whatever holds it, and come back richer.'],
        opts: [['Buy a Tier 1 map', 'buy', 'maps_open'], ['What do you sell?', 'wares'], ['How do maps work?', 'howto']]
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['The Storm stopped where it stood. So did all its little drowned places. Perfect for mapping: nothing moves any more.',
               'Except the things inside them. Those still move.'],
        opts: [['Buy a Tier 1 map', 'buy', 'maps_open'], ['What do you sell?', 'wares'], ['How do maps work?', 'howto']]
      },
      end_toll: {
        text: ['Everyone came home, and the places they left behind are still out there, empty and angry about it.',
               'I have never sold so many maps. Odile wants a cut.'],
        opts: [['Buy a Tier 1 map', 'buy', 'maps_open'], ['What do you sell?', 'wares'], ['How do maps work?', 'howto']]
      },
      wares: {
        text: ['Plain maps. Tier 1, no curses on them, nothing fancy: a door, a place, and whatever is waiting.',
               'The cursed ones, the Magic and the Rare, you\'ll have to find in the grey yourself. They drop from what lives there.',
               'You can buy from me at level 75, once you\'ve passed the endgame gate.'],
        opts: [['Buy a Tier 1 map', 'buy', 'maps_open']]
      },
      howto: {
        text: ['Put a map in your hand and right-click the Map Device in your hideout, next to your Stash. It opens a door; you and your party walk through.',
               'Each map has a boss. Kill it and the way out appears, with your pay. A map takes six trips through its door, fewer on some cursed ones, so try not to die much.',
               'Tier 2 maps open after the Wither at level 86, and Tier 3 at level 92. Magic and Rare maps carry curses, and the worse the curse, the better the loot.']
      },
      buy: {
        text: ['*Maren pulls a blank sheet from the rack, holds it up to the grey light, and starts to ink a door onto it.'],
        need: 'maps_open', action: 'buy_map'
      }
    }
  },

  // ---------------------------------------------------------------- Cinderhold, the Ledger's town in the Nether
  // (arpg_realm_towns.js). Brask runs it until he dies on the sky-dock in chapter 5; then his clerk Wennet does.
  brask: {
    name: 'Factor Brask', title: 'of the Ledger', color: 'gold',
    hand: 'minecraft:diamond_axe',
    nodes: {
      arrive: {
        text: ['*A big man in a factor\'s coat looks you over from boots to hairline, the way a buyer looks at a mule.',
               'Stormborn. Fresh, by the smell of the fields on you. Welcome to Cinderhold, where the Ledger turns rock into walls.',
               'You don\'t have a number in my book yet. Get one from Odile in Lanternfall and come back.'],
        opts: [['What is this place?', 'b_town'], ['What do you do here?', 'b_trade']]
      },
      ch1: { same: 'arrive' },
      b_town: {
        text: ['Forty years ago it was a ledge over a lava lake and a man with a pick. Now it\'s four hundred hands, a foundry, a market and the only bed in the Nether worth the name.',
               'Every bar of gold on Lanternfall\'s walls came through my gate. Remember that when the walls hold.']
      },
      b_trade: {
        text: ['Quartz, gold, blackstone, and whatever the piglins will part with. Gant talks to them. I talk to Odile. Everybody gets paid.',
               'Mostly in that order.']
      },
      ch2: {
        text: ['Odile writes that you\'re worth watching. I\'ve watched. You\'re still alive, which puts you ahead of most of what comes through that gate.',
               'Here is how the Ledger sees the seals. Behind every one is a realm nobody has sold anything from in a thousand years. Break one, and Cinderhold has a new road.'],
        opts: [['And the forge in the deep Nether?', 'b_forge'], ['Why do you need Stormborn?', 'b_why']]
      },
      b_forge: {
        text: ['The Soul Black Smith\'s. A forge older than this town, hot enough to work netherite like wax, and something in it that doesn\'t sell.',
               'I\'ve made three offers. I got back two messengers.',
               'Kill what keeps it and the Ledger will pay you more than the forge is worth. I mean that as a compliment to you, not the forge.']
      },
      b_why: {
        text: ['Because you come back. A living hauler costs me a funeral. A Stormborn costs me a walk from Lanternfall.',
               '*He smiles with his mouth.', 'I\'m not a cruel man. I\'m a precise one.']
      },
      ch3: {
        text: ['A seal broke, and the price of timber in Lanternfall fell by a third overnight. That was you. Good work, expensively done.',
               'Bring me anything from the forest that burns slow. The foundry eats wood faster than the piglins eat gold.']
      },
      ch3_end: { same: 'ch3' },
      later: {
        text: ['The Otherside, they say next. A city that doesn\'t talk. I like a buyer who doesn\'t talk; they can\'t haggle.',
               'Odile is paying double for anything from down there. I\'m paying double on top of Odile, because I want it first.']
      },
      ch4_ilse: {
        text: ['Ilse Marrow wants the bell quiet. I had a report.',
               'A quiet bell is a bad quarter, Stormborn. No more of you means no more roads. No more roads means Cinderhold is a ledge over a lava lake again.',
               'So: whatever she\'s told you, think about who feeds the town that keeps your bell ringing.']
      },
      ch5: {
        text: ['*Brask is packing. Crossbows, climbing hooks, coils of chain, and a ledger with a gold lock.',
               'The sky, Stormborn. Islands of gold above the clouds, and a woman with a lance who won\'t sell. Odile has made her an offer through me.',
               'If she still won\'t sell, the Ledger will make the offer again at the end of a crossbow.'],
        opts: [['Don\'t go.', 'b_dont']]
      },
      b_dont: {
        text: ['*He fastens the ledger\'s lock and looks at you properly for the first time.',
               'Then stop me. You know where I\'ll be: the dock at the end of the world, in a factor\'s coat, counting.',
               'I hope you don\'t come. I\'d hate to write you off.']
      },
      ch5_truth: {
        text: ['So the Valkyrie told you what you are. A piece of the Storm in a borrowed coat.',
               '*Brask shrugs.', 'It doesn\'t change your price, Stormborn. It doesn\'t change mine.'],
        opts: [['Don\'t go.', 'b_dont']]
      },
      // Only while nobody has held the sky-dock yet: he never went up.
      b_late: {
        text: ['*Brask\'s crossbows are back on the rack, the climbing hooks in a heap by the door.',
               'Odile called it off when the grey turned toward Lanternfall. Walls first, she says. The sky will keep.',
               'It always does. That\'s what I like about it.']
      },
      ch6: { same: 'b_late' },
      ch6_after: { same: 'b_late' },
      ch7: { same: 'b_late' },
      ch7_bell: { same: 'b_late' },
      end_silence: { same: 'b_late' },
      end_toll: { same: 'b_late' }
    }
  },

  wennet: {
    name: 'Wennet', title: 'Clerk of the Exchange', color: 'yellow',
    hand: 'minecraft:writable_book',
    nodes: {
      arrive: {
        text: ['*A thin clerk with ink to the elbows doesn\'t look up.',
               'Name? Stormborn, no number. Business? None yet. Thank you, next.'],
        opts: [['Can I see the Factor?', 'w_up', 'brask_here'], ['Where is the Factor?', 'w_gone', 'brask_gone'], ['What do you keep here?', 'w_books']]
      },
      ch1: { same: 'arrive' },
      w_up: {
        text: ['Upstairs, over the door, where he can see the plaza. Knock. Don\'t lean on the gold leaf, it\'s real.']
      },
      w_books: {
        text: ['Everything that comes through the gate, everything that goes out, and who owes what to whom. Cinderhold runs on three things: lava, gold and my handwriting.',
               'The first two are easier to come by.']
      },
      w_gone: {
        text: ['*Wennet stops writing. It is the first time you have seen the pen still.',
               'Dead. On the sky-dock, at the end of a Stormborn\'s blade, with eleven of our hands. The report came down in Odile\'s writing.',
               'I run the Exchange now. Nobody asked me. There wasn\'t anybody else who knew where he kept the keys.'],
        opts: [['I was there.', 'w_there', 'brask_gone']]
      },
      w_there: {
        text: ['*He looks at you for a long moment, then dips the pen and writes something.',
               'Then that\'s in the book too. Everything is.',
               'He told me once that you can\'t hate a ledger, only what\'s in it. I\'m trying very hard to believe him.']
      },
      ch2: { same: 'arrive' },
      ch3: { same: 'arrive' },
      ch3_end: { same: 'arrive' },
      later: { same: 'arrive' },
      ch4_ilse: { same: 'arrive' },
      ch5: { same: 'arrive' },
      ch5_truth: {
        text: ['*The black cloth still hangs over the balcony. Wennet works under it.',
               'Prices are up for you, Stormborn. Not by my order. The haulers decided that on their own.'],
        opts: [['Where is the Factor?', 'w_gone', 'brask_gone'], ['Can I see the Factor?', 'w_up', 'brask_here']]
      },
      ch6: { same: 'ch5_truth' },
      ch6_after: {
        text: ['Lanternfall held. Good. Every wall up there has Cinderhold gold in its mortar; I\'d hate to think we paid for rubble.',
               'Odile has asked for every bar we can spare for the rebuild. I\'m sending more than we can spare. Don\'t tell her.']
      },
      ch7: {
        text: ['The end of all things. I have a column for that, believe it or not. Contingencies.',
               'It\'s empty. Nobody ever wrote anything in it, because nobody thought we\'d get there.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['No more Stormborn. No more realm roads. Half of Cinderhold\'s book closed in a day.',
               '*He turns the page anyway.', 'We still have gold and the piglins still want it. A town can live on that. Smaller. Quieter. I find I don\'t mind.']
      },
      end_toll: {
        text: ['Four thousand people walked in out of the grey up there, and every one of them needs a roof, a pot and a door hinge.',
               '*He has three ledgers open and is writing in two of them at once.',
               'The foundry is running three shifts. Hesper hasn\'t slept. I have never been so busy, and he would have loved every minute of it.']
      }
    }
  },

  hesper: {
    name: 'Hesper Coil', title: 'Foundry Master', color: 'red',
    hand: 'minecraft:netherite_ingot',
    nodes: {
      arrive: {
        text: ['*A broad woman in a leather apron the colour of burnt toast doesn\'t stop hammering.',
               'Hesper. I run the fire. Stand back from the race unless you like your boots with soles of glass.',
               'If you\'re here for gear, bring metal. If you\'re here to watch, the Pit\'s that way.'],
        opts: [['You know Talsin Kell?', 'h_talsin'], ['What do you make here?', 'h_make']]
      },
      ch1: { same: 'arrive' },
      h_talsin: {
        text: ['Know her? I taught her to pour. She left for Lanternfall because she wanted a forge with a window.',
               '*She almost smiles.', 'Tell her I said her rivets are still too proud. She\'ll know what it means.'],
        action: 'rivets_msg'
      },
      h_make: {
        text: ['Bar and plate for the Ledger, mostly: Lanternfall\'s walls, Lanternfall\'s gates, Lanternfall\'s everything.',
               'Netherite, when we can get debris. It comes up out of the deep rock in lumps the size of a fist, and it\'s worth more than the man who found it. I\'ve seen that tested.']
      },
      ch2: {
        text: ['The Sealkeepers. Iron things, some of them, older than any forge I know of.',
               'If you break the iron one, the Wroughtnaut, bring me a piece of its plate. I want to know who could make a thing like that, and how they kept it from rusting for a thousand years.'],
        opts: [['And the forge in the deep Nether?', 'h_forge']]
      },
      h_forge: {
        text: ['The Soul Black Smith\'s. I\'ve seen it once, from a long way off, with a glass to my eye.',
               'That fire isn\'t lava. It\'s blue at the heart, the colour souls go when they burn. Whatever works it isn\'t alive and isn\'t dead, and it doesn\'t need to sleep.',
               'Brask wants it bought. I want it out.']
      },
      ch3: {
        text: ['Twilight wood burns too cool for my fire and too long for my patience. Ironwood, now. Ironwood I could use.',
               'Bring me something from past the seal that bends before it breaks.']
      },
      ch3_end: { same: 'ch3' },
      later: {
        text: ['There\'s a story going round the shifts that the machine under the hills, the one with the barrels for a crown, was cast in the deep forge. The Harbinger, they\'re calling it.',
               '*She puts down the hammer.', 'If that\'s true, somebody built a thing to hunt your kind, and they built it here, in the Nether, at a fire I can see from my roof. I don\'t like that.']
      },
      ch4_ilse: { same: 'later' },
      ch5: {
        text: ['Brask had me cast him forty crossbow prods and a gold lock for his ledger. I did it. It\'s my job.',
               'If you\'re going up after him, take a shield. I know exactly how hard those prods pull.']
      },
      ch5_truth: {
        text: ['*Hesper is quenching a blade over and over, longer than any blade needs.',
               'You\'re made of Storm, says the gossip. Some days the gossip is right.',
               'The fire doesn\'t care what you\'re made of. Neither do I. Bring me metal.']
      },
      ch6: {
        text: ['Every bar I have is on the road to Lanternfall. Nails, hinges, arrowheads, a new gate bar for the south arch.',
               'Talsin wrote me. First letter in eleven years. Two words: "send iron". I sent it.']
      },
      ch6_after: { same: 'ch6' },
      ch7: {
        text: ['End stone doesn\'t melt. I tried. Three days in my best fire and it just sat there, glowing at me like it was owed rent.',
               'Whatever is out there was made by somebody who expected it to last forever. Be careful of things like that.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['Quiet. The shifts are shorter and the fire still burns. Half the haulers have gone home to Lanternfall.',
               'I\'m staying. Somebody has to keep the race running, and Talsin\'s window has a draught.']
      },
      end_toll: {
        text: ['Three shifts, every hand I have, and a hundred strangers from a thousand years ago asking for work.',
               'One of them is a smith. Old style, odd tongs, rivets that sit flat.',
               '*She lowers her voice.', 'He\'s better than me. I\'ve never been so happy to say a thing.']
      }
    }
  },

  gant: {
    name: 'Teodor Gant', title: 'the Broker', color: 'gold',
    hand: 'minecraft:gold_nugget',
    nodes: {
      arrive: {
        text: ['*A wiry man with gold rings in both ears is grunting at a piglin. The piglin grunts back. He laughs, and turns to you.',
               'Gant. I speak pig, as the haulers put it. I prefer "Bastion". The piglins prefer you don\'t speak at all.',
               'The truce is simple. In the Yard, nobody draws steel. Outside, mind your gold: they love it more than they hate you, but only just.'],
        opts: [['How do I trade with them?', 'g_trade'], ['What do they say about me?', 'g_you']]
      },
      ch1: { same: 'arrive' },
      g_trade: {
        text: ['Drop a gold ingot at a piglin\'s feet out in the wild and stand still. It looks, it thinks, it gives you whatever it feels you deserve.',
               'Wear something gold while you do it, or it decides you deserve a crossbow bolt.']
      },
      g_you: {
        text: ['They have a word for Stormborn. It means something like "the ones the gold won\'t stick to".',
               'Whatever you hold, you\'ll lose it in the end, they think: the Storm takes it back. They find it very sad. Then they try to rob you, because if you\'re going to lose it anyway, why not to them?']
      },
      ch2: { same: 'arrive' },
      ch3: {
        text: ['The piglins are nervous. They say a seal broke, and they felt it in their teeth.',
               'They\'re not wrong very often about things they feel in their teeth.']
      },
      ch3_end: { same: 'ch3' },
      later: {
        text: ['The old ones in the bastions have a song about the deep forge. Something about a smith who ate a choir.',
               'I asked them to sing it again and they threw a hoglin at me. That\'s what passes for a "no".']
      },
      ch4_ilse: { same: 'later' },
      ch5: { same: 'later' },
      ch5_truth: {
        text: ['The piglins have stopped calling you "the ones the gold won\'t stick to". They felt something change in you, they say.',
               'Now it\'s a different word. Closer to "the ones who come back for it".',
               'I think it\'s a compliment. I\'m nearly sure.']
      },
      ch6: { same: 'ch5_truth' },
      ch6_after: { same: 'ch5_truth' },
      ch7: { same: 'ch5_truth' },
      ch7_bell: { same: 'ch5_truth' },
      end_silence: {
        text: ['The piglins say the world went quiet in their teeth. They don\'t like it. They\'re trading twice as hard to make up for it.']
      },
      end_toll: {
        text: ['The piglins say something old walked home. They\'ve been leaving gold at the Yard gate for it, which they have never done for anyone.',
               'I don\'t know who it\'s for. I don\'t think they do either.']
      }
    }
  },

  sorrel: {
    name: 'Ma Sorrel', title: 'the Pit Boss', color: 'red',
    hand: 'minecraft:iron_sword',
    extra: [['Marrow\'s winnings. I can take them to her.', 's_purse', 'purse_offer']],
    nodes: {
      s_purse: {
        text: ['*Ma Sorrel reaches under the booth and comes up with a fat purse and six slips of paper tied with string.',
               'Six fights, six wins, every one of them clean. The slips are hers; the purse is hers. Don\'t get ideas.',
               'If she doesn\'t remember winning them, tell her about the third one. Hauler twice her size, and she let him think he had her for a whole minute.'],
        need: 'purse_offer', action: 'purse'
      },
      arrive: {
        text: ['*An old woman with a scar through both eyebrows sits in the booth above the Pit with a slate of odds.',
               'You want work or you want a fight? Same thing, here. The board\'s got the work. The Pit\'s got the fight.',
               'The Ledger settles its quarrels down there, first blood, no killing. Mostly no killing.'],
        opts: [['What kind of work?', 's_work'], ['Who fights in the Pit?', 's_pit']]
      },
      ch1: { same: 'arrive' },
      s_work: {
        text: ['Blazes by the dozen for the foundry\'s rods. Wither skeletons, because the haulers won\'t go near the fortress. Whatever is in the soul sand valley, because nobody who went to look came back to say.',
               'You come back from everything, I hear. That makes you a very good investment.']
      },
      s_pit: {
        text: ['Haulers with a grudge, clerks with a debt, piglins who think the truce has a loophole.',
               'Stormborn, once. She won six in a row and then gave all the money to the infirmary. Captain Marrow. I still have her bet slips.']
      },
      ch2: { same: 'arrive' },
      ch3: { same: 'arrive' },
      ch3_end: { same: 'arrive' },
      later: { same: 'arrive' },
      ch4_ilse: {
        text: ['Marrow\'s back, I hear. Doesn\'t talk much any more.',
               'Tell her Sorrel still has her winnings. Six fights. I don\'t keep money that isn\'t mine; it\'s bad luck in a Pit.']
      },
      ch5: { same: 'arrive' },
      ch5_truth: {
        text: ['*Ma Sorrel looks at you a long time before she says anything.',
               'Storm in a coat, they\'re saying. Well. I\'ve seen what\'s under most coats in this town. You\'re not the worst.'],
        opts: [['What kind of work?', 's_work'], ['Is anyone after me?', 's_price', 'brask_gone']]
      },
      s_price: {
        text: ['*She doesn\'t offer you a slate.',
               'Somebody\'s put a price on you for the Factor. Not much. Brask wasn\'t well liked, but he paid on time, and haulers remember who paid them.',
               'I wouldn\'t take it. But I\'m not the only one with a booth, and you\'re not the only one who comes back.']
      },
      ch6: { same: 'ch5_truth' },
      ch6_after: {
        text: ['You held Lanternfall. Half my haulers have brothers on those walls.',
               '*She tears up a slip of paper and drops it in the brazier.', 'If anybody had a price on you, nobody\'s collecting now.']
      },
      ch7: { same: 'ch6_after' },
      ch7_bell: { same: 'ch6_after' },
      end_silence: {
        text: ['No more Stormborn after you. The Pit\'s going to miss you lot. Best fights we ever had.']
      },
      end_toll: {
        text: ['Ilse came down this morning for her winnings. Six fights. She didn\'t remember a single one of them.',
               'I told her every punch. She laughed in all the right places.']
      }
    }
  },

  ledger_guard: {
    name: 'Ledger Guard', title: '', color: 'gray',
    hand: 'minecraft:crossbow',
    armor: ['minecraft:golden_boots', 'minecraft:iron_leggings', 'minecraft:iron_chestplate', 'minecraft:golden_helmet'],
    random: [
      'Tithe\'s at the Exchange. Don\'t make me walk you there.',
      'Gold on your head keeps the piglins sweet. Gold in your pocket keeps me sweet.',
      'Ghast over the north wall last night. Cried for an hour, then wandered off. Gives me the shivers every time.',
      'Mind the race in the foundry. We lost a hauler\'s boots in it last week. Just the boots.',
      'The road south goes back to the portal. Stay on the basalt; the netherrack bites.',
      'Saw a Stormborn walk out of a lava lake once. Burned to the bone, still walking. The bell got him, I suppose.'
    ]
  },

  hauler: {
    name: 'Hired Hand', title: '', color: 'gray',
    random: [
      'Twelve hours on the cranes and a bunk that smells like the last man. Best job I ever had.',
      'You\'re the Ninth? My cousin says you\'re taller.',
      'Don\'t drink at the Cooled Slag after the third bell. Cutch waters it, and then he un-waters it.',
      'The Ledger pays on time. Nobody else down here does anything on time.',
      'Ma Sorrel\'s got a fight tonight. Two clerks and one ledger. Should be bloody.',
      'If you hear the Exchange bell, get off the street. It means the quartz carts are coming through, and they don\'t stop.',
      'Gant says the piglins like you. I wouldn\'t trust that further than you can throw a hoglin.',
      'Hesper burned her apron again. Third this month. She says the fire is in a mood.',
      'There\'s a hymn the Choir sings up in Lanternfall about the Nether. It\'s all wrong. It\'s much hotter than that.'
    ]
  },

  slag_keeper: {
    name: 'Old Cutch', title: 'of the Cooled Slag', color: 'gold',
    random: [
      'What\'ll it be? We\'ve got ale, darker ale, and something Hesper distils out of the foundry that I don\'t serve to anyone I like.',
      'Pay first. You lot come back from the dead, but your tabs don\'t.',
      'Rooms upstairs. Clean sheets on the second floor. On the first floor, "clean" is a matter of opinion.',
      'Captain Marrow used to drink here. Never paid either. I let her. She brought my boy home once.'
    ]
  },

  piglin_trader: {
    name: 'Piglin', title: '', color: 'gold',
    random: [
      'Hrrnk. (It sniffs your pockets, then looks at you with deep disappointment.)',
      'Grrk-ahh. (It points at your gear, then at its own gold, and shakes its head.)',
      'Snrrk. (It holds up one gold nugget, very slowly, like a test.)',
      'Hrnn. (It pats the truce post twice and glares at you.)'
    ]
  },

  // ---------------------------------------------------------------- Duskmere Court, the old world's royal court in
  // the Twilight Forest, stopped at the moment the sun set (arpg_realm_towns.js). Eight awake among forty frozen
  // courtiers. The first Ur-Ghast kill on the server turns every frozen head toward the Dark Tower, and the
  // Seneschal finally says it (ghast_dead / ghast_alive, arpg_duskmere_story.js; a node's `alt` swaps it).
  seneschal: {
    name: 'Ambrose Hale', title: 'Seneschal of the Court', color: 'darkPurple',
    hand: 'minecraft:clock',
    nodes: {
      arrive: { same: 'ch3' },
      ch1: { same: 'ch3' },
      ch2: { same: 'ch3' },
      ch3: {
        text: ['*A tall old man in a black coat with silver at the cuffs steps out from between two courtiers who do not move.',
               'A guest. How irregular. You will forgive the hour; it has been evening for some time.',
               'Ambrose Hale, Seneschal. The court is in session. Her Majesty is momentarily absent. Do not touch the guests.'],
        opts: [['What is this place?', 'sn_court'], ['Why is nobody moving?', 'sn_still'], ['Where is the Queen?', 'sn_queen', 'ghast_alive']],
        alt: ['ghast_dead', 'later']
      },
      sn_court: {
        text: ['Duskmere. The Court of the Long Evening, as the heralds had it, before the heralds stopped.',
               'The palace, the pool, the lantern gardens, the servants\' lane, the chapel. All in order. I see to it personally.',
               '*He straightens a courtier\'s collar. The courtier does not thank him.']
      },
      sn_still: {
        text: ['They are waiting for the sun to finish setting. It is taking a little longer than usual.',
               'When it does, there will be the evening dance, and then supper, and everybody will laugh at the joke Lord Assery was in the middle of.',
               '*He says it the way a man says a prayer he has said so often that the words have worn smooth.']
      },
      sn_queen: {
        text: ['Her Majesty went down to see to the bell. She gave me the keys and said, "Hold the court, Ambrose. I won\'t be long."',
               'We remain at our posts until relieved.',
               '*Far off, past the trees, something in the Dark Tower is crying. He does not turn his head.']
      },
      ch3_end: {
        text: ['You have been to the swamp. There is mud on you, and something else. You have read a wall.',
               'Please don\'t tell me what was on it. The court is in session. One keeps a certain tone.'],
        opts: [['Why is nobody moving?', 'sn_still'], ['Where is the Queen?', 'sn_queen', 'ghast_alive'], ['What is crying in the tower?', 'sn_tower', 'ghast_alive']],
        alt: ['ghast_dead', 'later']
      },
      sn_tower: {
        text: ['That is the Queen\'s mourner. A court has offices nobody remembers the use of until they are needed. Hers was needed.',
               'It weeps for the court, Stormborn. Every evening. Which is to say: always.',
               'I have asked it to stop. It is the only member of the household who does not take my instructions.']
      },
      // The Ur-Ghast is dead (for this player at `later`, or for anyone's world through `alt`).
      later: {
        text: ['*The Seneschal is standing at the edge of the pool. Every courtier in the court has turned to face the Dark Tower, and so has he.',
               'It stopped. I have heard it every evening for a thousand years and it stopped, and they all turned round at once, as if someone had called the time.',
               'The sun is not coming back. It went down over the court and it is not coming back up.',
               '*He says it very carefully, the way you set down something heavy you have carried too long.'],
        opts: [['Why did they turn?', 'sn_heads', 'ghast_dead'], ['Where did the Queen go?', 'sn_below']]
      },
      sn_heads: {
        text: ['The mourner was the last thing in the world still grieving for them. While it wept, they could go on waiting. A court does not leave while someone is still crying at the door.',
               'Now nobody is. So they are looking to see where it went.',
               'I would like to think they will follow it. I would like to think a great many things.']
      },
      sn_below: {
        text: ['Down, to ring the last bell herself, so the grey would follow her down and not out. The archivist wrote it, and I signed beneath him.',
               'We cut the doors to the other realms and set keepers on the seals, to starve the grey. You have been breaking them. I noticed.',
               '*He does not sound angry. He sounds like a man reading a bill.']
      },
      ch4_ilse: {
        text: ['There is talk of a woman out of the quiet city, with a bell on her pages. A bell the size of a hill.',
               'We had a smaller one in the chapel. Her Majesty had the mark cut over the door: the bell in its circle. A promise never to ring it.',
               'It is still there. I polish it on Thursdays. It has been a long Thursday.']
      },
      ch5: { same: 'later' },
      ch5_truth: {
        text: ['So now you know what you are. A piece of the grey in a borrowed coat, walking home ahead of the rest.',
               'Some of my courtiers have family in that grey. Had. Have. I find the tenses have stopped behaving.',
               'If you see a page in green livery out there with a bad laugh, tell him the Seneschal wants a word. Gently.']
      },
      ch6: {
        text: ['*The Seneschal has taken the keys off his belt and is holding them, as if deciding whether to put them down.',
               'The grey is moving. Even here I can feel it, through the floor, like a cart going past outside.',
               'Your town rang a bell. Of course it did. Everybody does, in the end.']
      },
      ch6_after: {
        text: ['Your town held. Good. I am told it is a trade town, with a market and a bell and people who argue about the price of rope.',
               'Duskmere was like that once. Before it was beautiful.']
      },
      ch7: {
        text: ['The first bell. Out past everything, where the stars go thin. Her Majesty went down to it and never came back up.',
               'If you find anything of her there, a ring, a glove, a page, I would be obliged. Not for the court. For me.']
      },
      ch7_bell: { same: 'ch7' },
      end_silence: {
        text: ['*The Seneschal stands on the palace steps in front of forty courtiers, all looking at the tower.',
               'I relieved them this morning. Read it out properly, the old form, the court is dismissed with Her Majesty\'s thanks.',
               'Nobody moved. I said it anyway. Somebody had to.',
               'I find I am going to stay. Somebody has to keep the lamps lit, and Pell is getting old.']
      },
      end_toll: {
        text: ['Somebody walked out of the grey this morning, up the long pool, and asked for the Seneschal.',
               'It was the Seneschal. Mine. The one before me. He looked at the court, and at me, and said "Ambrose, you\'ve let the hedges go."',
               '*He laughs. It is clearly the first time in a long while.',
               'The sun has not come back. But the dance has started anyway. Lord Assery finished his joke. It was not very good.']
      }
    }
  },

  lamplighter: {
    name: 'Pell', title: 'the Lamplighter', color: 'gold',
    hand: 'minecraft:lantern',
    nodes: {
      arrive: { same: 'ch3' },
      ch1: { same: 'ch3' },
      ch2: { same: 'ch3' },
      ch3: {
        text: ['*A bent little man on a ladder is lighting a lamp that is already lit.',
               'Pell. Lamps. Two hundred and twelve of them, pool to palace. I light them at sunset.',
               'It is always sunset. So I am always lighting them.'],
        opts: [['Don\'t you ever stop?', 'l_stop'], ['What happens if one goes out?', 'l_out']],
        alt: ['ghast_dead', 'later']
      },
      ch3_end: { same: 'ch3' },
      l_stop: {
        text: ['I stopped once. Sat down at the end of the lane and closed my eyes, just to rest them.',
               'When I opened them the grey was at the garden wall, looking in. Very polite. Waiting to be asked.',
               'I got up. I\'ve not sat down since.']
      },
      l_out: {
        text: ['Nothing, yet. I\'ve not let one.',
               '*He considers the lamp in front of him, which is burning perfectly.', 'This one looked like it was thinking about it.']
      },
      later: {
        text: ['*Pell is sitting on the bottom rung of his ladder. The lamps are still lit.',
               'The crying stopped and they all turned round, and I nearly dropped my pole.',
               'Lit the lot anyway. Habit. Then I sat down. The grey didn\'t come. I think it\'s busy somewhere else.']
      },
      ch4_ilse: { same: 'later' },
      ch5: { same: 'later' },
      ch5_truth: { same: 'later' },
      ch6: {
        text: ['The grey\'s moving. Not here. Somewhere with a bell.',
               'Light a lamp for me when you get there. It doesn\'t help. It\'s just polite.']
      },
      ch6_after: { same: 'ch6' },
      ch7: { same: 'ch6' },
      ch7_bell: { same: 'ch6' },
      end_silence: {
        text: ['The Seneschal says he\'ll take a turn with the pole, so I can rest.',
               'He lit one lamp and burned his cuff. I\'ll keep going a while yet.']
      },
      end_toll: {
        text: ['My daughter walked up the lane this morning. She was nine when the sun went down, and she\'s nine now.',
               '*He has let three lamps go out. He does not seem to have noticed.']
      }
    }
  },

  court_tailor: {
    name: 'Mistress Lisle', title: 'Tailor to the Court', color: 'lightPurple',
    hand: 'minecraft:shears',
    nodes: {
      arrive: { same: 'ch3' },
      ch1: { same: 'ch3' },
      ch2: { same: 'ch3' },
      ch3: {
        text: ['*A woman with pins in her mouth is letting out the hem of a courtier who has been standing in the same curtsey for a thousand years.',
               'Mm. Don\'t mind me. Lady Venna\'s been in that dress since the sun went down and it shows.',
               'Dust gets into silk. You\'d think time stopping would be gentler on a hem.'],
        opts: [['Can you mend my coat?', 't_coat'], ['Who are they all?', 't_who']],
        alt: ['ghast_dead', 'later']
      },
      ch3_end: { same: 'ch3' },
      t_coat: {
        text: ['*She looks at your coat for a long time without touching it.',
               'Stormborn cut. It goes grey at the seams, yours. That isn\'t dirt; that\'s where it\'s coming through.',
               'I can mend the cloth. I can\'t mend the rest.']
      },
      t_who: {
        text: ['Everybody who mattered on the evening it stopped. Lords, ladies, two ambassadors, a poet nobody liked, the Queen\'s dancing master.',
               'And the people who dressed them, which is me, and the people who fed them, which is the lane. We were the ones still moving when it happened. I don\'t know why.']
      },
      later: {
        text: ['They turned. All of them at once, and every seam I\'d mended for a thousand years strained in the same direction.',
               'Lady Venna\'s looking at the tower now. I\'ve had to take her in at the neck.',
               '*She bites off a thread.', 'I keep thinking she\'ll say thank you.']
      },
      ch4_ilse: { same: 'later' },
      ch5: { same: 'later' },
      ch5_truth: {
        text: ['Grey at the seams. I told you. I\'m a tailor; I know when something\'s been turned inside out and sewn back.',
               'Wear it well. It\'s the only one you\'ve got.']
      },
      ch6: { same: 'later' },
      ch6_after: { same: 'later' },
      ch7: { same: 'later' },
      ch7_bell: { same: 'later' },
      end_silence: {
        text: ['I\'m making them travelling clothes. All forty. In case.',
               'Nobody\'s asked for them. I don\'t make clothes for people who ask.']
      },
      end_toll: {
        text: ['Lady Venna finished her curtsey this morning and asked who had been at her hem.',
               'I said I had, for a thousand years. She said the left side was uneven. She\'s right. I\'ve never been happier to be told off.']
      }
    }
  },

  court_gardener: {
    name: 'Hobb', title: 'the Under-Gardener', color: 'darkGreen',
    hand: 'minecraft:iron_hoe',
    nodes: {
      arrive: { same: 'ch3' },
      ch1: { same: 'ch3' },
      ch2: { same: 'ch3' },
      ch3: {
        text: ['*A broad man in a leather apron is deadheading roses in the lantern gardens, very slowly, one at a time.',
               'Hobb. Under-gardener. The head gardener\'s out in the forest these days, on the old courtyard.',
               'Got a bit big for the job. Still keeps a lovely hedge.'],
        opts: [['The head gardener is the Naga?', 'g_naga'], ['Do the flowers grow here?', 'g_grow']],
        alt: ['ghast_dead', 'later']
      },
      ch3_end: { same: 'ch3' },
      g_naga: {
        text: ['That\'s a rude word for him. He was a good gardener. Then he was a big one. Then a long one.',
               'If you\'ve been in his courtyard and come out, you\'ve hurt him. I know. I can tell by the hedges.',
               '*He doesn\'t look up from the roses.', 'He was pruning for her. Still is. Somebody should have told him to stop.']
      },
      g_grow: {
        text: ['No. Nothing grows at dusk. Nothing dies either. I deadhead them out of respect.',
               'Every rose in this garden opened the evening the sun went down. I\'ve taken the same rose off that bush eleven thousand times. It\'s always back by morning. There isn\'t a morning.']
      },
      later: {
        text: ['The roses dropped. All at once, when the crying stopped. Every petal in the garden on the ground.',
               '*He holds up a bare stem.', 'There\'s a bud on it. First new thing in this garden in a thousand years.',
               'I don\'t know what it\'s going to be. I\'m frightened to find out. I\'m going to watch it anyway.']
      },
      ch4_ilse: { same: 'later' },
      ch5: { same: 'later' },
      ch5_truth: { same: 'later' },
      ch6: { same: 'later' },
      ch6_after: {
        text: ['It\'s a rose. Grey, mostly. A bit of red at the heart.',
               'I didn\'t plant it. It grew anyway. I\'m told that\'s how most things go.']
      },
      ch7: { same: 'ch6_after' },
      ch7_bell: { same: 'ch6_after' },
      end_silence: {
        text: ['Still grey, still growing. Slowly.', 'Quiet suits a garden. I\'d forgotten.']
      },
      end_toll: {
        text: ['The head gardener came home. Small again. Bit muddy. Said he\'d had the strangest dream about a courtyard.',
               'I didn\'t tell him. I gave him a pair of shears.']
      }
    }
  },

  court_trader: {
    name: 'Quillon Vey', title: 'Purveyor to the Court', color: 'aqua',
    hand: 'minecraft:emerald',
    nodes: {
      arrive: { same: 'ch3' },
      ch1: { same: 'ch3' },
      ch2: { same: 'ch3' },
      ch3: {
        text: ['*A neat man behind a counter laid with ironwood, steeleaf and a naga scale under glass smiles at you like a debt about to be paid.',
               'A customer! The first in, ah, quite some time. Quillon Vey, purveyor to the court. Everything the forest grows, I sell.',
               'Nobody here buys. They\'re very still. But the stock must be kept, Stormborn. That\'s what a purveyor is.'],
        opts: [['What do you have?', 'v_stock'], ['Does the Ledger know you\'re here?', 'v_ledger']],
        alt: ['ghast_dead', 'later']
      },
      ch3_end: { same: 'ch3' },
      v_stock: {
        text: ['Ironwood, which bends before it breaks. Steeleaf, which doesn\'t. Fiery blood from the swamp, if you can stand the smell. Scales from the gardener, shed, not taken.',
               'Bring me what the forest gives you, and I\'ll tell you what the court would have paid for it. It\'s a great deal. The court is very rich. And very still.']
      },
      v_ledger: {
        text: ['A Ledger? Like a book?',
               '*You explain. His eyes go bright.', 'A whole town that only buys and sells. Oh, I should like to meet them. Tell them Duskmere is open. Tell them we take gold, and we\'re not fussy about the century.']
      },
      later: {
        text: ['*Quillon has turned to face the tower too, then caught himself and turned back to the counter.',
               'Habit. Everyone else did it. One doesn\'t like to stand out at court.',
               'Business is unchanged. The forest still grows. The court still doesn\'t buy. Can I interest you in some ironwood?'],
        opts: [['What do you have?', 'v_stock'], ['Does the Ledger know you\'re here?', 'v_ledger']]
      },
      ch4_ilse: { same: 'later' },
      ch5: { same: 'later' },
      ch5_truth: { same: 'later' },
      ch6: { same: 'later' },
      ch6_after: { same: 'later' },
      ch7: { same: 'later' },
      ch7_bell: { same: 'later' },
      end_silence: {
        text: ['A woman from the Ledger came. Odile something. She bought my entire stock and asked if I\'d consider a branch office.',
               'I said I\'d consider it. I have been considering it for six days. It\'s the most exciting thing that\'s happened in a thousand years.']
      },
      end_toll: {
        text: ['Customers! Real ones, breathing, with purses, from before the sun went down. They all want their old orders filled.',
               'I have a backlog of a thousand years. I could weep. I am weeping. Excuse me.']
      }
    }
  },

  court_enchanter: {
    name: 'Magister Aubel', title: 'Court Enchanter', color: 'blue',
    hand: 'minecraft:enchanted_book',
    nodes: {
      arrive: { same: 'ch3' },
      ch1: { same: 'ch3' },
      ch2: { same: 'ch3' },
      ch3: {
        text: ['*An old woman in blue sits in a study full of books that are all open at the same page.',
               'Aubel. I enchant things. The court\'s swords, the court\'s mirrors, once a very ambitious hat.',
               'And, if you must know, the court. Somebody had to hold it still. I was the somebody.'],
        opts: [['You froze them?', 'e_froze'], ['Can you enchant for me?', 'e_work']],
        alt: ['ghast_dead', 'later']
      },
      ch3_end: { same: 'ch3' },
      e_froze: {
        text: ['I held them. There\'s a difference. Frozen is cold. Held is a hand on your shoulder.',
               'The grey was at the gate and the Queen had gone down, and the Seneschal said "Can you keep them, Aubel, until she\'s back?" So I kept them.',
               '*She looks at the open books.', 'I didn\'t ask how long. One doesn\'t, at court.']
      },
      e_work: {
        text: ['Bring me lapis and something worth the trouble. I don\'t do boots; feet are undignified.',
               'Everything I make here comes out a little slow. Don\'t mind it. It\'s the light.']
      },
      later: {
        text: ['*Every book in the study has turned a page on its own.',
               'I felt it go. The mourner, out in the tower. It was the knot at the end of the thread. When it stopped crying, my spell had nothing left to hold on to.',
               'They\'re still standing. They\'re not held any more. They\'re choosing to.'],
        opts: [['Can you enchant for me?', 'e_work']]
      },
      ch4_ilse: { same: 'later' },
      ch5: { same: 'later' },
      ch5_truth: { same: 'later' },
      ch6: { same: 'later' },
      ch6_after: { same: 'later' },
      ch7: { same: 'later' },
      ch7_bell: { same: 'later' },
      end_silence: {
        text: ['I\'ve closed the books. All of them. First time in a thousand years.',
               'My hands don\'t know what to do. I\'ve taken up knitting. It\'s very bad knitting.']
      },
      end_toll: {
        text: ['They\'re moving. Not because of me. Because they want to. Lord Assery stepped on my foot this morning.',
               'I\'ve never been so glad of a bruise.']
      }
    }
  },

  court_servant: {
    name: 'Servant', title: '', color: 'gray',
    random: [
      'Supper\'s at the usual hour. The usual hour is "after sunset". We\'re still waiting.',
      'Mind Lord Assery. He\'s been halfway through a joke for a thousand years and he leans.',
      'I polish the silver for a supper that never comes. Somebody\'s got to be ready.',
      'The Seneschal checks the lamps twice an evening. It\'s been one evening. You do the sums.',
      'Don\'t step in the pool. It shows the sky as it was. Some people don\'t come out of it the same.',
      'There\'s a bell carved over the chapel door, inside a circle. Her Majesty had it cut the day she went down. Nobody goes in.',
      'Pell lit my lamp three times this morning. There isn\'t a morning. You know what I mean.',
      'The Queen\'s mourner cried all night. It always cries all night. It\'s always night.',
      'Stormborn, aren\'t you? We had some of your lot through, a year back. Their captain didn\'t stop for tea.'
    ]
  },

  court_warden: {
    name: 'Court Warden', title: '', color: 'gray',
    hand: 'minecraft:iron_sword',
    armor: ['minecraft:chainmail_boots', 'minecraft:chainmail_leggings', 'minecraft:chainmail_chestplate', 'minecraft:chainmail_helmet'],
    random: [
      'Name and business. No, don\'t bother. Nobody\'s come in for a thousand years and nobody\'s been turned away.',
      'Keep to the paths. The courtiers don\'t mind being walked round. They mind being walked into.',
      'The grey came to this gate once. Stood there, very polite, waiting to be asked in. I didn\'t ask.',
      'Don\'t look at the lanterns too long. They burn the same as they did that evening. It makes your eyes think it\'s still then.',
      'Something in the Dark Tower cries every night. The Seneschal says it\'s family. I don\'t ask whose.',
      'Captain Marrow came through this gate with her crew. Nine of them. She bowed to the court on the way past. Only one who ever has.',
      'If the courtiers ever move, I\'m to ring for the Seneschal. I\'ve had the cord in my hand a thousand years. Never pulled it.'
    ]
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
  },
  old_choir: {
    title: 'Hymn of the Old Choir', author: 'the old Choir',
    pages: [
      'A hymn sheet, very old, copied many times. Three parts, written one above another.\n\nA note in the margin, in Fen\'s hand: "This is not a hymn."',
      'FIRST VOICE: Sing low, sing long, sing over the bell.\nSECOND VOICE: Never let it ring.\nTHIRD VOICE: Never let it ring.',
      'Sing until the road forgets us. Sing until the drowned forget the way. Sing until there is nothing of us left but singing.',
      'At the bottom, in a different, later hand: "We are still singing. We cannot remember why. Come and stop us. Please."'
    ]
  },
  last_ringer: {
    title: 'The Last Ringer\'s Log', author: 'the bellwright',
    pages: [
      'Day one. The others have gone up into the sky in the boats. I said someone has to stay and ring.\n\nThey said the bell has rung enough. They are wrong. My husband is not home yet.',
      'Day forty. They come out of the grey every time I ring. Not him. Never him. Pieces of people, wearing faces.\n\nI keep ringing.',
      'Day I do not know. I died today, at the rope. The bell rang, and I walked back out of the grey, and I took up the rope again.\n\nI have wings now. I do not remember growing them.',
      'Whoever reads this: I cannot stop. I have tried. If you can, stop me. Then decide, better than I did, what the bell is for.'
    ]
  }
}
