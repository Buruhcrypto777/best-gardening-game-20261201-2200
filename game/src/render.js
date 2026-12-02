// GOLDENROW — layout and all drawing. One canvas, one logical grid of
// 1280x720 scaled to fit the window. The beds are the hero: big soil,
// plants you can tell apart at every stage, and a tidy frame around them.
import {
  BEDS,
  CAN_CAPACITY,
  CROPS,
  CROP_BY_ID,
  PLOTS_PER_BED,
  SEASONS,
  VIEW,
} from './config.js';
import { isMature, seasonOf, sellPrice, stageOf } from './world.js';

// ---- layout (logical 1280x720) -------------------------------------------
export function computeLayout() {
  const beds = [];
  for (let b = 0; b < BEDS; b += 1) {
    const bx = 216 + (b % 2) * 388;
    const by = 70 + Math.floor(b / 2) * 272;
    const plots = [];
    for (let i = 0; i < PLOTS_PER_BED; i += 1) {
      plots.push({ x: bx + 14 + i * 120, y: by + 40, w: 106, h: 196 });
    }
    beds.push({ x: bx, y: by, w: 368, h: 248, label: `Bed ${b + 1}`, plots });
  }
  return {
    topBar: { x: 0, y: 0, w: VIEW.width, h: 52 },
    leftPanel: { x: 12, y: 64, w: 188, h: 616 },
    garden: { x: 216, y: 64, w: 752, h: 566 },
    pond: { x: 880, y: 648, rx: 72, ry: 20 },
    rightPanel: { x: 984, y: 64, w: 284, h: 616 },
    bottomBar: { x: 0, y: 688, w: VIEW.width, h: 32 },
    beds,
    endDayButton: { x: 1000, y: 596, w: 252, h: 56 },
    muteButton: { x: 1236, y: 10, w: 32, h: 32 },
    toolPlantButton: { x: 1000, y: 540, w: 122, h: 44 },
    toolWaterButton: { x: 1130, y: 540, w: 122, h: 44 },
  };
}

export function seedCardRect(index) {
  return { x: 24, y: 96 + index * 74, w: 164, h: 66 };
}

export function seedBuyRect(index) {
  return { x: 148, y: 96 + index * 74 + 34, w: 40, h: 24 };
}

// ---- helpers ---------------------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.32, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '700') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// ---- crop drawing ----------------------------------------------------------
function drawCrop(ctx, crop, stage, cx, baseY, size, time, wobble) {
  const sway = Math.sin(time * 1.4 + wobble) * 2;
  ctx.save();
  ctx.translate(cx + sway, baseY);
  if (stage === 'seed') {
    ctx.fillStyle = '#e8dcc0';
    for (const [dx, dy] of [[-8, -4], [6, -6], [0, -2]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  // stem
  ctx.strokeStyle = crop.colours.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -size * 0.4, 0, -size * 0.62);
  ctx.stroke();
  if (stage === 'sprout') {
    leaf(ctx, -2, -size * 0.42, size * 0.42, -0.7, crop.colours.leaf);
    leaf(ctx, 3, -size * 0.48, size * 0.42, 0.7, crop.colours.leaf);
    ctx.restore();
    return;
  }
  leaf(ctx, -4, -size * 0.34, size * 0.5, -0.9, crop.colours.leaf);
  leaf(ctx, 5, -size * 0.4, size * 0.5, 0.9, crop.colours.leaf);
  leaf(ctx, 0, -size * 0.52, size * 0.44, 0.1, crop.colours.leaf);
  if (stage === 'growing') {
    ctx.fillStyle = crop.colours.fruit;
    ctx.beginPath();
    ctx.arc(0, -size * 0.62, size * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  // mature: the fruit, drawn per crop silhouette
  if (crop.id === 'radish') {
    ctx.fillStyle = crop.colours.fruit;
    ctx.beginPath();
    ctx.arc(0, -size * 0.28, size * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.colours.dark;
    ctx.beginPath();
    ctx.moveTo(-size * 0.2, size * 0.02);
    ctx.lineTo(0, size * 0.22);
    ctx.lineTo(size * 0.2, size * 0.02);
    ctx.closePath();
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    ctx.fillStyle = crop.colours.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.26, size * 0.42, size * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = crop.colours.dark;
    ctx.lineWidth = 2;
    for (const dx of [-0.2, 0, 0.2]) {
      ctx.beginPath();
      ctx.ellipse(dx * size, -size * 0.26, size * 0.1, size * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = crop.colours.fruit;
    ctx.beginPath();
    ctx.moveTo(-size * 0.26, -size * 0.52);
    ctx.lineTo(size * 0.26, -size * 0.52);
    ctx.lineTo(0, size * 0.08);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = crop.colours.dark;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-size * 0.14, -size * 0.3);
    ctx.lineTo(size * 0.14, -size * 0.3);
    ctx.stroke();
  } else {
    // sunberry: a cluster of golden berries
    for (const [dx, dy, r] of [[-12, -size * 0.55, 8], [10, -size * 0.62, 9], [0, -size * 0.42, 8], [-2, -size * 0.72, 6]]) {
      ctx.fillStyle = crop.colours.fruit;
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(dx - 2.5, dy - 2.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ---- main render -----------------------------------------------------------
export function render(ctx, state, mouse) {
  const layout = computeLayout();
  const season = seasonOf(state);
  drawBackground(ctx, state, season);
  drawTopBar(ctx, state, layout, season);
  drawLeftPanel(ctx, state, layout);
  drawGarden(ctx, state, layout);
  drawRightPanel(ctx, state, layout, season);
  drawBottomBar(ctx, state, layout);
  drawParticles(ctx, state, layout);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'summary') drawSummary(ctx, state);
  if (state.paused && state.screen === 'play') {
    ctx.fillStyle = 'rgba(10, 16, 12, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'PAUSED', VIEW.width / 2, VIEW.height / 2 - 10, 44, '#f5efdd', 'center');
    text(ctx, 'Press P to keep gardening', VIEW.width / 2, VIEW.height / 2 + 34, 18, '#c9d6c0', 'center');
  }
  if (state.tool === 'water' && state.screen === 'play' && mouse.inside) {
    drawCanCursor(ctx, mouse.x, mouse.y);
  }
}

function drawBackground(ctx, state, season) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, season.sky);
  g.addColorStop(1, '#141c16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // drifting fireflies / pollen
  ctx.fillStyle = 'rgba(242, 193, 78, 0.5)';
  for (let i = 0; i < 26; i += 1) {
    const x = (i * 173.3 + state.time * 6) % VIEW.width;
    const y = 60 + ((i * 97.7) % 560) + Math.sin(state.time * 0.7 + i) * 8;
    ctx.globalAlpha = 0.25 + 0.25 * Math.sin(state.time * 2 + i * 1.7);
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTopBar(ctx, state, layout, season) {
  ctx.fillStyle = 'rgba(12, 20, 14, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, 52);
  text(ctx, '🌱 GOLDENROW', 16, 27, 24, '#f5efdd');
  const fav = CROP_BY_ID[season.fav];
  text(ctx, `Day ${state.day} · ${season.name} ${state.dayInSeason}/5`, VIEW.width / 2, 20, 18, '#f5efdd', 'center');
  text(ctx, `${fav.name} pays double this season`, VIEW.width / 2, 40, 13, season.colour, 'center');
  text(ctx, `🪙 ${state.coins}`, 1040, 27, 20, '#ffd94d', 'right');
  text(ctx, `Score ${state.earned}`, 1128, 27, 16, '#c9d6c0', 'right');
  // water tank
  const tx = 1148;
  text(ctx, '💧', tx, 27, 18, '#6db7e8');
  ctx.fillStyle = '#233020';
  rr(ctx, tx + 22, 16, 56, 20, 6);
  ctx.fill();
  ctx.fillStyle = '#6db7e8';
  rr(ctx, tx + 22, 16, (56 * state.water) / CAN_CAPACITY, 20, 6);
  ctx.fill();
  text(ctx, state.muted ? '🔇' : '🔊', 1236, 27, 18, '#c9d6c0', 'left');
}

function drawLeftPanel(ctx, state, layout) {
  const p = layout.leftPanel;
  ctx.fillStyle = 'rgba(12, 20, 14, 0.6)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  text(ctx, 'SEEDS', 24, 84, 14, '#f2c14e');
  CROPS.forEach((crop, i) => {
    const r = seedCardRect(i);
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#3a5a34' : '#22301f';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#f2c14e';
      ctx.lineWidth = 2;
      rr(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.stroke();
    }
    drawCrop(ctx, crop, 'mature', r.x + 26, r.y + 46, 34, state.time, i);
    text(ctx, crop.name, r.x + 52, r.y + 18, 15, '#f5efdd');
    text(ctx, `${crop.days}d · sell ${sellPrice(state, crop)}`, r.x + 52, r.y + 38, 12, '#c9d6c0');
    text(ctx, `×${state.seeds[crop.id]}`, r.x + 52, r.y + 56, 13, '#ffd94d');
    const b = seedBuyRect(i);
    ctx.fillStyle = state.coins >= crop.price ? '#c98a2b' : '#4a4a42';
    rr(ctx, b.x, b.y, b.w, b.h, 6);
    ctx.fill();
    text(ctx, `+${crop.price}`, b.x + 20, b.y + 13, 12, '#fff', 'center');
  });
  // watering can
  const cy = 96 + 4 * 74 + 8;
  text(ctx, 'WATERING CAN', 24, cy, 14, '#f2c14e');
  drawCan(ctx, 44, cy + 30, 1);
  text(ctx, state.tool === 'water' ? 'IN HAND — click a plot' : 'Press W to pick up', 72, cy + 22, 12, '#c9d6c0');
  text(ctx, `Water ${state.water}/${CAN_CAPACITY} · refill at pond`, 72, cy + 42, 12, '#6db7e8');
  // harvest basket
  const hy = cy + 78;
  text(ctx, 'HARVEST BASKET', 24, hy, 14, '#f2c14e');
  let total = 0;
  CROPS.forEach((crop, i) => {
    const n = state.harvestedByCrop[crop.id];
    total += n;
    text(ctx, `${crop.name}`, 24, hy + 22 + i * 20, 13, '#f5efdd');
    text(ctx, `×${n}`, 170, hy + 22 + i * 20, 13, '#ffd94d', 'right');
  });
  text(ctx, `Total harvested: ${total}`, 24, hy + 108, 13, '#c9d6c0');
  text(ctx, `Earned today: ${state.earnedToday} coins`, 24, hy + 128, 13, '#c9d6c0');
}

function drawCan(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#7fb3d5';
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.lineTo(10, -4);
  ctx.lineTo(14, 10);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#7fb3d5';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(10, -2);
  ctx.lineTo(24, -12);
  ctx.lineTo(30, -6);
  ctx.stroke();
  ctx.fillStyle = '#6db7e8';
  ctx.beginPath();
  ctx.arc(31, -4, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5d8fb0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(-14, 2, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
}

function drawCanCursor(ctx, x, y) {
  ctx.save();
  ctx.globalAlpha = 0.95;
  drawCan(ctx, x, y - 6, 1.1);
  ctx.restore();
}

function drawGarden(ctx, state, layout) {
  for (let b = 0; b < layout.beds.length; b += 1) {
    const bed = layout.beds[b];
    ctx.fillStyle = 'rgba(20, 32, 20, 0.55)';
    rr(ctx, bed.x, bed.y, bed.w, bed.h, 14);
    ctx.fill();
    text(ctx, bed.label, bed.x + 16, bed.y + 20, 14, '#c9d6c0');
    for (let i = 0; i < bed.plots.length; i += 1) {
      drawPlot(ctx, state, bed.plots[i], b * PLOTS_PER_BED + i);
    }
  }
  // pond
  const pond = layout.pond;
  ctx.fillStyle = '#2b6a8f';
  ctx.beginPath();
  ctx.ellipse(pond.x, pond.y, pond.rx, pond.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6db7e8';
  ctx.beginPath();
  ctx.ellipse(pond.x - 12, pond.y - 3, pond.rx * 0.55, pond.ry * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'POND — click to refill the can', pond.x, pond.y + 30, 12, '#a8d8ea', 'center');
}

function drawPlot(ctx, state, rect, index) {
  const plot = state.plots[index];
  const moist = plot.moisture / 100;
  const soilR = Math.round(92 + moist * -30);
  const soilG = Math.round(64 + moist * 6);
  const soilB = Math.round(44 + moist * 10);
  ctx.fillStyle = `rgb(${soilR}, ${soilG}, ${soilB})`;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.stroke();
  // moisture bar
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  rr(ctx, rect.x + 10, rect.y + rect.h - 16, rect.w - 20, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#6db7e8';
  rr(ctx, rect.x + 10, rect.y + rect.h - 16, (rect.w - 20) * moist, 8, 4);
  ctx.fill();
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 34;
  if (plot.crop) {
    const crop = CROP_BY_ID[plot.crop];
    drawCrop(ctx, crop, stageOf(plot), cx, baseY, 56, state.time, plot.wobble);
    if (isMature(plot)) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      rr(ctx, cx - 30, rect.y + 8, 60, 18, 9);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ RIPE', cx, rect.y + 18);
    }
  } else {
    ctx.fillStyle = 'rgba(245, 239, 221, 0.4)';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty', cx, rect.y + 22);
  }
}

function drawRightPanel(ctx, state, layout, season) {
  const p = layout.rightPanel;
  ctx.fillStyle = 'rgba(12, 20, 14, 0.6)';
  rr(ctx, p.x, p.y, p.w, p.h, 12);
  ctx.fill();
  text(ctx, 'SEASON CALENDAR', 1000, 84, 14, '#f2c14e');
  // 4 rows (seasons) x 5 day cells
  SEASONS.forEach((s, si) => {
    const y = 108 + si * 52;
    text(ctx, s.name, 1000, y, 13, s.colour);
    const fav = CROP_BY_ID[s.fav];
    text(ctx, `★ ${fav.name} ×2`, 1180, y, 12, '#ffd94d', 'right');
    for (let d = 0; d < 5; d += 1) {
      const cx = 1000 + d * 52;
      const cy = y + 20;
      const isCurrent = si === state.seasonIndex && d === state.dayInSeason - 1;
      const isPast = si < state.seasonIndex || (si === state.seasonIndex && d < state.dayInSeason - 1);
      ctx.fillStyle = isCurrent ? s.colour : isPast ? '#3a5a34' : '#22301f';
      rr(ctx, cx, cy, 44, 22, 5);
      ctx.fill();
      if (isCurrent) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        rr(ctx, cx, cy, 44, 22, 5);
        ctx.stroke();
      }
      text(ctx, `${d + 1}`, cx + 22, cy + 12, 12, isCurrent ? '#141c16' : '#f5efdd', 'center');
    }
  });
  const daysLeft = 20 - (state.day - 1);
  text(ctx, `Year ${state.year} · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left in the year`, 1000, 330, 13, '#c9d6c0');
  text(ctx, `Harvests: ${state.harvests} · Best: ${bestCropName(state)}`, 1000, 352, 13, '#c9d6c0');
  // tools
  const tp = layout.toolPlantButton;
  const tw = layout.toolWaterButton;
  ctx.fillStyle = state.tool === 'plant' ? '#3a5a34' : '#22301f';
  rr(ctx, tp.x, tp.y, tp.w, tp.h, 8);
  ctx.fill();
  text(ctx, '🌱 Plant', tp.x + 61, tp.y + 23, 14, '#f5efdd', 'center');
  ctx.fillStyle = state.tool === 'water' ? '#3a5a34' : '#22301f';
  rr(ctx, tw.x, tw.y, tw.w, tw.h, 8);
  ctx.fill();
  text(ctx, '💧 Water', tw.x + 61, tw.y + 23, 14, '#f5efdd', 'center');
  // end day
  const e = layout.endDayButton;
  ctx.fillStyle = '#c98a2b';
  rr(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  text(ctx, '☀ END DAY  (Space)', e.x + e.w / 2, e.y + 22, 18, '#fff', 'center');
  text(ctx, 'crops grow on damp soil', e.x + e.w / 2, e.y + 42, 12, '#fff3c4', 'center');
}

function bestCropName(state) {
  let best = null;
  let bestN = 0;
  for (const crop of CROPS) {
    if (state.harvestedByCrop[crop.id] > bestN) {
      bestN = state.harvestedByCrop[crop.id];
      best = crop;
    }
  }
  return best ? best.name : '—';
}

function drawBottomBar(ctx, state, layout) {
  ctx.fillStyle = 'rgba(12, 20, 14, 0.72)';
  ctx.fillRect(0, 688, VIEW.width, 32);
  const hint = state.toast && state.time < state.toastUntil
    ? state.toast
    : state.tool === 'water'
      ? 'Watering can in hand — click a plot to water it, or the pond to refill.'
      : `Planting ${CROP_BY_ID[state.selectedSeed].name} — click an empty plot. Keys: 1-4 seeds · W water · B buy seed · Space end day · R restart`;
  text(ctx, hint, VIEW.width / 2, 704, 14, '#f5efdd', 'center');
}

function drawParticles(ctx, state, layout) {
  for (const pt of state.particles) {
    const plot = layout.beds[Math.floor(pt.plot / PLOTS_PER_BED)].plots[pt.plot % PLOTS_PER_BED];
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(plot.x + plot.w / 2 + pt.x, plot.y + plot.h - 40 + pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const pop of state.popups) {
    const plot = layout.beds[Math.floor(pop.plot / PLOTS_PER_BED)].plots[pop.plot % PLOTS_PER_BED];
    ctx.globalAlpha = Math.max(0, pop.life / pop.max);
    ctx.fillStyle = pop.colour;
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(pop.text, plot.x + plot.w / 2, plot.y + 60 - (1 - pop.life / pop.max) * 30);
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(10, 16, 12, 0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'GOLDENROW', VIEW.width / 2, 250, 64, '#f2c14e', 'center');
  text(ctx, 'Plant · Water · Harvest — one year, four seasons', VIEW.width / 2, 300, 20, '#f5efdd', 'center');
  text(ctx, 'Crops grow only on damp soil. Seasons double one crop each.', VIEW.width / 2, 330, 16, '#c9d6c0', 'center');
  const pulse = 0.7 + 0.3 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO START', VIEW.width / 2, 400, 22, '#ffd94d', 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'Mouse to plant, water and harvest · 1-4 seeds · W water · Space end day', VIEW.width / 2, 440, 14, '#c9d6c0', 'center');
}

function drawSummary(ctx, state) {
  ctx.fillStyle = 'rgba(10, 16, 12, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'YEAR COMPLETE', VIEW.width / 2, 220, 48, '#f2c14e', 'center');
  text(ctx, `Final score: ${state.earned} coins`, VIEW.width / 2, 290, 28, '#ffd94d', 'center');
  text(ctx, `${state.harvests} harvests · Best crop: ${bestCropName(state)}`, VIEW.width / 2, 330, 18, '#f5efdd', 'center');
  text(ctx, `Coins in pocket: ${state.coins} · Years tended: ${state.year}`, VIEW.width / 2, 360, 16, '#c9d6c0', 'center');
  const pulse = 0.7 + 0.3 * Math.sin(state.time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R TO GARDEN ANOTHER YEAR', VIEW.width / 2, 420, 20, '#ffd94d', 'center');
  ctx.globalAlpha = 1;
}
