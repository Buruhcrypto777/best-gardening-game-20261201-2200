// GOLDENROW — tuning and content tables. One place for every number the
// rules use, so balancing the game never means hunting through logic.
// Crops pay off on different schedules; seasons favour one crop each.
export const VIEW = { width: 1280, height: 720 };

// Four crops. days = mornings the crop needs while its soil stays damp.
// price = what one seed costs; sell = what one harvest pays; fav = the
// season that doubles its sell price.
export const CROPS = [
  {
    id: 'radish',
    name: 'Radish',
    days: 1,
    price: 2,
    sell: 6,
    fav: 'spring',
    colours: { leaf: '#7ed491', fruit: '#e85d75', dark: '#c94a61' },
    blurb: 'Fast and cheap. Done by tomorrow.',
  },
  {
    id: 'sunberry',
    name: 'Sunberry',
    days: 2,
    price: 4,
    sell: 14,
    fav: 'summer',
    colours: { leaf: '#8fd694', fruit: '#f2c14e', dark: '#d9a441' },
    blurb: 'Golden berries that love the heat.',
  },
  {
    id: 'carrot',
    name: 'Carrot',
    days: 2,
    price: 3,
    sell: 11,
    fav: 'winter',
    colours: { leaf: '#6fbf6a', fruit: '#ef8f3c', dark: '#d97a2b' },
    blurb: 'Hardy roots. Grows through the cold.',
  },
  {
    id: 'pumpkin',
    name: 'Pumpkin',
    days: 3,
    price: 8,
    sell: 28,
    fav: 'autumn',
    colours: { leaf: '#7fb069', fruit: '#f08a24', dark: '#cf7016' },
    blurb: 'Slow, heavy, worth the wait.',
  },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// A season lasts 5 days. Each season doubles one crop's sell price.
export const SEASONS = [
  { id: 'spring', name: 'Spring', days: 5, fav: 'radish', colour: '#8fd694', sky: '#2a4a3f' },
  { id: 'summer', name: 'Summer', days: 5, fav: 'sunberry', colour: '#f2c14e', sky: '#4a3a22' },
  { id: 'autumn', name: 'Autumn', days: 5, fav: 'pumpkin', colour: '#ef8f3c', sky: '#4a2f22' },
  { id: 'winter', name: 'Winter', days: 5, fav: 'carrot', colour: '#a8d8ea', sky: '#22303f' },
];

export const DAYS_PER_SEASON = 5;
export const SEASONS_PER_YEAR = 4;
export const DAYS_PER_YEAR = DAYS_PER_SEASON * SEASONS_PER_YEAR;

// The garden: 4 beds, 3 plots each.
export const BEDS = 4;
export const PLOTS_PER_BED = 3;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

// Water: a plot is damp enough to grow at 25 or above. Watering sets it
// to 100; every dawn it dries by 40, so one watering carries two mornings.
export const MOISTURE_GROW_AT = 25;
export const MOISTURE_DRY_PER_DAY = 40;
export const CAN_CAPACITY = 8;

export const START_COINS = 24;
export const START_SEEDS = { radish: 2, carrot: 1, sunberry: 1, pumpkin: 1 };

export const SEASON_BONUS = 2;
