// All the drawing: sky, season calendar, beds, crops at every growth stage, the
// gardener with the watering can in hand, the seed and harvest inventory, the shop,
// the title screen and the year's end. No image files: every plant, moon and tool is
// drawn from shapes, so the game loads nothing over the network.

import {
  BEDS, CROPS, DAYS_PER_SEASON, FIELD, FONT, LAYOUT, MOONS, PALETTE,
  PLOTS_PER_BED, SEASONS,
} from './config.js';
import { moonOfDay, plotStage } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Plot rectangles, in logical coordinates, so clicks can find them. */
export function plotRect(index) {
  const garden = LAYOUT.garden;
  const bedGap = 12;
  const bedH = (garden.h - bedGap * (BEDS - 1)) / BEDS;
  const row = Math.floor(index / PLOTS_PER_BED);
  const col = index % PLOTS_PER_BED;
  const plotGap = 8;
  const plotW = (garden.w - plotGap * (PLOTS_PER_BED - 1)) / PLOTS_PER_BED;
  return {
    x: garden.x + col * (plotW + plotGap),
    y: garden.y + row * (bedH + bedGap),
    w: plotW,
    h: bedH,
  };
}

/** Toolbar hit regions, in logical coordinates, so clicks can find them. */
export function toolbarRegions(state) {
  const regions = { seeds: [], tools: {}, buttons: {}, shopBuy: [] };
  const bar = LAYOUT.toolbar;
  const seedW = 128;
  for (let i = 0; i < 4; i += 1) {
    regions.seeds.push({ x: 16 + i * (seedW + 8), y: bar.y + 14, w: seedW, h: 80 });
  }
  const toolY = bar.y + 14;
  regions.tools.plant = { x: 872, y: toolY, w: 84, h: 80 };
  regions.tools.water = { x: 964, y: toolY, w: 84, h: 80 };
  regions.tools.harvest = { x: 1056, y: toolY, w: 84, h: 80 };
  regions.buttons.endDay = { x: 1020, y: bar.y + 106, w: 122, h: 46 };
  regions.buttons.well = { x: 880, y: bar.y + 106, w: 132, h: 46 };
  regions.buttons.shop = { x: 1150, y: bar.y + 106, w: 114, h: 46 };
  if (state.shop) {
    const panel = { x: 360, y: 140, w: 560, h: 420 };
    regions.shopClose = { x: panel.x + panel.w - 118, y: panel.y + panel.h - 52, w: 96, h: 36 };
    for (let i = 0; i < 4; i += 1) {
      const rowY = panel.y + 92 + i * 72;
      regions.shopBuy.push({ kind: ['lettuce', 'carrot', 'tomato', 'pumpkin'][i], count: 1, x: panel.x + 330, y: rowY + 8, w: 92, h: 34 });
      regions.shopBuy.push({ kind: ['lettuce', 'carrot', 'tomato', 'pumpkin'][i], count: 5, x: panel.x + 430, y: rowY + 8, w: 92, h: 34 });
    }
  }
  return regions;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

/** A moon of phase `lit` (0 new .. 1 full): a pale disc, darkened from the right by the unlit share. */
function drawMoon(ctx, x, y, r, lit) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#f5e9c8';
  ctx.fill();
  ctx.clip();
  if (lit < 1) {
    ctx.fillStyle = '#20263a';
    const darkW = (1 - lit) * 2 * r;
    ctx.fillRect(x + r - darkW, y - r, darkW, 2 * r);
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(245,233,200,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawSun(ctx, x, y, r) {
  ctx.save();
  ctx.strokeStyle = '#f2a93b';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * (r + 3), y + Math.sin(angle) * (r + 3));
    ctx.lineTo(x + Math.cos(angle) * (r + 8), y + Math.sin(angle) * (r + 8));
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = '#ffd94d';
  ctx.fill();
  ctx.restore();
}

function drawRainCloud(ctx, x, y, s) {
  ctx.save();
  ctx.fillStyle = '#7d90a8';
  ctx.beginPath();
  ctx.arc(x - s * 0.5, y, s * 0.45, 0, Math.PI * 2);
  ctx.arc(x, y - s * 0.25, s * 0.55, 0, Math.PI * 2);
  ctx.arc(x + s * 0.5, y, s * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4fa8e0';
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.arc(x + i * s * 0.45, y + s * 0.75, s * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSparkle(ctx, x, y, r) {
  ctx.save();
  ctx.fillStyle = PALETTE.ready;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
  ctx.restore();
}

function drawLeaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** One crop at its growth stage, centred on (cx, cy), about `size` tall. */
function drawCrop(ctx, kind, stage, cx, cy, size) {
  const crop = CROPS[kind];
  ctx.save();
  if (stage === 0) {
    ctx.fillStyle = '#e8d9b0';
    for (const [dx, dy] of [[-14, 4], [0, -4], [14, 4]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy + size * 0.3);
    ctx.lineTo(cx, cy - size * 0.1);
    ctx.stroke();
    drawLeaf(ctx, cx - 4, cy - size * 0.15, size * 0.5, -0.7, crop.leaf);
    drawLeaf(ctx, cx + 4, cy - size * 0.15, size * 0.5, 0.7, crop.leaf);
    ctx.restore();
    return;
  }
  if (stage === 2) {
    for (const [dx, dy, angle] of [[-12, 6, -0.9], [0, -2, 0], [12, 6, 0.9], [-6, -8, -0.4], [6, -8, 0.4]]) {
      drawLeaf(ctx, cx + dx, cy + dy, size * 0.55, angle, crop.leaf);
    }
    ctx.restore();
    return;
  }
  if (stage === 3) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, cy + size * 0.35);
    ctx.lineTo(cx, cy - size * 0.3);
    ctx.stroke();
    for (const [dx, dy, angle] of [[-16, 4, -0.9], [16, 4, 0.9], [-8, -12, -0.4], [8, -12, 0.4]]) {
      drawLeaf(ctx, cx + dx, cy + dy, size * 0.5, angle, crop.leaf);
    }
    ctx.fillStyle = '#fff6c8';
    for (const [dx, dy] of [[-10, -16], [10, -16], [0, -24]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  // Stage 4: the fruit shows, different for every crop.
  if (kind === 'lettuce') {
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-12, 2, 13], [12, 2, 13], [0, -8, 15], [0, 8, 12]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.leaf;
    drawLeaf(ctx, cx - 16, cy - 14, size * 0.45, -0.8, crop.leaf);
    drawLeaf(ctx, cx + 16, cy - 14, size * 0.45, 0.8, crop.leaf);
  } else if (kind === 'carrot') {
    for (const [dx, angle] of [[-10, -0.5], [0, 0], [10, 0.5]]) {
      drawLeaf(ctx, cx + dx, cy - 14, size * 0.6, angle, crop.leaf);
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy + 2);
    ctx.quadraticCurveTo(cx - 9, cy + 26, cx, cy + 28);
    ctx.quadraticCurveTo(cx + 9, cy + 26, cx + 12, cy + 2);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'tomato') {
    for (const [dx, dy, angle] of [[-14, 6, -0.9], [14, 6, 0.9], [-7, -10, -0.4], [7, -10, 0.4]]) {
      drawLeaf(ctx, cx + dx, cy + dy, size * 0.5, angle, crop.leaf);
    }
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-11, 8], [11, 2], [0, 14]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 22, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c96a12';
    ctx.lineWidth = 2;
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx, cy - 10);
      ctx.quadraticCurveTo(cx + dx * 1.4, cy + 6, cx + dx, cy + 22);
      ctx.stroke();
    }
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 10);
    ctx.quadraticCurveTo(cx + 4, cy - 20, cx + 12, cy - 20);
    ctx.stroke();
  }
  ctx.restore();
}

/** The gardener, standing at (x, y) — feet at y — holding the watering can. */
function drawGardener(ctx, x, y, watering) {
  ctx.save();
  // Legs and boots.
  ctx.fillStyle = '#4a3626';
  ctx.fillRect(x - 11, y - 18, 8, 16);
  ctx.fillRect(x + 3, y - 18, 8, 16);
  ctx.fillStyle = '#5d4326';
  ctx.fillRect(x - 13, y - 4, 12, 5);
  ctx.fillRect(x + 1, y - 4, 12, 5);
  // Body: green overalls.
  ctx.fillStyle = '#3f7d3a';
  roundRect(ctx, x - 14, y - 46, 28, 30, 8);
  ctx.fill();
  // Arms.
  ctx.strokeStyle = '#3f7d3a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 40);
  ctx.lineTo(x - 20, y - 26);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 40);
  ctx.lineTo(x + 22, y - 28);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath();
  ctx.arc(x, y - 54, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(x, y - 62, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 63, 9, Math.PI, 0);
  ctx.fill();
  // The watering can, in hand.
  ctx.fillStyle = '#3f8fc4';
  roundRect(ctx, x + 16, y - 34, 22, 15, 4);
  ctx.fill();
  ctx.fillStyle = '#2f6da0';
  ctx.fillRect(x + 14, y - 38, 6, 6);
  ctx.strokeStyle = '#3f8fc4';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 38, y - 30);
  ctx.lineTo(x + 48, y - 20);
  ctx.stroke();
  ctx.fillStyle = '#2f6da0';
  ctx.beginPath();
  ctx.arc(x + 49, y - 19, 4, 0, Math.PI * 2);
  ctx.fill();
  if (watering) {
    ctx.fillStyle = '#7cc4f0';
    for (const [dx, dy] of [[0, 0], [5, 8], [-3, 10]]) {
      ctx.beginPath();
      ctx.arc(x + 50 + dx, y - 10 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function skyColors(season, night) {
  if (night) return PALETTE.nightSky;
  if (season === 0) return PALETTE.skySpring;
  if (season === 1) return PALETTE.skySummer;
  if (season === 2) return PALETTE.skyAutumn;
  return PALETTE.skyWinter;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const offsetX = (canvas.width - FIELD.width * scale) / 2;
    const offsetY = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  }

  function drawTopBar(state) {
    const bar = LAYOUT.topBar;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    text(ctx, 'MOONHARVEST', 20, bar.y + 29, 27, PALETTE.gold, 'left', true);
    text(ctx, 'plant by the moon', 248, bar.y + 31, 14, PALETTE.muted, 'left', false);
    // Coins and goal.
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(470, bar.y + 28, 12, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, 'C', 470, bar.y + 29, 14, PALETTE.textDark, 'center', true);
    text(ctx, `${state.coins} coins`, 488, bar.y + 29, 18, PALETTE.text, 'left', true);
    const goalW = 130;
    ctx.fillStyle = '#57493a';
    roundRect(ctx, 600, bar.y + 18, goalW, 18, 9);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    const goalFill = Math.min(1, state.coins / 500);
    if (goalFill > 0) {
      roundRect(ctx, 600, bar.y + 18, Math.max(18, goalW * goalFill), 18, 9);
      ctx.fill();
    }
    text(ctx, 'goal 500', 600 + goalW / 2, bar.y + 28, 12, '#fff', 'center', true);
    // Season, day, moon and weather on the right.
    const moon = moonOfDay(state.day);
    text(ctx, `${SEASONS[state.season]}  ·  Day ${state.day}/${DAYS_PER_SEASON}`, 940, bar.y + 20, 16, PALETTE.text, 'left', true);
    text(ctx, moon.name, 940, bar.y + 41, 13, PALETTE.muted, 'left', false);
    drawMoon(ctx, 1216, bar.y + 28, 17, moon.lit);
    if (state.forecast[state.day - 1]) {
      drawRainCloud(ctx, 1168, bar.y + 26, 22);
    } else {
      drawSun(ctx, 1168, bar.y + 28, 12);
    }
  }

  function drawCalendar(state) {
    const strip = LAYOUT.calendar;
    ctx.fillStyle = state.night ? '#1d2438' : '#e9dfc4';
    ctx.fillRect(strip.x, strip.y, strip.w, strip.h);
    const cellW = strip.w / DAYS_PER_SEASON;
    for (let day = 1; day <= DAYS_PER_SEASON; day += 1) {
      const x = strip.x + (day - 1) * cellW;
      const isToday = day === state.day;
      const isPast = day < state.day;
      ctx.fillStyle = isToday ? '#ffe9a8' : isPast ? '#d8cdae' : '#f4ecd4';
      ctx.fillRect(x + 2, strip.y + 3, cellW - 4, strip.h - 6);
      if (isToday) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 2, strip.y + 3, cellW - 4, strip.h - 6);
      }
      const moon = MOONS[day - 1];
      drawMoon(ctx, x + 26, strip.y + 24, 11, moon.lit);
      ctx.fillStyle = '#7a6a4a';
      if (state.forecast[day - 1]) drawRainCloud(ctx, x + cellW - 34, strip.y + 24, 20);
      else drawSun(ctx, x + cellW - 34, strip.y + 24, 9);
      text(ctx, `Day ${day}`, x + cellW / 2, strip.y + 24, 13, '#4a3f2a', 'center', isToday);
    }
  }

  function drawGarden(state, hover) {
    const garden = LAYOUT.garden;
    // Grass.
    ctx.fillStyle = state.night ? '#2c4a26' : PALETTE.grass;
    ctx.fillRect(0, garden.y - 12, FIELD.width, garden.h + 24);
    ctx.fillStyle = state.night ? '#24401f' : PALETTE.grassDark;
    for (let i = 0; i < 40; i += 1) {
      const gx = 30 + ((i * 173) % 1220);
      const gy = garden.y + 8 + ((i * 97) % (garden.h - 16));
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 4, gy - 7);
      ctx.lineTo(gx + 8, gy);
      ctx.fill();
    }
    for (let index = 0; index < state.plots.length; index += 1) {
      const plot = state.plots[index];
      const rect = plotRect(index);
      const moist = plot.moisture > 0.25;
      ctx.fillStyle = PALETTE.bedEdge;
      roundRect(ctx, rect.x - 3, rect.y - 3, rect.w + 6, rect.h + 6, 10);
      ctx.fill();
      ctx.fillStyle = state.night ? '#4a3421' : moist ? PALETTE.soilMoist : PALETTE.soilDry;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
      // Furrow lines.
      ctx.strokeStyle = 'rgba(0,0,0,0.18)';
      ctx.lineWidth = 2;
      for (let f = 1; f <= 2; f += 1) {
        ctx.beginPath();
        ctx.moveTo(rect.x + 10, rect.y + (rect.h / 3) * f);
        ctx.lineTo(rect.x + rect.w - 10, rect.y + (rect.h / 3) * f);
        ctx.stroke();
      }
      if (plot.crop) {
        const stage = plotStage(plot);
        drawCrop(ctx, plot.crop, stage, rect.x + rect.w / 2, rect.y + rect.h / 2 + 6, 44);
        if (plot.growth >= 1) {
          drawSparkle(ctx, rect.x + rect.w - 16, rect.y + 14, 7);
          drawSparkle(ctx, rect.x + 18, rect.y + 20, 5);
          ctx.fillStyle = PALETTE.ready;
          roundRect(ctx, rect.x + rect.w / 2 - 30, rect.y + 2, 60, 16, 8);
          ctx.fill();
          text(ctx, 'READY', rect.x + rect.w / 2, rect.y + 10, 11, PALETTE.textDark, 'center', true);
        }
      }
      if (moist) {
        ctx.fillStyle = '#7cc4f0';
        ctx.beginPath();
        ctx.arc(rect.x + rect.w - 14, rect.y + rect.h - 14, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (index === state.cursor) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 10);
        ctx.stroke();
      } else if (hover && hover.x >= rect.x && hover.x <= rect.x + rect.w && hover.y >= rect.y && hover.y <= rect.y + rect.h) {
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        roundRect(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 10);
        ctx.stroke();
      }
    }
    // The gardener stands at the cursor plot, can in hand.
    const cursorRect = plotRect(state.cursor);
    drawGardener(ctx, cursorRect.x + cursorRect.w / 2, cursorRect.y + cursorRect.h - 2, state.tool === 'water');
  }

  function drawToolbar(state) {
    const bar = LAYOUT.toolbar;
    ctx.fillStyle = PALETTE.panelLight;
    ctx.fillRect(bar.x, bar.y, bar.w, bar.h);
    ctx.fillStyle = '#d9cba6';
    ctx.fillRect(bar.x, bar.y, bar.w, 3);
    const regions = toolbarRegions(state);
    // Seed packets.
    text(ctx, 'SEEDS — click to plant', 16, bar.y + 8, 12, '#7a6a4a', 'left', true);
    for (let i = 0; i < 4; i += 1) {
      const kind = ['lettuce', 'carrot', 'tomato', 'pumpkin'][i];
      const crop = CROPS[kind];
      const box = regions.seeds[i];
      const selected = state.seed === kind && state.tool === 'plant';
      ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
      roundRect(ctx, box.x, box.y, box.w, box.h, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        roundRect(ctx, box.x, box.y, box.w, box.h, 8);
        ctx.stroke();
      }
      drawCrop(ctx, kind, 4, box.x + 26, box.y + 34, 30);
      text(ctx, crop.name, box.x + 52, box.y + 22, 15, PALETTE.textDark, 'left', true);
      text(ctx, `x ${state.seeds[kind] ?? 0}`, box.x + 52, box.y + 42, 14, '#7a6a4a', 'left', false);
      text(ctx, `${crop.seedPrice}c / seed`, box.x + 52, box.y + 60, 12, '#7a6a4a', 'left', false);
      text(ctx, crop.affinity === 'any' ? 'any moon' : `${crop.affinity} moon`, box.x + 14, box.y + 73, 11, '#a08a5a', 'left', false);
    }
    // Harvest basket.
    text(ctx, 'HARVEST', 560, bar.y + 8, 12, '#7a6a4a', 'left', true);
    for (let i = 0; i < 4; i += 1) {
      const kind = ['lettuce', 'carrot', 'tomato', 'pumpkin'][i];
      const crop = CROPS[kind];
      const y = bar.y + 30 + i * 18;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(572, y, 6, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${crop.name}  x ${state.harvest[kind] ?? 0}`, 584, y, 14, PALETTE.textDark, 'left', false);
    }
    text(ctx, `earned ${state.totalEarned}c`, 560, bar.y + 108, 12, '#7a6a4a', 'left', false);
    // Tools: plant, water, harvest.
    text(ctx, 'TOOLS', 872, bar.y + 8, 12, '#7a6a4a', 'left', true);
    const toolDefs = [
      ['plant', 'Plant', 'Q'],
      ['water', 'Water', 'E'],
      ['harvest', 'Harvest', 'F'],
    ];
    for (const [tool, label, key] of toolDefs) {
      const box = regions.tools[tool];
      const selected = state.tool === tool;
      ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
      roundRect(ctx, box.x, box.y, box.w, box.h, 8);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 3;
        roundRect(ctx, box.x, box.y, box.w, box.h, 8);
        ctx.stroke();
      }
      if (tool === 'water') {
        ctx.fillStyle = '#3f8fc4';
        roundRect(ctx, box.x + 28, box.y + 12, 28, 20, 4);
        ctx.fill();
        ctx.fillStyle = '#2f6da0';
        ctx.fillRect(box.x + 24, box.y + 8, 7, 7);
        text(ctx, `can ${state.water}/${6}`, box.x + 42, box.y + 44, 12, PALETTE.textDark, 'center', true);
        ctx.fillStyle = '#d9cba6';
        roundRect(ctx, box.x + 14, box.y + 53, 56, 7, 3);
        ctx.fill();
        ctx.fillStyle = '#4fa8e0';
        if (state.barrel > 0) {
          roundRect(ctx, box.x + 14, box.y + 53, Math.max(7, 56 * (state.barrel / 12)), 7, 3);
          ctx.fill();
        }
        text(ctx, `barrel ${state.barrel}/12`, box.x + 42, box.y + 66, 10, '#7a6a4a', 'center', false);
      } else if (tool === 'harvest') {
        ctx.strokeStyle = '#8a6242';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(box.x + 42, box.y + 26, 16, 0, Math.PI);
        ctx.stroke();
        ctx.fillStyle = '#e23b3b';
        ctx.beginPath();
        ctx.arc(box.x + 36, box.y + 20, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f08c1e';
        ctx.beginPath();
        ctx.arc(box.x + 50, box.y + 22, 6, 0, Math.PI * 2);
        ctx.fill();
        text(ctx, 'pick ripe', box.x + 42, box.y + 52, 11, '#7a6a4a', 'center', false);
      } else {
        drawCrop(ctx, 'lettuce', 1, box.x + 42, box.y + 28, 26);
        text(ctx, 'sow seed', box.x + 42, box.y + 52, 11, '#7a6a4a', 'center', false);
      }
      text(ctx, `${label} [${key}]`, box.x + 42, box.y + 73, 11, PALETTE.textDark, 'center', true);
    }
    // Buttons and the message line.
    const buttons = regions.buttons;
    ctx.fillStyle = '#8a6242';
    roundRect(ctx, buttons.well.x, buttons.well.y, buttons.well.w, buttons.well.h, 8);
    ctx.fill();
    text(ctx, 'Well +6 water (3c)', buttons.well.x + buttons.well.w / 2, buttons.well.y + 23, 14, '#fff', 'center', true);
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, buttons.endDay.x, buttons.endDay.y, buttons.endDay.w, buttons.endDay.h, 8);
    ctx.fill();
    text(ctx, 'End Day (N)', buttons.endDay.x + buttons.endDay.w / 2, buttons.endDay.y + 23, 15, PALETTE.textDark, 'center', true);
    ctx.fillStyle = '#3f7d3a';
    roundRect(ctx, buttons.shop.x, buttons.shop.y, buttons.shop.w, buttons.shop.h, 8);
    ctx.fill();
    text(ctx, 'Shop (B)', buttons.shop.x + buttons.shop.w / 2, buttons.shop.y + 23, 15, '#fff', 'center', true);
    text(ctx, state.message || ' ', 16, bar.y + 128, 15, '#4a3f2a', 'left', false);
    const moon = moonOfDay(state.day);
    const tip = moon.band === 'full'
      ? 'Full moon tonight — harvest pays DOUBLE!'
      : moon.band === 'waxing'
        ? 'Waxing moon: tomato & pumpkin surge.'
        : moon.band === 'waning'
          ? 'Waning moon: carrot surges.'
          : 'New moon: plant lettuce, it grows in any moon.';
    text(ctx, tip, 640, bar.y + 128, 14, '#8a6a2a', 'center', true);
  }

  function drawShop(state) {
    ctx.fillStyle = 'rgba(20,16,8,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const panel = { x: 360, y: 140, w: 560, h: 420 };
    ctx.fillStyle = PALETTE.panelLight;
    roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 3;
    roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 12);
    ctx.stroke();
    text(ctx, 'SEED SHOP', panel.x + 28, panel.y + 34, 26, PALETTE.textDark, 'left', true);
    text(ctx, `${state.coins} coins`, panel.x + panel.w - 28, panel.y + 34, 18, '#8a6a2a', 'right', true);
    text(ctx, 'Carrot beside tomato? They help each other grow 25% faster.', panel.x + 28, panel.y + 62, 13, '#7a6a4a', 'left', false);
    for (let i = 0; i < 4; i += 1) {
      const kind = ['lettuce', 'carrot', 'tomato', 'pumpkin'][i];
      const crop = CROPS[kind];
      const rowY = panel.y + 92 + i * 72;
      ctx.fillStyle = i % 2 === 0 ? '#efe6cc' : '#f7efdd';
      roundRect(ctx, panel.x + 16, rowY, panel.w - 32, 60, 8);
      ctx.fill();
      drawCrop(ctx, kind, 4, panel.x + 48, rowY + 30, 30);
      text(ctx, crop.name, panel.x + 78, rowY + 20, 17, PALETTE.textDark, 'left', true);
      text(ctx, `${crop.days} days · sells ${crop.sellPrice}c · ${crop.affinity} moon`, panel.x + 78, rowY + 42, 12, '#7a6a4a', 'left', false);
      const regions = toolbarRegions(state);
      for (const buy of regions.shopBuy.filter((b) => b.kind === kind)) {
        ctx.fillStyle = '#3f7d3a';
        roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6);
        ctx.fill();
        text(ctx, `Buy ${buy.count} · ${crop.seedPrice * buy.count}c`, buy.x + buy.w / 2, buy.y + 17, 13, '#fff', 'center', true);
      }
    }
    const regions = toolbarRegions(state);
    ctx.fillStyle = '#8a6242';
    roundRect(ctx, regions.shopClose.x, regions.shopClose.y, regions.shopClose.w, regions.shopClose.h, 6);
    ctx.fill();
    text(ctx, 'Close (B)', regions.shopClose.x + regions.shopClose.w / 2, regions.shopClose.y + 18, 14, '#fff', 'center', true);
  }

  function drawTitle(state) {
    ctx.fillStyle = 'rgba(16,22,15,0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'MOONHARVEST', FIELD.width / 2, 170, 64, PALETTE.gold, 'center', true);
    text(ctx, 'A garden that grows by the moon', FIELD.width / 2, 220, 22, PALETTE.text, 'center', false);
    drawMoon(ctx, FIELD.width / 2 - 350, 168, 24, 1);
    drawMoon(ctx, FIELD.width / 2 + 350, 168, 24, 0.25);
    const lines = [
      'Plant by the moon: tomato & pumpkin surge while it waxes, carrot while it wanes.',
      'Water from the rain barrel — rain refills it, the well costs 3 coins.',
      'Harvest on a full moon and every crop pays double.',
      'Carrot planted beside tomato grows 25% faster. Four seasons, one year, goal 500 coins.',
    ];
    lines.forEach((line, i) => {
      text(ctx, line, FIELD.width / 2, 280 + i * 30, 16, PALETTE.text, 'center', false);
    });
    text(ctx, 'Arrows / WASD move  ·  1-4 pick a seed  ·  Q plant  E water  F harvest  ·  Space apply', FIELD.width / 2, 440, 15, PALETTE.muted, 'center', false);
    text(ctx, 'N end day  ·  B shop  ·  Click also works — the can is always in hand', FIELD.width / 2, 468, 15, PALETTE.muted, 'center', false);
    text(ctx, 'PRESS SPACE OR CLICK TO START', FIELD.width / 2, 540, 22, PALETTE.ready, 'center', true);
  }

  function drawOver(state) {
    ctx.fillStyle = 'rgba(16,22,15,0.78)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'THE YEAR IS DONE', FIELD.width / 2, 190, 48, PALETTE.gold, 'center', true);
    text(ctx, `Grade ${state.grade}`, FIELD.width / 2, 280, 40, PALETTE.ready, 'center', true);
    text(ctx, `${state.coins} coins banked  ·  ${state.totalHarvest} crops harvested  ·  ${state.totalEarned} coins earned`, FIELD.width / 2, 340, 18, PALETTE.text, 'center', false);
    text(ctx, `Best year: ${state.best} coins`, FIELD.width / 2, 378, 16, PALETTE.muted, 'center', false);
    text(ctx, state.coins >= 500 ? 'A moonlit master gardener!' : 'The moon will turn again — plant smarter next year.', FIELD.width / 2, 420, 16, PALETTE.text, 'center', false);
    text(ctx, 'PRESS R TO PLAY AGAIN', FIELD.width / 2, 500, 20, PALETTE.ready, 'center', true);
  }

  function draw(state, hover) {
    fit();
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    const sky = skyColors(state.season, state.night);
    const gradient = ctx.createLinearGradient(0, 0, 0, 560);
    gradient.addColorStop(0, sky[0]);
    gradient.addColorStop(1, sky[1]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, 560);
    if (state.night) {
      ctx.fillStyle = '#f5e9c8';
      for (let i = 0; i < 40; i += 1) {
        const sx = (i * 211) % 1280;
        const sy = (i * 67) % 100;
        ctx.globalAlpha = 0.4 + ((i * 37) % 60) / 100;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawMoon(ctx, 1160, 60, 34, moonOfDay(state.day).lit);
    } else if (!state.forecast[state.day - 1]) {
      drawSun(ctx, 1160, 60, 26);
    }
    drawGarden(state, hover);
    drawCalendar(state);
    drawTopBar(state);
    drawToolbar(state);
    if (state.shop) drawShop(state);
    if (state.screen === SCREEN_TITLE) drawTitle(state);
    if (state.screen === SCREEN_OVER) drawOver(state);
  }

  return { draw, plotRect, toolbarRegions };
}
