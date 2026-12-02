// GOLDENROW — mouse and keyboard. Clicks are resolved against the same
// layout render.js draws, so what you see is exactly what you can press.
// A plot click does the natural thing: harvest when ripe, plant when empty,
// water when the can is in hand.
import { CROPS } from './config.js';
import { computeLayout, seedBuyRect, seedCardRect } from './render.js';
import {
  TOOL_PLANT,
  TOOL_WATER,
  buySeed,
  endDay,
  harvest,
  isMature,
  plant,
  refillCan,
  setToast,
  water,
} from './world.js';

function inside(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function inEllipse(cx, cy, rx, ry, x, y) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

export function attachInput(canvas, getState, sound, hooks) {
  const mouse = { x: 0, y: 0, inside: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return { x: (event.clientX - rect.left - ox) / scale, y: (event.clientY - rect.top - oy) / scale };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.inside = true;
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.inside = false;
  });

  canvas.addEventListener('mousedown', (event) => {
    sound.ensure();
    const state = getState();
    const p = toLogical(event);
    mouse.x = p.x;
    mouse.y = p.y;
    handleClick(state, sound, hooks, p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const state = getState();
    const key = event.key.toLowerCase();
    if (key === 'm') {
      state.muted = sound.toggleMute();
      return;
    }
    if (state.screen === 'title') {
      if (key === 'enter' || key === ' ') {
        event.preventDefault();
        hooks.start();
      }
      return;
    }
    if (state.screen === 'summary') {
      if (key === 'r' || key === 'enter') hooks.restart();
      return;
    }
    if (key === 'p') {
      state.paused = !state.paused;
      return;
    }
    if (state.paused) return;
    if (key === 'r') {
      hooks.restart();
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      hooks.endDay();
      return;
    }
    if (key === 'w') {
      state.tool = state.tool === TOOL_WATER ? TOOL_PLANT : TOOL_WATER;
      return;
    }
    if (key === 'b') {
      const res = buySeed(state, state.selectedSeed);
      setToast(state, res.why);
      if (res.ok) sound.coin();
      else sound.error();
      return;
    }
    const seedIndex = ['1', '2', '3', '4'].indexOf(key);
    if (seedIndex >= 0 && seedIndex < CROPS.length) {
      state.selectedSeed = CROPS[seedIndex].id;
      state.tool = TOOL_PLANT;
    }
  });

  return mouse;
}

function handleClick(state, sound, hooks, x, y) {
  if (state.screen === 'title') {
    hooks.start();
    return;
  }
  if (state.screen === 'summary') {
    hooks.restart();
    return;
  }
  if (state.paused) {
    state.paused = false;
    return;
  }
  const layout = computeLayout();

  // mute toggle
  if (inside(layout.muteButton, x, y)) {
    state.muted = sound.toggleMute();
    return;
  }
  // end day
  if (inside(layout.endDayButton, x, y)) {
    hooks.endDay();
    return;
  }
  // tool buttons
  if (inside(layout.toolPlantButton, x, y)) {
    state.tool = TOOL_PLANT;
    return;
  }
  if (inside(layout.toolWaterButton, x, y)) {
    state.tool = state.tool === TOOL_WATER ? TOOL_PLANT : TOOL_WATER;
    return;
  }
  // pond refills the can
  if (inEllipse(layout.pond.x, layout.pond.y, layout.pond.rx, layout.pond.ry, x, y)) {
    const res = refillCan(state);
    setToast(state, res.why);
    if (res.ok) sound.water();
    return;
  }
  // seed cards: select, or buy with the + button
  for (let i = 0; i < CROPS.length; i += 1) {
    if (inside(seedBuyRect(i), x, y)) {
      const res = buySeed(state, CROPS[i].id);
      setToast(state, res.why);
      if (res.ok) sound.coin();
      else sound.error();
      return;
    }
    if (inside(seedCardRect(i), x, y)) {
      state.selectedSeed = CROPS[i].id;
      state.tool = TOOL_PLANT;
      return;
    }
  }
  // plots
  for (let b = 0; b < layout.beds.length; b += 1) {
    for (let i = 0; i < layout.beds[b].plots.length; i += 1) {
      const rect = layout.beds[b].plots[i];
      if (!inside(rect, x, y)) continue;
      const plotIndex = b * 3 + i;
      const plot = state.plots[plotIndex];
      let res;
      if (plot.crop && isMature(plot)) {
        res = harvest(state, plotIndex);
        if (res.ok) {
          sound.harvest();
          sound.coin();
        }
      } else if (state.tool === TOOL_WATER) {
        res = water(state, plotIndex);
        if (res.ok) sound.water();
        else sound.error();
      } else {
        res = plant(state, plotIndex);
        if (res.ok) sound.plant();
        else sound.error();
      }
      setToast(state, res.why);
      return;
    }
  }
}
