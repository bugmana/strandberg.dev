export const WORLD_SIZE = 256;
export const HALF_WORLD = WORLD_SIZE / 2; // 128
export const PLAY_BOUND = 120;
export const MAX_LEVEL = 10;
export const PLAYER_HEIGHT = 1.75;
export const INTERACT_RANGE = 6;
export const COMBAT_LEASH = 35;
export const TARGET_LEASH = 90;

export function isTouchDevice() {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

export const ZONE_DEFS = [
  { name: 'Northshire Valley', xMin: -120, xMax: 120, zMin: -120, zMax: -30 },
  { name: 'Goldshire Crossroads', xMin: -35, xMax: 35, zMin: -30, zMax: 60 },
  { name: 'Crystal Lake', xMin: 35, xMax: 120, zMin: -30, zMax: 60 },
  { name: 'Fargodeep Mine', xMin: -120, xMax: 120, zMin: 60, zMax: 120 },
];

export const ACTIONS = [
  {
    id: 'heroic_strike',
    icon: 'sword',
    name: 'Heroic Strike',
    cd: 1.5,
    energy: 25,
    type: 'combat',
    minDmg: 10,
    maxDmg: 15,
  },
  {
    id: 'mortal_strike',
    icon: 'axe',
    name: 'Mortal Strike',
    cd: 6,
    energy: 40,
    type: 'combat',
    minDmg: 24,
    maxDmg: 34,
  },
  {
    id: 'potion',
    icon: 'potion',
    name: 'Healing Potion',
    cd: 8,
    energy: 0,
    type: 'heal',
    minHeal: 25,
    maxHeal: 35,
  },
];

export const NPC_DEFS = [
  {
    id: 'smith_argus',
    name: 'Smith Argus',
    title: 'Blacksmith',
    icon: 'anvil',
    portraitClass: 'class-warrior',
    model: '/assets/models/knight.glb',
    level: 6,
    pos: [13, 6],
    color: 0x6080a0,
    patrol: [
      [13, 6],
      [14, 11],
      [14, 2],
    ],
    dialogue: [
      "Welcome to Goldshire, traveler. If your armor needs mending or your blade needs honing, I'm here.",
      'Stormwind keeps the forge burning day and night for the garrison.',
      'Watch yourself near Fargodeep Mine to the south. The kobolds have been bold lately.',
    ],
  },
  {
    id: 'innkeeper_farley',
    name: 'Innkeeper Farley',
    title: "Lion's Pride Inn",
    icon: 'mug',
    portraitClass: 'class-barbarian',
    model: '/assets/models/barbarian.glb',
    level: 40,
    pos: [-13, 5],
    color: 0xb08040,
    dialogue: [
      "Welcome to Lion's Pride Inn. Grab a seat by the hearth and rest your feet.",
      'Travelers from across Elwynn pass through here. Keep the brawling outside.',
      'Marshal Dughan out on the crossroads is looking for help clearing the southern mine.',
    ],
  },
  {
    id: 'brother_paxton',
    name: 'Brother Paxton',
    title: 'Northshire Cleric',
    icon: 'book',
    portraitClass: 'class-mage',
    model: '/assets/models/mage.glb',
    level: 20,
    pos: [13, 40],
    color: 0xd0d0ff,
    patrol: [
      [13, 40],
      [13, 35],
      [13, 45],
    ],
    dialogue: [
      'Light be with you, adventurer. Northshire Abbey stands watch over the valley.',
      'Kobolds have pushed closer to the southern fence line since the last patrol.',
      'Heal your wounds at the inn before heading south into the woods.',
    ],
  },
  {
    id: 'marshal_dughan',
    name: 'Marshal Dughan',
    title: 'Goldshire Marshal',
    icon: 'shield',
    portraitClass: 'class-warrior',
    model: '/assets/models/knight.glb',
    level: 12,
    pos: [0, 20],
    color: 0x7090b0,
    patrol: [
      [0, 20],
      [0, 12],
      [0, 28],
    ],
    dialogue: [
      'Keep your eyes open, citizen. Kobolds have overrun Fargodeep Mine to the south.',
      'The Stormwind guard is stretched thin across Elwynn Forest.',
      'Clear out the mine entrance and report back when the road is safe.',
    ],
  },
  {
    id: 'william_pestle',
    name: 'William Pestle',
    title: 'Alchemist',
    icon: 'flask',
    portraitClass: 'class-rogue',
    model: '/assets/models/rogue.glb',
    level: 10,
    pos: [-13, 40],
    color: 0x60a060,
    dialogue: [
      'Need a draught or tonic? Crystal Lake herbs make a fine restorative.',
      'The waters east of town are calm today, though wolves roam the northern woods.',
      'Bring back candles from the mine if you venture past the watchtowers.',
    ],
  },
  {
    id: 'kobold_1',
    name: 'Kobold Vermin',
    title: 'Hostile',
    icon: 'skull',
    portraitClass: 'class-hostile',
    model: '/assets/models/rogue_hooded.glb',
    level: 1,
    pos: [0, 85],
    color: 0xa06040,
    hostile: true,
    patrol: [
      [0, 85],
      [-5, 90],
      [5, 80],
    ],
    dialogue: ['You no take candle!', 'Mine belongs to kobolds!'],
  },
  {
    id: 'kobold_2',
    name: 'Kobold Vermin',
    title: 'Hostile',
    icon: 'skull',
    portraitClass: 'class-hostile',
    model: '/assets/models/rogue_hooded.glb',
    level: 1,
    pos: [-25, 80],
    color: 0xa06040,
    hostile: true,
    patrol: [
      [-25, 80],
      [-30, 85],
      [-20, 75],
    ],
    dialogue: ['You no take candle!', 'Leave mine now!'],
  },
  {
    id: 'kobold_3',
    name: 'Kobold Worker',
    title: 'Hostile',
    icon: 'skull',
    portraitClass: 'class-hostile',
    model: '/assets/models/rogue_hooded.glb',
    level: 2,
    pos: [25, 80],
    color: 0xa06040,
    hostile: true,
    patrol: [
      [25, 80],
      [20, 85],
      [30, 75],
    ],
    dialogue: ['You no take candle!', 'Back off, surface dweller!'],
  },
  {
    id: 'kobold_4',
    name: 'Kobold Worker',
    title: 'Hostile',
    icon: 'skull',
    portraitClass: 'class-hostile',
    model: '/assets/models/rogue_hooded.glb',
    level: 2,
    pos: [-50, 75],
    color: 0xa06040,
    hostile: true,
    patrol: [
      [-50, 75],
      [-55, 80],
      [-45, 70],
    ],
    dialogue: ['You no take candle!', 'Mine belongs to kobolds!'],
  },
  {
    id: 'kobold_5',
    name: 'Kobold Worker',
    title: 'Hostile',
    icon: 'skull',
    portraitClass: 'class-hostile',
    model: '/assets/models/rogue_hooded.glb',
    level: 3,
    pos: [50, 75],
    color: 0xa06040,
    hostile: true,
    patrol: [
      [50, 75],
      [45, 80],
      [55, 70],
    ],
    dialogue: ['You no take candle!', 'Get away from the tunnel!'],
  },
  {
    id: 'kobold_6',
    name: 'Kobold Worker',
    title: 'Hostile',
    icon: 'skull',
    portraitClass: 'class-hostile',
    model: '/assets/models/rogue_hooded.glb',
    level: 3,
    pos: [0, 90],
    color: 0xa06040,
    hostile: true,
    patrol: [
      [0, 90],
      [-5, 95],
      [5, 85],
    ],
    dialogue: ['You no take candle!', 'Mine belongs to kobolds!'],
  },
];

export const LOADING_TIPS = [
  'Left-drag orbits the camera freely; right-drag steers your character.',
  'Use Q and E to strafe, or hold right-click while pressing A or D.',
  'Press Tab to cycle nearby targets and F or right-click to interact.',
  'Healing Potion has no energy cost and keeps you alive in longer fights.',
  'Discover new landmarks and speak with townsfolk to earn experience.',
];

const svg = body =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  shield: svg('<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/>'),
  sword: svg('<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/>'),
  axe: svg('<path d="M14 4l6 6-4 4-6-6z"/><path d="M12 10L4 18"/><path d="M5 17l2 2"/>'),
  potion: svg('<path d="M10 3h4"/><path d="M11 3v4l-5 7a3 3 0 0 0 2.5 5h7a3 3 0 0 0 2.5-5l-5-7V3"/><path d="M8 14h8"/>'),
  anvil: svg('<path d="M4 10h16l-2 4H6z"/><path d="M8 14v5h8v-5"/><path d="M5 20h14"/>'),
  mug: svg('<path d="M5 7h10v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7z"/><path d="M15 9h2.5a2 2 0 0 1 0 4H15"/>'),
  book: svg('<path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2V5z"/><path d="M8 7h6"/>'),
  flask: svg('<path d="M9 3h6"/><path d="M10 3v5l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>'),
  skull: svg('<circle cx="12" cy="11" r="6"/><path d="M9 17v3h6v-3"/><circle cx="10" cy="10" r="1"/><circle cx="14" cy="10" r="1"/>'),
  jump: svg('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>'),
  talk: svg('<path d="M4 5h16v11H8l-4 4V5z"/>'),
  sprint: svg('<path d="M13 3L4 14h7l-1 7 9-11h-7l1-7z"/>'),
};
