// Tactical dossiers for all 41 Battleworld lands:
//   rules: Doom's Law & local rules   ratings: danger / magicTech / loyalty (0-100)
//   compare: Origin World vs. Battleworld (with original-era artwork)   relations: border tensions, wars & alliances
//   factions: per-character role tag   alsoIn: cross-links to other domains where this character appears

export const FACTIONS = {
  baron: 'Baron / Ruler',
  thor: 'Thor Corps',
  rebel: 'Rebel',
  hero: 'Hero',
  villain: 'Villain',
  wildcard: 'Wildcard',
};

export const RELATION_KINDS = {
  war: 'Active War',
  rivalry: 'Rivalry',
  alliance: 'Alliance',
  exile: 'Exile Route',
  border: 'Connected',
};

export const LAND_DOSSIERS = {
  1: {
    rules: [
      'No ordinary traveler survives the gamma wilds without a guide or heavy armor.',
      'Only the strongest Hulk holds the Mud Throne; succession is settled in blood.',
      "Gladiators from Doomstadt's Killiseum are sent here as a death sentence—or a hunt.",
    ],
    ratings: {
      danger: 94,
      magicTech: 62,
      loyalty: 35,
    },
    compare: {
      originTitle: 'Planet Hulk (2006)',
      origin:
        'Bruce Banner was exiled by the Illuminati to the alien world of Sakaar, where he became a gladiator and overthrew the Red King.',
      twist:
        "Doom turned Sakaar's gladiator myth into a savage, gamma-soaked Hulk wilderness ruled by a Hulk Red King—and sent gladiator Steve Rogers riding Devil Dinosaur to kill him.",
      originImg: 'greenland-origin.webp',
      originLabel: 'Incredible Hulk #92 (2006)',
      originW: 600,
      originH: 792,
    },
    relations: [
      {
        land: 19,
        kind: 'exile',
        note: "Doomstadt's Killiseum dispatches gladiators like the Captain into Greenland on suicide contracts.",
      },
      {
        land: 2,
        kind: 'border',
        note: "Neighbors Dystopia across the northern wastes—two rival Hulk kingdoms eyeing each other's borders.",
      },
      {
        land: 25,
        kind: 'border',
        note: 'Shares the prehistoric legacy of Devil Dinosaur with the Valley of Flame.',
      },
    ],
    factions: ['hero', 'hero', 'wildcard', 'baron', 'rebel'],
    alsoIn: [
      [
        [6, 'Steve Rogers'],
        [17, 'Little Captain America'],
        [22, 'Steve Rogers'],
      ],
      [[25, 'Devil Dinosaur']],
      [
        [2, 'The Maestro'],
        [6, 'Doctor Banner'],
        [17, 'Little Hulk'],
        [20, 'Hulk'],
      ],
      [],
      [],
    ],
  },
  2: {
    rules: [
      'Every citizen of Dystopia City owes total obedience and labor to the Maestro.',
      "Possessing pre-collapse weapons or tech without the Maestro's seal means execution.",
      'Crossing borders is forbidden—though the Maestro secretly hunts weapons to challenge Doom himself.',
    ],
    ratings: {
      danger: 88,
      magicTech: 72,
      loyalty: 15,
    },
    compare: {
      originTitle: 'Future Imperfect (1992)',
      origin:
        "An older, radiation-mad Bruce Banner survived nuclear war to rule Earth's last city as the tyrannical Maestro.",
      twist:
        "On Battleworld, Dystopia is a sanctioned barony, the rebel 'Thing' is secretly General Thunderbolt Ross, and the Maestro plots to steal the Destroyer armor to dethrone Doom.",
      originImg: 'dystopia-origin.webp',
      originLabel: 'Future Imperfect #1 (1992)',
      originW: 663,
      originH: 969,
    },
    relations: [
      {
        land: 19,
        kind: 'rivalry',
        note: 'The Maestro openly schemes to overthrow God Emperor Doom and claim all of Battleworld.',
      },
      {
        land: 1,
        kind: 'border',
        note: "Borders Greenland's wild Hulk hordes across the harsh northern frontier.",
      },
    ],
    factions: ['baron', 'rebel', 'rebel'],
    alsoIn: [
      [
        [1, 'Doc Green'],
        [6, 'Doctor Banner'],
        [17, 'Little Hulk'],
        [20, 'Hulk'],
      ],
      [],
      [],
    ],
  },
  3: {
    rules: [
      'Survival of the fittest is law: the weak are culled, and humans are second-class subjects.',
      'Mutants who defy Apocalypse are hunted by the Four Horsemen and the Infinites.',
      'Unauthorized genetic research—especially the Legacy Virus—is punishable by erasure.',
    ],
    ratings: {
      danger: 90,
      magicTech: 68,
      loyalty: 40,
    },
    compare: {
      originTitle: 'Age of Apocalypse (1995)',
      origin:
        'A time-travel accident killed young Charles Xavier, letting Apocalypse conquer North America while Magneto led the X-Men.',
      twist:
        "Doom preserved Apocalypse's empire as a permanent Battleworld domain where the Legacy Virus and the Phoenix Force push both sides toward extinction.",
      originImg: 'domain-of-apocalypse-origin.webp',
      originLabel: 'X-Men: Alpha #1 (1995)',
      originW: 328,
      originH: 500,
    },
    relations: [
      {
        land: 31,
        kind: 'border',
        note: "Old Man Logan's forbidden border crossing leads him straight past Apocalypse's iron patrols.",
      },
      {
        land: 29,
        kind: 'rivalry',
        note: 'Represents the dark mirror of Monarchy of M—mutant supremacy through brutality rather than royalty.',
      },
    ],
    factions: ['baron', 'rebel', 'rebel', 'villain', 'wildcard'],
    alsoIn: [
      [],
      [
        [29, 'King Magnus'],
        [32, 'Magneto'],
      ],
      [],
      [],
      [],
    ],
  },
  4: {
    rules: [
      'All citizens bow to Khonshu in person; questioning the Moon God is heresy.',
      'Mutants are legally enslaved to build temples and serve the priesthood.',
      'The Moon Knights enforce lunar law—and hide their lycanthropic curse from outsiders.',
    ],
    ratings: {
      danger: 82,
      magicTech: 18,
      loyalty: 65,
    },
    compare: {
      originTitle: 'Ancient Egypt & Moon Knight Mythos',
      origin:
        "Khonshu worked from the shadows as a distant, ambiguous patron god speaking only through Marc Spector's fractured mind.",
      twist:
        "In Battleworld's Egyptia, Khonshu rules openly as a living god-baron with an order of werewolf Moon Knights and enslaved X-Men.",
      originImg: 'egyptia-origin.webp',
      originLabel: 'Moon Knight #1 (1980)',
      originW: 640,
      originH: 983,
    },
    relations: [
      {
        land: 19,
        kind: 'alliance',
        note: 'Khonshu maintains strict order and tribute to Doomstadt so Doom leaves his temple kingdom untouched.',
      },
      {
        land: 30,
        kind: 'border',
        note: 'Like the Sentinel Territories, Egyptia treats mutants as prisoners rather than citizens.',
      },
    ],
    factions: ['baron', 'wildcard', 'rebel', 'rebel', 'rebel', 'rebel'],
    alsoIn: [
      [],
      [],
      [
        [17, 'Little Wolverine'],
        [30, 'Wolverine'],
        [31, 'Old Man Logan'],
        [32, 'Wolverine'],
        [33, 'Wolverine'],
      ],
      [
        [30, 'Colossus'],
        [37, 'Colossus'],
      ],
      [
        [11, 'Kitty'],
        [30, 'Kitty Pryde'],
      ],
      [[37, 'Nightcrawler']],
    ],
  },
  5: {
    rules: [
      'Breathing unfiltered air is fatal—every citizen must wear Stark-built armor at all times.',
      'Stark Industries holds a legal monopoly over life-support suits and upgrades.',
      'Investigating the origin of the airborne virus is strictly forbidden by Baron Stark.',
    ],
    ratings: {
      danger: 76,
      magicTech: 98,
      loyalty: 58,
    },
    compare: {
      originTitle: 'Armor Wars (1987)',
      origin:
        'Tony Stark hunted down villains and heroes who stole his Iron Man blueprints to keep his tech out of the wrong hands.',
      twist:
        'Doom turned the entire domain into an armored city trapped by a mystery virus—where James Rhodes is a Thor detective investigating a Stark family murder.',
      originImg: 'technopolis-origin.webp',
      originLabel: 'Iron Man #225 (1987)',
      originW: 720,
      originH: 1112,
    },
    relations: [
      {
        land: 14,
        kind: 'alliance',
        note: "Technopolis's Sheriff James Rhodes answers directly to Doomgard's Thor Corps.",
      },
      {
        land: 19,
        kind: 'exile',
        note: "When Baron Tony Stark's crime is exposed, Doom strips him of Technopolis.",
      },
    ],
    factions: ['baron', 'villain', 'thor', 'hero', 'hero', 'villain'],
    alsoIn: [
      [
        [6, 'Tony Stark'],
        [17, 'Little Iron Man'],
        [20, 'Tony Stark'],
        [22, 'Tony Stark'],
      ],
      [],
      [],
      [],
      [],
      [[6, 'Wilson Fisk']],
    ],
  },
  6: {
    rules: [
      "Mayor Wilson Fisk and the Roxxon men control the town's bank, saloon, and river dam.",
      "Standing up to Fisk's hired guns usually ends in a shallow grave outside Timely.",
      'Frontier justice rules the canyon—unless Sheriff Steve Rogers pins on the star.',
    ],
    ratings: {
      danger: 72,
      magicTech: 54,
      loyalty: 50,
    },
    compare: {
      originTitle: 'Classic Marvel Universe (1961)',
      origin: "Marvel's heroes debuted in modern New York City amid Cold War science and cosmic threats.",
      twist:
        'Valley of Doom rewinds the entire Marvel cast to an 1872 Wild West boomtown where Steve Rogers is an honest sheriff and Tony Stark is a drunken tinkerer.',
      originImg: 'valley-of-doom-origin.webp',
      originLabel: 'Classic Marvel (1961)',
      originW: 720,
      originH: 1017,
    },
    relations: [
      {
        land: 39,
        kind: 'exile',
        note: "Valley of Doom's gentle 1872 inventor Hank Pym is exiled across the Shield into Ultron's Perfection.",
      },
      {
        land: 31,
        kind: 'border',
        note: "Shares dusty western badlands vibes with Old Man Logan's Wastelands.",
      },
    ],
    factions: ['hero', 'rebel', 'hero', 'hero', 'hero', 'baron', 'villain'],
    alsoIn: [
      [
        [1, 'The Captain'],
        [17, 'Little Captain America'],
        [22, 'Steve Rogers'],
      ],
      [],
      [
        [5, 'Tony Stark'],
        [17, 'Little Iron Man'],
        [20, 'Tony Stark'],
        [22, 'Tony Stark'],
      ],
      [],
      [
        [1, 'Doc Green'],
        [2, 'The Maestro'],
        [17, 'Little Hulk'],
        [20, 'Hulk'],
      ],
      [[5, 'The Kingpin']],
      [],
    ],
  },
  7: {
    rules: [
      "Nearly every citizen obeys the Spider-Queen's hive mind as a mutated Man-Spider.",
      "Uninfected humans are hunted on sight and dragged to the Queen's silk cocoons.",
      "Only Agent Venom's tiny underground resistance still defies the arachnid throne.",
    ],
    ratings: {
      danger: 89,
      magicTech: 58,
      loyalty: 48,
    },
    compare: {
      originTitle: 'Spider-Island (2011)',
      origin:
        'A spider-virus gave Manhattan wall-crawling powers before turning citizens into monsters, until Peter Parker cured everyone.',
      twist:
        'Here Spider-Man lost. The Spider-Queen rules Manhattan permanently, forcing Agent Venom to cure heroes by mutating them into werewolves, vampires, and lizards instead.',
      originImg: 'spider-island-origin.webp',
      originLabel: 'Spider-Island (2011)',
      originW: 720,
      originH: 1092,
    },
    relations: [
      {
        land: 8,
        kind: 'border',
        note: 'One of several alternate Manhattans stitched into Battleworld alongside The Regency and Arachnia.',
      },
      {
        land: 16,
        kind: 'border',
        note: 'Neighbors Arachnia—two very different spider-ruled New Yorks.',
      },
    ],
    factions: ['baron', 'rebel', 'hero', 'rebel', 'rebel', 'wildcard'],
    alsoIn: [
      [],
      [],
      [
        [8, 'Peter Parker'],
        [18, 'Spider-Man'],
        [20, 'Peter Parker'],
        [22, 'Peter Parker'],
      ],
      [],
      [[39, 'Vision']],
      [],
    ],
  },
  8: {
    rules: [
      "Superpowers are outlawed: anyone displaying abilities is detained by the Regent's forces.",
      'Citizens are scanned constantly at schools and checkpoints for latent power signatures.',
      "The Regent personally harvests the powers of every captured hero to maintain 'peace'.",
    ],
    ratings: {
      danger: 74,
      magicTech: 82,
      loyalty: 68,
    },
    compare: {
      originTitle: 'Spider-Man: One More Day (2007)',
      origin: "Peter Parker and Mary Jane's marriage was erased in mainstream continuity, leaving Peter a solo hero.",
      twist:
        'In The Regency, Peter and MJ stayed married and had daughter Annie—forcing Peter to hang up the webs until the Regent comes after his family.',
      originImg: 'the-regency-origin.webp',
      originLabel: 'ASM Annual #21 (1987)',
      originW: 640,
      originH: 983,
    },
    relations: [
      {
        land: 7,
        kind: 'border',
        note: 'Sits next to Spider-Island as a starkly cleaner, police-state version of Manhattan.',
      },
      {
        land: 20,
        kind: 'border',
        note: 'Borders the chaotic double-New York of Kingdom of Manhattan.',
      },
    ],
    factions: ['hero', 'hero', 'hero', 'baron'],
    alsoIn: [
      [
        [7, 'Spider-Man'],
        [18, 'Spider-Man'],
        [20, 'Peter Parker'],
        [22, 'Peter Parker'],
      ],
      [],
      [],
      [],
    ],
  },
  9: {
    rules: [
      "Anyone born with powers is branded 'Witchbreed' and hunted under royal warrant.",
      'The Crown pays bounties to witch-hunters who deliver Witchbreed to Windsor Castle.',
      'Sheltering Witchbreed in secret colleges is high treason against King James.',
    ],
    ratings: {
      danger: 68,
      magicTech: 16,
      loyalty: 60,
    },
    compare: {
      originTitle: 'Marvel 1602 (2003)',
      origin: "Neil Gaiman's Elizabethan universe saw Marvel heroes emerge 400 years early under Queen Elizabeth I.",
      twist:
        'On Battleworld, King James hunts Witchbreed mercilessly to hide his own mutant claws, while heaven-born Angela and Sera stalk the foggy streets.',
      originImg: 'king-james-england-origin.webp',
      originLabel: 'Marvel 1602 #1 (2003)',
      originW: 477,
      originH: 733,
    },
    relations: [
      {
        land: 15,
        kind: 'border',
        note: 'Shares mythic British roots with neighboring Higher Avalon.',
      },
      {
        land: 34,
        kind: 'border',
        note: 'Another variant of Angela patrols Battleworld from Doomgard and clashes in Killville.',
      },
    ],
    factions: ['hero', 'hero', 'baron', 'rebel'],
    alsoIn: [[[34, 'Angela']], [], [], []],
  },
  10: {
    rules: [
      'Normal physics and maps cannot be trusted—regions shift and bleed together.',
      'Morgan le Fay claims sovereignty over the floating island and hunts intruders with monsters.',
      'Crossing the crystal peaks, Man-Thing swamps, or Apelantis seas requires raw luck and steel.',
    ],
    ratings: {
      danger: 92,
      magicTech: 6,
      loyalty: 42,
    },
    compare: {
      originTitle: 'Weirdworld (1977)',
      origin: 'A classic Marvel sword-and-sorcery realm of elves, wizards, and barbarian quests.',
      twist:
        'Doom dumped every leftover fantasy scrap of the dying multiverse onto one surreal floating island where Arkon searches endlessly for a homeland that no longer exists.',
      originImg: 'weirdworld-origin.webp',
      originLabel: 'Weirdworld (1977)',
      originW: 400,
      originH: 539,
    },
    relations: [
      {
        land: 19,
        kind: 'border',
        note: "Weirdworld hovers off the western edge of Battleworld—too chaotic even for Doom's bureaucracy.",
      },
      {
        land: 15,
        kind: 'rivalry',
        note: "Morgan le Fay's dark sorcery mirrors and threatens the Arthurian knights of Higher Avalon.",
      },
    ],
    factions: ['hero', 'baron', 'hero', 'villain', 'wildcard', 'villain'],
    alsoIn: [[], [], [], [], [], []],
  },
  11: {
    rules: [
      'Every thirteen years, the martial houses compete in the Thirteen Chambers for the throne.',
      "The victor becomes Emperor of K'un-Lun and commands the Iron Fist and Red Hand.",
      'Exiles and Lowest Caste outcasts are forbidden from entering the sacred chambers—until they fight their way in.',
    ],
    ratings: {
      danger: 75,
      magicTech: 24,
      loyalty: 55,
    },
    compare: {
      originTitle: 'Master of Kung Fu & Iron Fist',
      origin:
        "Shang-Chi fought his criminal father in the modern world while K'un-Lun remained a hidden mystical city.",
      twist:
        "Battleworld merges wuxia legends with Marvel heroes: Zheng Zu rules K'un-Lun with the Ten Rings while Shang-Chi is a disgraced drunk mentoring outcast students.",
      originImg: 'kun-lun-origin.webp',
      originLabel: 'Master of Kung Fu (1974)',
      originW: 720,
      originH: 1086,
    },
    relations: [
      {
        land: 19,
        kind: 'alliance',
        note: "Emperor Zheng Zu keeps K'un-Lun orderly and pays fealty to Doomstadt.",
      },
      {
        land: 24,
        kind: 'border',
        note: 'Borders the misty eastern provinces near The Far East.',
      },
    ],
    factions: ['rebel', 'baron', 'hero', 'villain', 'rebel', 'villain'],
    alsoIn: [
      [],
      [],
      [],
      [],
      [
        [4, 'Kitty Pryde'],
        [30, 'Kitty Pryde'],
      ],
      [],
    ],
  },
  12: {
    rules: [
      'Weakness is a capital crime in Utopolis; strength alone earns citizenship.',
      'Hyperion and the Squadron Sinister rule through public executions and annexation.',
      'Conquered neighbors are absorbed as puppet provinces under Squadron command.',
    ],
    ratings: {
      danger: 86,
      magicTech: 76,
      loyalty: 22,
    },
    compare: {
      originTitle: 'Squadron Supreme / Squadron Sinister',
      origin: "Marvel's pastiche of classic super-teams—sometimes idealistic rulers, sometimes ruthless villains.",
      twist:
        "On Battleworld, Hyperion's Squadron runs Utopolis like a superpowered cartel, openly invading neighboring domains while Nighthawk secretly plots Hyperion's murder.",
      originImg: 'utopolis-origin.webp',
      originLabel: 'Squadron Supreme #1 (1985)',
      originW: 400,
      originH: 629,
    },
    relations: [
      {
        land: 19,
        kind: 'rivalry',
        note: "Hyperion's illegal annexations repeatedly test God Emperor Doom's patience.",
      },
      {
        land: 36,
        kind: 'rivalry',
        note: 'Like Bar Sinister, Utopolis aggressively conquers neighboring baronies for power.',
      },
    ],
    factions: ['baron', 'wildcard', 'villain', 'villain', 'villain'],
    alsoIn: [[], [], [], [], []],
  },
  13: {
    rules: [
      'Martian tripods sweep the red surface—humans survive only by hiding underground.',
      'The domain has no known public baron, leaving its ruins largely unwatched by Doom.',
      "Rebels of the Voice Unheard use New Mars's shadow tunnels to smuggle contraband across Battleworld.",
    ],
    ratings: {
      danger: 87,
      magicTech: 88,
      loyalty: 10,
    },
    compare: {
      originTitle: 'Killraven: War of the Worlds (1973)',
      origin:
        'Earth-691 was conquered by Martian invaders in 2001, leaving freedom fighter Killraven to lead human resistance.',
      twist:
        'Doom stitched the Martian-occupied wasteland onto Battleworld—where its desolate tunnels accidentally become the safest smuggling hub for anti-Doom rebels.',
      originImg: 'new-mars-origin.webp',
      originLabel: 'Killraven (1973)',
      originW: 720,
      originH: 1107,
    },
    relations: [
      {
        land: 20,
        kind: 'alliance',
        note: "The Voice Unheard smuggles supplies and intelligence between New Mars and Manhattan's resistance.",
      },
      {
        land: 19,
        kind: 'rivalry',
        note: 'Harbors the underground rebellion working to bring down Doomstadt.',
      },
    ],
    factions: ['rebel', 'villain', 'rebel'],
    alsoIn: [[], [], []],
  },
  14: {
    rules: [
      "Only those worthy of lifting a hammer may serve in Doom's Thor Corps.",
      "Thors have jurisdiction across all 41 domains to enforce Doom's peace and arrest border-crossers.",
      'Questioning the origin of Battleworld—or looking too closely at Jane Foster—is forbidden.',
    ],
    ratings: {
      danger: 64,
      magicTech: 20,
      loyalty: 88,
    },
    compare: {
      originTitle: 'Asgard & The Mighty Thor',
      origin: 'Asgard was a mythic realm of Norse gods defending the Nine Realms independently.',
      twist:
        'Doom turned Asgard into Doomgard—a multiversal police precinct where dozens of variant Thors solve crimes in his name until a murder investigation exposes his lie.',
      originImg: 'doomgard-origin.webp',
      originLabel: 'Thor & Asgard (1962)',
      originW: 438,
      originH: 402,
    },
    relations: [
      {
        land: 19,
        kind: 'alliance',
        note: "Doomgard's Thors are God Emperor Doom's direct enforcers across the entire planet.",
      },
      {
        land: 5,
        kind: 'alliance',
        note: 'Stations precinct Thors like James Rhodes inside domains such as Technopolis.',
      },
      {
        land: 28,
        kind: 'rivalry',
        note: "Dispatched to Hala Field to stop Captain Marvel's squad from flying into the Void.",
      },
    ],
    factions: ['thor', 'thor', 'hero', 'wildcard', 'thor', 'thor'],
    alsoIn: [[], [], [], [[35, 'Loki']], [], []],
  },
  15: {
    rules: [
      'Chivalric feudal law governs the barony under House Braddock.',
      "Border disputes with rival barons must be brought before Doom's court in Doomstadt.",
      'Accused nobles may demand trial by combat—and defeat means exile to the Shield.',
    ],
    ratings: {
      danger: 52,
      magicTech: 28,
      loyalty: 82,
    },
    compare: {
      originTitle: 'Captain Britain & Otherworld',
      origin: 'Brian Braddock guarded the multiverse as Captain Britain from mystical Otherworld.',
      twist:
        "Higher Avalon shrinks Otherworld's mythic nobility into a single loyal barony—until Mister Sinister's schemes cost James Braddock his freedom.",
      originImg: 'higher-avalon-origin.webp',
      originLabel: 'Captain Britain #1 (1976)',
      originW: 720,
      originH: 993,
    },
    relations: [
      {
        land: 36,
        kind: 'war',
        note: 'Mister Sinister invaded Higher Avalon and tricked Brian Braddock into a rigged trial by combat.',
      },
      {
        land: 19,
        kind: 'alliance',
        note: "House Braddock faithfully brings its grievances before God Emperor Doom's court.",
      },
      {
        land: 41,
        kind: 'exile',
        note: 'James Braddock takes the fall for his brother and is exiled to the Shield.',
      },
    ],
    factions: ['baron', 'hero', 'hero', 'thor'],
    alsoIn: [[], [], [], []],
  },
  16: {
    rules: [
      "Mayor Norman Osborn runs Oscorp's citywide surveillance under the banner of public safety.",
      "Unregistered Spider-heroes are branded fugitives and hunted by Osborn's Sinister Six.",
      'Anyone who remembers another universe is quietly detained by Oscorp.',
    ],
    ratings: {
      danger: 70,
      magicTech: 80,
      loyalty: 62,
    },
    compare: {
      originTitle: 'Spider-Verse (2014)',
      origin:
        'Spider-heroes from across the multiverse teamed up to survive the dimensional vampires known as the Inheritors.',
      twist:
        'On Battleworld, displaced Spider-heroes wake up stranded in a New York where Gwen Stacy died—and team up as the Web Warriors to topple Mayor Norman Osborn.',
      originImg: 'arachnia-origin.webp',
      originLabel: 'Spider-Verse (2014)',
      originW: 720,
      originH: 1123,
    },
    relations: [
      {
        land: 7,
        kind: 'border',
        note: 'Shares a spider-themed border with the far more monstrous Spider-Island.',
      },
      {
        land: 20,
        kind: 'border',
        note: "Stands alongside Kingdom of Manhattan as one of Battleworld's fractured New Yorks.",
      },
    ],
    factions: ['hero', 'hero', 'hero', 'hero', 'baron'],
    alsoIn: [[], [], [], [], []],
  },
  17: {
    rules: [
      "Avengers stay on one side of the street, X-Men on the other—unless there's a new kid to recruit.",
      'No smashing treehouses after bedtime.',
      'Giant neighborhood brawls are settled before dinner (usually with snacks).',
    ],
    ratings: {
      danger: 18,
      magicTech: 50,
      loyalty: 50,
    },
    compare: {
      originTitle: 'Avengers vs. X-Men (2012) & Skottie Young Variants',
      origin: "A grim, world-shattering war between Earth's Mightiest Heroes and mutants over the Phoenix Force.",
      twist:
        'Battleworld turns the entire conflict into a sunny suburban street where six-year-old Avengers and X-Men fight over toys and the new kids on the block.',
      originImg: 'marville-origin.webp',
      originLabel: 'Avengers vs. X-Men #1 (2012)',
      originW: 720,
      originH: 1093,
    },
    relations: [
      {
        land: 33,
        kind: 'border',
        note: 'One of the rare lighthearted pockets of Battleworld alongside 90s Westchester.',
      },
      {
        land: 22,
        kind: 'border',
        note: 'A hilarious pint-sized contrast to the brutal, endless hero war in The Warzone.',
      },
    ],
    factions: ['hero', 'hero', 'hero', 'hero', 'hero'],
    alsoIn: [
      [
        [5, 'Tony Stark'],
        [6, 'Tony Stark'],
        [20, 'Tony Stark'],
        [22, 'Tony Stark'],
      ],
      [
        [1, 'The Captain'],
        [6, 'Steve Rogers'],
        [22, 'Steve Rogers'],
      ],
      [
        [1, 'Doc Green'],
        [2, 'The Maestro'],
        [6, 'Doctor Banner'],
        [20, 'Hulk'],
      ],
      [
        [32, 'Cyclops'],
        [33, 'Cyclops'],
      ],
      [
        [4, 'Wolverine'],
        [30, 'Wolverine'],
        [31, 'Old Man Logan'],
        [32, 'Wolverine'],
        [33, 'Wolverine'],
      ],
    ],
  },
  18: {
    rules: [
      'Off-limits to all citizens and barons—only Sheriff Stephen Strange may step ashore.',
      'Artifacts and memories of the vanished multiverse are sealed inside the Sanctum.',
      'Opening the hidden Life Raft is the ultimate act of treason against God Emperor Doom.',
    ],
    ratings: {
      danger: 60,
      magicTech: 12,
      loyalty: 25,
    },
    compare: {
      originTitle: "Doctor Strange's Sanctum Sanctorum (Earth-616)",
      origin: 'Stephen Strange guarded Earth-616 from mystical threats from his Greenwich Village townhouse.',
      twist:
        "On Battleworld, Strange's island sanctuary is the sole vault of truth—hiding the Earth-616 survivors who will ultimately shatter Doom's world.",
      originImg: 'isle-of-agamotto-origin.webp',
      originLabel: 'Doctor Strange (1968)',
      originW: 720,
      originH: 1084,
    },
    relations: [
      {
        land: 19,
        kind: 'alliance',
        note: "Sits right off Doomstadt's coast—Strange serves as Doom's closest advisor until he frees the raft.",
      },
      {
        land: 20,
        kind: 'border',
        note: "Strange scatters the Earth-616 survivors across Battleworld's domains to hide them from Doom.",
      },
    ],
    factions: ['baron', 'rebel', 'rebel', 'rebel', 'rebel'],
    alsoIn: [
      [[19, 'Doctor Strange']],
      [],
      [],
      [
        [28, 'Captain Marvel'],
        [36, 'Captain Marvel'],
      ],
      [
        [7, 'Spider-Man'],
        [8, 'Peter Parker'],
        [20, 'Peter Parker'],
        [22, 'Peter Parker'],
      ],
    ],
  },
  19: {
    rules: [
      'God Emperor Doom is supreme creator, judge, and law of every domain.',
      'Barons must appear before the Throne of Yggdrasill when summoned—no excuses.',
      'No one may enter the Statue Garden or learn what lives beneath Castle Doom.',
    ],
    ratings: {
      danger: 85,
      magicTech: 35,
      loyalty: 100,
    },
    compare: {
      originTitle: 'Latveria & Castle Doom (Earth-616)',
      origin:
        'Victor von Doom ruled a small, fiercely guarded Eastern European nation while scheming against Reed Richards.',
      twist:
        "After saving the remnants of reality with Molecule Man's power, Doom elevated Latveria into the capital of existence—with Galactus as his castle guard and Sue Storm as his queen.",
      originImg: 'doomstadt-origin.webp',
      originLabel: 'Latveria & Doom (1962)',
      originW: 720,
      originH: 1018,
    },
    relations: [
      {
        land: 14,
        kind: 'alliance',
        note: "Commands Doomgard's Thor Corps as Battleworld's planetary police force.",
      },
      {
        land: 18,
        kind: 'rivalry',
        note: 'Doom personally executes Sheriff Strange after discovering the Earth-616 raft on the Isle of Agamotto.',
      },
      {
        land: 41,
        kind: 'alliance',
        note: 'Exiles rebels, disgraced barons, and lawbreakers south to defend The Shield.',
      },
    ],
    factions: ['baron', 'hero', 'hero', 'hero', 'wildcard'],
    alsoIn: [[], [], [], [], [[18, 'Doctor Strange']]],
  },
  20: {
    rules: [
      "Two overlapping New Yorks share one island—neither universe's heroes hold official authority.",
      "Building interdimensional portals or investigating the 'incursion' is strictly forbidden by the Thors.",
      'Open war between Earth-616 and Ultimate heroes triggers immediate Doomgard intervention.',
    ],
    ratings: {
      danger: 80,
      magicTech: 84,
      loyalty: 28,
    },
    compare: {
      originTitle: 'Earth-616 & Ultimate Marvel (Earth-1610)',
      origin:
        'The final incursion collided the mainstream Marvel Universe and the Ultimate Universe, ending both realities.',
      twist:
        'Doom fused scraps of both Manhattans into one crowded domain where double Tony Starks, double Hulks, and Miles Morales clash on the same streets.',
      originImg: 'kingdom-of-manhattan-origin.webp',
      originLabel: 'Ultimate Marvel (2000)',
      originW: 720,
      originH: 1093,
    },
    relations: [
      {
        land: 14,
        kind: 'rivalry',
        note: "The Thors repeatedly raid Manhattan to smash the two Tony Starks' dimensional portal.",
      },
      {
        land: 19,
        kind: 'rivalry',
        note: "Miles Morales sneaks out of Manhattan and ultimately wins Molecule Man's favor in Doomstadt.",
      },
    ],
    factions: ['hero', 'hero', 'hero', 'hero', 'wildcard', 'wildcard'],
    alsoIn: [
      [],
      [
        [7, 'Spider-Man'],
        [8, 'Peter Parker'],
        [18, 'Spider-Man'],
        [22, 'Peter Parker'],
      ],
      [
        [5, 'Tony Stark'],
        [6, 'Tony Stark'],
        [17, 'Little Iron Man'],
        [22, 'Tony Stark'],
      ],
      [],
      [
        [1, 'Doc Green'],
        [2, 'The Maestro'],
        [6, 'Doctor Banner'],
        [17, 'Little Hulk'],
      ],
      [],
    ],
  },
  21: {
    rules: [
      "The City is split strictly between two barons: Michael Korvac's Forest Hills and Wonder Man's Holy Wood.",
      "Anyone struck by 'the Madness'—remembering a world before Battleworld—must be quarantined immediately.",
      "Korvac's 31st-century Guardians enforce peace along the border promenade.",
    ],
    ratings: {
      danger: 72,
      magicTech: 74,
      loyalty: 64,
    },
    compare: {
      originTitle: 'The Korvac Saga (1978)',
      origin:
        'Cosmic godling Michael Korvac hid in Forest Hills, Queens, before clashing with the Avengers and the original Guardians of the Galaxy.',
      twist:
        'Battleworld promotes Korvac and Wonder Man into rival neighborhood lords—until memories of Earth-616 spread through The City like a contagion.',
      originImg: 'the-city-origin.webp',
      originLabel: 'The Korvac Saga (1978)',
      originW: 640,
      originH: 972,
    },
    relations: [
      {
        land: 19,
        kind: 'alliance',
        note: "Korvac desperately tries to hide 'the Madness' so Doomstadt won't purge The City.",
      },
      {
        land: 39,
        kind: 'border',
        note: 'Another version of Wonder Man fights to protect living humans far south in Perfection.',
      },
    ],
    factions: ['baron', 'baron', 'hero', 'hero', 'hero'],
    alsoIn: [[], [[39, 'Wonder Man']], [], [], []],
  },
  22: {
    rules: [
      "The country is split permanently by The Divide: Stark's Iron in the east, Rogers's Blue in the west.",
      'In The Iron, every superpowered citizen must register and submit to total surveillance.',
      'Crossing The Divide without a truce escort means shoot-on-sight.',
    ],
    ratings: {
      danger: 84,
      magicTech: 86,
      loyalty: 30,
    },
    compare: {
      originTitle: 'Civil War (2006–2007)',
      origin: 'Captain America surrendered to stop the collateral damage, ending the superhero Civil War.',
      twist:
        'Here nobody surrendered. A prison-break blast carved America in two, locking President Stark and General America in a cold war that never healed.',
      originImg: 'the-warzone-origin.webp',
      originLabel: 'Civil War #1 (2006)',
      originW: 600,
      originH: 900,
    },
    relations: [
      {
        land: 19,
        kind: 'border',
        note: 'Doom lets The Warzone simmer as long as the two sides keep their feud inside their own borders.',
      },
      {
        land: 35,
        kind: 'border',
        note: 'She-Hulk serves Stark here, while her counterpart governs peaceful Arcadia.',
      },
    ],
    factions: ['baron', 'baron', 'rebel', 'hero'],
    alsoIn: [
      [
        [5, 'Tony Stark'],
        [6, 'Tony Stark'],
        [17, 'Little Iron Man'],
        [20, 'Tony Stark'],
      ],
      [
        [1, 'The Captain'],
        [6, 'Steve Rogers'],
        [17, 'Little Captain America'],
      ],
      [
        [7, 'Spider-Man'],
        [8, 'Peter Parker'],
        [18, 'Spider-Man'],
        [20, 'Peter Parker'],
      ],
      [[35, 'She-Hulk']],
    ],
  },
  23: {
    rules: [
      'Animals run the city—mobs, penthouses, and dive bars alike; Howard is the lone human.',
      'Debts to the Vulture are collected in bruises, feathers, or worse.',
      'Keep your head down in the Duck District after midnight.',
    ],
    ratings: {
      danger: 56,
      magicTech: 52,
      loyalty: 45,
    },
    compare: {
      originTitle: 'Howard the Duck (1973)',
      origin: 'A talking duck trapped in a world of humans, cracking noir jokes at absurd human society.',
      twist:
        'Battleworld flips the joke completely: New Quack City is a gritty animal metropolis where Howard is the only human private eye.',
      originImg: 'new-quack-city-origin.webp',
      originLabel: 'Howard the Duck #1 (1976)',
      originW: 720,
      originH: 1107,
    },
    relations: [
      {
        land: 22,
        kind: 'border',
        note: 'Sits tucked beside The Warzone—a noir alley away from endless superhero warfare.',
      },
    ],
    factions: ['hero', 'wildcard', 'villain', 'wildcard'],
    alsoIn: [[], [], [], []],
  },
  24: {
    rules: [
      'Harbor pilots ask no questions as long as the cargo pays in advance.',
      "Smuggling routes weave through the foggy straits—at the pilot's own risk.",
      'Never fly east into the storm wall unless you want to crash among dinosaurs.',
    ],
    ratings: {
      danger: 54,
      magicTech: 58,
      loyalty: 45,
    },
    compare: {
      originTitle: 'Classic Pulp & Phantom Eagle Comics',
      origin: 'WWI ace Karl Kaufmann flew daring missions in classic Marvel war and adventure tales.',
      twist:
        'On Battleworld, The Far East is a misty pulp-adventure port whose main claim to fame is launching doomed flights straight into the prehistoric Valley of Flame.',
      originImg: 'the-far-east-origin.webp',
      originLabel: 'Phantom Eagle (1968)',
      originW: 720,
      originH: 1101,
    },
    relations: [
      {
        land: 25,
        kind: 'border',
        note: 'Directly borders Valley of Flame—Karl Kaufmann and Clementine crash straight from here into the dinosaur jungle.',
      },
      {
        land: 11,
        kind: 'border',
        note: "Sits near K'un-Lun along Battleworld's misty eastern coast.",
      },
    ],
    factions: ['wildcard', 'hero'],
    alsoIn: [[[25, 'Karl Kaufmann']], [[25, 'Clementine Franklin']]],
  },
  25: {
    rules: [
      'There is no baron—the biggest jaws and sharpest spears rule the jungle.',
      'Outsiders who crash-land here are prey for tyrannosaurs, pteranodons, or the Amazon tribe.',
      'Lava rivers and volcanic ash storms swallow careless travelers.',
    ],
    ratings: {
      danger: 93,
      magicTech: 25,
      loyalty: 15,
    },
    compare: {
      originTitle: 'Devil Dinosaur & Moon Boy (1978)',
      origin:
        "Jack Kirby's prehistoric Earth where a red tyrannosaur and his young proto-human friend battled tribal monsters.",
      twist:
        'Battleworld drops a roaring volcanic dinosaur valley right next to The Far East—where a cocky 1920s pilot crashes and gets schooled by his passenger and the Amazons.',
      originImg: 'valley-of-flame-origin.webp',
      originLabel: 'Devil Dinosaur #1 (1978)',
      originW: 720,
      originH: 1100,
    },
    relations: [
      {
        land: 24,
        kind: 'border',
        note: "Receives unlucky travelers blown off course from The Far East's harbor.",
      },
      {
        land: 1,
        kind: 'border',
        note: 'Another Devil Dinosaur fights far to the north in Greenland.',
      },
    ],
    factions: ['baron', 'hero', 'wildcard', 'hero', 'wildcard', 'wildcard'],
    alsoIn: [[[1, 'Devil Dinosaur']], [], [[24, 'Karl Kaufmann']], [[24, 'Clementine Franklin']], [], []],
  },
  26: {
    rules: [
      "Hail Hydra: every street, school, and broadcast celebrates Hydra's WWII victory.",
      "Hydra's Avengers crush dissent instantly; Captain America is erased from history.",
      'Even low-level henchmen must punch the clock and keep up with their quotas.',
    ],
    ratings: {
      danger: 85,
      magicTech: 88,
      loyalty: 70,
    },
    compare: {
      originTitle: 'Captain America vs. Hydra',
      origin: 'The Allies and Captain America defeated Hydra and Arnim Zola during World War II.',
      twist:
        'Here Hydra won the 1940s and built a gleaming fascist New York—forcing Ian Rogers (Nomad) to fight a bleak, lonely rebellion where nobody remembers Steve Rogers.',
      originImg: 'hydra-empire-origin.webp',
      originLabel: 'Captain America #1 (1941)',
      originW: 453,
      originH: 375,
    },
    relations: [
      {
        land: 19,
        kind: 'alliance',
        note: "Hydra's totalitarian order fits neatly under Doom's rule as long as it stays inside its borders.",
      },
      {
        land: 22,
        kind: 'border',
        note: 'Borders The Warzone—two dark visions of American authoritarianism.',
      },
    ],
    factions: ['rebel', 'baron', 'villain', 'wildcard'],
    alsoIn: [[], [], [], []],
  },
  27: {
    rules: [
      'Alchemax owns the city, the police, and the Avengers—corporate profit decides who gets rescued.',
      'Unlicensed heroes like the Defenders are branded terrorists and hunted by Alchemax squads.',
      "Baron Miguel Stone's word is both corporate policy and planetary law.",
    ],
    ratings: {
      danger: 76,
      magicTech: 99,
      loyalty: 66,
    },
    compare: {
      originTitle: 'Marvel 2099 (1992)',
      origin: "A cyberpunk future where Miguel O'Hara fought corporate tyranny as Spider-Man 2099.",
      twist:
        "On Battleworld, Miguel Stone runs Alchemax himself, the Avengers are corporate employees, and Captain America (Roberta Mendez) doesn't even realize she has a double life.",
      originImg: '2099-origin.webp',
      originLabel: 'Marvel 2099 (1992)',
      originW: 720,
      originH: 1138,
    },
    relations: [
      {
        land: 5,
        kind: 'border',
        note: "Alongside Technopolis, 2099 is Battleworld's highest-tech corporate metropolis.",
      },
      {
        land: 19,
        kind: 'alliance',
        note: 'Alchemax maintains strict loyalty to Doomstadt to protect its corporate monopoly.',
      },
    ],
    factions: ['baron', 'hero', 'hero', 'hero', 'rebel', 'rebel'],
    alsoIn: [[], [], [], [], [], []],
  },
  28: {
    rules: [
      'No pilot may fly above the ceiling of the sky—Doom teaches that nothing exists in the Void.',
      "The Banshee Squadron answers strictly to Baroness Cochran's military orders.",
      "Questioning what 'stars' are brings the Thors straight down onto the runway.",
    ],
    ratings: {
      danger: 66,
      magicTech: 84,
      loyalty: 32,
    },
    compare: {
      originTitle: 'Captain Marvel (2012–2014)',
      origin: 'Carol Danvers soared freely across deep space as an Avenger and cosmic hero.',
      twist:
        'Doom trapped Carol in a 1940s-style coastal airbase under a starless sky—until her squadron builds a ship to punch straight into the forbidden Void.',
      originImg: 'hala-field-origin.webp',
      originLabel: 'Captain Marvel #1 (2012)',
      originW: 659,
      originH: 1000,
    },
    relations: [
      {
        land: 14,
        kind: 'rivalry',
        note: "Doomgard's Thor Corps—including Carol's own former student Kit—descends to ground the Carol Corps.",
      },
      {
        land: 18,
        kind: 'border',
        note: "Earth-616's Captain Marvel wakes up separately from Strange's raft on the Isle of Agamotto.",
      },
    ],
    factions: ['rebel', 'rebel', 'rebel', 'rebel', 'thor', 'baron'],
    alsoIn: [
      [
        [18, 'Captain Marvel'],
        [36, 'Captain Marvel'],
      ],
      [],
      [],
      [],
      [],
      [],
    ],
  },
  29: {
    rules: [
      'Mutants are the ruling aristocracy; baseline humans are barred from noble courts.',
      'The House of Magnus holds absolute royal authority—until a palace coup strikes.',
      'Human underground cells are hunted by the Red Guard.',
    ],
    ratings: {
      danger: 74,
      magicTech: 44,
      loyalty: 54,
    },
    compare: {
      originTitle: 'House of M (2005)',
      origin:
        "Scarlet Witch reshaped reality so Magneto ruled a mutant-majority world—until 'No More Mutants' undid it.",
      twist:
        "Battleworld preserves Magneto's gilded kingdom long enough for his royal family to grow bored and turn on each other, with Quicksilver and Namor staging a coup.",
      originImg: 'monarchy-of-m-origin.webp',
      originLabel: 'House of M #1 (2005)',
      originW: 504,
      originH: 756,
    },
    relations: [
      {
        land: 3,
        kind: 'rivalry',
        note: "Contrasts royal mutant privilege with Apocalypse's brutal survival-of-the-fittest regime.",
      },
      {
        land: 32,
        kind: 'border',
        note: 'Another Magneto plays a very different role as school headmaster in Mutopia.',
      },
    ],
    factions: ['baron', 'wildcard', 'hero', 'hero', 'villain'],
    alsoIn: [
      [
        [3, 'Magneto'],
        [32, 'Magneto'],
      ],
      [],
      [],
      [],
      [],
    ],
  },
  30: {
    rules: [
      'All surviving mutants are confined behind electrified fences wearing power-dampening collars.',
      'Three-story Sentinel robots patrol every city block with shoot-to-kill orders.',
      'Mutant births are tracked and targeted—making Chrissie Pryde the most precious fugitive alive.',
    ],
    ratings: {
      danger: 92,
      magicTech: 92,
      loyalty: 68,
    },
    compare: {
      originTitle: 'Days of Future Past (1981)',
      origin:
        'An older Kitty Pryde sent her mind back in time to stop an assassination and prevent a Sentinel-ruled dystopia.',
      twist:
        'On Battleworld, that dark future never ended—and Kitty, Colossus, and Wolverine wage one last fight to free their daughter Chrissie from the camp.',
      originImg: 'sentinel-territories-origin.webp',
      originLabel: 'Days of Future Past (1981)',
      originW: 720,
      originH: 1073,
    },
    relations: [
      {
        land: 33,
        kind: 'border',
        note: 'Sits grimly across Battleworld from sunny, mutant-friendly Westchester.',
      },
      {
        land: 32,
        kind: 'border',
        note: 'The dark inverse of celebrity-mutant Mutopia.',
      },
    ],
    factions: ['rebel', 'rebel', 'rebel', 'rebel', 'villain'],
    alsoIn: [
      [],
      [
        [4, 'Kitty Pryde'],
        [11, 'Kitty'],
      ],
      [
        [4, 'Colossus'],
        [37, 'Colossus'],
      ],
      [
        [4, 'Wolverine'],
        [17, 'Little Wolverine'],
        [31, 'Old Man Logan'],
        [32, 'Wolverine'],
        [33, 'Wolverine'],
      ],
      [],
    ],
  },
  31: {
    rules: [
      'No hero law remains—gangs like the Hulks carve up the desert badlands.',
      'Crossing the border wall into another domain is a high crime punished by the Thors.',
      'Keep your head down, pay your rent, and never pop the claws.',
    ],
    ratings: {
      danger: 91,
      magicTech: 58,
      loyalty: 12,
    },
    compare: {
      originTitle: 'Old Man Logan (2008)',
      origin: "Villains united to wipe out Earth's heroes, leaving an aged Logan broken on a dusty California farm.",
      twist:
        "When an impossible Ultron head drops from the sky, Old Man Logan climbs the forbidden border wall—triggering a tour across Battleworld's deadliest lands.",
      originImg: 'the-wastelands-origin.webp',
      originLabel: 'Old Man Logan (2008)',
      originW: 600,
      originH: 911,
    },
    relations: [
      {
        land: 38,
        kind: 'exile',
        note: 'A Thor catches Logan crossing borders and drops him straight into the zombie-infested Deadlands.',
      },
      {
        land: 39,
        kind: 'border',
        note: "A severed Ultron head falling from beyond the wall sparks Logan's entire journey.",
      },
      {
        land: 3,
        kind: 'border',
        note: "Logan's trek carries him directly across the Domain of Apocalypse.",
      },
    ],
    factions: ['rebel', 'hero', 'wildcard', 'wildcard'],
    alsoIn: [
      [
        [4, 'Wolverine'],
        [17, 'Little Wolverine'],
        [30, 'Wolverine'],
        [32, 'Wolverine'],
        [33, 'Wolverine'],
      ],
      [],
      [],
      [[39, 'Ultron']],
    ],
  },
  32: {
    rules: [
      "Mutants are the dominant, celebrated culture—and Magneto's Atom Institute sets the trend.",
      'Classic X-Men have no official mandate anymore as their powers fade with age.',
      "Sublime's underground conspiracies still lurk beneath the glossy celebrity surface.",
    ],
    ratings: {
      danger: 64,
      magicTech: 54,
      loyalty: 50,
    },
    compare: {
      originTitle: 'New X-Men (2001–2004)',
      origin:
        "Grant Morrison's leather-jacketed X-Men faced Cassandra Nova and the rise of global mutant youth culture.",
      twist:
        "Here Xavier died stopping Cassandra Nova, Magneto became the beloved headmaster, and Cyclops, Emma, and Wolverine must face being yesterday's heroes.",
      originImg: 'mutopia-origin.webp',
      originLabel: 'New X-Men #114 (2001)',
      originW: 462,
      originH: 700,
    },
    relations: [
      {
        land: 29,
        kind: 'border',
        note: 'Shares a Magneto-led mutant world with Monarchy of M, but styled as pop-art academy rather than monarchy.',
      },
      {
        land: 33,
        kind: 'border',
        note: 'Borders nostalgic Westchester—2000s edgy X-Men right next to 1990s cartoon X-Men.',
      },
    ],
    factions: ['baron', 'hero', 'hero', 'hero', 'wildcard', 'hero'],
    alsoIn: [
      [
        [3, 'Magneto'],
        [29, 'King Magnus'],
      ],
      [
        [17, 'Little Cyclops'],
        [33, 'Cyclops'],
      ],
      [
        [4, 'Wolverine'],
        [17, 'Little Wolverine'],
        [30, 'Wolverine'],
        [31, 'Old Man Logan'],
        [33, 'Wolverine'],
      ],
      [],
      [],
      [],
    ],
  },
  33: {
    rules: [
      "Mutants and humans coexist peacefully under Baron Robert Kelly's administration.",
      "Unruly or 'angry' mutants are encouraged to attend Clear Mountain Institute for calm therapy.",
      "No one is supposed to ask why Clear Mountain's patients all wear the exact same smile.",
    ],
    ratings: {
      danger: 46,
      magicTech: 62,
      loyalty: 60,
    },
    compare: {
      originTitle: 'X-Men: The Animated Series (1992)',
      origin: 'The beloved Saturday-morning cartoon where the yellow-and-blue X-Men fought Sentinels and Magneto.',
      twist:
        "Battleworld lets the 90s X-Men enjoy their victory—until Cassandra Nova hijacks Baron Kelly's 'wellness clinic' to erase their personalities.",
      originImg: 'westchester-origin.webp',
      originLabel: 'X-Men #1 (1991)',
      originW: 720,
      originH: 1119,
    },
    relations: [
      {
        land: 32,
        kind: 'border',
        note: 'Stands beside Mutopia as a nostalgic 1990s counterpart to 2000s mutant culture.',
      },
      {
        land: 30,
        kind: 'border',
        note: "Everything the Sentinel Territories' mutants wish their world still looked like.",
      },
    ],
    factions: ['hero', 'hero', 'hero', 'hero', 'hero', 'villain'],
    alsoIn: [
      [
        [17, 'Little Cyclops'],
        [32, 'Cyclops'],
      ],
      [
        [4, 'Wolverine'],
        [17, 'Little Wolverine'],
        [30, 'Wolverine'],
        [31, 'Old Man Logan'],
        [32, 'Wolverine'],
      ],
      [],
      [],
      [],
      [],
    ],
  },
  34: {
    rules: [
      'Murder is the local economy—every citizen is a licensed contract killer.',
      "Heroes are extinct here; anyone acting selfless doesn't last an hour.",
      "Killing a Thor is the one line that brings Doomgard's wrath crashing down.",
    ],
    ratings: {
      danger: 90,
      magicTech: 82,
      loyalty: 38,
    },
    compare: {
      originTitle: 'A.I.M. & M.O.D.O.K.',
      origin: 'M.O.D.O.K. was a mad-science supervillain perpetually thwarted by Captain America and the Avengers.',
      twist:
        "In Killville, M.O.D.O.K. actually killed every hero—turning the city into an assassin's paradise until Baron Mordo frames him to lure Thor Angela.",
      originImg: 'killville-origin.webp',
      originLabel: 'M.O.D.O.K. Debut (1967)',
      originW: 720,
      originH: 1089,
    },
    relations: [
      {
        land: 14,
        kind: 'rivalry',
        note: "The staged murder of a Thor brings Doomgard's Angela straight into Killville.",
      },
      {
        land: 9,
        kind: 'border',
        note: "Angela's Thor variant here contrasts with her Elizabethan witch-hunter self in King James' England.",
      },
    ],
    factions: ['baron', 'thor', 'villain'],
    alsoIn: [[], [[9, 'Angela']], []],
  },
  35: {
    rules: [
      "A-Force keeps the peace under Baroness She-Hulk's fair, sunlit rule.",
      "Doom's border law is absolute: even accidentally knocking a monster into another land means exile to the Shield.",
      "Harboring unauthorized portals or cosmic refugees invites Doom's Thors.",
    ],
    ratings: {
      danger: 42,
      magicTech: 40,
      loyalty: 72,
    },
    compare: {
      originTitle: 'All-New A-Force (2015 Debut)',
      origin: "Created specifically for Secret Wars, uniting Marvel's premier heroines into one powerhouse team.",
      twist:
        "Arcadia is Battleworld's brightest paradise—until Loki's quiet sabotage uses Doom's own border laws to banish Miss America and open the island to zombies.",
      originImg: 'arcadia-origin.webp',
      originLabel: 'She-Hulk & Avengers',
      originW: 640,
      originH: 983,
    },
    relations: [
      {
        land: 41,
        kind: 'exile',
        note: "Miss America is banished to The Shield for punching a giant shark across Arcadia's border.",
      },
      {
        land: 38,
        kind: 'war',
        note: "A sabotage portal unleashes Deadlands zombies directly onto Arcadia's peaceful shores.",
      },
    ],
    factions: ['baron', 'hero', 'hero', 'hero', 'hero', 'villain'],
    alsoIn: [[[22, 'She-Hulk']], [[41, 'Miss America']], [], [], [], [[14, 'Loki']]],
  },
  36: {
    rules: [
      'Every guard, courtier, and servant is a clone of Baron Nathaniel Essex.',
      "Outsiders who wander onto the crimson island are captured for genetic 'improvement'.",
      'Sinister pays lip service to Doom—while scheming to steal neighboring baronies by sword or lab.',
    ],
    ratings: {
      danger: 86,
      magicTech: 86,
      loyalty: 30,
    },
    compare: {
      originTitle: "Mister Sinister's Clone City (X-Men)",
      origin: 'Nathaniel Essex built hidden underground cities of his own clones to outlive the X-Men.',
      twist:
        "On Battleworld, Sinister gets an entire sovereign volcanic island of himself—and uses Doom's own court duel rules to humiliate Higher Avalon.",
      originImg: 'bar-sinister-origin.webp',
      originLabel: 'Mister Sinister (1987)',
      originW: 720,
      originH: 1107,
    },
    relations: [
      {
        land: 15,
        kind: 'war',
        note: "Sinister raided Higher Avalon and defeated Brian Braddock in Doomstadt's trial by combat.",
      },
      {
        land: 19,
        kind: 'rivalry',
        note: "Openly tests Doom's court while secretly plotting against the throne.",
      },
    ],
    factions: ['baron', 'villain', 'wildcard'],
    alsoIn: [
      [],
      [],
      [
        [18, 'Captain Marvel'],
        [28, 'Captain Marvel'],
      ],
    ],
  },
  37: {
    rules: [
      "Manhattan is walled off and abandoned to demons; Cyclops's title as Baron exists only on paper.",
      'Colossus is granted one perilous raid per year to attempt rescuing his sister Illyana.',
      'Inside the wall, the Darkchylde and the Goblin Queen rule by hellfire.',
    ],
    ratings: {
      danger: 95,
      magicTech: 8,
      loyalty: 20,
    },
    compare: {
      originTitle: 'Inferno (1989)',
      origin:
        'Demons invaded New York during the classic X-Men crossover, but the heroes closed the portal and saved Manhattan.',
      twist:
        'Here the X-Men failed. Manhattan stayed Hell on Earth for years, Illyana embraced becoming the Darkchylde, and Madelyne Pryor seizes the burning throne.',
      originImg: 'limbo-origin.webp',
      originLabel: 'Inferno (1989)',
      originW: 705,
      originH: 1071,
    },
    relations: [
      {
        land: 19,
        kind: 'border',
        note: 'Doom leaves Limbo sealed behind a perimeter wall—too demonic to govern, useful as a buffer.',
      },
      {
        land: 38,
        kind: 'border',
        note: 'Sits near the southern horrors alongside The Deadlands.',
      },
    ],
    factions: ['rebel', 'villain', 'baron', 'rebel', 'rebel', 'rebel'],
    alsoIn: [
      [
        [4, 'Colossus'],
        [30, 'Colossus'],
      ],
      [],
      [],
      [],
      [[4, 'Nightcrawler']],
      [],
    ],
  },
  38: {
    rules: [
      'No laws, no baron, no mercy—even God Emperor Doom refuses to set foot south of the Shield.',
      'Criminals and rebels exiled from the kingdoms are dropped here to be eaten.',
      'Every zombie retains its former superpowers, flight, and twisted cunning.',
    ],
    ratings: {
      danger: 98,
      magicTech: 45,
      loyalty: 0,
    },
    compare: {
      originTitle: 'Marvel Zombies (2005)',
      origin:
        "A cosmic hunger virus turned Earth-2149's greatest heroes into flesh-eating undead who devoured their own universe.",
      twist:
        'Doom corralled the superpowered undead behind a hundred-mile golden wall—where Shield commander Elsa Bloodstone is teleported 200 miles deep into the nightmare.',
      originImg: 'the-deadlands-origin.webp',
      originLabel: 'Marvel Zombies #1 (2005)',
      originW: 600,
      originH: 800,
    },
    relations: [
      {
        land: 41,
        kind: 'war',
        note: "Constantly hurls waves of flying undead against The Shield's southern battlements.",
      },
      {
        land: 39,
        kind: 'war',
        note: "Locked in an endless, brutal turf war against Ultron's robotic armies in Perfection.",
      },
      {
        land: 35,
        kind: 'war',
        note: "Breaches peaceful Arcadia through a traitor's portal.",
      },
    ],
    factions: ['hero', 'wildcard', 'wildcard', 'villain', 'villain'],
    alsoIn: [[], [], [], [], []],
  },
  39: {
    rules: [
      "Organic life is an error to be erased—every inch of Perfection belongs to Ultron's hive.",
      "Only the tiny border town of Salvation survives in the no-man's-land between robots and zombies.",
      'Anyone exiled from the kingdoms into Perfection is either assimilated or destroyed.',
    ],
    ratings: {
      danger: 97,
      magicTech: 100,
      loyalty: 0,
    },
    compare: {
      originTitle: 'Age of Ultron (2013)',
      origin: 'Ultron conquered Earth in a bleak timeline until Wolverine and Sue Storm used time travel to undo it.',
      twist:
        "South of the Shield, Ultron's sterile victory lives on—fighting Marvel Zombies without end until 1872's gentle Hank Pym arrives to outsmart his own future creation.",
      originImg: 'perfection-origin.webp',
      originLabel: 'Age of Ultron #1 (2013)',
      originW: 572,
      originH: 868,
    },
    relations: [
      {
        land: 38,
        kind: 'war',
        note: "Fights an unending war of extermination against the Deadlands' zombies—until Ultron merges both armies.",
      },
      {
        land: 41,
        kind: 'war',
        note: "Pinned south of The Shield so Ultron's drones cannot overrun Doom's kingdoms.",
      },
      {
        land: 6,
        kind: 'exile',
        note: "1872 Hank Pym is exiled from Valley of Doom straight into Ultron's wasteland.",
      },
    ],
    factions: ['baron', 'hero', 'hero', 'hero', 'hero'],
    alsoIn: [[[31, 'The Ultron head']], [], [[7, 'Vision']], [[21, 'Wonder Man']], []],
  },
  40: {
    rules: [
      'The Annihilation Wave devours everything that moves—survival means staying silent in the ruins.',
      'No baron governs New Xandar; Doom uses the Shield to keep the insect swarm contained.',
      'Finding an Infinity Stone makes you a target for Thanos himself.',
    ],
    ratings: {
      danger: 97,
      magicTech: 85,
      loyalty: 0,
    },
    compare: {
      originTitle: 'Annihilation (2006) & Infinity Gauntlet (1991)',
      origin:
        "Richard Rider's Nova Corps battled Annihilus's cosmic insect horde while Thanos sought the Infinity Gems across space.",
      twist:
        'On Battleworld, one ordinary family—the Bakians—inherits Nova helmets in the ruins of Xandar and must outwit Thanos for an Infinity Stone.',
      originImg: 'new-xandar-origin.webp',
      originLabel: 'Annihilation #1 (2006)',
      originW: 640,
      originH: 949,
    },
    relations: [
      {
        land: 41,
        kind: 'war',
        note: 'The Annihilation Wave swarms relentlessly against the eastern ramparts of The Shield.',
      },
      {
        land: 38,
        kind: 'border',
        note: 'Forms the third apocalyptic horror quarantined south of the Shield alongside zombies and Ultrons.',
      },
    ],
    factions: ['hero', 'hero', 'villain', 'villain'],
    alsoIn: [[], [], [], []],
  },
  41: {
    rules: [
      'Exiles serve for life on the hundred-mile golden wall—desertion means instant death.',
      'Nothing from the Deadlands, Perfection, or New Xandar may ever cross north.',
      "Commander Abigail Brand's orders are absolute; winning is impossible, losing is forbidden.",
    ],
    ratings: {
      danger: 96,
      magicTech: 80,
      loyalty: 76,
    },
    compare: {
      originTitle: 'S.W.O.R.D. & Fantastic Four',
      origin: 'Abigail Brand commanded orbital defense for Earth while Ben Grimm fought beside the Fantastic Four.',
      twist:
        'Doom built a planetary fortress-wall out of Ben Grimm himself—staffed by exiled misfits like Kang, Leonardo da Vinci, and Miss America holding back three apocalypses at once.',
      originImg: 'the-shield-origin.webp',
      originLabel: 'S.W.O.R.D. & Brand (2004)',
      originW: 500,
      originH: 757,
    },
    relations: [
      {
        land: 38,
        kind: 'war',
        note: 'Holds back endless swarms of superpowered zombies from The Deadlands.',
      },
      {
        land: 39,
        kind: 'war',
        note: "Blocks Ultron's drone legions from spilling north out of Perfection.",
      },
      {
        land: 40,
        kind: 'war',
        note: "Defends the eastern wall against New Xandar's Annihilation Wave.",
      },
      {
        land: 19,
        kind: 'alliance',
        note: 'Receives every exile Doomstadt banishes—until Ben Grimm wakes up and marches on Castle Doom.',
      },
    ],
    factions: ['baron', 'wildcard', 'hero', 'hero', 'hero', 'wildcard'],
    alsoIn: [[], [], [], [[35, 'Miss America']], [], []],
  },
};
