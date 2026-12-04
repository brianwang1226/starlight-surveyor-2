// Starlight Surveyor — tuning, places and colours.
// One job: every number the game balances on lives here, so the sim and
// the renderer agree about the world without duplicating constants.

export const STEP = 1 / 60;

export const WORLD = { width: 2600, height: 1800 };

export const MISSION = {
  timeLimit: 360, // 6:00 on the clock
  fuelMax: 100,
  scanSeconds: 3,
  crystalValue: 5,
  crystalCount: 14,
};

export const SHIP = {
  accel: 320, // px/s^2 at full thrust
  maxSpeed: 340, // px/s
  drag: 0.3, // exponential velocity damping, per second
  turnRate: 5.2, // rad/s
  fuelBurn: 0.8, // fuel per second at full thrust
  radius: 14,
};

export const STATION = {
  x: 320,
  y: 900,
  radius: 46,
  refuelRadius: 170, // inside this ring the tank reads 100
  dockRadius: 110, // inside this ring with all six surveyed, the report files
};

export const SCAN_RANGE = 120; // beyond a world's radius, a scan still reaches
export const CRYSTAL_PICKUP = 28; // pocket a crystal inside this distance

// The six worlds of the Veridian Reach. Values are the credits a survey
// pays; far worlds pay more, so the route is the decision.
export const PLANETS = [
  {
    name: 'PYRE', kind: 'molten', x: 700, y: 420, radius: 70, value: 10,
    color: '#ff7a2f', dark: '#7a1e05',
    finding: 'Magma rivers run hotter than the charts promised.',
  },
  {
    name: 'DUSTFALL', kind: 'desert', x: 1650, y: 480, radius: 75, value: 15,
    color: '#e8b96a', dark: '#8a6a2f',
    finding: 'Buried cities under the dunes — and they are still powered.',
  },
  {
    name: 'HALCYON', kind: 'ringed', x: 2250, y: 550, radius: 130, value: 30,
    color: '#c9a7ff', dark: '#4a2f7a',
    finding: 'The rings sing at a frequency we can almost read.',
  },
  {
    name: 'FROSTBITE', kind: 'ice', x: 2050, y: 1250, radius: 80, value: 20,
    color: '#bfe9ff', dark: '#2f5a7a',
    finding: 'Warm water hides under the glaciers. Something moves in it.',
  },
  {
    name: 'THALE', kind: 'ocean', x: 1150, y: 1250, radius: 85, value: 15,
    color: '#3fa7ff', dark: '#0a3a6e',
    finding: 'A living ocean — tides that answer the moons.',
  },
  {
    name: 'WHISPER', kind: 'anomaly', x: 950, y: 1520, radius: 60, value: 25,
    color: '#ff5fd0', dark: '#5a0a4a',
    finding: 'It hums back when we scan it. We stopped asking why.',
  },
];

// The crystal belt: a loose band across the middle of the Reach.
export const BELT = { x0: 750, x1: 2300, y0: 650, y1: 1150 };

export const RANKS = [
  { min: 650, title: 'MASTER SURVEYOR' },
  { min: 500, title: 'EXPERT SURVEYOR' },
  { min: 350, title: 'SEASONED SURVEYOR' },
  { min: 0, title: 'ROOKIE SURVEYOR' },
];

export const SEED = 20261204;
