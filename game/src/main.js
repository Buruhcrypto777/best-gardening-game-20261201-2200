// GOLDENROW — boot and the game loop. A fixed-step update keeps the
// animations smooth; rendering is one canvas scaled to fit the window.
// ?shot=start|play|end&seed=N stages a deterministic screenshot scene.
import { SoundBank } from './audio.js';
import { attachInput } from './input.js';
import { mulberry32 } from './random.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import {
  SCREEN_PLAY,
  endDay,
  freshState,
  setToast,
} from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const sound = new SoundBank();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') || '1', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1;

let state;
if (shot) {
  state = stageShot(shot, seed);
} else {
  const rng = mulberry32((Date.now() % 2147483647) | 0);
  state = freshState(rng);
}
state.muted = false;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.max(1, Math.round(w * dpr));
  canvas.height = Math.max(1, Math.round(h * dpr));
}
window.addEventListener('resize', resize);
resize();

const mouse = attachInput(canvas, () => state, sound, {
  start() {
    sound.ensure();
    state.screen = SCREEN_PLAY;
    sound.dawn();
    setToast(state, 'Click an empty plot to plant your first seed.');
  },
  restart() {
    const rng = mulberry32((Date.now() % 2147483647) | 0);
    const next = freshState(rng);
    next.screen = SCREEN_PLAY;
    next.muted = state.muted;
    state = next;
    sound.dawn();
  },
  endDay() {
    const res = endDay(state);
    if (state.screen === 'summary') {
      sound.season();
      return;
    }
    sound.dawn();
    if (res.seasonChanged) sound.season();
    const parts = [];
    if (res.grew > 0) parts.push(`${res.grew} crop${res.grew === 1 ? '' : 's'} grew`);
    if (res.ripened > 0) parts.push(`${res.ripened} ripened`);
    if (res.earnedToday > 0) parts.push(`earned ${res.earnedToday} coins yesterday`);
    setToast(state, parts.length > 0 ? `Dawn breaks — ${parts.join(', ')}.` : 'Dawn breaks. Water something to make it grow.');
  },
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!state.paused) {
    state.time += dt;
    updateParticles(state, dt);
  }
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / 1280, rect.height / 720);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * ((rect.width - 1280 * scale) / 2), dpr * ((rect.height - 720 * scale) / 2));
  ctx.clearRect(0, 0, 1280, 720);
  render(ctx, state, mouse);
  requestAnimationFrame(frame);
}

function updateParticles(state, dt) {
  for (const pt of state.particles) {
    pt.life -= dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 60 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  for (const pop of state.popups) pop.life -= dt;
  state.popups = state.popups.filter((pop) => pop.life > 0);
}

requestAnimationFrame(frame);
