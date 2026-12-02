// GOLDENROW — the screenshot scenes behind ?shot=start|play|end. Each one
// plays the real rules forward from a fresh garden for a fixed number of
// days, steered by a simple greedy gardener (harvest what is ripe, plant
// the season's favourite when it can, water what is dry), so every frame
// is what a short game really looks like and the same seed always gives
// the same frame. No state is ever set by hand: only the public rules
// in world.js are called.
import { CROPS, CROP_BY_ID } from './config.js';
import { mulberry32 } from './random.js';
import {
  SCREEN_PLAY,
  SCREEN_SUMMARY,
  SCREEN_TITLE,
  buySeed,
  endDay,
  freshState,
  harvest,
  isMature,
  plant,
  seasonOf,
  water,
} from './world.js';

/** The seed a crop the season favours, in order of value. */
function preferredSeeds(state) {
  const fav = seasonOf(state).fav;
  const ordered = [...CROPS].sort((a, b) => b.sell - a.sell);
  return [CROP_BY_ID[fav], ...ordered.filter((c) => c.id !== fav)];
}

function plantBest(state, plotIndex) {
  // Rotate the preference order per plot so the garden grows a mix of
  // crops instead of a monoculture of the season's favourite.
  const ordered = preferredSeeds(state);
  const shift = plotIndex % ordered.length;
  const rotated = [...ordered.slice(shift), ...ordered.slice(0, shift)];
  for (const crop of rotated) {
    if (state.seeds[crop.id] > 0) {
      state.selectedSeed = crop.id;
      plant(state, plotIndex);
      return;
    }
  }
  for (const crop of rotated) {
    if (state.coins >= crop.price) {
      buySeed(state, crop.id);
      state.selectedSeed = crop.id;
      plant(state, plotIndex);
      return;
    }
  }
}

/** One full day of greedy gardening, using only the public rules. */
export function autopilotDay(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (isMature(state.plots[i])) harvest(state, i);
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    if (!state.plots[i].crop) plantBest(state, i);
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop && !isMature(plot) && plot.moisture < 50 && state.water > 0) {
      water(state, i);
    }
  }
  return endDay(state);
}

/** A few actions inside the current day, without ending it. Mature crops
 *  are deliberately left standing here: the play screenshot should show
 *  a ripe crop waiting to be harvested, not an emptied bed. */
function autopilotMorning(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (!state.plots[i].crop) plantBest(state, i);
  }
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop && !isMature(plot) && plot.moisture < 50 && state.water > 0) {
      water(state, i);
    }
  }
}

/** Build the staged state for ?shot=start|play|end. Returns the state. */
export function stageShot(shot, seed) {
  const rng = mulberry32(seed);
  const state = freshState(rng);
  state.screen = SCREEN_PLAY;
  if (shot === 'start') {
    autopilotDay(state); // one morning of planting and watering, then dawn
    autopilotMorning(state);
    state.screen = SCREEN_TITLE;
    return state;
  }
  if (shot === 'play') {
    autopilotDay(state);
    autopilotDay(state);
    autopilotMorning(state);
    return state;
  }
  // end: a whole year of greedy gardening, then the summary screen.
  for (let d = 0; d < 20; d += 1) {
    if (state.screen === SCREEN_SUMMARY) break;
    autopilotDay(state);
  }
  state.screen = SCREEN_SUMMARY;
  return state;
}
