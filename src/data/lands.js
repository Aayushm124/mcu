// The lands of Battleworld, by their number on the 2015 map. Facts from the comics, text our own.
//   from: what the land was made of       cast: [name, who they are, sign (see SIGNS in landDetails.js)]
//   comics: [title, makers, page on marvel.com]       picture: our own painting, in public/images/lands
const marvel = (path) => `https://www.marvel.com/comics/issue/${path}`;
export const LANDS = {
  1: {
    name: 'Greenland',
    ruler: 'The Red King',
    line: 'Hulks run wild here, and people do not last long.',
    lives: ['Wild Hulks', 'The Red King', 'Doc Green'],
    story:
      'A gamma-soaked land at the top of the world, where even the animals have turned savage. Nobody comes here by choice. Then a gladiator called the Captain rides in on Devil Dinosaur, sent to kill the king. He has his own reason to go: his best friend Bucky is a prisoner here.',
    secret:
      'He is too late. The Red King killed Bucky long ago, and Doc Green only helped so he could take the throne.',
    from: 'A world of gladiators and Hulks',
    cast: [
      ['The Captain', 'A gladiator Steve Rogers, sent to kill the king', 'shield'],
      ['Devil Dinosaur', 'His ride, and his partner in every fight', 'claw'],
      ['Doc Green', 'A clever Hulk who guides him through the wild', 'flask'],
      ['The Red King', 'The Hulk who rules the land', 'crown'],
      ['Bucky', 'The friend he came to bring home', 'chain'],
    ],
    comics: [['Planet Hulk #1–5', 'Sam Humphries, Marc Laming']],
  },
  2: {
    name: 'Dystopia',
    ruler: 'The Maestro',
    line: 'The Hulk won, and he is the worst thing that ever happened.',
    lives: ['The Maestro', 'A few rebels', 'Everybody he keeps as a slave'],
    story:
      'Give the Hulk a brilliant mind, a hundred years and no one left to stop him, and you get the Maestro. He rules the last city in the desert with an iron fist. A small band of rebels still fights back. Their leader looks like the Thing, but under the rocks he is somebody else.',
    secret:
      'The leader is Thunderbolt Ross, the old general who hunted the Hulk all his life. And one land is not enough for the Maestro. He starts looking for a weapon that could beat Doom himself.',
    from: 'The dark future of Future Imperfect',
    cast: [
      ['The Maestro', 'The Hulk, grown old, clever and cruel', 'fist'],
      ['The Thing', 'Leader of the rebels, with a secret', 'shield'],
      ['Ruby Summers', 'A rebel who can turn her body into ruby', 'gem'],
    ],
    comics: [['Future Imperfect #1–5', 'Peter David, Greg Land']],
  },
  3: {
    name: 'Domain of Apocalypse',
    ruler: 'Apocalypse',
    line: 'Only the strong are allowed to live.',
    lives: ['Apocalypse', 'His Horsemen', 'The X-Men of Magneto'],
    story:
      'Charles Xavier died young here, and nobody stood in the way of Apocalypse. He beat the Four Horsemen, took their kingdoms and made them his servants. Magneto leads the X-Men in his friend’s name. What both sides want now is a virus that kills mutants, and the one young man who may understand it.',
    secret:
      'The virus gets Apocalypse in the end. The great believer in the strong turns into a puddle. Then the Phoenix burns the mutant gene out of everyone, and there is nothing left to fight over.',
    from: 'The world of Age of Apocalypse',
    cast: [
      ['Apocalypse', 'As old as the pyramids, and tired of the weak', 'crown'],
      ['Magneto', 'He leads the X-Men here', 'chain'],
      ['Cypher', 'He can read any language, even a virus', 'eye'],
      ['The Horsemen', 'They were kings once. Now they serve', 'skull'],
      ['The Phoenix', 'Fire with a mind of its own', 'flame'],
    ],
    comics: [['Age of Apocalypse #1–5', 'Fabian Nicieza, Gerardo Sandoval']],
  },
  4: {
    name: 'Egyptia',
    ruler: 'Khonshu',
    line: 'The god of the moon lives here, and everyone serves.',
    lives: ['Khonshu', 'The Moon Knights', 'Enslaved mutants'],
    story:
      'In this Egypt the old gods never left. Khonshu rules in person, guarded by an order of Moon Knights, and mutants are kept as slaves. Four of them have had enough: Wolverine, Colossus, Kitty Pryde and Nightcrawler. To kill a god they need help from the inside, so they go to a Moon Knight called Marc Spector.',
    secret:
      'It was never going to work. The Moon Knights are cursed: they turn into werewolves. Nightcrawler dies, and Khonshu turns the other three into Moon Knights and sends them after their own people.',
    from: 'An Egypt still ruled by its gods',
    cast: [
      ['Khonshu', 'Moon god and ruler of the land', 'moon'],
      ['Marc Spector', 'The Moon Knight the rebels turn to', 'blade'],
      ['Wolverine', 'A slave who wants to be free', 'claw'],
      ['Colossus', 'The strongest of the rebels', 'fist'],
      ['Kitty Pryde', 'She can walk through walls', 'ghost'],
      ['Nightcrawler', 'The fourth of the rebels', 'flame'],
    ],
    comics: [['Secret Wars Journal #1', 'Matthew Rosenberg, Luca Pizzari', marvel('56003/read')]],
  },
  5: {
    name: 'Technopolis',
    ruler: 'Tony Stark',
    line: 'The air is deadly, so everybody wears armour.',
    lives: ['Tony Stark', 'Arno Stark', 'A whole city in armour'],
    story:
      'A virus hangs in the air of this shining city, and nobody can breathe without a suit. The Starks make the suits. That makes them very rich, and it makes two brothers, Tony and Arno, very bitter rivals. Then the local hero Spyder-Man is murdered. James Rhodes, the Thor of this land, takes the case.',
    secret:
      'He should have looked closer to home. Tony did it. Spyder-Man had found out about a terrible crime of Tony’s father, the man who ruled before him. Rhodes pays for the truth with his life, and Tony loses the land.',
    from: 'A world where everyone is Iron Man',
    cast: [
      ['Tony Stark', 'He sells the city its air', 'gear'],
      ['Arno Stark', 'His brother, and his rival', 'gear'],
      ['James Rhodes', 'The Thor of the land, in armour of course', 'hammer'],
      ['Kiri Oshiro', 'A young inventor who builds her own suits', 'flask'],
      ['Spyder-Man', 'He knew too much', 'web'],
      ['The Kingpin', 'He has plans for everybody', 'crown'],
    ],
    comics: [['Armor Wars #1–5', 'James Robinson, Marcio Takara', marvel('51403/read')]],
  },
  6: {
    name: 'Valley of Doom',
    ruler: 'Governor Roxxon',
    line: 'The Wild West, with a good sheriff and a very bad mayor.',
    lives: ['Sheriff Rogers', 'Red Wolf', 'The people of Timely'],
    story:
      'The year is 1872 and the town is called Timely. Mayor Fisk owns most of it, and the men who own him have dammed the river. Red Wolf tried to blow up that dam, and now a crowd wants to hang him. Sheriff Steve Rogers says no. In a town like this, that is a dangerous word.',
    secret:
      'It costs Rogers his life. But the town has seen what one honest man looks like. Stark, Banner and the widow Natasha finish what he began, and Red Wolf takes up the star.',
    from: 'The Marvel world, if it began in the Old West',
    cast: [
      ['Steve Rogers', 'The sheriff. He cannot be bought', 'star'],
      ['Red Wolf', 'He wants the river back for his people', 'claw'],
      ['Tony Stark', 'A clever man at the bottom of a bottle', 'gear'],
      ['Natasha', 'A widow with a score to settle', 'web'],
      ['Doctor Banner', 'The town doctor. Good with explosives', 'flask'],
      ['Wilson Fisk', 'The mayor, for as long as he can pay for it', 'crown'],
      ['Bullseye', 'The gunman he sends for', 'bow'],
    ],
    comics: [['1872 #1–4', 'Gerry Duggan, Nik Virella']],
  },
  7: {
    name: 'Spider-Island',
    ruler: 'The Spider-Queen',
    line: 'Everyone in Manhattan has turned into a spider.',
    lives: ['The Spider-Queen', 'Man-Spiders', 'Agent Venom'],
    story:
      'A virus once gave all of Manhattan spider powers. In the story we know, Spider-Man found a cure. Here he lost. The Spider-Queen rules an island of Man-Spiders, and the greatest heroes now fight for her. Agent Venom leads the last few people who are still free, and he has a strange plan: if you cannot cure a monster, turn it into a different one.',
    secret:
      'It works. Captain America becomes a werewolf, Captain Marvel a vampire and Hulk a lizard, all free of the Queen. Venom gives his own life to bring her down, and Peter Parker is made the new Baron.',
    from: 'Manhattan, if the Spider-Queen had won in 2011',
    cast: [
      ['The Spider-Queen', 'She controls every spider on the island', 'web'],
      ['Agent Venom', 'Flash Thompson, leader of the resistance', 'blade'],
      ['Spider-Man', 'Peter Parker, beaten and held prisoner', 'web'],
      ['Spider-Woman', 'Still free, and fighting beside Venom', 'web'],
      ['Vision', 'A machine among monsters', 'gear'],
      ['Stegron', 'Half man, half dinosaur, and a scientist', 'claw'],
    ],
    comics: [['Spider-Island #1–5', 'Christos Gage, Paco Diaz', marvel('52541/spider-island_2015_1')]],
  },
  8: {
    name: 'The Regency',
    ruler: 'The Regent',
    line: 'Spider-Man gave up the mask to keep his daughter safe.',
    lives: ['Peter Parker', 'Mary Jane', 'Annie', 'The Regent'],
    story:
      'One by one the heroes of this Manhattan have disappeared. The Regent takes their powers and wears them himself. Peter Parker saw it coming and stopped being Spider-Man, because he has a wife and a little girl now. But Annie has powers too, and the Regent collects powers.',
    secret:
      'So Peter puts the suit back on. He does not win alone. Mary Jane and Annie fight next to him, and the Regent loses to a family.',
    from: 'A world where Peter and Mary Jane stayed together',
    cast: [
      ['Peter Parker', 'A dad first, Spider-Man second', 'web'],
      ['Mary Jane', 'She has no powers, and she will fight you anyway', 'star'],
      ['Annie Parker', 'Their daughter. She climbs walls', 'web'],
      ['The Regent', 'Augustus Roman, who steals powers', 'crown'],
    ],
    comics: [['Amazing Spider-Man: Renew Your Vows #1–5', 'Dan Slott, Adam Kubert']],
  },
  9: {
    name: "King James' England",
    ruler: 'King James, and after him Carlos Javier',
    line: 'Mutants are called witches, and witches are hunted.',
    lives: ['King James', 'Angela', 'Serah', 'The Witchbreed'],
    story:
      'Four hundred years ago, or something like it. People born with powers are called Witchbreed, and the crown wants them dead. The best hunter it has is Angela, a woman who fell from heaven. She travels with Serah, whom she loves, and she has never let anyone go.',
    secret:
      'Their first catch is the king. James has claws in his own hands, and he hid it by hunting everyone like him.',
    from: 'The world of Marvel 1602',
    cast: [
      ['Angela', 'Witch hunter, once of heaven', 'blade'],
      ['Serah', 'Her partner in everything', 'star'],
      ['King James', 'He hates the Witchbreed a little too loudly', 'crown'],
      ['Carlos Javier', 'A teacher who hides the hunted', 'eye'],
    ],
    comics: [['1602 Witch Hunter Angela #1–4', 'Marguerite Bennett, Stephanie Hans']],
  },
  10: {
    name: 'Weirdworld',
    ruler: 'Morgan le Fay',
    line: 'One huge floating island where nothing makes sense.',
    lives: ['Arkon', 'Morgan le Fay', 'Man-Things', 'Underwater apes'],
    story:
      'Doom put the strangest leftovers of the dead worlds in one place. Arkon, a warrior king, is lost here and only wants to find his way home to Polemachus. To get there he fights through apes under the sea, a crystal warrior and a swamp of Man-Things, while Morgan le Fay sends an army to stop him.',
    from: 'Scraps of forgotten fantasy worlds',
    picture: 'weirdworld.webp',
    cast: [
      ['Arkon', 'A warrior king looking for his lost home', 'blade'],
      ['Morgan le Fay', 'The sorceress who rules the island', 'star'],
      ['Warbow', 'A crystal warrior who shares his map', 'gem'],
      ['Skull the Slayer', 'Sent by Morgan to hunt Arkon down', 'skull'],
      ['The Swamp Queen', 'She leads the Man-Things', 'leaf'],
      ['The apes of Apelantis', 'They live under the sea, and take prisoners', 'wave'],
    ],
    comics: [['Weirdworld #1–5', 'Jason Aaron, Mike del Mundo']],
  },
  11: {
    name: "K'un-Lun",
    ruler: 'Emperor Zheng Zu',
    line: 'The best fighter becomes emperor.',
    lives: ['Zheng Zu', 'Shang-Chi', 'Iron Fist', 'Red Sai'],
    story:
      "Every thirteen years the masters of K'un-Lun fight their way through the Thirteen Chambers, and the winner rules. Zheng Zu has won for a hundred years. His own son Shang-Chi could have been the next master, but he is an outcast and the town drunk. Now the chambers are open again, and he has a school of young outcasts to fight for.",
    secret:
      'Father and son meet in the last chamber. Zheng Zu uses a touch he never taught his son, but Shang-Chi has invented one of his own. It turns the emperor to stone.',
    from: 'The hidden city of old kung fu stories',
    cast: [
      ['Shang-Chi', 'The emperor’s son, a drunk and an outcast', 'fist'],
      ['Zheng Zu', 'Emperor for a hundred years, master of the Ten Rings', 'crown'],
      ['Rand-K’ai', 'The Iron Fist of this land. He wants justice too', 'fist'],
      ['Red Sai', 'Deadly leader of the Red Hand', 'blade'],
      ['Kitty', 'A student who is stuck as a ghost', 'ghost'],
      ['Razor Fist', 'He works for the emperor, and pays for failing him', 'blade'],
    ],
    comics: [['Master of Kung Fu #1–4', 'Haden Blackman, Dalibor Talajić', marvel('52210/master_of_kung_fu_2015_4')]],
  },
  12: {
    name: 'Utopolis',
    ruler: 'Hyperion',
    line: 'The strongest man alive wants the land next door as well.',
    lives: ['The Squadron Sinister', 'Whoever they beat last'],
    story:
      'Hyperion and his Squadron rule this city like a crime family. When they want another land they simply take it: they kill its champion and put a puppet on the throne. In Utopolis being weak is a crime, and the punishment is death. The only people Hyperion cannot frighten are the ones who stand beside him.',
    secret:
      'His best friend is the one to worry about. Nighthawk has no powers at all, but he is quietly hunting for argonite, the one thing that can kill Hyperion.',
    from: 'The villains who became Marvel’s Squadron',
    cast: [
      ['Hyperion', 'Stronger than anybody. He tells people so', 'crown'],
      ['Nighthawk', 'No powers, only plans', 'wing'],
      ['Warrior Woman', 'Zarda. She keeps secrets too', 'shield'],
      ['Doctor Spectrum', 'His gem builds anything he can think of', 'gem'],
      ['Whizzer', 'You will not see him coming', 'star'],
    ],
    comics: [['Squadron Sinister #1–4', 'Marc Guggenheim, Carlos Pacheco', marvel('52597/squadron_sinister_2015_4')]],
  },
  13: {
    name: 'New Mars',
    ruler: 'Nobody knows',
    line: 'The Martians landed here, and they won.',
    lives: ['Martians', 'People who hide from Martians'],
    story:
      'This is the land the comics hardly talk about. It was cut from a world where the Martians came back to finish their war, and everything still standing here was built by them. We do know one thing. A secret group that wants Doom gone, the Voice Unheard, smuggles its supplies through here. Nobody looks for rebels on Mars.',
    from: 'The world of Killraven and the War of the Worlds',
    cast: [
      ['Killraven', 'He fought the Martians in the world this land came from', 'blade'],
      ['The Martians', 'They came, they won, they stayed', 'eye'],
      ['The Voice Unheard', 'The rebels against Doom', 'mask'],
    ],
    comics: [['Inhumans: Attilan Rising #1–5', 'Charles Soule, John Timms']],
  },
  14: {
    name: 'Doomgard',
    ruler: 'No baron. The Thors answer to Doom himself',
    line: 'Home of the Thors, the police of Battleworld.',
    lives: ['Thors from every world'],
    story:
      'Anyone who can lift the hammer can join. Frog Thor, Groot Thor, Old Thor: they all fly out from here to keep Doom’s peace. Then a body turns up. And another. Every victim is the same woman from a different world: Jane Foster. Two Thors, partners on the case, are told to find the killer or hand in their hammers.',
    secret:
      'Looking into Jane’s eyes makes a Thor remember that Doom’s world is a lie, and somebody wanted that kept quiet. When the truth comes out the Thors fight each other, and some of them fly off to face Doom.',
    from: 'Asgard, for every Thor there ever was',
    cast: [
      ['Thorlief', 'A tired detective, from the Ultimate world', 'hammer'],
      ['Beta Ray Bill', 'His partner, with the face of a horse', 'hammer'],
      ['Jane Foster', 'The victim, again and again. And one more', 'eye'],
      ['Loki', 'Knows more than he says. He always does', 'mask'],
      ['Frog Thor', 'Small, green and worthy', 'hammer'],
      ['Groot Thor', 'He is Thor', 'leaf'],
    ],
    comics: [['Thors #1–4', 'Jason Aaron, Chris Sprouse', marvel('52825/read')]],
  },
  15: {
    name: 'Higher Avalon',
    ruler: 'Brian Braddock',
    line: 'A green kingdom of knights, and of one very good brother.',
    lives: ['The Braddocks', 'Their knights'],
    story:
      'The Braddocks have ruled this quiet land for a long time. Then Mister Sinister attacks it, and Brian Braddock brings him before Doom’s court. It should be simple. Sinister asks for a trial by combat, and Brian says yes.',
    secret:
      'Brian loses, and then the court turns on him. To save him his brother James takes the blame for everything. Doom sends James to the Shield. A boy from Avalon has just become a Thor, and he has to watch his old lord go.',
    from: 'The world of Captain Britain',
    cast: [
      ['Brian Braddock', 'Captain Britain, and Baron after his brother', 'shield'],
      ['James Braddock', 'The brother who took the blame', 'crown'],
      ['Meggan', 'Brian’s wife. She stands with him in court', 'leaf'],
      ['The young Thor', 'A boy from Avalon with a new hammer', 'hammer'],
    ],
    comics: [['Secret Wars #2', 'Jonathan Hickman, Esad Ribić']],
  },
  16: {
    name: 'Arachnia',
    ruler: 'Mayor Norman Osborn, for now',
    line: 'Too many Spider-People, and not one of them belongs here.',
    lives: ['Spider-Gwen', 'Spider-Ham', 'Spider-Man Noir', 'Spider-Man India'],
    story:
      'In this New York, Gwen Stacy died and Spider-Man vanished. So it is strange when Gwen Stacy swings past, alive, and with no idea how she got here. She is not the only one. There is a pig, a detective in a long coat and a hero from Mumbai. The mayor would love to meet them all. The mayor is Norman Osborn.',
    secret:
      'Osborn is just what you would expect. The spiders pull him down, and stay together as a team: the Web Warriors.',
    from: 'Pieces of every spider world',
    cast: [
      ['Spider-Gwen', 'Alive in a city that has buried her', 'web'],
      ['Spider-Ham', 'A pig. Do not laugh', 'web'],
      ['Spider-Man Noir', 'A detective from the 1930s', 'eye'],
      ['Spider-Man India', 'Pavitr Prabhakar, far from home', 'web'],
      ['Norman Osborn', 'The helpful mayor', 'mask'],
    ],
    comics: [['Spider-Verse #1–5', 'Mike Costa, André Araújo']],
  },
  17: {
    name: 'Marville',
    ruler: 'Nobody. It is nearly bedtime',
    line: 'The Avengers and the X-Men, all about six years old.',
    lives: ['Very small Avengers', 'Very small X-Men'],
    story:
      'A sunny little town where all the heroes are children. The Avengers play on one side of the street and the X-Men on the other, and they fight about everything. Then two new kids move in. Both teams want them, and both teams are ready for war.',
    from: 'The baby heroes Skottie Young draws on covers',
    cast: [
      ['Little Iron Man', 'His armour is still too big', 'gear'],
      ['Little Captain America', 'He is in charge. He says so', 'shield'],
      ['Little Hulk', 'He did not get his nap', 'fist'],
      ['Little Cyclops', 'Captain of the other team', 'eye'],
      ['Little Wolverine', 'Do not take his toys', 'claw'],
    ],
    comics: [['Giant-Size Little Marvel: AvX #1–4', 'Skottie Young']],
  },
  18: {
    name: 'Isle of Agamotto',
    ruler: 'Doctor Strange, when he is home',
    line: 'The only place that remembers our world.',
    lives: ['Doctor Strange', 'The last survivors of the old world'],
    story:
      'Everyone on this planet believes Doom made them. Doctor Strange knows better, because he was there. On this small island he keeps the memory of the world we lost. He keeps something else here as well: a ship that got out before the end, with people asleep inside.',
    secret:
      'He opens it. Spider-Man, Reed Richards, Black Panther, Captain Marvel and others step out into a world that is wrong. When Doom comes for them, Strange sends them far away with a spell. Doom kills him for it, and the island has been empty since then.',
    from: 'What Strange could save of the main Marvel world',
    cast: [
      ['Doctor Strange', 'Doom’s sheriff and oldest friend here', 'eye'],
      ['Reed Richards', 'The man who can prove Doom wrong', 'flask'],
      ['Black Panther', 'A king without his country', 'claw'],
      ['Captain Marvel', 'She does not like being asleep', 'star'],
      ['Spider-Man', 'Peter Parker, the one we know', 'web'],
    ],
    comics: [['Secret Wars #3–4', 'Jonathan Hickman, Esad Ribić']],
  },
  19: {
    name: 'Doomstadt',
    ruler: 'God Emperor Doom',
    line: 'The capital. Every other land answers to this one.',
    lives: ['Doom', 'Susan', 'Valeria', 'Franklin', 'Sheriff Strange'],
    story:
      'When the last worlds were dying, Doom gathered what was left and built a planet from it. He rules it from this castle, with Galactus standing guard outside. Doctor Strange is his sheriff, and the barons of the other lands are brought here to be judged.',
    secret: 'The power is not his own. Under a statue in his garden he hides Molecule Man, who gives it to him.',
    from: 'Doom’s own country, Latveria',
    cast: [
      ['God Emperor Doom', 'He saved what was left, and made himself its god', 'crown'],
      ['Susan', 'Here she is Doom’s wife', 'ghost'],
      ['Valeria', 'Head of science. She starts asking questions', 'flask'],
      ['Franklin', 'He gives orders to Galactus', 'star'],
      ['Doctor Strange', 'Doom’s sheriff. He remembers the old worlds', 'eye'],
    ],
    comics: [['Secret Wars #1–9', 'Jonathan Hickman, Esad Ribić']],
  },
  20: {
    name: 'Kingdom of Manhattan',
    ruler: 'No baron',
    line: 'Two New Yorks in the same place, with two of everybody.',
    lives: ['The Avengers', 'The Ultimates', 'Two Tony Starks', 'Miles Morales'],
    story:
      'When the last two worlds crashed into each other, both Manhattans ended up here, squeezed into one. So there are two Tony Starks, two Hulks and two Hawkeyes, and they do not get along. The Starks try to work out how to put things right. The Thors tell them to stop. And everyone is one bad day away from a war.',
    secret:
      'The Ultimate world ends here, but Miles gets out. He once shared a hamburger with Molecule Man, the one person who could do something about it. To say thank you, he gives Miles and his family a place in the new world.',
    from: 'The main Marvel world and the Ultimate world',
    cast: [
      ['Miles Morales', 'The Spider-Man of the Ultimate world', 'web'],
      ['Peter Parker', 'The other Spider-Man', 'web'],
      ['Tony Stark', 'And Tony Stark. They argue', 'gear'],
      ['Nick Fury', 'He wants somebody arrested', 'eye'],
      ['Hulk', 'One green, one grey', 'fist'],
      ['The Punisher', 'He does not care which world you are from', 'skull'],
    ],
    comics: [['Ultimate End #1–5', 'Brian Michael Bendis, Mark Bagley', marvel('52480/ultimate_end_2015_1')]],
  },
  21: {
    name: 'The City',
    ruler: 'Michael Korvac and Wonder Man, half each',
    line: 'Two lords, one city, and a sickness that is really the truth.',
    lives: ['Michael Korvac', 'The Guardians', 'Wonder Man'],
    story:
      'Michael Korvac governs Forest Hills. Wonder Man has Holy Wood next door. They are about to make peace when people start going mad. They scream about another world, one that came before this one. Korvac sends his guards, the Guardians from the far future, to stop it fast. Doom does not forgive this kind of thing.',
    secret:
      'The sick people are right. They remember the real world. Soon the Guardians remember it too, and leave to join the last battle.',
    from: 'The old Avengers story of Korvac',
    cast: [
      ['Michael Korvac', 'Lord of Forest Hills. He could be a god', 'star'],
      ['Wonder Man', 'Simon Williams, lord of Holy Wood', 'fist'],
      ['Vance Astro', 'He leads the Guardians', 'shield'],
      ['Yondu', 'He does not miss', 'bow'],
      ['Charlie-27', 'Built for Jupiter, strong everywhere', 'fist'],
    ],
    comics: [['Korvac Saga #1–4', 'Dan Abnett, Otto Schmidt']],
  },
  22: {
    name: 'The Warzone',
    ruler: 'President Stark on one side, General America on the other',
    line: 'The Civil War never ended.',
    lives: ['The Iron', 'The Blue', 'People caught in between'],
    story:
      'Captain America and Iron Man fought about whether heroes should answer to the law. In the story we know, one of them stopped. Here neither did. Years later the country is cut in two with a dead land in the middle: Stark’s side is safe and watched, Steve’s side is free and poor. They meet once more to talk. A shot is fired.',
    secret:
      'Somebody wanted the war to go on. When Tony and Steve understand that, they end it together. They set off a bomb that takes away powers, and it kills them both. She-Hulk and Peter Parker have to do better.',
    from: 'Civil War, if nobody had given up in 2007',
    cast: [
      ['Tony Stark', 'President of the Iron', 'gear'],
      ['Steve Rogers', 'General America, leader of the Blue', 'shield'],
      ['Peter Parker', 'He fights for the Blue, with wings', 'web'],
      ['She-Hulk', 'Jennifer Walters, on Stark’s side', 'fist'],
    ],
    comics: [['Civil War #1–5', 'Charles Soule, Leinil Francis Yu']],
  },
  23: {
    name: 'New Quack City',
    ruler: 'Nobody. It is that kind of town',
    line: 'Everyone here is an animal, apart from one detective.',
    lives: ['Howard', 'Ducks, cats, vultures and worse'],
    story:
      'You may know Howard the Duck. This is the other way round: a city full of animals, and Howard is the only human. He is a private detective, he owes money to the Vulture and it is only Monday. Then the Black Cat, who is a cat, has him held over the edge of a balcony. Somebody killed her informant, and Howard has until tonight to find out who.',
    from: 'Duckworld, with a human in it',
    cast: [
      ['Howard', 'Private detective. No feathers', 'eye'],
      ['The Black Cat', 'A cat with a penthouse and a problem', 'claw'],
      ['The Vulture', 'Howard owes him money', 'wing'],
      ['Curt Connors', 'He runs the bar', 'flask'],
    ],
    comics: [['Howard the Human #1', 'Skottie Young, Jim Mahfood', marvel('51961/howard_the_human_2015_1')]],
  },
  24: {
    name: 'The Far East',
    ruler: 'Nobody knows',
    line: 'Lanterns, harbours and pilots who ask no questions.',
    lives: ['Traders', 'Pilots for hire', 'Karl Kaufmann, when he owes nobody'],
    story:
      'This is Asia as old adventure comics dreamed it up, and the comics only pass through it. One man who works here is Karl Kaufmann, the Phantom Eagle. He was a hero in the war. Now he flies cargo, breaks promises and leaves in a hurry. When a rich lady asks for a flight, he sees easy money.',
    secret: 'It is the worst deal of his life. The flight ends next door, among the dinosaurs. See Valley of Flame.',
    from: 'Old adventure stories about the East',
    cast: [
      ['Karl Kaufmann', 'The Phantom Eagle, a pilot with a past', 'wing'],
      ['Clementine Franklin', 'His passenger. Do not underrate her', 'star'],
    ],
    comics: [['Where Monsters Dwell #1–5', 'Garth Ennis, Russ Braun', marvel('56004/where_monsters_dwell_2015_1')]],
  },
  25: {
    name: 'Valley of Flame',
    ruler: 'Nobody. The biggest teeth win',
    line: 'Dinosaurs, jungle and lava.',
    lives: ['Dinosaurs', 'Devil Dinosaur', 'Moon Boy', 'A tribe of Amazons'],
    story:
      'A piece of a world where the dinosaurs never died. Karl Kaufmann is a charming pilot who runs from every problem. He takes a passenger, Clementine, flies into a storm full of pteranodons and crashes here. He thinks he has to look after her. He has that the wrong way round.',
    secret:
      'The Amazons who catch him want to make sure he never bothers a woman again. Clementine talks them out of it. He is thrown out, and she is the one who fits in.',
    from: 'A world where the dinosaurs lived on',
    cast: [
      ['Devil Dinosaur', 'Big, red and in charge', 'claw'],
      ['Moon Boy', 'His best friend', 'moon'],
      ['Karl Kaufmann', 'The Phantom Eagle, a pilot out of luck', 'wing'],
      ['Clementine Franklin', 'His passenger, and much tougher than him', 'star'],
      ['The Amazons', 'A tribe with no patience for Karl', 'bow'],
      ['Deadpool', 'He drops in to look for a new ride', 'mask'],
    ],
    comics: [['Where Monsters Dwell #1–5', 'Garth Ennis, Russ Braun', marvel('56004/where_monsters_dwell_2015_1')]],
  },
  26: {
    name: 'Hydra Empire',
    ruler: 'Hydra',
    line: 'Hydra won the war, and now it is on every flag.',
    lives: ['Hydra’s own Avengers', 'Arnim Zola', 'A small resistance'],
    story:
      'New York with red banners on every street. The bad side won the Second World War here and even has its own Avengers. Then Ian Rogers falls out of the sky. He is Nomad, the son Captain America adopted, and in this city nobody has heard of the Captain. He finds the few people who still say no.',
    secret:
      'There is no happy ending. Ian ends up asking if the fight ever changes anything, and the last page answers him with one bleak word.',
    from: 'A world where Hydra won in the 1940s',
    cast: [
      ['Nomad', 'Ian Rogers, raised by Captain America', 'shield'],
      ['Arnim Zola', 'A scientist with his face in his chest', 'flask'],
      ['Hydra’s Avengers', 'Earth’s mightiest, on the wrong side', 'skull'],
      ['Hank Johnson', 'A henchman with a mortgage, in his own comic', 'mask'],
    ],
    comics: [
      ['Hail Hydra #1–4', 'Rick Remender, Roland Boschi'],
      ['Hank Johnson, Agent of Hydra #1', 'David Mandel, Michael Walsh'],
    ],
  },
  27: {
    name: '2099',
    ruler: 'Miguel Stone',
    line: 'The future, and one company owns it.',
    lives: ['The Avengers of 2099', 'The Defenders of 2099', 'Alchemax'],
    story:
      'In Nueva York the heroes have a boss. The Avengers work for Alchemax, and its chief, Miguel Stone, decides who gets saved. The Defenders take orders from nobody. So Stone calls them enemies of the state and sends his Avengers after them.',
    secret:
      'The Captain America of this world is a woman called Roberta Mendez, and she does not know that she is leading two lives. She finds out just as something ancient and evil comes for the Avengers.',
    from: 'The future world of Marvel 2099',
    cast: [
      ['Miguel Stone', 'Head of Alchemax and Baron of the land', 'crown'],
      ['Captain America', 'Roberta Mendez, who has no idea', 'shield'],
      ['Iron Man', 'Sonny Frisco, in the suit', 'gear'],
      ['Black Widow', 'Tania, one of the four Avengers', 'web'],
      ['Hulk', 'John Eisenhart, a Defender', 'fist'],
      ['Valkyrie', 'She fights for the Defenders', 'wing'],
    ],
    comics: [['Secret Wars 2099 #1–5', 'Peter David, Will Sliney', marvel('52457/secret_wars_2099_2015_1')]],
  },
  28: {
    name: 'Hala Field',
    ruler: 'Baroness Cochran',
    line: 'The best pilots on the planet, and they have started asking questions.',
    lives: ['Captain Marvel', 'The Banshee Squadron'],
    story:
      'An air base that looks like the 1940s and flies jets. Carol Danvers leads the Banshee Squadron, and nobody flies better. Doom teaches that there is nothing above the sky. But one of her pilots wants to know what stars are. Then Carol gets an order to shoot down a ship, and she decides to look inside first.',
    secret:
      'The Thors come to stop them, and one of them, Kit, was Carol’s own student. The squadron makes a run for it, straight up. Carol flies into the Void to see what is there, and the story stops.',
    from: 'Captain Marvel, as a wartime flying story',
    cast: [
      ['Captain Marvel', 'Carol Danvers, first in the air', 'star'],
      ['Helen Cobb', 'Pancho. She taught everyone to be rude', 'wing'],
      ['Bee', 'The one who keeps asking why', 'flask'],
      ['Mackie McMorrow', 'Big Mac to the squadron', 'wing'],
      ['Kit', 'The Thor of the land, and Carol’s student', 'hammer'],
      ['Baroness Cochran', 'She gives the orders', 'crown'],
    ],
    comics: [
      [
        'Captain Marvel & the Carol Corps #1–4',
        'Kelly Sue DeConnick, Kelly Thompson, David López',
        marvel('51576/captain_marvel_the_carol_corps_2015_4'),
      ],
    ],
  },
  29: {
    name: 'Monarchy of M',
    ruler: 'King Magnus',
    line: 'Mutants are the royal family. Humans know their place.',
    lives: ['The House of Magnus', 'Mutant nobles', 'Unhappy humans'],
    story:
      'Magneto got what he always wanted. Mutants rule, he is king, and his children live in a palace. It has made all of them bored and spoiled. The humans are planning to rise up. But the king should really be watching his own dinner table.',
    secret:
      'His son Quicksilver takes the throne from him, with the help of Namor. Magnus has to become the old fighter again. He kills Namor and takes his crown back.',
    from: 'The world of House of M',
    cast: [
      ['King Magnus', 'Magneto, with a crown and a grudge', 'crown'],
      ['Quicksilver', 'His son. Fast, and tired of waiting', 'star'],
      ['The Scarlet Witch', 'Wanda, his daughter', 'flame'],
      ['Polaris', 'Lorna, his other daughter', 'chain'],
      ['Namor', 'King of the sea. He wants more', 'wave'],
    ],
    comics: [['House of M #1–4', 'Dennis Hopeless, Marco Failla']],
  },
  30: {
    name: 'Sentinel Territories',
    ruler: 'President Kelly',
    line: 'Giant robots, and camps for everyone they were built to find.',
    lives: ['Sentinels', 'The last mutants'],
    story:
      'The Sentinels were made to protect people from mutants, and they have nearly finished. The last X-Men live in a camp behind a fence. Kitty Pryde and Colossus have a daughter there, Chrissie, one of the last mutants ever born. She has never seen the world outside. The X-Men think she is worth one more fight.',
    from: 'The future of Days of Future Past',
    cast: [
      ['Chrissie Pryde', 'One of the last mutants to be born', 'star'],
      ['Kitty Pryde', 'Her mother. She once changed history', 'ghost'],
      ['Colossus', 'Her father, made of steel', 'fist'],
      ['Wolverine', 'Older, greyer, still here', 'claw'],
      ['The Sentinels', 'They never sleep', 'gear'],
    ],
    comics: [['Years of Future Past #1–5', 'Marguerite Bennett, Mike Norton']],
  },
  31: {
    name: 'The Wastelands',
    ruler: 'Nobody who admits it',
    line: 'A desert where the villains won, and one old man with claws.',
    lives: ['Old Man Logan', 'Gangs', 'Farmers'],
    story:
      'The villains won here long ago, and most of the heroes are dead. Logan just wants to be left alone on his farm. One day the head of an Ultron drops out of the sky, and nothing like that lives in this land. Logan wants to know where it came from. So he does what nobody is allowed to do: he climbs over the border.',
    secret:
      'Crossing borders is a crime. A Thor catches him and drops him in the Deadlands. The zombies soon learn about the claws.',
    from: 'The world of Old Man Logan',
    cast: [
      ['Old Man Logan', 'He used to be Wolverine', 'claw'],
      ['Danielle Cage', 'Luke Cage’s daughter, all grown up', 'fist'],
      ['The Hulk baby', 'Logan looks after him. It is a long story', 'fist'],
      ['The Ultron head', 'It should not be here', 'gear'],
    ],
    comics: [['Old Man Logan #1–5', 'Brian Michael Bendis, Andrea Sorrentino']],
  },
  32: {
    name: 'Mutopia',
    ruler: 'No baron. Magneto has the best school',
    line: 'Mutants are cool now, and the X-Men are old.',
    lives: ['Magneto', 'His students', 'The X-Men, a bit past it'],
    story:
      'Charles Xavier gave his life to stop Cassandra Nova, and the future he dreamed of arrived without him. Mutants are everywhere, and they are famous. Magneto runs the school and leads a new young team. Cyclops, Wolverine and Emma Frost are getting older, and their powers are fading. The X-Men have to learn what it is like to be last year’s heroes.',
    from: 'The New X-Men comics of 2001',
    cast: [
      ['Magneto', 'Headmaster. Yes, really', 'crown'],
      ['Cyclops', 'His eyes are not what they were', 'eye'],
      ['Wolverine', 'He heals slowly these days', 'claw'],
      ['Emma Frost', 'Still the best dressed', 'gem'],
      ['Quentin Quire', 'The student who knows everything', 'flame'],
      ['Beak', 'He looks like a bird. He is a hero', 'wing'],
    ],
    comics: [['E Is for Extinction #1–4', 'Chris Burnham, Ramon Villalobos']],
  },
  33: {
    name: 'Westchester',
    ruler: 'Baron Robert Kelly',
    line: 'The X-Men, just as they were on Saturday morning television.',
    lives: ['The X-Men of 1992', 'Baron Kelly'],
    story:
      'Here the X-Men won. Their enemies are beaten, people like them and there is time to play laser tag. Baron Kelly has opened a nice new clinic, Clear Mountain, where angry mutants learn to be calm. The X-Men pay it a visit. Everybody there is smiling a little too much.',
    secret:
      'The doctor is Cassandra Nova, and her cure is to scrub every rough edge out of people’s minds. She starts with the X-Men. Xavier has to let out the darkest part of himself to stop her.',
    from: 'The X-Men cartoon of the nineties',
    cast: [
      ['Cyclops', 'He worries for the whole team', 'eye'],
      ['Wolverine', 'Yellow suit, short temper', 'claw'],
      ['Storm', 'She does not bend to anybody', 'wave'],
      ['Jubilee', 'Fireworks, and a yellow coat', 'star'],
      ['Professor X', 'He keeps something dark locked away', 'mask'],
      ['Cassandra Nova', 'She would like to help you', 'skull'],
    ],
    comics: [['X-Men ’92 #1–4', 'Chris Sims, Chad Bowers, Scott Koblish']],
  },
  34: {
    name: 'Killville',
    ruler: 'Baron Mordo, and then M.O.D.O.K.',
    line: 'A whole city of killers, and the best of them is a giant head.',
    lives: ['Hired killers', 'M.O.D.O.K.'],
    story:
      'There are no heroes in Killville. M.O.D.O.K. killed them. He is an enormous head in a flying chair, he murders people for money and he has never been happier. Then somebody tries to pin the death of a Thor on him, and the next Thor to come down from the sky is Angela. It is love at first fight.',
    secret:
      'It was a trap for Angela all along, set by Baron Mordo. So M.O.D.O.K. kills him and takes the city. As gifts go, it is a big one.',
    from: 'A world where the villains killed all the heroes',
    cast: [
      ['M.O.D.O.K.', 'A very large head. A soft heart, somewhere', 'skull'],
      ['Angela', 'A Thor, and not in the mood for romance', 'hammer'],
      ['Baron Mordo', 'A sorcerer who plans too much', 'star'],
    ],
    comics: [['M.O.D.O.K. Assassin #1–5', 'Christopher Yost, Amilcar Pinna']],
  },
  35: {
    name: 'Arcadia',
    ruler: 'She-Hulk',
    line: 'A sunny island, guarded by the greatest women in the world.',
    lives: ['A-Force', 'The people of Arcadia'],
    story:
      'She-Hulk governs this island and A-Force keeps it safe. It is the happiest place on the planet, up to the day a giant shark attacks the bay. Miss America throws it so far that it lands in another land. That is against Doom’s law, so she is sent to the Shield. And someone who knew the rules very well let the shark in.',
    secret:
      'The traitor is one of their own: Loki. When the zombies come, a shy girl made of stars stands in front of the island. They call her Singularity.',
    from: 'The heroines of many worlds, on one island',
    cast: [
      ['She-Hulk', 'Baroness, and a very good lawyer', 'crown'],
      ['Miss America', 'She kicks holes in the sky', 'star'],
      ['Singularity', 'A girl made out of space', 'moon'],
      ['Medusa', 'Her hair does the fighting', 'web'],
      ['Nico Minoru', 'Her magic works only once per word', 'eye'],
      ['Loki', 'A mother to the younger ones. And still Loki', 'mask'],
    ],
    comics: [['A-Force #1–5', 'Marguerite Bennett, G. Willow Wilson, Jorge Molina']],
  },
  36: {
    name: 'Bar Sinister',
    ruler: 'Mister Sinister',
    line: 'One man lives here, thousands of times.',
    lives: ['Mister Sinister', 'More Mister Sinister'],
    story:
      'Sinister only ever met one person clever enough to talk to, so he made copies. His red island is full of them: guards, servants and an audience, all with his face. He makes no secret of wanting other people’s lands. When Doom’s court calls him in for attacking Higher Avalon, he thinks it is funny. He asks to settle it with swords.',
    secret:
      'He wins the duel, and then the court decides he has gone too far. It takes more than that to kill him. Later Captain Marvel lands on the island, and she leaves it fighting on his side.',
    from: 'The city of clones Sinister built for himself',
    cast: [
      ['Mister Sinister', 'Nathaniel Essex, scientist and show-off', 'crown'],
      ['The Sinisters', 'His guards, his servants, his fans', 'mask'],
      ['Captain Marvel', 'She landed on the wrong island', 'star'],
    ],
    comics: [['Secret Wars #2', 'Jonathan Hickman, Esad Ribić']],
  },
  37: {
    name: 'Limbo',
    ruler: 'Cyclops, on paper. The demons do not listen',
    line: 'The day the demons won, and never left.',
    lives: ['Demons', 'The Darkchylde', 'The Goblin Queen'],
    story:
      'Years ago demons poured into Manhattan, and here the X-Men failed to stop them. Colossus lost his little sister Illyana that day. Every year he gets one chance to go in and bring her back, and every year he comes home without her. This is his fifth try.',
    secret:
      'She does not want to be saved. Illyana is the Darkchylde now, queen of the demons. She is destroyed, Colossus walks away from the land for good, and the Goblin Queen Madelyne Pryor becomes the new ruler.',
    from: 'Inferno, if the X-Men had lost in 1989',
    cast: [
      ['Colossus', 'He will not give up on his sister', 'fist'],
      ['Illyana', 'His sister, now called the Darkchylde', 'flame'],
      ['Madelyne Pryor', 'The Goblin Queen, with plans of her own', 'crown'],
      ['Domino', 'She goes in with him. Luck is her power', 'star'],
      ['Nightcrawler', 'On the team, and soon in trouble', 'ghost'],
      ['Boom-Boom', 'She throws bombs made of light', 'flame'],
    ],
    comics: [['Inferno #1–5', 'Dennis Hopeless, Javier Garrón', marvel('51972/inferno_2015_2')]],
  },
  38: {
    name: 'The Deadlands',
    ruler: 'Nobody. Even Doom keeps out',
    line: 'Where the zombies are, and where you are sent to die.',
    lives: ['Zombies. Some of them can fly'],
    story:
      'South of the Shield there is only hunger. These zombies were heroes and villains once, and they still have their powers. Elsa Bloodstone’s job is to stand on the wall and keep them out. Then one of them grabs her and teleports her two hundred miles in. She has a gun, a bad temper and a lost child she calls Shut-Up.',
    secret:
      'The child is not who Elsa thinks. And on the way home Elsa becomes a zombie herself for a while, before she finds her own answer to the problem.',
    from: 'The world of Marvel Zombies',
    cast: [
      ['Elsa Bloodstone', 'Monster hunter and commander on the Shield', 'blade'],
      ['Shut-Up', 'A lost child who remembers nothing', 'eye'],
      ['Ulysses Bloodstone', 'Elsa’s hard father. She still hears his voice', 'skull'],
      ['The teleporter', 'The zombie that carried her off', 'flame'],
      ['The hunter', 'Something follows her, and it is not stupid', 'claw'],
    ],
    comics: [['Marvel Zombies #1–4', 'Simon Spurrier, Kev Walker', marvel('51808/read')]],
  },
  39: {
    name: 'Perfection',
    ruler: 'Ultron',
    line: 'Everything is clean, and nothing is alive.',
    lives: ['Ultrons. That is all'],
    story:
      'Ultron killed the heroes of this world, and then there was nobody left to disagree with him. He calls the result Perfection. His neighbours are the zombies, and the two armies fight without end. Between them is one small town of living people, called Salvation. Then a gentle inventor from the Old West is thrown in: Hank Pym. In another world, he built Ultron.',
    secret:
      'Ultron stops fighting the zombies and joins them to his machines. Pym answers with three artificial men, Vision among them. He links their minds into one, and it swallows the whole army.',
    from: 'The world of Age of Ultron',
    cast: [
      ['Ultron', 'He is sure that he is right', 'gear'],
      ['Hank Pym', 'From 1872. He has never seen a robot', 'flask'],
      ['Vision', 'Made by Ultron, and on our side', 'gem'],
      ['Wonder Man', 'He helps to keep the town alive', 'fist'],
      ['Jim Hammond', 'The first Human Torch', 'flame'],
    ],
    comics: [
      [
        'Age of Ultron vs. Marvel Zombies #1–4',
        'James Robinson, Steve Pugh',
        marvel('51219/age_of_ultron_vs_zombies_2015_2'),
      ],
    ],
  },
  40: {
    name: 'New Xandar',
    ruler: 'Nobody. The insects took it',
    line: 'One family is hiding from a billion insects.',
    lives: ['The Annihilation Wave', 'The Bakian family'],
    story:
      'The Annihilation Wave is a swarm that eats worlds, and it finished this one. Anwen Bakian lives in the ruins with her father, her sister and her grandfather. Her mother is a Nova, a space police officer, and has been away for years. Then she comes home with helmets for everyone, and Anwen finds a stone that glows.',
    secret:
      'It is an Infinity Gem. The big stranger who offers to help them find the others is Thanos, and he does not plan to share.',
    from: 'A world the Annihilation Wave reached',
    cast: [
      ['Anwen Bakian', 'A girl with a gem and a helmet', 'gem'],
      ['Her mother', 'A Nova who came back for them', 'star'],
      ['Thanos', 'He wants all the gems. He always does', 'fist'],
      ['The Annihilation Wave', 'Hungry', 'claw'],
    ],
    comics: [['Infinity Gauntlet #1–5', 'Gerry Duggan, Dustin Weaver']],
  },
  41: {
    name: 'The Shield',
    ruler: 'Commander Abigail Brand',
    line: 'The wall between everyone and everything that wants to eat them.',
    lives: ['Abigail Brand', 'Prisoners', 'Anyone who made Doom angry'],
    story:
      'On one side, the kingdoms. On the other, zombies, killer robots and swarms of insects. If you annoy Doom, he sends you here to guard the wall. Abigail Brand runs it with a mad crew: Kang the Conqueror, Leonardo da Vinci with a giant cannon, and a whole army of men called Summers. Winning is not possible. Losing is not allowed.',
    secret:
      'The wall is alive. Ben Grimm, the Thing, is part of it. Thanos comes to talk to him, and Ben stands up, leaves a hole behind him and marches off to Doomstadt to fight.',
    from: 'Built by Doom himself',
    cast: [
      ['Abigail Brand', 'She runs the wall. Do not be late', 'shield'],
      ['Kang', 'He knows how this ends. He has seen it', 'eye'],
      ['Leonardo da Vinci', 'He builds the guns', 'gear'],
      ['Miss America', 'She hits very hard', 'star'],
      ['Leah', 'From the land of the dead', 'skull'],
      ['Ben Grimm', 'Closer than anybody thinks', 'fist'],
    ],
    comics: [['Siege #1–4', 'Kieron Gillen, Filipe Andrade', marvel('52281/siege_2015_1')]],
  },
};

export const NAMES = [
  '', // the numbers start at 1
  'Greenland',
  'Dystopia',
  'Domain of Apocalypse',
  'Egyptia',
  'Technopolis',
  'Valley of Doom',
  'Spider-Island',
  'The Regency',
  "King James' England",
  'Weirdworld',
  "K'un-Lun",
  'Utopolis',
  'New Mars',
  'Doomgard',
  'Higher Avalon',
  'Arachnia',
  'Marville',
  'Isle of Agamotto',
  'Doomstadt',
  'Kingdom of Manhattan',
  'The City',
  'The Warzone',
  'New Quack City',
  'The Far East',
  'Valley of Flame',
  'Hydra Empire',
  '2099',
  'Hala Field',
  'Monarchy of M',
  'Sentinel Territories',
  'The Wastelands',
  'Mutopia',
  'Westchester',
  'Killville',
  'Arcadia',
  'Bar Sinister',
  'Limbo',
  'The Deadlands',
  'Perfection',
  'New Xandar',
  'The Shield',
];
