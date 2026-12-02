// GOLDENROW — the garden itself: state and rules. Everything the player
// can do goes through here (plant, water, harvest, buy seed, end the day),
// so the autopilot in shots.js plays the exact same game a human plays.
// Water and soil carry between days: one watering damps a plot for two
// mornings, and a crop only grows on a morning its soil is damp enough.
import {
  BEDS,
  CAN_CAPACITY,
  CROPS,
  CROP_BY_ID,
  DAYS_PER_SEASON,
  MOISTURE_DRY_PER_DAY,
  MOISTURE_GROW_AT,
  PLOTS_PER_BED,
  PLOT_COUNT,
  SEASONS,
  SEASON_BONUS,
  START_COINS,
  START_SEEDS,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_SUMMARY = 'summary';

export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';

export function freshState(rng) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    plots.push({ crop: null, growth: 0, moisture: 0, wobble: rng() * Math.PI * 2 });
  }
  return {
    screen: SCREEN_TITLE,
    paused: false,
    day: 1,
    dayInSeason: 1,
    seasonIndex: 0,
    year: 1,
    coins: START_COINS,
    earned: 0,
    earnedToday: 0,
    harvests: 0,
    harvestedByCrop: { radish: 0, sunberry: 0, carrot: 0, pumpkin: 0 },
    seeds: { ...START_SEEDS },
    plots,
    water: CAN_CAPACITY,
    selectedSeed: 'radish',
    tool: TOOL_PLANT,
    toast: '',
    toastUntil: 0,
    particles: [],
    popups: [],
    time: 0,
  };
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex % SEASONS.length];
}

export function sellPrice(state, crop) {
  return crop.sell * (seasonOf(state).fav === crop.id ? SEASON_BONUS : 1);
}

export function isMature(plot) {
  if (!plot.crop) return false;
  return plot.growth >= CROP_BY_ID[plot.crop].days;
}

/** Growth stage label for drawing: seed, sprout, growing, mature. */
export function stageOf(plot) {
  if (!plot.crop) return 'empty';
  const crop = CROP_BY_ID[plot.crop];
  if (plot.growth >= crop.days) return 'mature';
  if (plot.growth === 0) return 'seed';
  if (plot.growth === 1) return 'sprout';
  return 'growing';
}

export function canPlant(state, plotIndex) {
  const plot = state.plots[plotIndex];
  return !plot.crop && state.seeds[state.selectedSeed] > 0;
}

export function plant(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (plot.crop) return { ok: false, why: 'That plot is already planted.' };
  const seed = state.selectedSeed;
  if (state.seeds[seed] <= 0) return { ok: false, why: `No ${CROP_BY_ID[seed].name} seeds left — buy more.` };
  state.seeds[seed] -= 1;
  plot.crop = seed;
  plot.growth = 0;
  plot.moisture = Math.max(plot.moisture, 10);
  burst(state, plotIndex, '#8fd694', 8);
  return { ok: true, why: `${CROP_BY_ID[seed].name} planted.` };
}

export function water(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (state.water <= 0) return { ok: false, why: 'The can is empty — click the pond to refill.' };
  if (plot.moisture >= 100) return { ok: false, why: 'That soil is already soaked.' };
  state.water -= 1;
  plot.moisture = 100;
  burst(state, plotIndex, '#6db7e8', 12);
  return { ok: true, why: 'Watered. Damp soil grows crops at dawn.' };
}

export function harvest(state, plotIndex) {
  const plot = state.plots[plotIndex];
  if (!plot.crop) return { ok: false, why: 'Nothing to harvest here.' };
  if (!isMature(plot)) return { ok: false, why: 'Not ripe yet — water it and wait for dawn.' };
  const crop = CROP_BY_ID[plot.crop];
  const price = sellPrice(state, crop);
  state.coins += price;
  state.earned += price;
  state.earnedToday += price;
  state.harvests += 1;
  state.harvestedByCrop[crop.id] += 1;
  popup(state, plotIndex, `+${price}`, '#ffd94d');
  burst(state, plotIndex, crop.colours.fruit, 14);
  plot.crop = null;
  plot.growth = 0;
  return { ok: true, why: `${crop.name} sold for ${price} coins.` };
}

export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (state.coins < crop.price) return { ok: false, why: `Need ${crop.price} coins for a ${crop.name} seed.` };
  state.coins -= crop.price;
  state.seeds[cropId] += 1;
  return { ok: true, why: `Bought a ${crop.name} seed.` };
}

export function refillCan(state) {
  if (state.water >= CAN_CAPACITY) return { ok: false, why: 'The can is already full.' };
  state.water = CAN_CAPACITY;
  return { ok: true, why: 'Can refilled at the pond.' };
}

/** End the day: crops grow on damp soil, soil dries, the season may turn. */
export function endDay(state) {
  let grew = 0;
  let ripened = 0;
  for (const plot of state.plots) {
    if (plot.crop) {
      const crop = CROP_BY_ID[plot.crop];
      if (plot.moisture >= MOISTURE_GROW_AT && plot.growth < crop.days) {
        plot.growth += 1;
        grew += 1;
        if (plot.growth >= crop.days) ripened += 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - MOISTURE_DRY_PER_DAY);
  }
  const earnedToday = state.earnedToday;
  state.earnedToday = 0;
  state.water = CAN_CAPACITY; // morning dew refills the can
  let seasonChanged = false;
  if (state.dayInSeason >= DAYS_PER_SEASON) {
    if (state.seasonIndex >= SEASONS.length - 1) {
      // The year is complete: stay on the last day of winter and show the
      // summary, instead of rolling into a day 21 that never happened.
      state.screen = SCREEN_SUMMARY;
      return { grew, ripened, earnedToday, seasonChanged: true, yearComplete: true };
    }
    state.dayInSeason = 1;
    state.seasonIndex += 1;
    state.day += 1;
    seasonChanged = true;
  } else {
    state.dayInSeason += 1;
    state.day += 1;
  }
  return { grew, ripened, earnedToday, seasonChanged, yearComplete: false };
}

export function bestCrop(state) {
  let best = CROPS[0];
  for (const crop of CROPS) {
    if (state.harvestedByCrop[crop.id] > state.harvestedByCrop[best.id]) best = crop;
  }
  return best;
}

export function bedsOf(state) {
  const beds = [];
  for (let b = 0; b < BEDS; b += 1) {
    beds.push(state.plots.slice(b * PLOTS_PER_BED, (b + 1) * PLOTS_PER_BED));
  }
  return beds;
}

function plotCentre(plotIndex) {
  const bed = Math.floor(plotIndex / PLOTS_PER_BED);
  const col = plotIndex % PLOTS_PER_BED;
  return { bed, col };
}

export function burst(state, plotIndex, colour, count) {
  const { bed, col } = plotCentre(plotIndex);
  void bed;
  void col;
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      plot: plotIndex,
      x: (Math.random() - 0.5) * 44,
      y: -8 - Math.random() * 20,
      vx: (Math.random() - 0.5) * 60,
      vy: -30 - Math.random() * 50,
      life: 0.7,
      max: 0.7,
      colour,
      size: 2 + Math.random() * 3,
    });
  }
}

export function popup(state, plotIndex, text, colour) {
  state.popups.push({ plot: plotIndex, text, colour, life: 1.1, max: 1.1 });
}

export function setToast(state, text, seconds = 3) {
  state.toast = text;
  state.toastUntil = state.time + seconds;
}
