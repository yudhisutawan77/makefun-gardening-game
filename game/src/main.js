// Boot and the one loop: input is read every frame, the garden advances when the
// player ends a day, and the renderer paints what is there. The game moves between
// three screens: title, play and the year's end. Clicks are mapped to plots, seed
// packets, tools and buttons here, so the garden itself never knows about pixels.
//
// ?seed=N fixes the weather. ?shot=cover|planting|moonlit|shop (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.

import { BEST_KEY, CROP_ORDER, STEP } from './config.js';
import { createSeededRandom } from './random.js';
import { createGarden, EVENT_COIN, EVENT_DENIED, EVENT_HARVEST, EVENT_PLANT, EVENT_WATER, EVENT_YEAR, yearGrade } from './garden.js';
import {
  ACTION_CONFIRM, ACTION_END_DAY, ACTION_HELP, ACTION_RESTART, ACTION_SHOP,
  ACTION_TOOL_HARVEST, ACTION_TOOL_PLANT, ACTION_TOOL_WATER, createInput,
} from './input.js';
import { createRenderer, plotRect, toolbarRegions } from './render.js';
import { stageShot } from './shots.js';

const CURSOR_REPEAT_MS = 150;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const garden = createGarden(createSeededRandom(seed));
const renderer = createRenderer(canvas);

/** Tiny WebAudio blips, no sound files: plant, water, harvest and coins each have a note. */
let audio = null;
function blip(freq, ms = 90) {
  try {
    audio = audio ?? new (window.AudioContext || window.webkitAudioContext)();
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.frequency.value = freq;
    tone.connect(gain);
    gain.connect(audio.destination);
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
    tone.start();
    tone.stop(audio.currentTime + ms / 1000);
  } catch {
    // Sound is garnish: a browser without audio still plays the game.
  }
}

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best year then lasts this visit only.
  }
}

function inside(point, rect) {
  return rect && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, garden);
  garden.state.best = readBest();
  let painted = 0;
  function paint() {
    renderer.draw(garden.state, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
  return scene;
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let lastMove = 0;
  let lastSteer = { x: 0, y: 0 };

  function soundFor(events) {
    if (events & EVENT_HARVEST) blip(880, 120);
    else if (events & EVENT_WATER) blip(520, 100);
    else if (events & EVENT_PLANT) blip(340, 90);
    else if (events & EVENT_COIN) blip(1040, 70);
    else if (events & EVENT_DENIED) blip(140, 120);
  }

  function finishYear() {
    garden.state.grade = yearGrade(garden.state.coins);
    garden.state.best = Math.max(best, garden.state.coins);
    if (garden.state.coins > best) {
      best = garden.state.coins;
      saveBest(best);
    }
    announce(`The year is done. Grade ${garden.state.grade}, ${garden.state.coins} coins.`);
  }

  function startYear() {
    garden.startYear();
    announce('Moonharvest. Plant by the moon, water, and end the day with N.');
  }

  function endDay() {
    const events = garden.endDay();
    blip(440, 80);
    if (events & EVENT_YEAR) finishYear();
    announce(garden.state.message);
  }

  function handleClick(point) {
    const state = garden.state;
    if (state.screen === 'title') {
      startYear();
      return;
    }
    if (state.screen === 'over') {
      startYear();
      return;
    }
    const regions = toolbarRegions(state);
    if (state.shop) {
      for (const buy of regions.shopBuy) {
        if (inside(point, buy)) {
          soundFor(garden.buySeed(buy.kind, buy.count));
          return;
        }
      }
      if (inside(point, regions.shopClose)) {
        state.shop = false;
        return;
      }
      return;
    }
    for (let i = 0; i < regions.seeds.length; i += 1) {
      if (inside(point, regions.seeds[i])) {
        state.seed = CROP_ORDER[i];
        state.tool = 'plant';
        blip(600, 60);
        return;
      }
    }
    if (inside(point, regions.tools.plant)) { state.tool = 'plant'; return; }
    if (inside(point, regions.tools.water)) { state.tool = 'water'; return; }
    if (inside(point, regions.tools.harvest)) { state.tool = 'harvest'; return; }
    if (inside(point, regions.buttons.endDay)) { endDay(); return; }
    if (inside(point, regions.buttons.well)) { soundFor(garden.refillWell()); return; }
    if (inside(point, regions.buttons.shop)) { state.shop = true; return; }
    for (let index = 0; index < state.plots.length; index += 1) {
      if (inside(point, plotRect(index))) {
        state.cursor = index;
        soundFor(garden.applyAtCursor());
        return;
      }
    }
  }

  function handleActions(now) {
    const actions = input.takeActions();
    const state = garden.state;
    const pick = input.takeSeedPick();
    if (pick >= 0 && pick < CROP_ORDER.length) {
      state.seed = CROP_ORDER[pick];
      state.tool = 'plant';
    }
    if (actions & ACTION_TOOL_PLANT) state.tool = 'plant';
    if (actions & ACTION_TOOL_WATER) state.tool = 'water';
    if (actions & ACTION_TOOL_HARVEST) state.tool = 'harvest';
    if (actions & ACTION_HELP) {
      state.screen = state.screen === 'title' ? 'play' : 'title';
      return;
    }
    if (state.screen === 'title') {
      if (actions & ACTION_CONFIRM) startYear();
      return;
    }
    if (state.screen === 'over') {
      if (actions & (ACTION_CONFIRM | ACTION_RESTART)) startYear();
      return;
    }
    if (actions & ACTION_SHOP) {
      state.shop = !state.shop;
      return;
    }
    if (state.shop) return;
    if (actions & ACTION_CONFIRM) soundFor(garden.applyAtCursor());
    else if (actions & ACTION_END_DAY) endDay();
    else if (actions & ACTION_RESTART) startYear();

    // Held steering keys move the cursor, at most once per repeat interval.
    const steer = input.steer();
    if ((steer.x !== 0 || steer.y !== 0) && now - lastMove >= CURSOR_REPEAT_MS) {
      if (steer.x !== lastSteer.x || steer.y !== lastSteer.y) {
        garden.moveCursor(steer.x, steer.y);
        lastMove = now;
        lastSteer = steer;
      } else if (now - lastMove >= CURSOR_REPEAT_MS * 2) {
        garden.moveCursor(steer.x, steer.y);
        lastMove = now;
      }
    }
    if (steer.x === 0 && steer.y === 0) lastSteer = { x: 0, y: 0 };
  }

  function frame(now) {
    requestAnimationFrame(frame);
    handleActions(now);
    for (const click of input.takeClicks()) handleClick(click);
    garden.state.best = best;
    renderer.draw(garden.state, input.hover());
  }

  // Leaving the tab never loses a day: the garden only moves when the player says so.
  announce('Moonharvest. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
