// The garden's rules and state, with no drawing and no browser in it: the plots, the
// moon, the seasons, the rain barrel, the seeds and the harvest. The moon is the whole
// game: crops grow fast under the phase they love, slow under the one they hate, and a
// harvest taken on a full-moon day pays double. Rain is free water; the well costs coins.

import {
  BARREL_CAPACITY, BEDS, CAN_CAPACITY, COMPANION_GROWTH, CROP_ORDER, CROPS,
  DAYS_PER_SEASON, DRY_GROWTH, FULL_MOON_YIELD, GOAL_COINS, MOIST_GROWTH,
  MOON_FULL, MOON_MATCH, MOON_MISMATCH, MOON_NEUTRAL, MOONS, PLOT_COUNT,
  PLOTS_PER_BED, RAIN_BARREL_GAIN, RAIN_CHANCE, SEASONS, START_BARREL,
  START_COINS, START_SEEDS, WELL_COST, WELL_GAIN,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_COIN = 8;
export const EVENT_DAY = 16;
export const EVENT_YEAR = 32;
export const EVENT_DENIED = 64;

/** Moon phase (0..7) of a day of the season: day 1 is always a new moon. */
export function moonOfDay(day) {
  return MOONS[(day - 1) % MOONS.length];
}

/** Growth stage 0..4 of a plot from its growth 0..1 (4 shows the fruit). */
export function plotStage(plot) {
  if (!plot.crop) return -1;
  if (plot.growth >= 1) return 4;
  if (plot.growth >= 0.7) return 3;
  if (plot.growth >= 0.45) return 2;
  if (plot.growth >= 0.2) return 1;
  return 0;
}

/** A year-end grade from the coins banked. */
export function yearGrade(coins) {
  if (coins >= 500) return 'S';
  if (coins >= 350) return 'A';
  if (coins >= 220) return 'B';
  if (coins >= 120) return 'C';
  return 'D';
}

export function createGarden(random) {
  const state = {
    screen: 'title',
    season: 0,
    day: 1,
    coins: START_COINS,
    water: CAN_CAPACITY,
    barrel: START_BARREL,
    seeds: { ...START_SEEDS },
    harvest: { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 },
    plots: [],
    forecast: [],
    cursor: 7,
    tool: 'plant',
    seed: 'lettuce',
    shop: false,
    night: false,
    message: '',
    totalHarvest: 0,
    totalEarned: 0,
    best: 0,
  };
  for (let index = 0; index < PLOT_COUNT; index += 1) {
    state.plots.push({ crop: null, growth: 0, moisture: 0 });
  }

  function seasonName() {
    return SEASONS[state.season];
  }

  function moon() {
    return moonOfDay(state.day);
  }

  function rainToday() {
    return state.forecast[state.day - 1] === true;
  }

  function rollForecast() {
    state.forecast = [];
    for (let day = 0; day < DAYS_PER_SEASON; day += 1) {
      state.forecast.push(random() < RAIN_CHANCE);
    }
  }

  function reset() {
    state.screen = 'title';
    state.season = 0;
    state.day = 1;
    state.coins = START_COINS;
    state.water = CAN_CAPACITY;
    state.barrel = START_BARREL;
    state.seeds = { ...START_SEEDS };
    state.harvest = { lettuce: 0, carrot: 0, tomato: 0, pumpkin: 0 };
    for (const plot of state.plots) {
      plot.crop = null;
      plot.growth = 0;
      plot.moisture = 0;
    }
    state.cursor = 7;
    state.tool = 'plant';
    state.seed = 'lettuce';
    state.shop = false;
    state.night = false;
    state.message = '';
    state.totalHarvest = 0;
    state.totalEarned = 0;
    rollForecast();
  }

  function startYear() {
    reset();
    state.screen = 'play';
    state.message = 'Plant by the moon: waxing loves tomato & pumpkin, waning loves carrot.';
  }

  /** The growth factor a plot earns overnight, from moon, season, soil and neighbours. */
  function growthFactor(plot, index) {
    const crop = CROPS[plot.crop];
    const band = moon().band;
    let moonFactor = MOON_NEUTRAL;
    if (crop.affinity === 'any') moonFactor = MOON_NEUTRAL;
    else if (band === 'full') moonFactor = MOON_FULL;
    else if (band === crop.affinity) moonFactor = MOON_MATCH;
    else moonFactor = MOON_MISMATCH;
    const seasonFactor = crop.seasons[seasonName()] ?? 1;
    const soilFactor = plot.moisture > 0.25 ? MOIST_GROWTH : DRY_GROWTH;
    let companionFactor = 1;
    const bed = Math.floor(index / PLOTS_PER_BED);
    for (const delta of [-1, 1]) {
      const near = index + delta;
      if (near < 0 || near >= PLOT_COUNT) continue;
      if (Math.floor(near / PLOTS_PER_BED) !== bed) continue;
      const other = state.plots[near].crop;
      if (!other) continue;
      const pair = [plot.crop, other].sort().join('+');
      if (pair === 'carrot+tomato') companionFactor = COMPANION_GROWTH;
    }
    return moonFactor * seasonFactor * soilFactor * companionFactor;
  }

  function refillCanFromBarrel() {
    if (state.barrel <= 0) return false;
    const taken = Math.min(CAN_CAPACITY, state.barrel);
    state.barrel -= taken;
    state.water = taken;
    return true;
  }

  function plantAt(index) {
    const plot = state.plots[index];
    if (!plot || plot.crop) return EVENT_DENIED;
    const kind = state.seed;
    if ((state.seeds[kind] ?? 0) <= 0) {
      state.message = `No ${CROPS[kind].name} seeds left — buy more in the shop (B).`;
      return EVENT_DENIED;
    }
    state.seeds[kind] -= 1;
    plot.crop = kind;
    plot.growth = 0;
    const band = moon().band;
    const crop = CROPS[kind];
    if (crop.affinity !== 'any' && band === crop.affinity) {
      state.message = `${crop.name} planted under a ${band} moon — it will surge!`;
    } else if (crop.affinity !== 'any' && band !== 'full' && band !== crop.affinity) {
      state.message = `${crop.name} planted under a ${band} moon — slow going until the moon turns.`;
    } else {
      state.message = `${crop.name} planted. Water it, then end the day (N).`;
    }
    return EVENT_PLANT;
  }

  function waterAt(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop) return EVENT_DENIED;
    if (plot.moisture >= 1) {
      state.message = 'That soil is already soaked.';
      return EVENT_DENIED;
    }
    if (state.water <= 0 && !refillCanFromBarrel()) {
      state.message = 'Can and barrel are both dry — wait for rain or use the well.';
      return EVENT_DENIED;
    }
    state.water -= 1;
    plot.moisture = 1;
    state.message = 'Watered. Moist soil grows half again as fast.';
    return EVENT_WATER;
  }

  function harvestAt(index) {
    const plot = state.plots[index];
    if (!plot || !plot.crop || plot.growth < 1) return EVENT_DENIED;
    const crop = CROPS[plot.crop];
    const bonus = moon().band === 'full' ? FULL_MOON_YIELD : 1;
    const amount = crop.yield * bonus;
    const earned = crop.sellPrice * amount;
    state.harvest[plot.crop] += amount;
    state.totalHarvest += amount;
    state.totalEarned += earned;
    state.coins += earned;
    const kind = plot.crop;
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = 0;
    state.message = bonus > 1
      ? `Full-moon harvest! ${amount} ${crop.name} sold for ${earned} coins.`
      : `${amount} ${crop.name} harvested and sold for ${earned} coins.`;
    return EVENT_HARVEST | EVENT_COIN;
  }

  function applyAtCursor() {
    if (state.tool === 'water') return waterAt(state.cursor);
    if (state.tool === 'harvest') return harvestAt(state.cursor);
    return plantAt(state.cursor);
  }

  function moveCursor(dx, dy) {
    const col = state.cursor % PLOTS_PER_BED;
    const row = Math.floor(state.cursor / PLOTS_PER_BED);
    const nextCol = Math.min(PLOTS_PER_BED - 1, Math.max(0, col + dx));
    const nextRow = Math.min(BEDS - 1, Math.max(0, row + dy));
    state.cursor = nextRow * PLOTS_PER_BED + nextCol;
  }

  function buySeed(kind, count) {
    const crop = CROPS[kind];
    const cost = crop.seedPrice * count;
    if (state.coins < cost) {
      state.message = `Not enough coins for ${count} ${crop.name} seed${count > 1 ? 's' : ''}.`;
      return EVENT_DENIED;
    }
    state.coins -= cost;
    state.seeds[kind] = (state.seeds[kind] ?? 0) + count;
    state.message = `Bought ${count} ${crop.name} seed${count > 1 ? 's' : ''} for ${cost} coins.`;
    return EVENT_COIN;
  }

  function refillWell() {
    if (state.barrel >= BARREL_CAPACITY) {
      state.message = 'The barrel is already full.';
      return EVENT_DENIED;
    }
    if (state.coins < WELL_COST) {
      state.message = `The well costs ${WELL_COST} coins — you are short.`;
      return EVENT_DENIED;
    }
    state.coins -= WELL_COST;
    state.barrel = Math.min(BARREL_CAPACITY, state.barrel + WELL_GAIN);
    state.message = `Drew ${WELL_GAIN} water from the well for ${WELL_COST} coins.`;
    return EVENT_COIN;
  }

  /** Grow everything one night, then move to the next day (or the next season, or the year's end). */
  function endDay() {
    const rainy = rainToday();
    for (let index = 0; index < PLOT_COUNT; index += 1) {
      const plot = state.plots[index];
      if (!plot.crop) continue;
      if (rainy) plot.moisture = 1;
      plot.growth = Math.min(1, plot.growth + (1 / CROPS[plot.crop].days) * growthFactor(plot, index));
      plot.moisture = Math.max(0, plot.moisture - 0.5);
    }
    if (rainy) state.barrel = Math.min(BARREL_CAPACITY, state.barrel + RAIN_BARREL_GAIN);
    state.day += 1;
    if (state.day > DAYS_PER_SEASON) {
      state.day = 1;
      state.season += 1;
      rollForecast();
      if (state.season >= SEASONS.length) {
        state.screen = 'over';
        state.message = '';
        return EVENT_DAY | EVENT_YEAR;
      }
      state.message = `${seasonName()} begins — a new moon, a fresh forecast.`;
      return EVENT_DAY;
    }
    const nextMoon = moon();
    state.message = rainy
      ? `Rain fell overnight — the barrel gained ${RAIN_BARREL_GAIN} water. ${nextMoon.name} tonight.`
      : `${seasonName()} day ${state.day}: ${nextMoon.name} tonight.`;
    return EVENT_DAY;
  }

  reset();
  return {
    state,
    reset,
    startYear,
    seasonName,
    moon,
    rainToday,
    plantAt,
    waterAt,
    harvestAt,
    applyAtCursor,
    moveCursor,
    buySeed,
    refillWell,
    endDay,
    growthFactor,
    plotStage: (plot) => plotStage(plot),
    goal: GOAL_COINS,
    cropOrder: CROP_ORDER,
  };
}
