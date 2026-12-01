// The screenshot scenes behind ?shot=cover|planting|moonlit|shop. Each one plays the
// real rules forward from a fresh garden for a fixed number of days, planting and
// watering by a small script, so the frame is what a real game looks like and the
// same seed always gives the same frame.

import { CROP_ORDER } from './config.js';

function setSeeds(garden, coins, seeds) {
  garden.state.coins = coins;
  for (const kind of CROP_ORDER) garden.state.seeds[kind] = seeds[kind] ?? 0;
}

function plantMany(garden, entries) {
  for (const [index, kind] of entries) {
    garden.state.seed = kind;
    garden.state.tool = 'plant';
    garden.plantAt(index);
  }
}

function waterAll(garden) {
  for (let index = 0; index < garden.state.plots.length; index += 1) {
    const plot = garden.state.plots[index];
    if (!plot.crop || plot.moisture > 0.25) continue;
    garden.state.tool = 'water';
    garden.waterAt(index);
  }
}

/** Water everything, then sleep: one full day of the real rules. */
function advanceDay(garden) {
  waterAll(garden);
  garden.endDay();
}

function harvestReady(garden, limit) {
  let taken = 0;
  for (let index = 0; index < garden.state.plots.length && taken < limit; index += 1) {
    const plot = garden.state.plots[index];
    if (plot.crop && plot.growth >= 1) {
      garden.state.tool = 'harvest';
      garden.harvestAt(index);
      taken += 1;
    }
  }
  return taken;
}

/** A full summer garden on a full-moon day: beds at every stage, the can in hand. */
function stageCover(garden) {
  garden.startYear();
  setSeeds(garden, 240, { lettuce: 12, carrot: 10, tomato: 10, pumpkin: 6 });
  plantMany(garden, [[0, 'lettuce'], [1, 'lettuce'], [2, 'lettuce'], [3, 'carrot'], [4, 'carrot'], [6, 'tomato']]);
  advanceDay(garden);
  plantMany(garden, [[7, 'tomato'], [8, 'tomato'], [12, 'pumpkin']]);
  advanceDay(garden);
  plantMany(garden, [[9, 'lettuce'], [10, 'lettuce'], [13, 'carrot']]);
  advanceDay(garden);
  plantMany(garden, [[14, 'tomato'], [18, 'pumpkin'], [19, 'pumpkin']]);
  advanceDay(garden);
  plantMany(garden, [[15, 'carrot'], [16, 'carrot']]);
  harvestReady(garden, 2);
  advanceDay(garden);
  advanceDay(garden);
  advanceDay(garden);
  advanceDay(garden); // Summer day 1
  plantMany(garden, [[20, 'tomato'], [21, 'tomato'], [22, 'pumpkin']]);
  advanceDay(garden);
  advanceDay(garden);
  plantMany(garden, [[5, 'lettuce'], [11, 'lettuce'], [17, 'carrot'], [23, 'carrot']]);
  advanceDay(garden);
  advanceDay(garden); // Summer day 5: full moon
  harvestReady(garden, 2);
  garden.state.cursor = 7;
  garden.state.tool = 'water';
  garden.state.seed = 'tomato';
  garden.state.message = 'Full Moon tonight — harvest pays DOUBLE!';
}

/** Early spring: fresh beds, first sprouts, the gardener planting. */
function stagePlanting(garden) {
  garden.startYear();
  setSeeds(garden, 60, { lettuce: 8, carrot: 8, tomato: 4, pumpkin: 2 });
  plantMany(garden, [[0, 'lettuce'], [1, 'lettuce'], [2, 'carrot'], [6, 'carrot'], [7, 'tomato'], [12, 'pumpkin']]);
  advanceDay(garden);
  plantMany(garden, [[3, 'carrot'], [8, 'tomato'], [18, 'carrot']]);
  garden.state.cursor = 8;
  garden.state.tool = 'plant';
  garden.state.seed = 'carrot';
  garden.state.message = 'Waning moon soon — carrot will surge. Plant it now!';
}

/** An autumn full-moon night: ripe crops glowing, the basket full, harvest time. */
function stageMoonlit(garden) {
  garden.startYear();
  setSeeds(garden, 260, { lettuce: 14, carrot: 12, tomato: 10, pumpkin: 8 });
  plantMany(garden, [[0, 'lettuce'], [1, 'lettuce'], [2, 'carrot'], [6, 'tomato'], [12, 'pumpkin']]);
  for (let day = 0; day < 8; day += 1) advanceDay(garden); // through Spring
  plantMany(garden, [[7, 'tomato'], [8, 'tomato'], [18, 'pumpkin'], [19, 'pumpkin'], [9, 'lettuce'], [10, 'lettuce']]);
  for (let day = 0; day < 8; day += 1) advanceDay(garden); // through Summer
  plantMany(garden, [[3, 'lettuce'], [4, 'lettuce'], [5, 'lettuce'], [13, 'carrot'], [14, 'carrot'], [15, 'tomato']]);
  advanceDay(garden);
  plantMany(garden, [[20, 'pumpkin'], [21, 'pumpkin']]);
  advanceDay(garden);
  plantMany(garden, [[16, 'lettuce'], [17, 'lettuce'], [22, 'carrot'], [23, 'carrot']]);
  advanceDay(garden);
  advanceDay(garden); // Autumn day 5: full moon
  garden.state.night = true;
  harvestReady(garden, 2);
  garden.state.cursor = 20;
  garden.state.tool = 'harvest';
  garden.state.seed = 'pumpkin';
  garden.state.message = 'Full Moon tonight — harvest pays DOUBLE!';
}

/** Winter, with the seed shop open and a full pantry. */
function stageShop(garden) {
  garden.startYear();
  setSeeds(garden, 320, { lettuce: 10, carrot: 10, tomato: 8, pumpkin: 6 });
  plantMany(garden, [[0, 'lettuce'], [1, 'carrot'], [6, 'tomato'], [12, 'pumpkin']]);
  for (let day = 0; day < 8; day += 1) advanceDay(garden); // through Spring
  plantMany(garden, [[7, 'tomato'], [13, 'carrot'], [18, 'pumpkin']]);
  for (let day = 0; day < 8; day += 1) advanceDay(garden); // through Summer
  harvestReady(garden, 4);
  for (let day = 0; day < 8; day += 1) advanceDay(garden); // through Autumn
  plantMany(garden, [[2, 'lettuce'], [3, 'carrot'], [8, 'lettuce'], [9, 'carrot']]);
  advanceDay(garden);
  advanceDay(garden); // Winter day 3
  garden.state.shop = true;
  garden.state.cursor = 9;
  garden.state.tool = 'plant';
  garden.state.seed = 'carrot';
  garden.state.message = 'Winter is slow — stock up for spring.';
}

/**
 * Set `garden` to the named scene (cover, planting, moonlit or shop; any other name
 * is cover) and return the screen to draw over it.
 */
export function stageShot(name, garden) {
  if (name === 'planting') stagePlanting(garden);
  else if (name === 'moonlit') stageMoonlit(garden);
  else if (name === 'shop') stageShop(garden);
  else stageCover(garden);
  return { screen: 'play' };
}
