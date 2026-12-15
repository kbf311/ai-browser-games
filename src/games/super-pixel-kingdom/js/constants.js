// Core constants, physics, tile IDs, and world visual themes

export const SCREEN_W = 480;
export const SCREEN_H = 270;
export const TILE = 16;
export const VIEW_COLS = SCREEN_W / TILE; // 30
export const VIEW_ROWS = Math.ceil(SCREEN_H / TILE); // 17 (272px, 2px crop bottom or 17 rows = 272)
export const LEVEL_ROWS = 17;

export const TILE_EMPTY = 0;
export const TILE_GROUND = 1;
export const TILE_BRICK = 2;
export const TILE_Q_COIN = 3;
export const TILE_Q_POWER = 4;
export const TILE_Q_STAR = 5;
export const TILE_Q_1UP = 6;
export const TILE_Q_MULTI = 7;
export const TILE_USED = 8;
export const TILE_HARD = 9;
export const TILE_PIPE_TL = 10;
export const TILE_PIPE_TR = 11;
export const TILE_PIPE_BL = 12;
export const TILE_PIPE_BR = 13;
export const TILE_BRIDGE = 14;
export const TILE_LAVA = 15;
export const TILE_LAVA_TOP = 16;
export const TILE_ICE = 17;
export const TILE_CLOUD_PLAT = 18; // one-way platform
export const TILE_MUSH_L = 19; // one-way mushroom top left
export const TILE_MUSH_M = 20; // one-way mushroom top mid
export const TILE_MUSH_R = 21; // one-way mushroom top right
export const TILE_MUSH_STEM = 22; // background decoration
export const TILE_HIDDEN_1UP = 23;
export const TILE_HIDDEN_COIN = 24;
export const TILE_CANNON_TOP = 25;
export const TILE_CANNON_BODY = 26;
export const TILE_CASTLE_BRICK = 27;
export const TILE_SPRING = 28;
export const TILE_COIN = 29;
export const TILE_AXE = 30;
export const TILE_FLAG_POLE = 31;
export const TILE_FLAG_TOP = 32;
export const TILE_CORAL = 33;

export const SOLID_TILES = new Set([
  TILE_GROUND,
  TILE_BRICK,
  TILE_Q_COIN,
  TILE_Q_POWER,
  TILE_Q_STAR,
  TILE_Q_1UP,
  TILE_Q_MULTI,
  TILE_USED,
  TILE_HARD,
  TILE_PIPE_TL,
  TILE_PIPE_TR,
  TILE_PIPE_BL,
  TILE_PIPE_BR,
  TILE_BRIDGE,
  TILE_ICE,
  TILE_CANNON_TOP,
  TILE_CANNON_BODY,
  TILE_CASTLE_BRICK,
  TILE_CORAL,
]);

export const ONE_WAY_TILES = new Set([
  TILE_CLOUD_PLAT,
  TILE_MUSH_L,
  TILE_MUSH_M,
  TILE_MUSH_R,
]);

export const INTERACTIVE_HIT_TILES = new Set([
  TILE_BRICK,
  TILE_Q_COIN,
  TILE_Q_POWER,
  TILE_Q_STAR,
  TILE_Q_1UP,
  TILE_Q_MULTI,
  TILE_HIDDEN_1UP,
  TILE_HIDDEN_COIN,
]);

export const PHYSICS = {
  GRAVITY: 1080,
  GRAVITY_HOLD: 580,
  MAX_FALL: 420,
  WALK_ACCEL: 560,
  RUN_ACCEL: 760,
  AIR_ACCEL: 460,
  FRICTION: 680,
  ICE_FRICTION: 120,
  SKID_DECEL: 1150,
  MAX_WALK: 112,
  MAX_RUN: 186,
  JUMP_VEL: -315,
  JUMP_RUN_BONUS: -34,
  SWIM_GRAVITY: 260,
  SWIM_MAX_FALL: 95,
  SWIM_JUMP: -130,
  SWIM_MAX_X: 96,
  COYOTE_TIME: 0.085,
  JUMP_BUFFER: 0.11,
};

export const THEMES = {
  overworld: {
    name: 'OVERWORLD',
    skyTop: '#5c94fc',
    skyBottom: '#8cb8ff',
    groundTop: '#2cb01a',
    groundMain: '#c84c0c',
    groundDark: '#7c2800',
    brickMain: '#c84c0c',
    brickLine: '#4a1800',
    hill1: '#00a800',
    hill2: '#008000',
    cloud: '#ffffff',
    bgm: 'overworld',
  },
  underground: {
    name: 'UNDERGROUND',
    skyTop: '#080c18',
    skyBottom: '#101830',
    groundTop: '#3888a8',
    groundMain: '#184868',
    groundDark: '#0c2438',
    brickMain: '#206888',
    brickLine: '#081828',
    hill1: '#14243c',
    hill2: '#0e1a2c',
    cloud: null,
    bgm: 'underground',
  },
  athletic: {
    name: 'SKY ATHLETIC',
    skyTop: '#48a0ff',
    skyBottom: '#a8dcff',
    groundTop: '#e85838',
    groundMain: '#c84c0c',
    groundDark: '#7c2800',
    brickMain: '#d06020',
    brickLine: '#502008',
    hill1: '#68c858',
    hill2: '#48a838',
    cloud: '#ffffff',
    bgm: 'overworld',
  },
  castle: {
    name: 'CASTLE',
    skyTop: '#14080c',
    skyBottom: '#281018',
    groundTop: '#888898',
    groundMain: '#585868',
    groundDark: '#30303c',
    brickMain: '#686878',
    brickLine: '#24242c',
    hill1: '#301820',
    hill2: '#201016',
    cloud: null,
    bgm: 'castle',
  },
  desert: {
    name: 'DESERT',
    skyTop: '#f0b868',
    skyBottom: '#ffe4a8',
    groundTop: '#e8a838',
    groundMain: '#c87820',
    groundDark: '#804410',
    brickMain: '#d08830',
    brickLine: '#603008',
    hill1: '#d89838',
    hill2: '#b87824',
    cloud: '#fff8e0',
    bgm: 'overworld',
  },
  underwater: {
    name: 'UNDERWATER',
    skyTop: '#0c3878',
    skyBottom: '#1868b8',
    groundTop: '#48b878',
    groundMain: '#287868',
    groundDark: '#14443c',
    brickMain: '#288898',
    brickLine: '#0c3844',
    hill1: '#145090',
    hill2: '#0e3c70',
    cloud: null,
    bgm: 'underwater',
    isWater: true,
  },
  night: {
    name: 'STARRY NIGHT',
    skyTop: '#0a1028',
    skyBottom: '#1c2858',
    groundTop: '#309858',
    groundMain: '#504068',
    groundDark: '#2c2040',
    brickMain: '#685088',
    brickLine: '#281838',
    hill1: '#1e3858',
    hill2: '#14243c',
    cloud: '#c8d8ff',
    stars: true,
    bgm: 'overworld',
  },
  snow: {
    name: 'FROST VALLEY',
    skyTop: '#78b8e8',
    skyBottom: '#d8f0ff',
    groundTop: '#f0faff',
    groundMain: '#6898c0',
    groundDark: '#3c6088',
    brickMain: '#78a8d0',
    brickLine: '#2c4868',
    hill1: '#b8dcf0',
    hill2: '#90c0dc',
    cloud: '#ffffff',
    snow: true,
    bgm: 'overworld',
  },
  sunset: {
    name: 'SUNSET SKY',
    skyTop: '#782858',
    skyBottom: '#f07840',
    groundTop: '#d86828',
    groundMain: '#883828',
    groundDark: '#4c1c14',
    brickMain: '#a84830',
    brickLine: '#401810',
    hill1: '#983838',
    hill2: '#68242c',
    cloud: '#ffd0a8',
    bgm: 'overworld',
  },
  storm: {
    name: 'STORM KEEP',
    skyTop: '#182030',
    skyBottom: '#34445c',
    groundTop: '#587868',
    groundMain: '#445058',
    groundDark: '#242c34',
    brickMain: '#546470',
    brickLine: '#1c242c',
    hill1: '#2c3c4c',
    hill2: '#202c38',
    cloud: '#78889c',
    rain: true,
    bgm: 'underground',
  },
  volcano: {
    name: 'DARK VOLCANO',
    skyTop: '#240808',
    skyBottom: '#681810',
    groundTop: '#a83820',
    groundMain: '#4c2420',
    groundDark: '#281010',
    brickMain: '#683028',
    brickLine: '#240c0c',
    hill1: '#481414',
    hill2: '#300c0c',
    cloud: '#984030',
    embers: true,
    bgm: 'castle',
  },
};

export const WORLD_NAMES = [
  '',
  'GREENLAND PLAINS',
  'SUNLIT DUNES',
  'STARLIGHT WOODS',
  'CLOUDTOP FOREST',
  'FROSTBITE PEAKS',
  'TWILIGHT SPIRES',
  'TEMPEST FORTRESS',
  'DARK DRAGON REALM',
];
