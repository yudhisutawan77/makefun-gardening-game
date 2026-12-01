// Every tuning number, crop, season and colour in one place. The garden is a fixed
// 1280x720 logical field; the renderer scales it to the window, so no rule below
// depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One season lasts 8 days, and the moon runs new -> full -> new across those 8 days. */
export const DAYS_PER_SEASON = 8;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** Moon phases by day of the season (day 1 is always a new moon). */
export const MOONS = [
  { name: 'New Moon', lit: 0.0, band: 'new' },
  { name: 'Waxing Crescent', lit: 0.25, band: 'waxing' },
  { name: 'First Quarter', lit: 0.5, band: 'waxing' },
  { name: 'Waxing Gibbous', lit: 0.75, band: 'waxing' },
  { name: 'Full Moon', lit: 1.0, band: 'full' },
  { name: 'Waning Gibbous', lit: 0.75, band: 'waning' },
  { name: 'Last Quarter', lit: 0.5, band: 'waning' },
  { name: 'Waning Crescent', lit: 0.25, band: 'waning' },
];

/**
 * The four crops. affinity: 'waxing' crops surge while the moon grows, 'waning' crops
 * surge while it shrinks, 'any' crops are steady. seasons: a per-season growth factor.
 * days: days of full growth to maturity. yield: fruit per harvest (doubled on a full moon).
 */
export const CROPS = {
  lettuce: {
    name: 'Lettuce', seedPrice: 2, sellPrice: 6, days: 3, yield: 1, affinity: 'any',
    leaf: '#79c94f', fruit: '#a5e07a', seasons: { Spring: 1.3, Summer: 1.0, Autumn: 0.8, Winter: 0.4 },
  },
  carrot: {
    name: 'Carrot', seedPrice: 3, sellPrice: 10, days: 4, yield: 1, affinity: 'waning',
    leaf: '#5da244', fruit: '#e8862e', seasons: { Spring: 1.2, Summer: 1.0, Autumn: 1.3, Winter: 0.6 },
  },
  tomato: {
    name: 'Tomato', seedPrice: 5, sellPrice: 15, days: 5, yield: 1, affinity: 'waxing',
    leaf: '#3f8f3a', fruit: '#e23b3b', seasons: { Spring: 0.8, Summer: 1.4, Autumn: 0.9, Winter: 0.3 },
  },
  pumpkin: {
    name: 'Pumpkin', seedPrice: 8, sellPrice: 24, days: 7, yield: 1, affinity: 'waxing',
    leaf: '#4a7d33', fruit: '#f08c1e', seasons: { Spring: 0.7, Summer: 1.2, Autumn: 1.4, Winter: 0.3 },
  },
};
export const CROP_ORDER = ['lettuce', 'carrot', 'tomato', 'pumpkin'];

/** The garden: 4 beds, 6 plots each. */
export const BEDS = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

/** Water: the can holds 6, the rain barrel holds 12. Rain refills the barrel; the well costs coins. */
export const CAN_CAPACITY = 6;
export const BARREL_CAPACITY = 12;
export const RAIN_BARREL_GAIN = 4;
export const WELL_COST = 3;
export const WELL_GAIN = 6;
export const RAIN_CHANCE = 0.3;

/** Moon affinity growth factors: matched band, full moon, mismatched band. */
export const MOON_MATCH = 1.6;
export const MOON_FULL = 1.3;
export const MOON_MISMATCH = 0.7;
export const MOON_NEUTRAL = 1.15;
/** Moist soil grows 1.5x, dry soil only 0.6x. A carrot beside a tomato grows 1.25x (companions). */
export const MOIST_GROWTH = 1.5;
export const DRY_GROWTH = 0.6;
export const COMPANION_GROWTH = 1.25;
/** Harvesting on a full-moon day doubles the yield. */
export const FULL_MOON_YIELD = 2;

/** Starting purse and seeds; the year's goal in coins. */
export const START_COINS = 20;
export const START_SEEDS = { lettuce: 4, carrot: 3, tomato: 2, pumpkin: 1 };
export const START_BARREL = 6;
export const GOAL_COINS = 500;

/** Where the best year is kept between visits (this browser only). */
export const BEST_KEY = 'moonharvest.best-coins';

/** Layout of the 1280x720 field, in logical pixels. */
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: 1280, h: 56 },
  calendar: { x: 0, y: 56, w: 1280, h: 48 },
  garden: { x: 24, y: 116, w: 1232, h: 428 },
  toolbar: { x: 0, y: 556, w: 1280, h: 164 },
};

export const PALETTE = {
  skySpring: ['#bfe3c0', '#e8f5d8'],
  skySummer: ['#8ec9ee', '#d9f0fb'],
  skyAutumn: ['#e8b878', '#f6ddb0'],
  skyWinter: ['#a9bfd4', '#dfe9f2'],
  nightSky: ['#141b33', '#2c3a5e'],
  grass: '#6fae4e',
  grassDark: '#5b9440',
  bedEdge: '#7a5230',
  soilDry: '#8a6242',
  soilMoist: '#5f4128',
  soilLine: '#6d4a2f',
  panel: '#2c2418',
  panelLight: '#f7efdd',
  text: '#f4ead2',
  textDark: '#2c2418',
  muted: '#cbb98f',
  gold: '#f2c94c',
  water: '#4fa8e0',
  ready: '#ffd94d',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
