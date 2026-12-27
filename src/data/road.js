/*
  The comics that lead to Secret Wars (2015), for "See the path" (components/road.js).

  at: [column, row] in the chart     to: where its road goes     gold: part of the short way
  pictures: [{ img: 'solve-everything-1.webp', title: 'Fantastic Four #570 cover', source: 'Fantastic Four #570 (2009)' }]
            The files go in public/images/path/. A comic without pictures shows only its text.
  Nothing outside "spoiler" may give away how a story ends.
*/
export const PATH = [
  {
    id: 'first-one',
    at: [0, 3],
    road: 'The first Secret Wars',
    year: '1984–85',
    title: 'The first one',
    issues: 'Secret Wars #1–12 (1984)',
    line: 'Heroes and villains, dropped on a strange planet.',
    story:
      'A being called the Beyonder takes heroes and villains from Earth, drops them on a planet made of pieces of other planets, and tells them to fight.',
    why: 'It is not part of the same story. But the name Battleworld, the patchwork planet and a Doom who wants more all come from here.',
    spoiler: 'Doom steals the power of the Beyonder and becomes a god. He cannot hold on to it, and loses everything.',
    to: { 'secret-wars': 'dotted' },
    pictures: [
      { img: 'first-one-1.webp', title: 'Secret Wars #1 cover', source: 'Secret Wars #1 (1984)' },
      { img: 'first-one-2.webp', title: 'Spider-Man in his new black suit', source: 'Secret Wars #8 (1984)' },
    ],
  },
  {
    id: 'solve-everything',
    at: [0, 0],
    road: 'Reed and Doom',
    year: '2009–11',
    title: 'Solve Everything',
    issues: 'Fantastic Four #570–588',
    line: 'Reed meets a council of other Reeds.',
    story:
      'Reed Richards wants to fix every problem there is. He finds a council of Reeds from other worlds who do exactly that, and he has to decide what he would give up to join them.',
    why: 'The writer, Jonathan Hickman, starts here and finishes in Secret Wars. Reed, his family and Doom are the heart of all of it.',
    spoiler:
      'The other Reeds have all given up their families. Our Reed goes home. Later, Johnny Storm gives his life to hold a door shut.',
    to: { 'future-foundation': 'green' },
    pictures: [
      { img: 'solve-everything-1.webp', title: 'Fantastic Four #570 cover', source: 'Fantastic Four #570 (2009)' },
      {
        img: 'solve-everything-2.webp',
        title: 'Reed among the Council of Reeds',
        source: 'Fantastic Four #570 (2009)',
      },
    ],
  },
  {
    id: 'future-foundation',
    at: [1, 0],
    road: 'Reed and Doom',
    year: '2011–12',
    title: 'Future Foundation',
    issues: 'FF #1–11, Fantastic Four #600–604',
    line: 'Valeria asks Doom for help.',
    story:
      'Reed starts a school for the cleverest children alive. A few of the other Reeds are stuck on our Earth and up to no good, so his daughter Valeria asks the one man who has always wanted to beat Reed: Doctor Doom.',
    why: 'Doom and Valeria trust each other here. Remember that when you meet them again in Doomstadt.',
    spoiler: 'Johnny Storm comes back from the dead, with an army behind him.',
    to: { 'time-runs-out': 'green' },
    pictures: [
      { img: 'future-foundation-1.webp', title: 'FF #1 cover', source: 'FF #1 (2011)' },
      { img: 'future-foundation-2.webp', title: 'Doctor Doom answers Valeria’s call', source: 'FF #2 (2011)' },
    ],
  },
  {
    id: 'avengers-world',
    at: [1, 1],
    road: 'The Avengers',
    year: '2012–13',
    title: 'Avengers World',
    issues: 'Avengers #1–17',
    line: 'A much bigger team, for much bigger trouble.',
    story:
      'Captain America and Iron Man build the biggest team of Avengers ever. They need it: somebody on Mars has started to remake the Earth.',
    why: 'Tony is keeping something from Steve the whole time. The other half of the story is in New Avengers.',
    spoiler:
      'Hyperion, one of the new members, is the last man of a dead universe. It died when two Earths crashed together.',
    to: { infinity: 'green' },
    pictures: [
      { img: 'avengers-world-1.webp', title: 'Avengers #1 cover', source: 'Avengers #1 (2012)' },
      {
        img: 'avengers-world-2.webp',
        title: 'Captain America and the expanded Avengers',
        source: 'Avengers #1 (2012)',
      },
    ],
  },
  {
    id: 'everything-dies',
    at: [1, 2],
    gold: true,
    road: 'The Illuminati',
    year: '2013',
    title: 'Everything Dies',
    issues: 'New Avengers #1–6',
    count: 6,
    line: 'Two Earths, one sky. One of them has to go.',
    story:
      'Black Panther sees another Earth hanging in the sky. When two Earths meet, both universes die, unless one of the two Earths goes first. A handful of heroes find out, and tell nobody.',
    why: 'These crashes are called incursions. If you read only one book before Secret Wars, take this one.',
    spoiler: 'Captain America refuses to destroy a world. So his friends wipe his memory and send him home.',
    to: { infinity: 'gold' },
    pictures: [{ img: 'everything-dies-1.webp', title: 'New Avengers #1 cover', source: 'New Avengers #1 (2013)' }],
  },
  {
    id: 'infinity',
    at: [2, 1.5],
    gold: true,
    road: 'Both teams',
    year: '2013',
    title: 'Infinity',
    issues: 'Infinity #1–6',
    count: 6,
    line: 'The Avengers leave Earth. Thanos notices.',
    story:
      'The oldest beings in space are wiping out worlds on their way to Earth. The Avengers fly out to stop them, and Thanos sees a planet with nobody home.',
    why: 'Both teams meet in the same war here, and Thanos becomes part of the story for good.',
    spoiler:
      'The Avengers win both wars. Thanos ends up frozen in amber, and the Illuminati keep him. Of course that goes wrong.',
    to: { 'infinite-avengers': 'green', 'perfect-world': 'green', 'time-runs-out': 'gold' },
    pictures: [
      { img: 'infinity-1.webp', title: 'Infinity #1 cover', source: 'Infinity #1 (2013)' },
      { img: 'infinity-2.webp', title: 'Thanos looks out across the stars', source: 'Infinity #1 (2013)' },
    ],
  },
  {
    id: 'infinite-avengers',
    at: [3, 1],
    road: 'The Avengers',
    year: '2014',
    title: 'Infinite Avengers',
    issues: 'Avengers #24–34',
    line: 'Captain America remembers something.',
    story:
      'Captain America wakes up with a memory he is not supposed to have, and goes straight to Tony Stark with it. Then a jewel that controls time throws him into the future, again and again.',
    why: 'This is where the two best friends of the Avengers stop being friends.',
    spoiler:
      'He finds out what the Illuminati did to him, and what they are building. When he is back, he goes hunting for them.',
    to: { 'time-runs-out': 'green' },
    pictures: [{ img: 'infinite-avengers-1.webp', title: 'Avengers #29 cover', source: 'Avengers #29 (2014)' }],
  },
  {
    id: 'perfect-world',
    at: [3, 2],
    road: 'The Illuminati',
    year: '2014',
    title: 'A Perfect World',
    issues: 'New Avengers #13–23',
    line: 'The nice ways to save the Earth run out.',
    story:
      'Until now the other Earths were empty or lost anyway. The next one is full of people, and it has heroes of its own, who are just as good as ours.',
    why: 'The hardest question of the whole story: would you do it?',
    spoiler:
      'Nobody can press the button, until Namor does. The others throw him out, and he starts a team of his own with Thanos: the Cabal.',
    to: { 'time-runs-out': 'green' },
    pictures: [
      { img: 'perfect-world-1.webp', title: 'New Avengers #18 cover', source: 'New Avengers #18 (2014)' },
      {
        img: 'perfect-world-2.webp',
        title: 'The Great Society, heroes of the other Earth',
        source: 'New Avengers #16.NOW (2014)',
      },
    ],
  },
  {
    id: 'the-maker',
    at: [1, 3],
    road: 'The other Earth',
    year: '2011–12',
    title: 'The Maker',
    issues: 'Ultimate Comics Ultimates #1–12',
    line: 'On another Earth, Reed Richards goes bad.',
    story:
      'The Ultimate universe has its own Reed Richards, younger and much colder. He builds a City where time runs faster, and grows an army in it.',
    why: 'This is the Earth of Miles Morales, and the last one left when everything ends. Its Reed is one of the villains of Secret Wars.',
    spoiler: 'His City wipes out the gods of Asgard. Only Thor is left.',
    to: { cataclysm: 'green' },
    pictures: [
      {
        img: 'the-maker-1.webp',
        title: 'Ultimate Comics Ultimates #1 cover',
        source: 'Ultimate Comics Ultimates #1 (2011)',
      },
      {
        img: 'the-maker-2.webp',
        title: 'The Dome of the Maker’s City',
        source: 'Ultimate Comics Ultimates #1 (2011)',
      },
    ],
  },
  {
    id: 'cataclysm',
    at: [2, 3],
    road: 'The other Earth',
    year: '2013–14',
    title: 'Cataclysm',
    issues: 'The Ultimates’ Last Stand #1–5',
    line: 'Galactus falls into the wrong universe.',
    story:
      'A crack opens between two universes and Galactus falls through it. The Ultimate heroes have never seen anything like him, so they have to ask the worst man they know for help.',
    why: 'It shows how thin the walls between the worlds have become.',
    spoiler:
      'They push Galactus into the Negative Zone, where there is nothing to eat. Their Earth is saved, but not for long.',
    to: { 'time-runs-out': 'green' },
    pictures: [
      {
        img: 'cataclysm-1.webp',
        title: 'Cataclysm: The Ultimates’ Last Stand #1 cover',
        source: 'Cataclysm: The Ultimates’ Last Stand #1 (2013)',
      },
    ],
  },
  {
    id: 'time-runs-out',
    at: [4, 1.5],
    gold: true,
    road: 'Everybody',
    year: '2014–15',
    title: 'Time Runs Out',
    issues: 'Avengers #35–44, New Avengers #24–33',
    count: 20,
    line: 'Eight months later. Everybody hunts everybody.',
    story:
      'The story jumps eight months ahead. The Avengers have broken into sides, the Illuminati are on the run, and there are hardly any universes left.',
    why: 'All the roads meet here. It ends on the last page before Secret Wars.',
    spoiler:
      'The Beyonders are behind all of it. Doom has known for years, and has been fighting them in secret. The last thing Steve and Tony do on their Earth is fight each other.',
    to: { 'secret-wars': 'gold' },
    pictures: [
      { img: 'time-runs-out-1.webp', title: 'Avengers #35 cover', source: 'Avengers #35 (2014)' },
      { img: 'time-runs-out-2.webp', title: 'New Avengers #24 cover', source: 'New Avengers #24 (2014)' },
    ],
  },
  {
    id: 'secret-wars',
    end: true,
    gold: true,
    road: 'The end of the road',
    year: '2015–16',
    title: 'Secret Wars',
    issues: 'Secret Wars #1–9 (2015)',
    count: 9,
    line: 'Doom saves what he can, and calls himself God.',
    story:
      'The last two Earths crash together, and there is nothing left. Except for the pieces that Doom could grab. He builds one planet from them, and nobody on it remembers that there was ever anything else.',
    why: 'You are looking at it. All 41 lands of the globe come from this book and the ones around it.',
    spoiler:
      'Reed and Doom fight over it one last time. Reed wins, and uses the power to bring the universes back, one by one, with his family.',
    to: {},
    pictures: [{ img: 'secret-wars-1.webp', title: 'Secret Wars #1 cover', source: 'Secret Wars #1 (2015)' }],
  },
];

/** How many comics the short way has. */
export const SHORT_WAY = PATH.reduce((sum, c) => sum + (c.count ?? 0), 0);

/** How much of the stage the globe takes while it stands aside, as a share of the width. */
export const EDGE = 0.15;
