export const NPC_NAMES = [
  'Emma', 'Liam', 'Sofia', 'Noah', 'Mia', 'Lucas', 'Ava', 'Ethan', 'Zoe', 'Mason',
  'Chloe', 'Jack', 'Luna', 'Henry', 'Nora', 'Owen', 'Ruby', 'Leo', 'Ivy', 'Cole',
  'Wren', 'Felix', 'Nina', 'Omar', 'Tessa', 'Kai', 'June', 'Axel', 'Lena', 'Milo'
];

export function pickName(rng) {
  return NPC_NAMES[Math.floor(rng() * NPC_NAMES.length)];
}

const GREET_DAY = [
  'Hey. Nice day for a walk, right?',
  'Oh, hi! Out enjoying the sun?',
  'Morning! Well — daytime, anyway.',
  'Hey you. New around here? Haven\'t seen you before.',
  'What\'s up? Just heading somewhere.'
];

const GREET_NIGHT = [
  'Out late? Careful — some cars around here don\'t brake.',
  'Evening. City gets quiet after dark. Kind of nice.',
  'Hey. The streetlights make everything look better at night, don\'t they?',
  'Late one, huh? Me too. Can\'t sleep.'
];

const HURT_LINES = [
  'Whoa — are you okay? I saw a car earlier, people walk into the road like it\'s nothing.',
  'You\'re limping! The clinic is on the corner block. They\'ll patch you up, but it costs.',
  'Rough day? I stick to the sidewalks, personally.'
];

const MOOD_LINES = [
  'Can\'t complain. Work, walk, coffee, repeat.',
  'Honestly? Pretty good. The café pays decent if you don\'t mind the smell of coffee.',
  'Same as everyone — busy. But I like this neighborhood.',
  'Living the dream. Well. A dream, anyway.',
  'Good days and bad days. Today\'s a good one.'
];

const GOSSIP_LINES = [
  'The Grand Mall just opened up north of the café. Big glass place — food court, clothes, the lot.',
  'Word is the houses on the side streets are selling fast. Green sign means for sale, gold means sold.',
  'They put a clinic on the far corner. Hopefully you never need it.',
  'People say if you work a shift at the café, the boss slips you $140 under the table.',
  'A guy got run over on the ring road last week. He\'s fine — well, most of him.'
];

const TIP_LINES = [
  'Work at the café counter. Easy money, and you can buy coffee right after.',
  'Coffee before a long walk. Trust me. You\'ll be flying.',
  'Buy one of the cheap houses first, save up for the rest. Alder Street is the bargain.',
  'Look both ways. Seriously. The cars here have feelings, and none of them are for you.',
  'The mall\'s sandwich is $6 and honestly worth every cent.'
];

const BYE_LINES = [
  'See you around!',
  'Later!',
  'Take care out there.',
  'Yeah, I gotta run too. Bye!'
];

export function greetingFor(game) {
  if (game.time < (game.limpUntil || 0)) {
    return HURT_LINES[Math.floor(Math.random() * HURT_LINES.length)];
  }
  if (game.isNight) {
    return GREET_NIGHT[Math.floor(Math.random() * GREET_NIGHT.length)];
  }
  return GREET_DAY[Math.floor(Math.random() * GREET_DAY.length)];
}

export function topicsFor() {
  return [
    { label: 'How\'s it going?', pool: MOOD_LINES },
    { label: 'Heard anything interesting?', pool: GOSSIP_LINES },
    { label: 'Any advice for me?', pool: TIP_LINES },
    { label: 'See you around.', pool: BYE_LINES, end: true }
  ];
}

export function lineFrom(pool) {
  return pool[Math.floor(Math.random() * pool.length)];
}
