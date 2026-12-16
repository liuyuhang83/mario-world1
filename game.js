/* ==========================================================================
   Super Mario · World 1-1 — fan-made browser game
   Everything here is drawn procedurally and every sound is synthesized in
   code. No external assets, libraries, or network requests are required.
   ========================================================================== */

(() => {
  'use strict';

  // -------------------------------------------------------------------------
  // DOM
  // -------------------------------------------------------------------------

  const canvas = document.getElementById('game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = false;

  const overlayEl = document.getElementById('overlay');
  const soundBtn = document.getElementById('soundBtn');
  const fullBtn = document.getElementById('fullBtn');
  const stageEl = document.getElementById('stage');

  // -------------------------------------------------------------------------
  // Core constants
  // -------------------------------------------------------------------------

  const VIEW_W = 320;
  const VIEW_H = 240;
  const TILE = 16;
  const ROWS = 15;
  const GROUND_ROW = 13;
  const GROUND_Y = GROUND_ROW * TILE; // 208
  const FIXED_STEP = 1 / 60;

  // Some of these are recalculated whenever a level is loaded.
  let COLS = 214;
  let MAX_CAMERA = COLS * TILE - VIEW_W;
  let FLAG_COL = 190;
  let FLAG_X = FLAG_COL * TILE + TILE / 2;
  const FLAG_TOP_Y = 54;
  const FLAG_BANNER_START_Y = 62;
  const FLAG_BANNER_END_Y = 168;
  let CASTLE_COL = 195;
  let CASTLE_X = CASTLE_COL * TILE;
  const CASTLE_W = 128;
  let DOOR_CENTER_X = CASTLE_X + 64;
  let LEVEL_GOAL_X = FLAG_X;

  const SMALL_W = 11;
  const SMALL_H = 15;
  const BIG_W = 12;
  const BIG_H = 27;

  // Player physics. Velocities are px / second; gravity px / second².
  const MOVE = {
    walk: 115,
    run: 188,
    walkAccel: 760,
    runAccel: 920,
    airAccel: 650,
    friction: 1500,
    airFriction: 120,
    turn: 2300,
  };
  const JUMP_V = -395;
  const GRAV_JUMP = 950;
  const GRAV_JUMP_RELEASED = 2150;
  const GRAV_FALL = 2350;
  const MAX_FALL = 650;
  const COYOTE_TIME = 0.085;
  const JUMP_BUFFER = 0.11;

  const GRAV_ENTITY = 1800;
  const MAX_FALL_ENTITY = 520;
  const GOOMBA_SPEED = 55;
  const SPINY_SPEED = 46;
  const KOOPA_SPEED = 48;
  const SHELL_SPEED = 254;
  const ITEM_SPEED = 78;
  const STAR_SPEED = 108;
  const STAR_BOUNCE = -255;
  const STAR_DURATION = 10;
  const TIME_TICK = 0.4;
  const INTRO_TIME = 1.05;
  const DEATH_TIME = 2.05;

  // Tile ids
  const T = Object.freeze({
    EMPTY: 0,
    GROUND: 1,
    BRICK: 2,
    QUESTION: 3,
    USED: 4,
    HARD: 5,
    PIPE_TL: 6,
    PIPE_TR: 7,
    PIPE_BL: 8,
    PIPE_BR: 9,
    HIDDEN: 10,
    BRIDGE: 11,
  });

  const SOLID_TILES = new Set([
    T.GROUND,
    T.BRICK,
    T.QUESTION,
    T.USED,
    T.HARD,
    T.PIPE_TL,
    T.PIPE_TR,
    T.PIPE_BL,
    T.PIPE_BR,
    T.BRIDGE,
  ]);
  const PIPE_TILES = new Set([T.PIPE_TL, T.PIPE_TR, T.PIPE_BL, T.PIPE_BR]);

  // -------------------------------------------------------------------------
  // Palette
  // -------------------------------------------------------------------------

  const C = {
    skyTop: '#3f86f0',
    skyMid: '#5ea8fb',
    skyBottom: '#a3dbff',
    cloud: '#fffdf3',
    cloudShade: '#c8e2ff',
    hillShadow: '#2f7f47',
    hill: '#4aa35a',
    hillLight: '#63b86c',
    hillSpot: '#2f7f47',
    bushDark: '#2f8a3e',
    bush: '#4bb858',
    bushLight: '#73d56d',
    groundBase: '#c6682f',
    groundLight: '#f0a25d',
    groundMid: '#db803f',
    groundShade: '#a74f24',
    groundDark: '#6d3415',
    brickBase: '#c8552d',
    brickLight: '#ee8857',
    brickMid: '#db6d3d',
    brickDark: '#6b301a',
    qBase: '#ee9e1c',
    qLight: '#ffdc7c',
    qMid: '#f7b535',
    qDark: '#8d4a12',
    qInk: '#fff5d6',
    usedBase: '#9a5a2e',
    usedLight: '#bf7c46',
    usedDark: '#5b2e15',
    hardBase: '#d78a3e',
    hardLight: '#ffd086',
    hardDark: '#7f4118',
    pipeDark: '#155a29',
    pipeBase: '#2fa23f',
    pipeMid: '#3ec44f',
    pipeLight: '#7bea61',
    pipeHighlight: '#c8ffb3',
    flagPoleDark: '#1d5a2e',
    flagPole: '#3c9c49',
    flagPoleLight: '#9be37d',
    flagBorder: '#2b6a2f',
    flagCloth: '#fff6df',
    flagAccent: '#e4362a',
    flagShadow: '#d8c8a6',
    castleBase: '#b2542f',
    castleLight: '#df8c5a',
    castleDark: '#6d2f18',
    castleMortar: '#7b3a1c',
    door: '#24130e',
    doorEdge: '#d78a52',
    window: '#26140e',
    windowGlow: '#ffd36a',
    text: '#fff8e7',
    textShadow: 'rgba(20, 10, 22, 0.76)',
    hudFade: 'rgba(8, 16, 38, 0.52)',
    yellow: '#ffd45a',
  };

  const BASE_COLORS = { ...C };

  // Only tile colours change per theme; text, HUD and character colours stay
  // consistent so the game keeps one visual identity.
  const THEME_COLORS = {
    overworld: {},
    sky: {
      hardDark: '#31578f',
      hardBase: '#7fb5ec',
      hardLight: '#dcefff',
    },
    underground: {
      groundBase: '#225a7a',
      groundMid: '#2d6d92',
      groundLight: '#69bfdf',
      groundShade: '#173f57',
      groundDark: '#0a2233',
      brickBase: '#225c83',
      brickMid: '#2c7198',
      brickLight: '#6cc0df',
      brickDark: '#0f344b',
      hardDark: '#0e2f42',
      hardBase: '#3b708c',
      hardLight: '#82c7e3',
      usedDark: '#0a293d',
      usedBase: '#28536f',
      usedLight: '#5590ad',
    },
    castle: {
      groundBase: '#55434f',
      groundMid: '#665361',
      groundLight: '#93808e',
      groundShade: '#382933',
      groundDark: '#20151d',
      brickBase: '#743a3d',
      brickMid: '#864548',
      brickLight: '#bf7665',
      brickDark: '#3a1d21',
      hardDark: '#312a36',
      hardBase: '#5d5164',
      hardLight: '#968ba2',
      usedDark: '#291f2c',
      usedBase: '#4d3e55',
      usedLight: '#78688a',
      qBase: '#d78a20',
      qMid: '#e9a332',
      qLight: '#ffd27a',
      qDark: '#6b3510',
    },
    desert: {
      cloud: '#fff8e8',
      cloudShade: '#f4d3a0',
      groundBase: '#d6a34c',
      groundMid: '#e6b964',
      groundLight: '#ffe4a8',
      groundShade: '#b07c32',
      groundDark: '#6d4a1c',
      brickBase: '#d6753f',
      brickMid: '#e7945a',
      brickLight: '#ffc58b',
      brickDark: '#7d3d1c',
      hardDark: '#7a5a2a',
      hardBase: '#dcb574',
      hardLight: '#ffedbd',
      usedDark: '#5f3c18',
      usedBase: '#9a6a2d',
      usedLight: '#c9974a',
      pipeDark: '#155a4b',
      pipeBase: '#2b8f7a',
      pipeMid: '#3bb39a',
      pipeLight: '#86e5c9',
      pipeHighlight: '#d8fff3',
    },
    ruins: {
      groundBase: '#8a6a42',
      groundMid: '#a07c4f',
      groundLight: '#d9b67a',
      groundShade: '#6b4f2f',
      groundDark: '#3b2a17',
      brickBase: '#9a6a3e',
      brickMid: '#b68552',
      brickLight: '#e5b877',
      brickDark: '#54341c',
      hardDark: '#5e4a30',
      hardBase: '#b08f64',
      hardLight: '#e8cc98',
      usedDark: '#4a3520',
      usedBase: '#7b5b36',
      usedLight: '#a98554',
      pipeDark: '#3c2a14',
      pipeBase: '#8f6628',
      pipeMid: '#b88a3e',
      pipeLight: '#ebc36f',
      pipeHighlight: '#fff2c6',
      qBase: '#e8a222',
      qLight: '#ffe08a',
      qMid: '#f3b83a',
      qDark: '#7e4512',
    },
    dusk: {
      cloud: '#ffe4c4',
      cloudShade: '#e3a18a',
      brickBase: '#b85f5e',
      brickMid: '#cf7869',
      brickLight: '#ffbaa0',
      brickDark: '#65303a',
      hardDark: '#754860',
      hardBase: '#e7a884',
      hardLight: '#ffe8c8',
      usedDark: '#452a3e',
      usedBase: '#6e4863',
      usedLight: '#a0758f',
      qDark: '#7d4718',
      qMid: '#f3bf4c',
      qLight: '#ffe39a',
      qBase: '#e7a32a',
      qInk: '#fff8e7',
      flagPoleDark: '#3e2446',
      flagPole: '#7d4d7c',
      flagPoleLight: '#d7a7d0',
      flagBorder: '#3e2446',
      flagCloth: '#fff1e2',
      flagAccent: '#e4594f',
      flagShadow: '#d7b6b0',
      castleBase: '#6a4066',
      castleLight: '#a876a0',
      castleDark: '#3e243c',
      castleMortar: '#4b2d48',
      door: '#1a1020',
      doorEdge: '#d7a7d0',
      window: '#1a1020',
      windowGlow: '#ffd27a',
    },
    fortress: {
      groundBase: '#3d3a55',
      groundMid: '#4a4666',
      groundLight: '#7d799b',
      groundShade: '#29263a',
      groundDark: '#141222',
      brickBase: '#5a445e',
      brickMid: '#6d536f',
      brickLight: '#a084a3',
      brickDark: '#2b1e31',
      hardDark: '#231c2c',
      hardBase: '#4c405a',
      hardLight: '#8b7d9e',
      usedDark: '#211b2a',
      usedBase: '#403651',
      usedLight: '#6d5e82',
      qBase: '#d79520',
      qMid: '#e9ab32',
      qLight: '#ffd780',
      qDark: '#673710',
    },
  };

  function applyTheme(themeName) {
    Object.assign(C, BASE_COLORS, THEME_COLORS[themeName] || {});
  }

  const OUTLINE_RGB = { r: 42, g: 20, b: 32 };
  const OUTLINE_PAD = 2;

  // -------------------------------------------------------------------------
  // Tiny 5x7 pixel font (for HUD and in-world score popups)
  // -------------------------------------------------------------------------

  const FONT_RAW = {
    ' ': '00000 00000 00000 00000 00000 00000 00000',
    A: '01110 10001 10001 11111 10001 10001 10001',
    B: '11110 10001 10001 11110 10001 10001 11110',
    C: '01110 10001 10000 10000 10000 10001 01110',
    D: '11110 10001 10001 10001 10001 10001 11110',
    E: '11111 10000 10000 11110 10000 10000 11111',
    F: '11111 10000 10000 11110 10000 10000 10000',
    G: '01110 10001 10000 10111 10001 10001 01111',
    H: '10001 10001 10001 11111 10001 10001 10001',
    I: '01110 00100 00100 00100 00100 00100 01110',
    J: '00111 00010 00010 00010 00010 10010 01100',
    K: '10001 10010 10100 11000 10100 10010 10001',
    L: '10000 10000 10000 10000 10000 10000 11111',
    M: '10001 11011 10101 10101 10001 10001 10001',
    N: '10001 11001 10101 10011 10001 10001 10001',
    O: '01110 10001 10001 10001 10001 10001 01110',
    P: '11110 10001 10001 11110 10000 10000 10000',
    Q: '01110 10001 10001 10001 10101 10010 01101',
    R: '11110 10001 10001 11110 10100 10010 10001',
    S: '01111 10000 10000 01110 00001 00001 11110',
    T: '11111 00100 00100 00100 00100 00100 00100',
    U: '10001 10001 10001 10001 10001 10001 01110',
    V: '10001 10001 10001 10001 10001 01010 00100',
    W: '10001 10001 10001 10101 10101 11011 10001',
    X: '10001 10001 01010 00100 01010 10001 10001',
    Y: '10001 10001 01010 00100 00100 00100 00100',
    Z: '11111 00001 00010 00100 01000 10000 11111',
    0: '01110 10001 10011 10101 11001 10001 01110',
    1: '00100 01100 00100 00100 00100 00100 01110',
    2: '01110 10001 00001 00010 00100 01000 11111',
    3: '11111 00010 00100 00010 00001 10001 01110',
    4: '00010 00110 01010 10010 11111 00010 00010',
    5: '11111 10000 11110 00001 00001 10001 01110',
    6: '00110 01000 10000 11110 10001 10001 01110',
    7: '11111 00001 00010 00100 01000 01000 01000',
    8: '01110 10001 10001 01110 10001 10001 01110',
    9: '01110 10001 10001 01111 00001 00010 01100',
    '?': '01110 10001 00001 00010 00100 00000 00100',
    '!': '00100 00100 00100 00100 00100 00000 00100',
    '-': '00000 00000 00000 11111 00000 00000 00000',
    '.': '00000 00000 00000 00000 00000 01100 01100',
    ':': '00000 01100 01100 00000 01100 01100 00000',
    '/': '00001 00010 00010 00100 01000 01000 10000',
    '+': '00000 00100 00100 11111 00100 00100 00000',
    '×': '00000 10001 01010 00100 01010 10001 00000',
  };

  const FONT = {};
  for (const ch of Object.keys(FONT_RAW)) {
    FONT[ch] = FONT_RAW[ch].replace(/\s+/g, '');
  }

  // -------------------------------------------------------------------------
  // Sprite maps
  // Each row is 16 characters. "." is transparent. A dark outline is added
  // automatically when the map is rendered to its sprite canvas.
  // -------------------------------------------------------------------------

  const P_GOOMBA = {
    H: '#4b2712',
    B: '#b8622a',
    W: '#fff8e8',
    K: '#1b0e0a',
    S: '#e5a65f',
  };

  const GOOMBA_MAP = [
    '................',
    '.....HHHHHH.....',
    '...HHBBBBBBHH...',
    '..HBBBBBBBBBBH..',
    '..HBBWWBBWWBBH..',
    '.HBBWKWBBWKWBBH.',
    '.HBBWKWBBWKWBBH.',
    '.HBBBBBBBBBBBBH.',
    '.HBBBBBBBBBBBBH.',
    '..HBBBBBBBBBBH..',
    '...HHBBBBBBHH...',
    '....SSSSSSSS....',
    '...SSSSSSSSSS...',
    '..SSSSSSSSSSSS..',
    '.HHHH......HHHH.',
    '.HHHHH....HHHHH.',
  ];

  const GOOMBA_SQUASH_MAP = [
    '................',
    '..HHHHHHHHHHHH..',
    '.HBBBBBBBBBBBBH.',
    '.HBWWKBBBBKWWBH.',
    'HHHHHHHHHHHHHHHH',
    'SSSSSSSSSSSSSSSS',
    '.HHHH......HHHH.',
    '................',
  ];

  const P_SPINY = {
    W: '#fff4d6',
    R: '#d94b3a',
    O: '#f0a12a',
    K: '#1b0e0a',
  };

  const SPINY_MAP = [
    '................',
    '...W........W...',
    '..WWW..WW..WWW..',
    '...WRRRRRRRRW...',
    '..WWRRRRRRRRWW..',
    '.WWRRRRRRRRRRWW.',
    '.WRRRRRRRRRRRRW.',
    'WWRRWWKKWWKKRRWW',
    'WRRRWWKKWWKKRRRW',
    '.WRRRRRRRRRRRRW.',
    '.WWRRRRRRRRRRWW.',
    '..WWRRRRRRRRWW..',
    '...WWRRRRRRWW...',
    '....WWWWWWWW....',
    '...OO......OO...',
    '..OOOO....OOOO..',
  ];

  const P_KOOPA = {
    Y: '#f2c14e',
    G: '#2f9e3b',
    L: '#7ed957',
    D: '#1b5b2b',
    W: '#fff8e8',
    K: '#1b0e0a',
    H: '#6b3a14',
  };

  const KOOPA_TOP = [
    '................',
    '......YYYY......',
    '.....YYYYYY.....',
    '....YYYYYYYY....',
    '....YYYYYYYYY...',
    '....YYYYWWKYY...',
    '....YYYYYYYYY...',
    '.....YYYYYYYY...',
    '......YYYYYY....',
    '...GGGGGGGGGG...',
    '..GGLLLLLLLLGG..',
    '.GGLLGGGGGGLLGG.',
    '.GGLGGDDDDGGLGG.',
    'GGLGGDDDDDDGGLGG',
    'GGLGGDDDDDDGGLGG',
    'GGLLGGDDDDGGLLGG',
    '.GGLLGGGGGGLLGG.',
    '..GGLLLLLLLLGG..',
    '...GGGGGGGGGG...',
  ];

  const KOOPA_LEGS_A = [
    '....YYYYYYYY....',
    '...YYYYYYYYYY...',
    '..YYYY....YYYY..',
    '.YYYYY....YYYYY.',
    'HHHHH......HHHHH',
  ];

  const KOOPA_LEGS_B = [
    '....YYYYYYYY....',
    '...YYYYYYYYYY...',
    '...YYYY..YYYY...',
    '..YYYY....YYYY..',
    '.HHHH......HHHH.',
  ];

  const KOOPA_FRAME_A = KOOPA_TOP.concat(KOOPA_LEGS_A);
  const KOOPA_FRAME_B = KOOPA_TOP.concat(KOOPA_LEGS_B);
  const KOOPA_SHELL_MAP = KOOPA_TOP.slice(9, 19);

  const P_PLANT = {
    R: '#e4362a',
    W: '#fff7e6',
    G: '#2f9e3b',
    L: '#7ed957',
  };

  const PLANT_MAP = [
    '................',
    '.....RRRRRR.....',
    '...RRRRRRRRRR...',
    '..RRWWRRRRWWRR..',
    '..RRWWWRRWWWRR..',
    '..RRRRRRRRRRRR..',
    '..RRWWWWWWWWRR..',
    '..RRRRRRRRRRRR..',
    '...RRRRRRRRRR...',
    '....RRRRRRRR....',
    '.....GGGGGG.....',
    '....GGGGGGGG....',
    '...GGGGGGGGGG...',
    '..GGGGGGGGGGGG..',
    '..GGLLLLGGGGGG..',
    '..GGLLGGGGGGGG..',
    '..GGGGGGGGGGGG..',
    '..GGGGGGGGGGGG..',
    '..GGGGGGGGGGGG..',
    '..GGGGGGGGGGGG..',
    '..GGGGGGGGGGGG..',
    '..GGGGGGGGGGGG..',
    '...GGGGGGGGGG...',
    '................',
  ];

  const P_MUSHROOM = {
    R: '#e4362a',
    W: '#fff7e6',
    S: '#f4d8a8',
    K: '#4b2a14',
  };

  const P_ONEUP = {
    R: '#2fae4a',
    W: '#fff7e6',
    S: '#f4d8a8',
    K: '#4b2a14',
  };

  const MUSHROOM_MAP = [
    '................',
    '....RRRRRRRR....',
    '..RRRWWWWRRRR...',
    '.RRRWWWWWWRRRR..',
    '.RRWWWWRRWWWWRR.',
    'RRRWWRRRRRRWWRRR',
    'RRRWRRRRRRRRWRRR',
    'RRRRRRRRRRRRRRRR',
    'RRRRRRRRRRRRRRRR',
    '.RRSSSSSSSSSSRR.',
    '....SSSSSSSS....',
    '....SSKSSKSS....',
    '....SSKSSKSS....',
    '....SSSSSSSS....',
    '.....SSSSSS.....',
    '................',
  ];

  const P_FLOWER_A = {
    R: '#e4362a',
    W: '#fff7e6',
    O: '#ffb000',
    G: '#2f9e3b',
  };

  const P_FLOWER_B = {
    R: '#ff8c1a',
    W: '#fff7e6',
    O: '#e4362a',
    G: '#2f9e3b',
  };

  const FLOWER_MAP = [
    '................',
    '....RRRRRRRR....',
    '...RRWWWWWWRR...',
    '..RRWOOOOOOWRR..',
    '..RRWOOWWOOWRR..',
    '..RRWOOOOOOWRR..',
    '...RRWWWWWWRR...',
    '....RRRRRRRR....',
    '.....GGGGGG.....',
    '....GGGGGGGG....',
    '...GGGGGGGGGG...',
    '..GGGGGGGGGGGG..',
    '.....GGGGGG.....',
    '......GGGG......',
    '......GGGG......',
    '................',
  ];

  const P_STAR = {
    Y: '#ffd23e',
    K: '#4b2a14',
  };

  const STAR_MAP = [
    '................',
    '.......YY.......',
    '......YYYY......',
    '......YYYY......',
    '.....YYYYYY.....',
    'YYYYYYYYYYYYYYYY',
    'YYYYYYYYYYYYYYYY',
    '.YYYYKYYYYKYYYY.',
    '..YYYYYYYYYYYY..',
    '...YYYYYYYYYY...',
    '..YYYYYYYYYYYY..',
    '..YYYYY..YYYYY..',
    '.YYYY......YYYY.',
    '.YY..........YY.',
    '................',
    '................',
  ];

  const AXE_MAP = [
    '................',
    '......WWWW......',
    '.....WWSSWW.....',
    '....WWSSSSWW....',
    '....WSSSSSSW....',
    '....WSSSSSSW....',
    '.....SSSSSS.....',
    '......HSSH......',
    '.......HH.......',
    '.......HH.......',
    '.......HH.......',
    '.......HH.......',
    '.......HH.......',
    '.......HH.......',
    '.......HH.......',
    '................',
  ];

  const HEART_MAP = [
    '.XX.XX.',
    'XXXXXXX',
    'XXXXXXX',
    '.XXXXX.',
    '..XXX..',
    '...X...',
  ];

  const PLAYER_PALETTES = {
    normal: {
      shirt: '#e4362a',
      overalls: '#2f56d8',
      skin: '#ffc48f',
      hair: '#5a2b12',
      eye: '#28140c',
      boots: '#6b3a14',
      emblem: '#fff7e6',
      buttons: '#ffd23e',
    },
    fire: {
      shirt: '#fff7e6',
      overalls: '#e4362a',
      skin: '#ffc48f',
      hair: '#5a2b12',
      eye: '#28140c',
      boots: '#6b3a14',
      emblem: '#e4362a',
      buttons: '#ffd23e',
    },
    starA: {
      shirt: '#ffd23e',
      overalls: '#2f9e3b',
      skin: '#ffc48f',
      hair: '#5a2b12',
      eye: '#28140c',
      boots: '#6b3a14',
      emblem: '#fff7e6',
      buttons: '#fff7e6',
    },
    starB: {
      shirt: '#fff7e6',
      overalls: '#ff9f1c',
      skin: '#ffc48f',
      hair: '#5a2b12',
      eye: '#28140c',
      boots: '#6b3a14',
      emblem: '#e4362a',
      buttons: '#ffd23e',
    },
  };

  // -------------------------------------------------------------------------
  // Level design data
  // -------------------------------------------------------------------------

  const PIPE_DEFS = [
    { col: 28, height: 2, plant: false },
    { col: 38, height: 3, plant: false },
    { col: 48, height: 4, plant: true },
    { col: 58, height: 4, plant: true },
    { col: 92, height: 2, plant: false },
    { col: 111, height: 3, plant: true },
    { col: 142, height: 2, plant: false },
    { col: 176, height: 2, plant: true },
  ];

  // [type, col, row, content]. type: 'brick' | 'question' | 'hidden'
  const BLOCK_DEFS = [
    ['question', 16, 9, 'coin'],
    ['brick', 20, 9, null],
    ['question', 21, 9, 'power'],
    ['brick', 22, 9, null],
    ['question', 23, 9, 'coin'],
    ['brick', 24, 9, null],
    ['question', 22, 5, 'coin'],

    ['question', 77, 9, 'power'],
    ['brick', 80, 9, null],
    ['brick', 81, 9, null],
    ['question', 82, 9, 'coin'],
    ['brick', 83, 9, null],
    ['brick', 84, 9, null],
    ['brick', 80, 5, null],
    ['brick', 81, 5, null],
    ['brick', 82, 5, null],
    ['brick', 83, 5, null],

    ['brick', 100, 9, null],
    ['brick', 101, 9, 'star'],
    ['question', 102, 9, 'coin'],
    ['brick', 103, 9, null],
    ['brick', 104, 9, null],
    ['question', 105, 9, 'coin'],
    ['brick', 106, 9, null],
    ['question', 103, 5, 'coin'],

    ['question', 118, 9, 'power'],
    ['brick', 121, 9, 'multi'],
    ['brick', 122, 9, null],
    ['brick', 123, 9, null],

    ['question', 145, 9, 'coin'],

    ['question', 160, 9, 'coin'],
    ['brick', 161, 9, null],
    ['question', 162, 9, 'coin'],
    ['question', 163, 9, 'power'],
    ['brick', 164, 9, null],
    ['brick', 165, 9, null],
    ['question', 163, 5, 'coin'],
  ];

  const HIDDEN_BLOCK_DEFS = [
    ['hidden', 122, 4, '1up'],
  ];

  const STAIR_DEFS = [
    { col: 131, heights: [1, 2, 3, 4, 3, 2, 1] },
    { col: 180, heights: [1, 2, 3, 4, 5, 6] },
  ];

  const ENEMY_DEFS = [
    { type: 'goomba', col: 24.5 },
    { type: 'goomba', col: 34.5 },
    { type: 'goomba', col: 43.5 },
    { type: 'goomba', col: 54 },
    { type: 'goomba', col: 64.5 },
    { type: 'goomba', col: 75.5 },
    { type: 'goomba', col: 95 },
    { type: 'goomba', col: 97.5 },
    { type: 'koopa', col: 104 },
    { type: 'goomba', col: 116 },
    { type: 'goomba', col: 126 },
    { type: 'goomba', col: 127.5 },
    { type: 'koopa', col: 140.5 },
    { type: 'goomba', col: 147 },
    { type: 'goomba', col: 150 },
    { type: 'goomba', col: 158 },
    { type: 'koopa', col: 169.5 },
    { type: 'goomba', col: 172.5 },
    { type: 'goomba', col: 174 },
  ];

  const BUSHES = [
    { col: 5, s: 1.0 },
    { col: 13, s: 0.82 },
    { col: 33, s: 0.9 },
    { col: 45, s: 1.05 },
    { col: 54, s: 0.82 },
    { col: 66, s: 0.95 },
    { col: 74, s: 1.0 },
    { col: 83, s: 0.84 },
    { col: 97, s: 1.06 },
    { col: 107, s: 0.86 },
    { col: 119, s: 1.0 },
    { col: 128, s: 0.88 },
    { col: 137, s: 0.82 },
    { col: 148, s: 0.92 },
    { col: 161, s: 1.04 },
    { col: 171, s: 0.86 },
    { col: 188, s: 0.96 },
    { col: 208, s: 1.02 },
  ];

  const CLOUDS = [
    { x: 34, y: 58, s: 1.08 },
    { x: 178, y: 94, s: 0.8 },
    { x: 300, y: 48, s: 1.2 },
    { x: 462, y: 82, s: 0.88 },
    { x: 604, y: 54, s: 1.12 },
    { x: 766, y: 98, s: 0.82 },
    { x: 902, y: 52, s: 1.1 },
    { x: 1058, y: 86, s: 0.94 },
    { x: 1214, y: 58, s: 1.16 },
    { x: 1372, y: 98, s: 0.84 },
    { x: 1520, y: 54, s: 1.02 },
  ];

  const HILLS = [
    { x: 92, rx: 104, ry: 62 },
    { x: 306, rx: 70, ry: 42 },
    { x: 520, rx: 124, ry: 76 },
    { x: 762, rx: 82, ry: 48 },
    { x: 984, rx: 130, ry: 78 },
    { x: 1238, rx: 92, ry: 52 },
    { x: 1478, rx: 140, ry: 84 },
    { x: 1738, rx: 88, ry: 50 },
    { x: 1960, rx: 138, ry: 78 },
    { x: 2210, rx: 94, ry: 54 },
  ];

  // Compact helpers for level data.
  const QB = (col, row, content = 'coin') => ['question', col, row, content];
  const BB = (col, row, content = null) => ['brick', col, row, content];
  const HB = (col, row, content = '1up') => ['hidden', col, row, content];

  // -------------------------------------------------------------------------
  // World 1 level definitions
  //
  // A level is pure data: floor segments, platforms, pipes, blocks, enemies and
  // a goal. buildLevel() turns it into the tile map / entity lists.
  // -------------------------------------------------------------------------

  const LEVELS = [
    {
      label: '1-1',
      world: 1,
      theme: 'overworld',
      music: 'overworld',
      time: 400,
      cols: 214,
      startCol: 2,
      goalType: 'flag',
      flagCol: 190,
      castleCol: 195,
      floors: [
        { from: 0, to: 68, type: 'ground' },
        { from: 71, to: 85, type: 'ground' },
        { from: 89, to: 153, type: 'ground' },
        { from: 156, to: 213, type: 'ground' },
      ],
      platforms: [],
      pipes: PIPE_DEFS,
      blocks: BLOCK_DEFS,
      hiddenBlocks: HIDDEN_BLOCK_DEFS,
      stairs: STAIR_DEFS,
      enemies: ENEMY_DEFS,
      firebars: [],
    },
    {
      label: '1-2',
      world: 1,
      theme: 'underground',
      music: 'underground',
      time: 400,
      cols: 204,
      startCol: 2,
      goalType: 'pipe',
      exitPipe: { col: 194, height: 3 },
      floors: [
        { from: 0, to: 34, type: 'ground' },
        { from: 37, to: 72, type: 'ground' },
        { from: 76, to: 109, type: 'ground' },
        { from: 112, to: 147, type: 'ground' },
        { from: 150, to: 203, type: 'ground' },
      ],
      platforms: [],
      pipes: [
        { col: 22, height: 2, plant: false },
        { col: 46, height: 3, plant: false },
        { col: 60, height: 4, plant: true },
        { col: 86, height: 2, plant: false },
        { col: 100, height: 3, plant: true },
        { col: 126, height: 2, plant: true },
        { col: 140, height: 3, plant: false },
        { col: 160, height: 2, plant: true },
        { col: 174, height: 3, plant: false },
        { col: 194, height: 3, plant: false, exit: true },
      ],
      blocks: [
        QB(7, 9), QB(11, 9, 'power'), BB(14, 9), QB(15, 9), BB(16, 9),
        BB(26, 9), QB(27, 9), BB(28, 9),
        BB(50, 9), BB(51, 9), QB(52, 9, 'power'), BB(53, 9), BB(54, 9),
        BB(50, 5), BB(51, 5), QB(52, 5), BB(53, 5), BB(54, 5),
        BB(65, 9), BB(66, 9, 'star'), QB(67, 9),
        BB(79, 9), BB(80, 9), BB(81, 9, 'multi'), BB(82, 9), BB(83, 9), BB(84, 9),
        QB(91, 9), QB(95, 9, 'power'),
        BB(104, 9), QB(105, 9), BB(106, 9),
        BB(116, 9), BB(117, 9), QB(118, 9, 'power'), BB(119, 9), BB(120, 9),
        BB(121, 9, 'star'), BB(122, 9),
        BB(134, 9), BB(135, 9), QB(136, 9), BB(137, 9), BB(138, 9),
        BB(152, 9), QB(153, 9), BB(154, 9), BB(155, 9), QB(156, 9, 'power'), BB(157, 9),
        BB(168, 9), QB(169, 9), BB(170, 9),
        BB(184, 9), QB(185, 9), BB(186, 9),
      ],
      hiddenBlocks: [HB(82, 4, '1up')],
      stairs: [],
      enemies: [
        { type: 'goomba', col: 19.5 },
        { type: 'goomba', col: 31 },
        { type: 'goomba', col: 39.5 },
        { type: 'koopa', col: 44 },
        { type: 'goomba', col: 56.5 },
        { type: 'goomba', col: 64 },
        { type: 'goomba', col: 69 },
        { type: 'goomba', col: 79 },
        { type: 'koopa', col: 90 },
        { type: 'goomba', col: 93 },
        { type: 'goomba', col: 104 },
        { type: 'goomba', col: 115 },
        { type: 'koopa', col: 123.5 },
        { type: 'goomba', col: 131 },
        { type: 'goomba', col: 136 },
        { type: 'goomba', col: 154.5 },
        { type: 'koopa', col: 165 },
        { type: 'goomba', col: 170 },
        { type: 'goomba', col: 179 },
        { type: 'goomba', col: 186 },
      ],
      firebars: [],
    },
    {
      label: '1-3',
      world: 1,
      theme: 'sky',
      music: 'sky',
      time: 400,
      cols: 188,
      startCol: 2,
      goalType: 'flag',
      flagCol: 170,
      castleCol: 175,
      floors: [
        { from: 0, to: 12, type: 'hard' },
        { from: 152, to: 187, type: 'hard' },
      ],
      platforms: [
        { from: 15, to: 18, row: 10, type: 'hard' },
        { from: 21, to: 24, row: 8, type: 'hard' },
        { from: 27, to: 31, row: 7, type: 'hard' },
        { from: 34, to: 39, row: 9, type: 'hard' },
        { from: 42, to: 46, row: 10, type: 'hard' },
        { from: 49, to: 53, row: 8, type: 'hard' },
        { from: 56, to: 61, row: 7, type: 'hard' },
        { from: 64, to: 70, row: 9, type: 'hard' },
        { from: 73, to: 78, row: 10, type: 'hard' },
        { from: 81, to: 86, row: 8, type: 'hard' },
        { from: 89, to: 93, row: 7, type: 'hard' },
        { from: 96, to: 102, row: 9, type: 'hard' },
        { from: 105, to: 110, row: 10, type: 'hard' },
        { from: 113, to: 118, row: 8, type: 'hard' },
        { from: 121, to: 126, row: 7, type: 'hard' },
        { from: 129, to: 134, row: 9, type: 'hard' },
        { from: 137, to: 142, row: 10, type: 'hard' },
        { from: 145, to: 149, row: 8, type: 'hard' },
      ],
      pipes: [],
      blocks: [
        BB(4, 9), QB(5, 9, 'power'), BB(6, 9), QB(8, 9), BB(9, 9),
        BB(154, 9), QB(155, 9, 'power'), BB(156, 9),
      ],
      hiddenBlocks: [HB(159, 7, '1up')],
      stairs: [{ col: 162, heights: [1, 2, 3, 4, 3, 2, 1] }],
      enemies: [
        { type: 'goomba', col: 36.5, row: 9 },
        { type: 'koopa', col: 67, row: 9 },
        { type: 'goomba', col: 99, row: 9 },
        { type: 'goomba', col: 131, row: 9 },
      ],
      firebars: [],
    },
    {
      label: '1-4',
      world: 1,
      theme: 'castle',
      music: 'castle',
      time: 400,
      cols: 180,
      startCol: 2,
      goalType: 'boss',
      floors: [
        { from: 0, to: 32, type: 'ground' },
        { from: 35, to: 66, type: 'ground' },
        { from: 69, to: 104, type: 'ground' },
        { from: 107, to: 134, type: 'ground' },
        { from: 137, to: 140, type: 'ground' },
        { from: 158, to: 179, type: 'ground' },
      ],
      platforms: [
        { from: 141, to: 157, row: 13, type: 'bridge' },
      ],
      pipes: [],
      blocks: [
        QB(6, 9), QB(9, 9, 'power'), BB(14, 9), QB(15, 9), BB(16, 9),
        QB(24, 9),
        BB(39, 9), QB(40, 9), BB(41, 9), QB(42, 9),
        QB(50, 9), BB(51, 9, 'star'), QB(52, 9),
        QB(60, 9), BB(61, 9),
        QB(74, 9), QB(78, 9, 'power'), BB(82, 9), QB(83, 9), BB(84, 9),
        QB(96, 9), BB(97, 9), QB(98, 9),
        QB(111, 9, 'power'), BB(116, 9), QB(117, 9), BB(118, 9), QB(128, 9),
      ],
      hiddenBlocks: [],
      stairs: [],
      enemies: [
        { type: 'goomba', col: 26 },
        { type: 'koopa', col: 43.5 },
        { type: 'goomba', col: 59.5 },
        { type: 'goomba', col: 71.5 },
        { type: 'koopa', col: 80 },
        { type: 'goomba', col: 94 },
        { type: 'goomba', col: 98 },
        { type: 'goomba', col: 109.5 },
        { type: 'koopa', col: 120 },
        { type: 'goomba', col: 126 },
      ],
      firebars: [
        { col: 20, row: 8, length: 4, speed: 1.15, phase: 0 },
        { col: 55, row: 7, length: 4, speed: -1.1, phase: 1.1 },
        { col: 88, row: 8, length: 4, speed: 1.2, phase: 2.2 },
        { col: 122, row: 7, length: 4, speed: -1.15, phase: 0.7 },
        { col: 132, row: 8, length: 4, speed: 1.25, phase: 1.7 },
      ],
      boss: {
        x: 150 * TILE,
        patrolMin: 146 * TILE,
        patrolMax: 153 * TILE,
        hp: 5,
        speed: 24,
      },
      axe: { col: 161 },
    },
    {
      label: '2-1',
      world: 2,
      theme: 'desert',
      music: 'desert',
      time: 400,
      cols: 220,
      startCol: 2,
      goalType: 'flag',
      flagCol: 198,
      castleCol: 203,
      floors: [
        { from: 0, to: 36, type: 'ground' },
        { from: 39, to: 70, type: 'ground' },
        { from: 74, to: 111, type: 'ground' },
        { from: 115, to: 149, type: 'ground' },
        { from: 152, to: 182, type: 'ground' },
        { from: 185, to: 219, type: 'ground' },
      ],
      platforms: [],
      pipes: [
        { col: 24, height: 2, plant: false },
        { col: 54, height: 3, plant: true },
        { col: 66, height: 2, plant: false },
        { col: 86, height: 2, plant: false },
        { col: 98, height: 3, plant: true },
        { col: 124, height: 2, plant: true },
        { col: 138, height: 3, plant: false },
        { col: 162, height: 2, plant: true },
        { col: 174, height: 3, plant: false },
      ],
      blocks: [
        QB(7, 9), BB(10, 9), QB(11, 9, 'power'), BB(12, 9),
        BB(18, 9), QB(19, 9), BB(20, 9),
        QB(30, 9), QB(32, 9),
        BB(41, 9), QB(42, 9), BB(43, 9),
        QB(48, 9), QB(50, 9, 'power'),
        BB(59, 9), BB(60, 9, 'star'), QB(61, 9), BB(62, 9),
        QB(77, 9), QB(79, 9, 'power'),
        BB(82, 9), QB(83, 9), BB(84, 9),
        BB(90, 9), BB(91, 9), QB(92, 9, 'power'), BB(93, 9), BB(94, 9),
        BB(102, 9), QB(103, 9), BB(104, 9, 'star'), QB(105, 9), BB(106, 9),
        BB(118, 9), QB(119, 9), BB(120, 9), QB(121, 9, 'power'),
        BB(130, 9), QB(131, 9), BB(132, 9),
        BB(142, 9), BB(143, 9, 'multi'), BB(144, 9), QB(145, 9),
        BB(155, 9), BB(156, 9), QB(157, 9, 'power'), BB(158, 9),
        QB(168, 9), BB(169, 9),
        BB(178, 9), QB(179, 9), BB(180, 9),
        BB(186, 9), QB(187, 9, 'power'), BB(188, 9),
      ],
      hiddenBlocks: [HB(103, 4, '1up')],
      stairs: [{ col: 190, heights: [1, 2, 3, 4, 3, 2, 1] }],
      enemies: [
        { type: 'goomba', col: 16 },
        { type: 'spiny', col: 29 },
        { type: 'goomba', col: 33 },
        { type: 'goomba', col: 40.5 },
        { type: 'spiny', col: 50 },
        { type: 'goomba', col: 57 },
        { type: 'koopa', col: 64 },
        { type: 'goomba', col: 69 },
        { type: 'goomba', col: 76 },
        { type: 'spiny', col: 84 },
        { type: 'goomba', col: 91 },
        { type: 'koopa', col: 96 },
        { type: 'spiny', col: 108 },
        { type: 'goomba', col: 116.5 },
        { type: 'koopa', col: 127 },
        { type: 'spiny', col: 133 },
        { type: 'goomba', col: 143 },
        { type: 'koopa', col: 148 },
        { type: 'goomba', col: 154 },
        { type: 'spiny', col: 166 },
        { type: 'goomba', col: 171 },
        { type: 'koopa', col: 177 },
        { type: 'goomba', col: 186.5 },
      ],
      firebars: [],
    },
    {
      label: '2-2',
      world: 2,
      theme: 'ruins',
      music: 'ruins',
      time: 400,
      cols: 210,
      startCol: 2,
      goalType: 'pipe',
      exitPipe: { col: 200, height: 3 },
      floors: [
        { from: 0, to: 34, type: 'ground' },
        { from: 37, to: 72, type: 'ground' },
        { from: 75, to: 112, type: 'ground' },
        { from: 115, to: 150, type: 'ground' },
        { from: 153, to: 160, type: 'ground' },
        { from: 175, to: 209, type: 'ground' },
      ],
      platforms: [],
      movers: [
        { col: 161, row: 12, width: 4, range: 10, speed: 0.85, phase: 0, look: 'stone' },
      ],
      pipes: [
        { col: 20, height: 2, plant: false },
        { col: 44, height: 3, plant: true },
        { col: 58, height: 4, plant: true },
        { col: 86, height: 2, plant: false },
        { col: 96, height: 3, plant: true },
        { col: 122, height: 2, plant: false },
        { col: 136, height: 3, plant: true },
        { col: 186, height: 2, plant: false },
        { col: 194, height: 3, plant: false },
        { col: 200, height: 3, plant: false, exit: true },
      ],
      blocks: [
        QB(6, 9), QB(9, 9, 'power'), BB(14, 9), QB(15, 9), BB(16, 9),
        BB(24, 9), QB(25, 9, 'star'), QB(27, 9),
        BB(39, 9), BB(40, 9), QB(41, 9), BB(42, 9),
        QB(50, 9), QB(52, 9, 'power'), BB(53, 9),
        BB(64, 9), BB(65, 9, 'multi'), QB(66, 9), BB(67, 9),
        QB(78, 9), QB(80, 9),
        BB(88, 9), BB(89, 9), QB(90, 9, 'power'), BB(91, 9),
        BB(102, 9), QB(103, 9), BB(104, 9, 'star'), QB(105, 9), BB(106, 9),
        BB(118, 9), QB(119, 9, 'power'), BB(120, 9),
        BB(128, 9), BB(129, 9), QB(130, 9), BB(131, 9),
        BB(142, 9), BB(143, 9, 'multi'), QB(144, 9), BB(145, 9),
        QB(179, 9, 'power'), BB(180, 9), QB(182, 9), BB(183, 9),
        BB(190, 9), QB(191, 9),
      ],
      hiddenBlocks: [HB(89, 4, '1up')],
      stairs: [],
      enemies: [
        { type: 'goomba', col: 12 },
        { type: 'spiny', col: 30 },
        { type: 'goomba', col: 39 },
        { type: 'spiny', col: 48 },
        { type: 'koopa', col: 55 },
        { type: 'goomba', col: 65 },
        { type: 'goomba', col: 77 },
        { type: 'spiny', col: 82 },
        { type: 'koopa', col: 92 },
        { type: 'goomba', col: 100 },
        { type: 'spiny', col: 109 },
        { type: 'goomba', col: 116.5 },
        { type: 'koopa', col: 126 },
        { type: 'spiny', col: 132 },
        { type: 'goomba', col: 140 },
        { type: 'koopa', col: 147 },
        { type: 'goomba', col: 178 },
        { type: 'spiny', col: 188 },
      ],
      firebars: [],
    },
    {
      label: '2-3',
      world: 2,
      theme: 'dusk',
      music: 'dusk',
      time: 400,
      cols: 200,
      startCol: 2,
      goalType: 'flag',
      flagCol: 183,
      castleCol: 188,
      floors: [
        { from: 0, to: 12, type: 'hard' },
        { from: 158, to: 199, type: 'hard' },
      ],
      platforms: [
        { from: 15, to: 18, row: 10, type: 'hard' },
        { from: 21, to: 24, row: 8, type: 'hard' },
        { from: 35, to: 39, row: 8, type: 'hard' },
        { from: 42, to: 46, row: 7, type: 'hard' },
        { from: 49, to: 52, row: 8, type: 'hard' },
        { from: 65, to: 70, row: 8, type: 'hard' },
        { from: 73, to: 77, row: 7, type: 'hard' },
        { from: 80, to: 84, row: 9, type: 'hard' },
        { from: 96, to: 101, row: 9, type: 'hard' },
        { from: 104, to: 109, row: 10, type: 'hard' },
        { from: 112, to: 116, row: 8, type: 'hard' },
        { from: 127, to: 131, row: 7, type: 'hard' },
        { from: 134, to: 139, row: 9, type: 'hard' },
        { from: 142, to: 147, row: 10, type: 'hard' },
        { from: 150, to: 155, row: 8, type: 'hard' },
      ],
      movers: [
        { col: 26, row: 9, width: 3, range: 5, speed: 0.85, phase: 0, look: 'cloud' },
        { col: 54, row: 8, width: 3, range: 6, speed: 0.8, phase: 0.7, look: 'cloud' },
        { col: 86, row: 9, width: 3, range: 6, speed: 0.9, phase: 0, look: 'cloud' },
        { col: 118, row: 8, width: 3, range: 5, speed: 0.85, phase: 1.4, look: 'cloud' },
      ],
      pipes: [],
      blocks: [
        BB(4, 9), QB(5, 9, 'power'), BB(6, 9), QB(8, 9), BB(9, 9),
        BB(161, 9), QB(162, 9, 'power'), BB(163, 9),
      ],
      hiddenBlocks: [HB(167, 7, '1up')],
      stairs: [{ col: 174, heights: [1, 2, 3, 4, 3, 2, 1] }],
      enemies: [
        { type: 'goomba', col: 44, row: 7 },
        { type: 'koopa', col: 67, row: 8 },
        { type: 'goomba', col: 98, row: 9 },
        { type: 'spiny', col: 114, row: 8 },
        { type: 'goomba', col: 136, row: 9 },
      ],
      firebars: [],
    },
    {
      label: '2-4',
      world: 2,
      theme: 'fortress',
      music: 'fortress',
      time: 400,
      cols: 196,
      startCol: 2,
      goalType: 'boss',
      floors: [
        { from: 0, to: 27, type: 'ground' },
        { from: 30, to: 53, type: 'ground' },
        { from: 56, to: 81, type: 'ground' },
        { from: 84, to: 108, type: 'ground' },
        { from: 111, to: 131, type: 'ground' },
        { from: 134, to: 139, type: 'ground' },
        { from: 158, to: 195, type: 'ground' },
      ],
      platforms: [
        { from: 140, to: 157, row: 13, type: 'bridge' },
      ],
      pipes: [],
      blocks: [
        QB(6, 9), QB(9, 9, 'power'), BB(13, 9), QB(14, 9), BB(15, 9), QB(22, 9),
        BB(33, 9), QB(34, 9), BB(35, 9), QB(41, 9), QB(43, 9, 'power'),
        BB(50, 9, 'star'), QB(51, 9),
        QB(58, 9), BB(67, 9), QB(68, 9, 'power'), BB(69, 9), QB(77, 9),
        BB(88, 9), QB(89, 9), BB(90, 9), QB(97, 9, 'power'),
        BB(99, 9), QB(100, 9), BB(101, 9), QB(106, 9),
        QB(113, 9), QB(115, 9, 'power'), BB(125, 9), QB(126, 9), BB(127, 9),
      ],
      hiddenBlocks: [HB(89, 4, '1up')],
      stairs: [],
      enemies: [
        { type: 'goomba', col: 11 },
        { type: 'spiny', col: 24 },
        { type: 'goomba', col: 31.5 },
        { type: 'koopa', col: 39 },
        { type: 'spiny', col: 45.5 },
        { type: 'goomba', col: 50.5 },
        { type: 'goomba', col: 57.5 },
        { type: 'koopa', col: 66 },
        { type: 'spiny', col: 72 },
        { type: 'goomba', col: 79 },
        { type: 'goomba', col: 86 },
        { type: 'spiny', col: 91 },
        { type: 'koopa', col: 96 },
        { type: 'goomba', col: 102 },
        { type: 'spiny', col: 107 },
        { type: 'goomba', col: 112 },
        { type: 'koopa', col: 118 },
        { type: 'spiny', col: 124 },
        { type: 'goomba', col: 129 },
      ],
      firebars: [
        { col: 18, row: 8, length: 4, speed: 1.2, phase: 0 },
        { col: 36, row: 7, length: 4, speed: -1.2, phase: 0.8 },
        { col: 48, row: 8, length: 4, speed: 1.25, phase: 2.0 },
        { col: 64, row: 7, length: 4, speed: -1.25, phase: 1.4 },
        { col: 75, row: 8, length: 4, speed: 1.2, phase: 0.4 },
        { col: 94, row: 7, length: 4, speed: -1.3, phase: 2.1 },
        { col: 104, row: 8, length: 4, speed: 1.3, phase: 0.9 },
        { col: 122, row: 7, length: 4, speed: -1.25, phase: 0.2 },
        { col: 130, row: 8, length: 4, speed: 1.35, phase: 1.7 },
      ],
      boss: {
        x: 150 * TILE,
        patrolMin: 146 * TILE,
        patrolMax: 154 * TILE,
        hp: 7,
        speed: 29,
        fireSpeed: 152,
        firstShot: 1.0,
        fireMin: 1.35,
        fireSpread: 0.7,
      },
      axe: { col: 161 },
    },
  ];

  const EDITION_LABEL = 'World 1–2';
  const EDITION_TAG = 'WORLD 1–2 · 1-1 ~ 2-4';

  // -------------------------------------------------------------------------
  // Original chiptune loops (all written for this game)
  // -------------------------------------------------------------------------

  const MUSIC_BASS_PATTERN = [0, 0, 1, 0, 0, 1, 0, 1];

  const MUSIC_TRACKS = {
    overworld: {
      bpm: 146,
      lead: [
        [67, 72, 76, 79, 76, 72, 74, 76],
        [77, 76, 74, 72, 74, 76, 74, 0],
        [76, 79, 84, 83, 81, 79, 77, 76],
        [74, 72, 71, 72, 74, 76, 79, 0],
        [81, 79, 76, 72, 74, 76, 77, 79],
        [76, 72, 74, 76, 79, 81, 79, 0],
        [84, 83, 81, 79, 77, 76, 74, 72],
        [74, 76, 74, 71, 72, 0, 67, 0],
        [72, 76, 79, 84, 83, 79, 76, 79],
        [81, 77, 76, 74, 72, 74, 76, 0],
        [77, 81, 84, 81, 79, 77, 76, 74],
        [76, 74, 72, 71, 72, 0, 76, 79],
        [81, 79, 77, 76, 74, 76, 77, 79],
        [76, 72, 74, 76, 81, 79, 76, 0],
        [77, 76, 74, 72, 71, 72, 74, 76],
        [79, 76, 74, 72, 72, 0, 0, 0],
      ].flat(),
      bassRoots: [
        48, 43, 48, 43, 45, 41, 43, 48,
        48, 45, 41, 48, 45, 41, 43, 48,
      ],
    },
    underground: {
      bpm: 132,
      lead: [
        [69, 72, 76, 81, 76, 72, 74, 76],
        [72, 71, 69, 67, 69, 72, 71, 0],
        [76, 74, 72, 69, 72, 74, 76, 79],
        [81, 79, 76, 74, 72, 74, 76, 0],
        [77, 76, 74, 72, 74, 76, 77, 81],
        [79, 77, 76, 74, 72, 71, 72, 0],
        [69, 72, 76, 81, 79, 76, 74, 72],
        [74, 72, 71, 67, 69, 0, 64, 0],
      ].flat(),
      bassRoots: [45, 45, 48, 45, 41, 43, 45, 45],
    },
    sky: {
      bpm: 150,
      lead: [
        [67, 71, 74, 79, 74, 71, 72, 74],
        [76, 74, 71, 67, 71, 74, 76, 0],
        [76, 79, 84, 76, 74, 72, 71, 72],
        [74, 76, 78, 81, 78, 76, 74, 0],
        [79, 74, 71, 74, 79, 81, 83, 81],
        [79, 76, 74, 71, 69, 71, 74, 76],
        [72, 76, 81, 79, 76, 72, 74, 76],
        [74, 78, 81, 79, 78, 76, 74, 0],
      ].flat(),
      bassRoots: [43, 40, 48, 50, 43, 40, 45, 50],
    },
    castle: {
      bpm: 136,
      lead: [
        [62, 65, 69, 74, 72, 69, 70, 69],
        [65, 64, 62, 69, 65, 64, 62, 0],
        [62, 65, 70, 74, 72, 70, 69, 67],
        [69, 73, 76, 69, 67, 64, 61, 0],
        [74, 77, 76, 74, 69, 70, 72, 74],
        [67, 70, 74, 79, 77, 74, 70, 69],
        [69, 67, 65, 64, 62, 64, 65, 69],
        [62, 65, 69, 65, 62, 0, 57, 0],
      ].flat(),
      bassRoots: [38, 38, 46, 45, 38, 43, 45, 38],
    },
    desert: {
      bpm: 144,
      lead: [
        [74, 78, 81, 86, 81, 78, 76, 78],
        [81, 79, 78, 76, 74, 76, 78, 0],
        [71, 74, 79, 83, 79, 74, 76, 78],
        [81, 78, 76, 74, 76, 78, 76, 0],
        [86, 83, 81, 79, 78, 76, 74, 76],
        [78, 81, 86, 83, 81, 78, 76, 74],
        [76, 78, 81, 83, 79, 78, 76, 74],
        [74, 76, 78, 74, 71, 0, 74, 0],
      ].flat(),
      bassRoots: [38, 38, 43, 38, 47, 43, 45, 38],
    },
    ruins: {
      bpm: 126,
      lead: [
        [64, 67, 71, 76, 74, 71, 72, 71],
        [67, 66, 64, 71, 67, 66, 64, 0],
        [64, 67, 72, 76, 74, 72, 71, 69],
        [71, 74, 78, 81, 78, 74, 71, 0],
        [76, 79, 78, 76, 71, 72, 74, 76],
        [71, 74, 79, 83, 81, 79, 76, 74],
        [74, 72, 71, 69, 67, 69, 71, 74],
        [64, 67, 71, 67, 64, 0, 59, 0],
      ].flat(),
      bassRoots: [40, 40, 48, 47, 40, 43, 45, 40],
    },
    dusk: {
      bpm: 152,
      lead: [
        [69, 73, 76, 81, 76, 73, 74, 76],
        [81, 78, 76, 73, 76, 78, 81, 0],
        [74, 78, 81, 86, 81, 78, 76, 78],
        [83, 81, 79, 76, 74, 76, 78, 0],
        [81, 79, 76, 73, 74, 76, 79, 81],
        [83, 81, 78, 76, 74, 76, 78, 81],
        [86, 83, 81, 78, 76, 73, 76, 78],
        [76, 78, 81, 76, 73, 0, 69, 0],
      ].flat(),
      bassRoots: [45, 42, 50, 40, 45, 42, 50, 45],
    },
    fortress: {
      bpm: 148,
      lead: [
        [62, 65, 69, 74, 73, 69, 70, 69],
        [65, 64, 62, 69, 65, 64, 62, 0],
        [62, 65, 70, 74, 72, 70, 69, 67],
        [69, 73, 76, 81, 79, 76, 73, 0],
        [74, 77, 76, 74, 69, 70, 72, 74],
        [67, 70, 74, 79, 77, 74, 70, 69],
        [69, 67, 65, 64, 62, 64, 67, 69],
        [74, 72, 69, 67, 62, 0, 57, 0],
      ].flat(),
      bassRoots: [38, 38, 46, 45, 38, 43, 45, 38],
    },
  };

  // Every track shares the same bass groove shape.
  Object.values(MUSIC_TRACKS).forEach((track) => {
    track.bassPattern = MUSIC_BASS_PATTERN;
  });

  // -------------------------------------------------------------------------
  // Small utilities
  // -------------------------------------------------------------------------

  function clamp(value, min, max) {
    return value < min ? min : value > max ? max : value;
  }

  function approach(value, target, delta) {
    if (value < target) return Math.min(target, value + delta);
    if (value > target) return Math.max(target, value - delta);
    return value;
  }

  function tileKey(col, row) {
    return col + ',' + row;
  }

  function overlaps(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // -------------------------------------------------------------------------
  // Pixel text
  // -------------------------------------------------------------------------

  function pixelTextWidth(text, scale = 1, spacing = 1) {
    return Math.max(0, (String(text).length * (5 + spacing) - spacing) * scale);
  }

  function drawPixelText(g, text, x, y, opts = {}) {
    const scale = opts.scale || 1;
    const spacing = opts.spacing === undefined ? 1 : opts.spacing;
    const color = opts.color || '#ffffff';
    const shadow = opts.shadow || null;
    const align = opts.align || 'left';
    const alpha = opts.alpha === undefined ? 1 : opts.alpha;
    const str = String(text).toUpperCase();
    const width = pixelTextWidth(str, scale, spacing);
    let startX = x;
    if (align === 'center') startX = x - width / 2;
    else if (align === 'right') startX = x - width;
    startX = Math.round(startX);
    const startY = Math.round(y);

    const previousAlpha = g.globalAlpha;
    g.globalAlpha = alpha;

    const paint = (offsetX, offsetY, fill) => {
      g.fillStyle = fill;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        const glyph = FONT[ch] || FONT['?'];
        const cellX = startX + i * (5 + spacing) * scale + offsetX;
        for (let p = 0; p < 35; p++) {
          if (glyph[p] !== '1') continue;
          const row = Math.floor(p / 5);
          const col = p % 5;
          g.fillRect(
            cellX + col * scale,
            startY + row * scale + offsetY,
            scale,
            scale
          );
        }
      }
    };

    if (shadow) {
      const off = Math.max(1, Math.round(scale * 0.55));
      paint(off, off, shadow);
    }
    paint(0, 0, color);
    g.globalAlpha = previousAlpha;
  }

  // -------------------------------------------------------------------------
  // Outlined sprite factory
  // -------------------------------------------------------------------------

  const SPRITE_CACHE = new Map();
  const PLAYER_SPRITE_CACHE = new Map();

  function makeOutlinedCanvas(w, h, drawFn, pad = OUTLINE_PAD) {
    const sw = w + pad * 2;
    const sh = h + pad * 2;
    const cv = document.createElement('canvas');
    cv.width = sw;
    cv.height = sh;
    const g = cv.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    g.save();
    g.translate(pad, pad);
    drawFn(g);
    g.restore();

    const img = g.getImageData(0, 0, sw, sh);
    const src = img.data;
    const out = new Uint8ClampedArray(src);
    const alphaAt = (x, y) => {
      if (x < 0 || y < 0 || x >= sw || y >= sh) return 0;
      return src[(y * sw + x) * 4 + 3];
    };

    for (let y = 0; y < sh; y++) {
      for (let x = 0; x < sw; x++) {
        const i = (y * sw + x) * 4;
        if (src[i + 3] !== 0) continue;
        if (
          alphaAt(x - 1, y) > 0 ||
          alphaAt(x + 1, y) > 0 ||
          alphaAt(x, y - 1) > 0 ||
          alphaAt(x, y + 1) > 0
        ) {
          out[i] = OUTLINE_RGB.r;
          out[i + 1] = OUTLINE_RGB.g;
          out[i + 2] = OUTLINE_RGB.b;
          out[i + 3] = 255;
        }
      }
    }

    const result = g.createImageData(sw, sh);
    result.data.set(out);
    g.putImageData(result, 0, 0);
    return cv;
  }

  function getCachedSprite(key, w, h, drawFn) {
    let spr = SPRITE_CACHE.get(key);
    if (!spr) {
      const cv = makeOutlinedCanvas(w, h, drawFn);
      spr = {
        canvas: cv,
        w,
        h,
        pad: OUTLINE_PAD,
        cw: w + OUTLINE_PAD * 2,
        ch: h + OUTLINE_PAD * 2,
      };
      SPRITE_CACHE.set(key, spr);
    }
    return spr;
  }

  function drawPixelMap(g, rows, palette) {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || !palette[ch]) continue;
        g.fillStyle = palette[ch];
        g.fillRect(x, y, 1, 1);
      }
    }
  }

  function spriteFromMap(key, rows, palette) {
    return getCachedSprite(key, rows[0].length, rows.length, (g) => {
      drawPixelMap(g, rows, palette);
    });
  }

  function drawSprite(g, spr, centerX, bottomY, flip = false) {
    const cx = Math.round(centerX);
    const by = Math.round(bottomY);
    const dx = -spr.w / 2 - spr.pad;
    const dy = -spr.h - spr.pad;
    if (flip) {
      g.save();
      g.translate(cx, 0);
      g.scale(-1, 1);
      g.drawImage(spr.canvas, Math.round(dx), Math.round(by + dy));
      g.restore();
    } else {
      g.drawImage(spr.canvas, Math.round(cx + dx), Math.round(by + dy));
    }
  }

  // -------------------------------------------------------------------------
  // Player sprites (drawn from primitives, then outlined + cached)
  // -------------------------------------------------------------------------

  function poseParams(pose) {
    const p = {
      bob: 0,
      armF: 0,
      armB: 0,
      bootLDx: 0,
      bootLDy: 0,
      bootRDx: 0,
      bootRDy: 0,
    };
    if (pose === 'walk1') {
      p.bob = 1;
      p.armF = 1;
      p.armB = -1;
      p.bootLDx = -2;
      p.bootRDx = 2;
      p.bootRDy = -1;
    } else if (pose === 'walk2') {
      p.bob = 0;
      p.armF = -1;
      p.armB = 1;
      p.bootLDx = 2;
      p.bootLDy = -1;
      p.bootRDx = -2;
    } else if (pose === 'jump') {
      p.armF = -2;
      p.armB = -2;
      p.bootLDx = -1;
      p.bootLDy = -1;
      p.bootRDx = 2;
      p.bootRDy = -2;
    } else if (pose === 'climb') {
      p.armF = -3;
      p.armB = -3;
      p.bootLDx = -1;
      p.bootRDy = -1;
      p.bootRDx = 2;
    }
    return p;
  }

  function drawSmallMario(g, pose, pal) {
    const p = poseParams(pose);
    const px = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };

    // Back arm
    px(2, 9 + p.bob + p.armB, 2, 3, pal.shirt);
    px(2, 12 + p.bob + p.armB, 2, 2, pal.skin);

    // Shirt + overalls
    px(5, 8 + p.bob, 7, 3, pal.shirt);
    px(4, 10 + p.bob, 8, 4, pal.overalls);
    px(6, 8 + p.bob, 1, 3, pal.overalls);
    px(10, 8 + p.bob, 1, 3, pal.overalls);
    px(6, 10 + p.bob, 1, 1, pal.buttons);
    px(10, 10 + p.bob, 1, 1, pal.buttons);

    // Boots
    px(2 + p.bootLDx, 13 + p.bootLDy, 5, 3, pal.boots);
    px(9 + p.bootRDx, 13 + p.bootRDy, 5, 3, pal.boots);

    // Front arm
    px(11, 9 + p.bob + p.armF, 2, 3, pal.shirt);
    px(12, 12 + p.bob + p.armF, 2, 2, pal.skin);

    // Head
    px(5, 3 + p.bob, 8, 5, pal.skin);
    px(4, 4 + p.bob, 1, 3, pal.hair);
    px(9, 4 + p.bob, 2, 2, pal.eye);
    px(13, 5 + p.bob, 1, 2, pal.skin);
    px(8, 6 + p.bob, 5, 1, pal.hair);

    // Cap
    px(6, 0 + p.bob, 6, 1, pal.shirt);
    px(5, 1 + p.bob, 8, 2, pal.shirt);
    px(7, 3 + p.bob, 8, 1, pal.shirt);
    px(8, 1 + p.bob, 2, 2, pal.emblem);
  }

  function drawBigMario(g, pose, pal) {
    const p = poseParams(pose);
    const px = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };

    // Back arm
    px(2, 12 + p.bob + p.armB, 3, 5, pal.shirt);
    px(2, 17 + p.bob + p.armB, 3, 3, pal.skin);

    // Legs
    px(4, 20, 3, 5, pal.overalls);
    px(9, 20, 3, 5, pal.overalls);

    // Boots
    px(2 + p.bootLDx, 24 + p.bootLDy, 5, 4, pal.boots);
    px(9 + p.bootRDx, 24 + p.bootRDy, 5, 4, pal.boots);

    // Torso
    px(5, 10 + p.bob, 7, 8, pal.shirt);
    px(4, 17 + p.bob, 8, 6, pal.overalls);
    px(6, 10 + p.bob, 1, 7, pal.overalls);
    px(10, 10 + p.bob, 1, 7, pal.overalls);
    px(6, 15 + p.bob, 5, 3, pal.overalls);
    px(7, 15 + p.bob, 1, 1, pal.buttons);
    px(9, 15 + p.bob, 1, 1, pal.buttons);

    // Front arm
    px(11, 12 + p.bob + p.armF, 3, 5, pal.shirt);
    px(12, 17 + p.bob + p.armF, 3, 3, pal.skin);

    // Head
    px(5, 4 + p.bob, 8, 6, pal.skin);
    px(4, 5 + p.bob, 1, 3, pal.hair);
    px(9, 5 + p.bob, 2, 2, pal.eye);
    px(13, 6 + p.bob, 1, 2, pal.skin);
    px(8, 8 + p.bob, 5, 1, pal.hair);

    // Cap
    px(6, 0 + p.bob, 6, 1, pal.shirt);
    px(5, 1 + p.bob, 8, 2, pal.shirt);
    px(7, 3 + p.bob, 8, 1, pal.shirt);
    px(8, 1 + p.bob, 2, 2, pal.emblem);
  }

  function getPlayerSprite(size, paletteName, pose) {
    const palette = PLAYER_PALETTES[paletteName] || PLAYER_PALETTES.normal;
    const key = 'player|' + size + '|' + paletteName + '|' + pose;
    let spr = PLAYER_SPRITE_CACHE.get(key);
    if (!spr) {
      const h = size === 'small' ? 16 : 28;
      spr = getCachedSprite(key, 16, h, (g) => {
        if (size === 'small') drawSmallMario(g, pose, palette);
        else drawBigMario(g, pose, palette);
      });
      PLAYER_SPRITE_CACHE.set(key, spr);
    }
    return spr;
  }

  // A 30x30 original Bowser-like boss, drawn from pixel blocks and cached like
  // the other sprites. He faces right; the renderer flips him as needed.
  function drawBowserSprite(g) {
    const px = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
    const dark = '#1f4d2a';
    const green = '#3d9a3c';
    const light = '#8fdf68';
    const orange = '#f2a12a';
    const shade = '#c57515';
    const belly = '#ffe089';
    const cream = '#fff2c6';
    const ink = '#1b0e0d';
    const hair = '#d8421e';
    const mouth = '#5b1410';

    // Tail (behind the shell)
    px(0, 20, 5, 4, orange);
    px(0, 24, 4, 2, shade);
    px(1, 19, 4, 2, orange);
    px(0, 26, 2, 1, cream);

    // Shell spikes
    px(4, 7, 3, 2, cream);
    px(5, 5, 1, 2, cream);
    px(8, 5, 4, 2, cream);
    px(9, 3, 2, 2, cream);
    px(13, 6, 3, 2, cream);
    px(14, 4, 1, 2, cream);
    px(1, 11, 2, 3, cream);
    px(0, 12, 1, 1, cream);
    px(1, 17, 2, 2, cream);

    // Shell
    px(4, 6, 8, 21, dark);
    px(2, 9, 12, 16, dark);
    px(5, 8, 6, 17, green);
    px(3, 11, 10, 12, green);
    px(5, 10, 4, 2, light);
    px(9, 14, 3, 2, light);
    px(5, 19, 3, 2, light);
    px(10, 22, 2, 2, light);
    px(7, 12, 1, 7, dark);
    px(4, 16, 8, 1, dark);
    px(4, 22, 6, 1, dark);
    px(10, 17, 3, 1, dark);

    // Torso and belly
    px(12, 12, 10, 13, orange);
    px(15, 15, 7, 10, belly);
    px(16, 17, 5, 1, shade);
    px(16, 20, 5, 1, shade);
    px(16, 23, 5, 1, shade);

    // Back arm
    px(12, 15, 5, 5, orange);
    px(12, 20, 4, 3, shade);
    px(12, 23, 2, 2, cream);
    px(15, 23, 2, 2, cream);

    // Legs
    px(9, 23, 6, 5, orange);
    px(18, 24, 7, 4, orange);

    // Feet and claws
    px(8, 27, 7, 2, shade);
    px(8, 29, 2, 1, cream);
    px(11, 29, 2, 1, cream);
    px(14, 29, 1, 1, cream);
    px(18, 27, 8, 2, shade);
    px(18, 29, 2, 1, cream);
    px(21, 29, 2, 1, cream);
    px(24, 29, 2, 1, cream);

    // Neck and lower jaw
    px(14, 8, 5, 6, orange);
    px(15, 12, 7, 3, orange);
    px(21, 13, 8, 2, orange);
    px(22, 14, 6, 1, shade);

    // Hair
    px(14, 4, 3, 4, hair);
    px(15, 2, 3, 3, hair);
    px(18, 1, 4, 2, hair);
    px(17, 5, 2, 3, hair);

    // Horns
    px(21, 0, 3, 2, cream);
    px(20, 2, 4, 2, cream);
    px(17, 0, 2, 2, cream);

    // Skull
    px(17, 4, 10, 6, orange);
    px(19, 3, 6, 2, orange);

    // Snout and nostril
    px(24, 7, 5, 4, orange);
    px(27, 8, 1, 2, shade);
    px(28, 8, 1, 1, ink);

    // Eye and brow
    px(22, 5, 3, 3, cream);
    px(23, 5, 2, 2, ink);
    px(24, 5, 1, 1, cream);
    px(21, 4, 5, 1, hair);

    // Mouth and fangs
    px(21, 11, 8, 2, mouth);
    px(22, 11, 2, 2, cream);
    px(26, 11, 2, 2, cream);
    px(24, 12, 1, 1, cream);

    // Front arm and claws
    px(20, 15, 6, 5, orange);
    px(21, 20, 5, 3, shade);
    px(21, 23, 2, 2, cream);
    px(25, 23, 1, 2, cream);
  }

  const P_AXE = {
    W: '#fff7e6',
    S: '#aebdcc',
    H: '#8a5a2a',
  };

  const SPR = {};

  function initSprites() {
    SPR.goomba = spriteFromMap('goomba', GOOMBA_MAP, P_GOOMBA);
    SPR.goombaSquash = spriteFromMap('goombaSquash', GOOMBA_SQUASH_MAP, P_GOOMBA);
    SPR.spiny = spriteFromMap('spiny', SPINY_MAP, P_SPINY);
    SPR.koopa = [
      spriteFromMap('koopaA', KOOPA_FRAME_A, P_KOOPA),
      spriteFromMap('koopaB', KOOPA_FRAME_B, P_KOOPA),
    ];
    SPR.shell = spriteFromMap('koopaShell', KOOPA_SHELL_MAP, P_KOOPA);
    SPR.plant = spriteFromMap('plant', PLANT_MAP, P_PLANT);
    SPR.mushroom = spriteFromMap('mushroom', MUSHROOM_MAP, P_MUSHROOM);
    SPR.oneup = spriteFromMap('oneup', MUSHROOM_MAP, P_ONEUP);
    SPR.flower = [
      spriteFromMap('flowerA', FLOWER_MAP, P_FLOWER_A),
      spriteFromMap('flowerB', FLOWER_MAP, P_FLOWER_B),
    ];
    SPR.star = spriteFromMap('star', STAR_MAP, P_STAR);
    SPR.axe = spriteFromMap('axe', AXE_MAP, P_AXE);
    SPR.bowser = getCachedSprite('bowser', 30, 30, drawBowserSprite);
  }

  // -------------------------------------------------------------------------
  // Audio — original chiptune loop + synthesized sound effects
  // -------------------------------------------------------------------------

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.sfxGain = null;
      this.musicGain = null;
      this.noiseBuffer = null;
      this.muted = false;
      this.musicOn = false;
      this.musicTimer = null;
      this.musicStep = 0;
      this.nextStepTime = 0;
      this.track = MUSIC_TRACKS.overworld;
    }

    ensure() {
      if (this.ctx) return;
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      try {
        this.ctx = new AudioCtor();
      } catch (err) {
        this.ctx = null;
        return;
      }
      const ac = this.ctx;
      this.master = ac.createGain();
      this.master.gain.value = this.muted ? 0 : 0.85;
      this.master.connect(ac.destination);

      this.sfxGain = ac.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.master);

      this.musicGain = ac.createGain();
      this.musicGain.gain.value = 0.55;
      this.musicGain.connect(this.master);

      const len = Math.floor(ac.sampleRate * 0.6);
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      this.noiseBuffer = buf;
    }

    unlock() {
      this.ensure();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }

    setMuted(muted) {
      this.muted = muted;
      if (this.ctx && this.master) {
        this.master.gain.setTargetAtTime(muted ? 0 : 0.85, this.ctx.currentTime, 0.015);
      }
    }

    tone(freq, start, dur, type = 'square', vol = 0.1, endFreq = null, dest = null) {
      if (!this.ctx) return;
      const ac = this.ctx;
      const t = ac.currentTime + Math.max(0, start);
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t);
      if (endFreq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
      }
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.012, dur * 0.25));
      gain.gain.setValueAtTime(Math.max(0.0002, vol), t + dur * 0.62);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain);
      gain.connect(dest || this.sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }

    noise(start, dur, vol = 0.1, filterType = 'highpass', freq = 5000, q = 0.8, dest = null) {
      if (!this.ctx || !this.noiseBuffer) return;
      const ac = this.ctx;
      const t = ac.currentTime + Math.max(0, start);
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ac.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest || this.sfxGain);
      src.start(t);
      src.stop(t + dur + 0.02);
    }

    sfx(name) {
      if (!this.ctx || this.muted) return;
      const T = (freq, start, dur, type, vol, endFreq) =>
        this.tone(freq, start, dur, type, vol, endFreq);
      switch (name) {
        case 'jump':
          T(300, 0, 0.14, 'square', 0.085, 620);
          break;
        case 'coin':
          T(988, 0, 0.06, 'square', 0.105);
          T(1319, 0.06, 0.23, 'square', 0.095);
          break;
        case 'stomp':
          T(190, 0, 0.08, 'square', 0.115, 80);
          this.noise(0, 0.055, 0.055, 'lowpass', 900, 0.7);
          break;
        case 'bump':
          T(175, 0, 0.075, 'square', 0.11, 80);
          this.noise(0, 0.04, 0.035, 'lowpass', 700, 0.7);
          break;
        case 'brick':
          this.noise(0, 0.15, 0.13, 'lowpass', 2800, 0.7);
          T(210, 0, 0.055, 'square', 0.075, 90);
          break;
        case 'sprout':
          T(250, 0, 0.18, 'triangle', 0.095, 480);
          T(520, 0.08, 0.14, 'triangle', 0.075, 700);
          break;
        case 'powerup': {
          const notes = [523, 659, 784, 1047, 1319];
          notes.forEach((n, i) => {
            T(n, i * 0.06, i === notes.length - 1 ? 0.24 : 0.09, 'square', 0.09);
          });
          break;
        }
        case 'powerdown': {
          const notes = [660, 554, 466, 392, 330];
          notes.forEach((n, i) => T(n, i * 0.075, 0.11, 'square', 0.085));
          break;
        }
        case 'fire':
          T(720, 0, 0.12, 'square', 0.085, 180);
          this.noise(0, 0.05, 0.045, 'highpass', 4200, 0.6);
          break;
        case 'kick':
          T(320, 0, 0.07, 'square', 0.095, 140);
          this.noise(0, 0.04, 0.035, 'lowpass', 1200, 0.7);
          break;
        case 'oneup': {
          const notes = [659, 784, 1047, 1319, 1568, 2093];
          notes.forEach((n, i) => {
            T(n, i * 0.065, i === notes.length - 1 ? 0.24 : 0.085, 'square', 0.085);
          });
          break;
        }
        case 'die': {
          const notes = [660, 620, 560, 500, 430, 360, 300];
          notes.forEach((n, i) => T(n, i * 0.13, 0.15, 'square', 0.095));
          break;
        }
        case 'flag': {
          const notes = [392, 523, 659, 784, 1047, 1319];
          notes.forEach((n, i) => T(n, i * 0.08, i === notes.length - 1 ? 0.3 : 0.12, 'square', 0.085));
          break;
        }
        case 'clear': {
          const part1 = [523, 659, 784, 1047];
          part1.forEach((n, i) => T(n, i * 0.11, 0.13, 'square', 0.09));
          const part2 = [1319, 1568, 2093];
          part2.forEach((n, i) =>
            T(n, 0.48 + i * 0.11, i === part2.length - 1 ? 0.5 : 0.14, 'square', 0.09)
          );
          T(523, 0.48, 0.55, 'triangle', 0.06);
          T(659, 0.48, 0.55, 'triangle', 0.055);
          break;
        }
        case 'gameover': {
          const notes = [523, 466, 415, 349, 294];
          notes.forEach((n, i) => T(n, i * 0.16, 0.22, 'square', 0.085));
          break;
        }
        case 'pause':
          T(880, 0, 0.065, 'square', 0.075);
          break;
        case 'star': {
          const notes = [784, 988, 1175, 1568];
          notes.forEach((n, i) => T(n, i * 0.05, 0.1, 'square', 0.08));
          break;
        }
        case 'pipe':
          T(280, 0, 0.1, 'square', 0.085, 520);
          T(520, 0.1, 0.35, 'triangle', 0.09, 130);
          this.noise(0.1, 0.2, 0.03, 'lowpass', 900, 0.7);
          break;
        case 'bossfire':
          T(150, 0, 0.22, 'square', 0.09, 70);
          this.noise(0, 0.12, 0.05, 'lowpass', 700, 0.7);
          break;
        case 'collapse':
          T(110, 0, 0.16, 'triangle', 0.11, 45);
          this.noise(0, 0.26, 0.09, 'lowpass', 600, 0.8);
          break;
        default:
          break;
      }
    }

    startMusic(trackName = 'overworld') {
      this.ensure();
      if (!this.ctx) return;
      const nextTrack = MUSIC_TRACKS[trackName] || MUSIC_TRACKS.overworld;
      if (this.musicOn) {
        if (this.track === nextTrack) return;
        this.stopMusic();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.track = nextTrack;
      this.musicOn = true;
      this.musicStep = 0;
      this.nextStepTime = this.ctx.currentTime + 0.06;
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(0.55, now, 0.02);
      if (this.musicTimer) clearInterval(this.musicTimer);
      this.musicTimer = setInterval(() => this.scheduler(), 25);
      this.scheduler();
    }

    stopMusic() {
      this.musicOn = false;
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.ctx && this.musicGain) {
        const now = this.ctx.currentTime;
        this.musicGain.gain.cancelScheduledValues(now);
        this.musicGain.gain.setTargetAtTime(0, now, 0.02);
      }
    }

    pauseMusic() {
      this.stopMusic();
    }

    scheduler() {
      if (!this.musicOn || !this.ctx) return;
      const track = this.track || MUSIC_TRACKS.overworld;
      const stepDur = 60 / track.bpm / 2;
      while (this.nextStepTime < this.ctx.currentTime + 0.2) {
        const now = this.ctx.currentTime;
        const start = Math.max(0, this.nextStepTime - now);
        const i = this.musicStep % track.lead.length;

        const lead = track.lead[i];
        if (lead) {
          this.tone(midiToFreq(lead), start, stepDur * 0.82, 'square', 0.05, null, this.musicGain);
        }

        const bar = Math.floor(i / 8) % track.bassRoots.length;
        const pattern = track.bassPattern[i % 8];
        const root = track.bassRoots[bar];
        const bassNote = root + (pattern === 1 ? 7 : 0);
        this.tone(midiToFreq(bassNote), start, stepDur * 0.8, 'triangle', 0.075, null, this.musicGain);

        const pos = i % 8;
        if (i % 2 === 1) {
          this.noise(start, 0.03, 0.008, 'highpass', 7000, 0.7, this.musicGain);
        }
        if (pos === 2 || pos === 6) {
          this.noise(start, 0.075, 0.025, 'lowpass', 1800, 0.7, this.musicGain);
          this.tone(165, start, 0.06, 'triangle', 0.03, null, this.musicGain);
        }

        this.musicStep++;
        this.nextStepTime += stepDur;
      }
    }
  }

  const audio = new SoundEngine();

  // -------------------------------------------------------------------------
  // Game state
  // -------------------------------------------------------------------------

  let map = [];
  let blockMeta = new Map();
  let bumpMap = new Map();
  let pipes = [];
  let enemies = [];
  let plants = [];
  let items = [];
  let fireballs = [];
  let particles = [];
  let popups = [];
  let coinPops = [];
  let player = null;
  let flag = null;
  let cameraX = 0;
  let hazards = [];
  let movers = [];
  let boss = null;
  let bossFireballs = [];
  let axe = null;
  let bridgeCollapse = { active: false, t: 0, index: 0, cols: [] };
  let cutsceneTimer = 0;
  let currentLevelIndex = 0;
  let savedRun = null;
  let world1Cleared = false;
  let world2Cleared = false;

  let state = 'title';
  let overlayMode = null;
  let clearInfo = null;
  let score = 0;
  let coins = 0;
  let lives = 3;
  let levelTime = 400;
  let timeAcc = 0;
  let introTimer = 0;
  let deathTimer = 0;
  let best = 0;
  let soundEnabled = true;
  let accumulator = 0;
  let lastFrame = performance.now();

  const input = { jumpPressed: false, runPressed: false };
  const kbState = { left: false, right: false, down: false, jump: false, run: false };
  const touchState = { left: false, right: false, down: false, jump: false, run: false };
  const touchPointers = new Map();

  // -------------------------------------------------------------------------
  // Local storage helpers
  // -------------------------------------------------------------------------

  function storageGet(key, fallback) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (err) {
      return fallback;
    }
  }

  function storageSet(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (err) {
      // Storage can be blocked (private mode / file URLs). The game still works.
    }
  }

  function storageRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (err) {
      // See storageSet().
    }
  }

  function normalizeRun(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const level = Number(raw.level);
    if (!Number.isInteger(level) || level < 0 || level >= LEVELS.length) return null;
    const power = raw.power === 'big' || raw.power === 'fire' ? raw.power : 'small';
    return {
      level,
      score: Math.max(0, Math.floor(Number(raw.score) || 0)),
      coins: clamp(Math.floor(Number(raw.coins) || 0), 0, 99),
      lives: clamp(Math.floor(Number(raw.lives) || 3), 1, 99),
      power,
    };
  }

  function loadSavedRun() {
    try {
      const raw = storageGet('smb11_run', '');
      if (!raw) return null;
      return normalizeRun(JSON.parse(raw));
    } catch (err) {
      return null;
    }
  }

  function writeSavedRun() {
    if (savedRun) storageSet('smb11_run', JSON.stringify(savedRun));
  }

  function clearSavedRun() {
    savedRun = null;
    storageRemove('smb11_run');
  }

  function saveRun(level, sc, co, li, po) {
    savedRun = normalizeRun({ level, score: sc, coins: co, lives: li, power: po });
    writeSavedRun();
  }

  function loadPreferences() {
    const storedBest = parseInt(storageGet('smb11_best', '0'), 10);
    best = Number.isFinite(storedBest) && storedBest > 0 ? storedBest : 0;
    soundEnabled = storageGet('smb11_sound', 'on') !== 'off';
    world1Cleared = storageGet('smb11_world1', '0') === '1';
    world2Cleared = storageGet('smb11_world2', '0') === '1';
    savedRun = loadSavedRun();
    audio.muted = !soundEnabled;
  }

  function updateBest() {
    if (score > best) {
      best = score;
      storageSet('smb11_best', best);
    }
  }

  function formatScore(value) {
    return String(Math.max(0, Math.floor(value))).padStart(6, '0');
  }

  function levelWorld(def) {
    return def && def.world ? def.world : Number(String((def && def.label) || '1-1').split('-')[0]) || 1;
  }

  function getWorldLevels(world) {
    return LEVELS.filter((def) => levelWorld(def) === world);
  }

  function worldRangeText(world) {
    const list = getWorldLevels(world);
    if (!list.length) return `WORLD ${world}`;
    return `${list[0].label} 到 ${list[list.length - 1].label}`;
  }

  function clearWorldFlag(world) {
    if (world === 1) {
      world1Cleared = true;
      storageSet('smb11_world1', '1');
    } else if (world === 2) {
      world2Cleared = true;
      storageSet('smb11_world2', '1');
    }
  }

  // -------------------------------------------------------------------------
  // Overlay cards (DOM)
  // -------------------------------------------------------------------------

  function overlayMarkup(mode) {
    const bestLine =
      best > 0 ? `<p class="best-line">最高分 <strong>${formatScore(best)}</strong></p>` : '';
    const levelLabel = LEVELS[currentLevelIndex] ? LEVELS[currentLevelIndex].label : '1-1';

    if (mode === 'title') {
      const hasSave = !!savedRun;
      const savedLabel = hasSave ? LEVELS[savedRun.level].label : '';
      const buttons = hasSave
        ? `<div class="btn-row">
             <button type="button" class="btn" data-action="continue">继续 ${savedLabel} <span class="btn-arrow">▶</span></button>
             <button type="button" class="btn ghost" data-action="start">从头开始</button>
           </div>`
        : `<button type="button" class="btn" data-action="start">开始游戏 <span class="btn-arrow">▶</span></button>`;
      const bits = [];
      if (hasSave) bits.push(`存档 <strong>${savedLabel}</strong>`);
      if (best > 0) bits.push(`最高分 <strong>${formatScore(best)}</strong>`);
      const clearedWorlds = [];
      if (world1Cleared) clearedWorlds.push('WORLD 1');
      if (world2Cleared) clearedWorlds.push('WORLD 2');
      if (clearedWorlds.length && !hasSave) bits.push(`已通关 ${clearedWorlds.join(' · ')}`);
      const infoLine = bits.length ? `<p class="best-line">${bits.join(' · ')}</p>` : '';
      const tipText = hasSave
        ? '按 <kbd>Enter</kbd> 继续 · 长按跳跃键跳得更高'
        : '按 <kbd>Enter</kbd> 开始 · 长按跳跃键跳得更高';
      return `
        <div class="overlay-card title-card">
          <span class="world-tag">${EDITION_TAG}</span>
          <h2 class="game-title">超级玛丽</h2>
          <p class="subtitle">${EDITION_LABEL} 完整版 · <b>网页同人复刻</b></p>
          ${buttons}
          <p class="tip">${tipText}</p>
          ${infoLine}
        </div>`;
    }
    if (mode === 'paused') {
      return `
        <div class="overlay-card">
          <span class="world-tag tag-blue">PAUSED</span>
          <h2 class="panel-title">游戏暂停</h2>
          <p class="muted">WORLD ${levelLabel} · 歇口气，准备好了再继续。</p>
          <div class="btn-row">
            <button type="button" class="btn" data-action="resume">继续游戏</button>
            <button type="button" class="btn ghost" data-action="restart">重新开始</button>
          </div>
          <p class="tip">按 <kbd>P</kbd> 继续</p>
        </div>`;
    }
    if (mode === 'gameover') {
      return `
        <div class="overlay-card">
          <span class="world-tag tag-red">GAME OVER</span>
          <h2 class="panel-title">游戏结束</h2>
          <p class="muted">倒在 WORLD ${levelLabel}。别灰心，再来一次一定行。</p>
          <div class="score-final"><span>本次得分</span><strong>${formatScore(score)}</strong></div>
          ${bestLine}
          <button type="button" class="btn" data-action="start">再来一次</button>
          <p class="tip">按 <kbd>Enter</kbd> 重新开始</p>
        </div>`;
    }
    if (mode === 'levelclear') {
      const info = clearInfo || {
        timeBonus: 0,
        score,
        fromLabel: levelLabel,
        nextLabel: '',
      };
      const nextLabel = info.nextLabel || '';
      if (info.isWorldFinal) {
        const world = info.world || levelWorld(getLevelDef());
        return `
        <div class="overlay-card">
          <span class="world-tag">WORLD ${world} CLEAR</span>
          <h2 class="panel-title">World ${world} 通关！</h2>
          <p class="muted">World ${world} 的 ${info.worldRange || worldRangeText(world)} 全部通过！下一站：WORLD ${nextLabel}。</p>
          <p class="extra-line">${info.fromLabel} 剩余时间奖励 <strong>+${info.timeBonus}</strong></p>
          <div class="score-final"><span>当前得分</span><strong>${formatScore(info.score)}</strong></div>
          <button type="button" class="btn" data-action="next">进入 WORLD ${nextLabel}</button>
          <p class="tip">按 <kbd>Enter</kbd> 继续</p>
        </div>`;
      }
      return `
        <div class="overlay-card">
          <span class="world-tag">COURSE CLEAR</span>
          <h2 class="panel-title">WORLD ${info.fromLabel} 完成！</h2>
          <p class="muted">下一站：WORLD ${nextLabel}。</p>
          <p class="extra-line">剩余时间奖励 <strong>+${info.timeBonus}</strong></p>
          <div class="score-final"><span>当前得分</span><strong>${formatScore(info.score)}</strong></div>
          <button type="button" class="btn" data-action="next">进入 WORLD ${nextLabel}</button>
          <p class="tip">按 <kbd>Enter</kbd> 继续</p>
        </div>`;
    }
    if (mode === 'victory') {
      const info = clearInfo || {
        timeBonus: 0,
        score: score,
        coins: coins,
        time: levelTime,
        world: 2,
        fromLabel: '2-4',
      };
      const world = info.world || 2;
      return `
        <div class="overlay-card">
          <span class="world-tag">WORLD ${world} CLEAR</span>
          <h2 class="panel-title">World ${world} 通关！</h2>
          <p class="muted">${EDITION_LABEL} 共 ${LEVELS.length} 关全部完成！World 3 敬请期待。</p>
          <p class="extra-line">${info.fromLabel || '2-4'} 剩余时间奖励 <strong>+${info.timeBonus}</strong></p>
          <div class="score-final"><span>最终得分</span><strong>${formatScore(info.score)}</strong></div>
          ${bestLine}
          <button type="button" class="btn" data-action="start">再玩一次</button>
          <p class="tip">按 <kbd>Enter</kbd> 从头开始</p>
        </div>`;
    }
    return '';
  }

  function showOverlay(mode) {
    overlayMode = mode || null;
    if (!mode) {
      overlayEl.className = 'overlay hidden';
      overlayEl.dataset.mode = '';
      overlayEl.innerHTML = '';
      overlayEl.setAttribute('aria-hidden', 'true');
      overlayEl.removeAttribute('role');
      overlayEl.removeAttribute('aria-modal');
      return;
    }
    overlayEl.className = 'overlay';
    overlayEl.dataset.mode = mode;
    overlayEl.innerHTML = overlayMarkup(mode);
    overlayEl.removeAttribute('aria-hidden');
    overlayEl.setAttribute('role', 'dialog');
    overlayEl.setAttribute('aria-modal', 'true');
  }

  // -------------------------------------------------------------------------
  // Input helpers
  // -------------------------------------------------------------------------

  const ACTION_KEYS = {
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    ArrowDown: 'down',
    KeyS: 'down',
    ArrowUp: 'jump',
    KeyW: 'jump',
    Space: 'jump',
    KeyZ: 'jump',
    KeyK: 'jump',
    ShiftLeft: 'run',
    ShiftRight: 'run',
    KeyX: 'run',
    KeyJ: 'run',
  };

  function held(action) {
    return !!(kbState[action] || touchState[action]);
  }

  function pressAction(action) {
    if (action === 'jump') input.jumpPressed = true;
    else if (action === 'run') input.runPressed = true;
    else if (action === 'pause') togglePause();
  }

  function setKeyboardAction(action, down) {
    const wasDown = kbState[action];
    kbState[action] = down;
    if (down && !wasDown) pressAction(action);
  }

  function clearInputPressed() {
    input.jumpPressed = false;
    input.runPressed = false;
  }

  function releaseAllHeld() {
    for (const key of Object.keys(kbState)) kbState[key] = false;
    for (const key of Object.keys(touchState)) touchState[key] = false;
    touchPointers.clear();
    document.querySelectorAll('.tbtn.is-held').forEach((btn) => btn.classList.remove('is-held'));
    clearInputPressed();
  }

  // -------------------------------------------------------------------------
  // Level construction
  // -------------------------------------------------------------------------

  function solidAt(col, row, includeHidden = false) {
    if (col < 0 || col >= COLS) return true;
    if (row < 0 || row >= ROWS) return false;
    const id = map[row][col];
    return SOLID_TILES.has(id) || (includeHidden && id === T.HIDDEN);
  }

  function makePlant(pipe, index) {
    return {
      x: pipe.centerX,
      topY: pipe.topRow * TILE,
      pipe,
      phase: 'hidden',
      timer: 0.95 + (index % 4) * 0.28,
      emerge: 0,
      dead: false,
    };
  }

  function makeEnemy(type, col, row = GROUND_ROW) {
    const isKoopa = type === 'koopa';
    const isSpiny = type === 'spiny';
    const w = isKoopa ? 12 : 14;
    const h = isKoopa ? 22 : isSpiny ? 15 : 14;
    const speed = isKoopa ? KOOPA_SPEED : isSpiny ? SPINY_SPEED : GOOMBA_SPEED;
    return {
      type,
      x: col * TILE,
      y: row * TILE - h,
      w,
      h,
      vx: -speed,
      vy: 0,
      dir: -1,
      state: 'walk',
      active: false,
      dead: false,
      anim: Math.random() * 0.35,
      shellGrace: 0,
      squashTimer: 0,
    };
  }

  function getLevelDef(index = currentLevelIndex) {
    return LEVELS[index] || LEVELS[0];
  }

  function currentMusicTrack() {
    return getLevelDef().music || 'overworld';
  }

  function floorTileId(type) {
    if (type === 'hard') return T.HARD;
    if (type === 'bridge') return T.BRIDGE;
    return T.GROUND;
  }

  function applyLevelGeometry(def = getLevelDef()) {
    COLS = def.cols || 214;
    MAX_CAMERA = COLS * TILE - VIEW_W;
    FLAG_COL = def.flagCol || 0;
    FLAG_X = FLAG_COL * TILE + TILE / 2;
    CASTLE_COL = def.castleCol || 0;
    CASTLE_X = CASTLE_COL * TILE;
    DOOR_CENTER_X = CASTLE_X + 64;
    if (def.goalType === 'flag') {
      LEVEL_GOAL_X = FLAG_X;
    } else if (def.goalType === 'pipe' && def.exitPipe) {
      LEVEL_GOAL_X = def.exitPipe.col * TILE + TILE;
    } else if (def.goalType === 'boss' && def.axe) {
      LEVEL_GOAL_X = def.axe.col * TILE + 8;
    } else {
      LEVEL_GOAL_X = COLS * TILE - TILE;
    }
    return def;
  }

  function buildLevel(def = getLevelDef()) {
    map = Array.from({ length: ROWS }, () => new Uint8Array(COLS));
    blockMeta = new Map();
    bumpMap = new Map();
    pipes = [];
    enemies = [];
    plants = [];
    items = [];
    fireballs = [];
    bossFireballs = [];
    hazards = [];
    movers = [];
    boss = null;
    axe = null;
    bridgeCollapse = { active: false, t: 0, index: 0, cols: [] };
    cutsceneTimer = 0;
    particles = [];
    popups = [];
    coinPops = [];
    flag = {
      active: false,
      phase: 'idle',
      bannerY: FLAG_BANNER_START_Y,
      bannerTarget: FLAG_BANNER_END_Y,
      wait: 0,
      playerTargetY: 0,
    };

    // Floors and floating platforms.
    (def.floors || []).forEach((floor) => {
      const tile = floorTileId(floor.type);
      const topRow = floor.topRow === undefined ? GROUND_ROW : floor.topRow;
      const bottomRow =
        floor.bottomRow === undefined
          ? floor.type === 'bridge'
            ? topRow
            : GROUND_ROW + 1
          : floor.bottomRow;
      for (let c = Math.max(0, floor.from); c <= Math.min(COLS - 1, floor.to); c++) {
        for (let r = topRow; r <= bottomRow; r++) {
          if (r >= 0 && r < ROWS) map[r][c] = tile;
        }
      }
    });
    (def.platforms || []).forEach((run) => {
      const tile = floorTileId(run.type);
      const row = run.row;
      if (row < 0 || row >= ROWS) return;
      for (let c = Math.max(0, run.from); c <= Math.min(COLS - 1, run.to); c++) {
        map[row][c] = tile;
      }
    });

    // Pipes (all two tiles wide).
    (def.pipes || []).forEach((pipeDef) => {
      const topRow = GROUND_ROW - pipeDef.height;
      for (let r = topRow; r < GROUND_ROW; r++) {
        map[r][pipeDef.col] = r === topRow ? T.PIPE_TL : T.PIPE_BL;
        map[r][pipeDef.col + 1] = r === topRow ? T.PIPE_TR : T.PIPE_BR;
      }
      const pipe = {
        col: pipeDef.col,
        topRow,
        height: pipeDef.height,
        plant: pipeDef.plant,
        exit: !!pipeDef.exit,
        centerX: pipeDef.col * TILE + TILE,
      };
      pipes.push(pipe);
      if (pipeDef.plant) plants.push(makePlant(pipe, plants.length));
    });

    // Interactive blocks.
    const placeBlock = (type, col, row, content) => {
      const id = type === 'question' ? T.QUESTION : type === 'brick' ? T.BRICK : T.HIDDEN;
      map[row][col] = id;
      if (content) {
        const meta = { content };
        if (content === 'multi') meta.coinsLeft = 10;
        blockMeta.set(tileKey(col, row), meta);
      }
    };
    (def.blocks || []).forEach((b) => placeBlock(b[0], b[1], b[2], b[3]));
    (def.hiddenBlocks || []).forEach((b) => placeBlock(b[0], b[1], b[2], b[3]));

    // Hard-block stairs.
    (def.stairs || []).forEach((stair) => {
      stair.heights.forEach((height, index) => {
        const col = stair.col + index;
        for (let k = 0; k < height; k++) {
          const row = GROUND_ROW - 1 - k;
          if (row >= 0 && col >= 0 && col < COLS) map[row][col] = T.HARD;
        }
      });
    });

    // Rotating fire bars: the origin tile is a solid block.
    hazards = (def.firebars || []).map((fb) => {
      const col = fb.col;
      const row = fb.row;
      if (row >= 0 && row < ROWS && col >= 0 && col < COLS && map[row][col] === T.EMPTY) {
        map[row][col] = T.HARD;
      }
      return {
        x: col * TILE + TILE / 2,
        y: row * TILE + TILE / 2,
        length: fb.length,
        speed: fb.speed,
        angle: fb.phase || 0,
      };
    });

    // Enemies.
    (def.enemies || []).forEach((enemyDef) =>
      enemies.push(makeEnemy(enemyDef.type, enemyDef.col, enemyDef.row === undefined ? GROUND_ROW : enemyDef.row))
    );

    // Horizontal, rideable cloud / stone platforms. `range` is the total
    // travel distance in tiles; `speed` is angular speed (radians / second)
    // for a smooth sinusoidal back-and-forth path.
    movers = (def.movers || []).map((m, index) => {
      const width = (m.width || 3) * TILE;
      const baseX = m.col * TILE;
      const range = (m.range || 0) * TILE;
      const phase = m.phase || 0;
      return {
        id: index,
        baseX,
        x: baseX + range * 0.5 * (1 - Math.cos(phase)),
        y: m.row * TILE,
        w: width,
        h: 12,
        range,
        speed: m.speed || 0.9,
        t: phase,
        dx: 0,
        look: m.look || 'cloud',
      };
    });

    // Bowser and the axe at the end of 1-4.
    if (def.boss) {
      boss = {
        x: def.boss.x,
        y: GROUND_Y - 28,
        w: 26,
        h: 28,
        minX: def.boss.patrolMin,
        maxX: def.boss.patrolMax,
        dir: -1,
        face: -1,
        speed: def.boss.speed || 22,
        fireSpeed: def.boss.fireSpeed || 132,
        firstShot: def.boss.firstShot || 1.35,
        fireMin: def.boss.fireMin || 1.9,
        fireSpread: def.boss.fireSpread === undefined ? 1.1 : def.boss.fireSpread,
        hp: def.boss.hp || 5,
        maxHp: def.boss.hp || 5,
        state: 'walk',
        active: false,
        dead: false,
        vy: 0,
        hitFlash: 0,
        fireTimer: def.boss.firstShot || 1.35,
        fallDelay: 0,
        anim: Math.random() * 0.3,
      };
    }
    if (def.axe) {
      axe = {
        x: def.axe.col * TILE + 3,
        y: GROUND_Y - 14,
        w: 10,
        h: 14,
        taken: false,
      };
    }
  }

  function resetPlayer(power = 'small') {
    const def = getLevelDef();
    const startX = (def.startCol === undefined ? 2 : def.startCol) * TILE + 4;
    player = {
      x: startX,
      y: GROUND_Y - SMALL_H,
      w: SMALL_W,
      h: SMALL_H,
      vx: 0,
      vy: 0,
      power: 'small',
      facing: 1,
      grounded: true,
      coyote: 0,
      jumpBuffer: 0,
      invuln: 0,
      starTimer: 0,
      stompCombo: 0,
      walkPhase: 0,
      hidden: false,
      ride: null,
      prevBottom: GROUND_Y,
    };
    cameraX = 0;
    if (power === 'big' || power === 'fire') growPlayer(power);
  }

  function beginLevel(index, run) {
    audio.unlock();
    currentLevelIndex = clamp(Math.floor(Number(index) || 0), 0, LEVELS.length - 1);
    const data =
      normalizeRun({
        level: currentLevelIndex,
        score: run && run.score,
        coins: run && run.coins,
        lives: run && run.lives,
        power: run && run.power,
      }) || { level: currentLevelIndex, score: 0, coins: 0, lives: 3, power: 'small' };
    currentLevelIndex = data.level;
    const def = applyLevelGeometry(LEVELS[currentLevelIndex]);
    applyTheme(def.theme);
    score = data.score;
    coins = data.coins;
    lives = data.lives;
    levelTime = def.time || 400;
    timeAcc = 0;
    clearInfo = null;
    buildLevel(def);
    resetPlayer(data.power);
    saveRun(currentLevelIndex, score, coins, lives, player.power);
    state = 'intro';
    introTimer = INTRO_TIME;
    showOverlay(null);
    clearInputPressed();
    audio.stopMusic();
    accumulator = 0;
  }

  function startNewRun() {
    beginLevel(0, { score: 0, coins: 0, lives: 3, power: 'small' });
  }

  function continueSavedRun() {
    const run = savedRun ? normalizeRun(savedRun) : null;
    if (run) beginLevel(run.level, run);
    else startNewRun();
  }

  function advanceToNextLevel() {
    if (state !== 'levelclear') return;
    const run = savedRun ? normalizeRun(savedRun) : null;
    if (!run) return;
    beginLevel(run.level, run);
  }

  function finishIntro() {
    if (state !== 'intro') return;
    state = 'playing';
    timeAcc = 0;
    clearInputPressed();
    audio.startMusic(currentMusicTrack());
  }

  function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    showOverlay('paused');
    audio.pauseMusic();
    clearInputPressed();
    audio.sfx('pause');
  }

  function resumeGame() {
    if (state !== 'paused') return;
    state = 'playing';
    showOverlay(null);
    clearInputPressed();
    audio.startMusic(currentMusicTrack());
    accumulator = 0;
  }

  function togglePause() {
    if (state === 'playing') pauseGame();
    else if (state === 'paused') resumeGame();
  }

  // -------------------------------------------------------------------------
  // Camera / time / movement
  // -------------------------------------------------------------------------

  function updateCamera() {
    const target = player.x + player.w / 2 - 112;
    cameraX = Math.max(cameraX, clamp(target, 0, MAX_CAMERA));
  }

  function tickTime(dt) {
    timeAcc += dt;
    while (timeAcc >= TIME_TICK) {
      timeAcc -= TIME_TICK;
      if (levelTime > 0) {
        levelTime -= 1;
        if (levelTime <= 0) {
          levelTime = 0;
          die('time');
          return;
        }
      }
    }
  }

  function movePlayerX(dt) {
    const p = player;
    p.x += p.vx * dt;
    if (p.vx > 0) {
      const c = Math.floor((p.x + p.w - 0.001) / TILE);
      const rTop = Math.floor(p.y / TILE);
      const rBottom = Math.floor((p.y + p.h - 0.001) / TILE);
      for (let r = rTop; r <= rBottom; r++) {
        if (solidAt(c, r)) {
          p.x = c * TILE - p.w;
          p.vx = 0;
          break;
        }
      }
    } else if (p.vx < 0) {
      const c = Math.floor(p.x / TILE);
      const rTop = Math.floor(p.y / TILE);
      const rBottom = Math.floor((p.y + p.h - 0.001) / TILE);
      for (let r = rTop; r <= rBottom; r++) {
        if (solidAt(c, r)) {
          p.x = (c + 1) * TILE;
          p.vx = 0;
          break;
        }
      }
    }
  }

  function movePlayerY(dt) {
    const p = player;
    const rising = p.vy < 0;
    const gravity = rising ? (held('jump') ? GRAV_JUMP : GRAV_JUMP_RELEASED) : GRAV_FALL;
    p.vy = Math.min(p.vy + gravity * dt, MAX_FALL);
    p.y += p.vy * dt;
    p.grounded = false;

    if (p.vy > 0) {
      const r = Math.floor((p.y + p.h - 0.001) / TILE);
      const cLeft = Math.floor(p.x / TILE);
      const cRight = Math.floor((p.x + p.w - 0.001) / TILE);
      for (let c = cLeft; c <= cRight; c++) {
        if (solidAt(c, r)) {
          p.y = r * TILE - p.h;
          p.vy = 0;
          p.grounded = true;
          break;
        }
      }
    } else if (p.vy < 0) {
      const r = Math.floor(p.y / TILE);
      const cLeft = Math.floor(p.x / TILE);
      const cRight = Math.floor((p.x + p.w - 0.001) / TILE);
      let hitCol = -1;
      let closest = Infinity;
      for (let c = cLeft; c <= cRight; c++) {
        if (solidAt(c, r, true)) {
          const dist = Math.abs(c * TILE + TILE / 2 - (p.x + p.w / 2));
          if (dist < closest) {
            closest = dist;
            hitCol = c;
          }
        }
      }
      if (hitCol >= 0) {
        p.y = (r + 1) * TILE;
        p.vy = 0;
        hitBlock(hitCol, r);
      }
    }
  }

  function pushPlayerOutOfCeiling(p) {
    for (let i = 0; i < BIG_H; i++) {
      const r = Math.floor(p.y / TILE);
      let hit = false;
      const cLeft = Math.floor(p.x / TILE);
      const cRight = Math.floor((p.x + p.w - 0.001) / TILE);
      for (let c = cLeft; c <= cRight; c++) {
        if (solidAt(c, r)) {
          hit = true;
          break;
        }
      }
      if (!hit) break;
      p.y += 1;
    }
  }

  function growPlayer(newPower) {
    const p = player;
    const wasBig = p.power !== 'small';
    const willBeBig = newPower !== 'small';
    if (!wasBig && willBeBig) {
      p.w = BIG_W;
      p.h = BIG_H;
      p.y -= BIG_H - SMALL_H;
      p.x -= (BIG_W - SMALL_W) / 2;
      pushPlayerOutOfCeiling(p);
    } else if (wasBig && !willBeBig) {
      p.w = SMALL_W;
      p.h = SMALL_H;
      p.y += BIG_H - SMALL_H;
      p.x += (BIG_W - SMALL_W) / 2;
    }
    p.power = newPower;
  }

  function bouncePlayer() {
    player.vy = held('jump') ? -385 : -310;
    player.grounded = false;
    player.coyote = 0;
  }

  function nextStompScore() {
    const table = [100, 200, 400, 800, 1600, 3200, 5000];
    const value = table[Math.min(player.stompCombo, table.length - 1)];
    player.stompCombo += 1;
    return value;
  }

  function hurtPlayer() {
    if (state !== 'playing') return;
    const p = player;
    if (p.invuln > 0 || p.starTimer > 0) return;
    if (p.power !== 'small') {
      p.power = 'small';
      p.w = SMALL_W;
      p.h = SMALL_H;
      p.y += BIG_H - SMALL_H;
      p.x += (BIG_W - SMALL_W) / 2;
      p.invuln = 2;
      p.starTimer = 0;
      p.grounded = false;
      p.vy = -180;
      spawnSparkles(p.x + p.w / 2, p.y + p.h / 2, ['#fff7e6', '#ffd23e'], 10);
      audio.sfx('powerdown');
    } else {
      die('hit');
    }
  }

  function die(reason) {
    if (state !== 'playing') return;
    state = 'dying';
    deathTimer = reason === 'pit' ? 1.6 : DEATH_TIME;
    const p = player;
    p.vx = 0;
    p.vy = reason === 'pit' ? -140 : -430;
    p.grounded = false;
    p.starTimer = 0;
    p.invuln = 0;
    p.jumpBuffer = 0;
    p.coyote = 0;
    audio.stopMusic();
    audio.sfx('die');
    clearInputPressed();
  }

  function resolveDeath() {
    lives -= 1;
    if (lives > 0) {
      clearInfo = null;
      beginLevel(currentLevelIndex, {
        score,
        coins,
        lives,
        power: 'small',
      });
    } else {
      lives = 0;
      state = 'gameover';
      updateBest();
      clearSavedRun();
      audio.stopMusic();
      audio.sfx('gameover');
      showOverlay('gameover');
      clearInputPressed();
    }
  }

  function updateIntro(dt) {
    introTimer -= dt;
    if (introTimer <= 0 || input.jumpPressed) finishIntro();
  }

  function updateDying(dt) {
    const p = player;
    p.vy = Math.min(p.vy + GRAV_FALL * dt, MAX_FALL);
    p.y += p.vy * dt;
    deathTimer -= dt;
    if (deathTimer <= 0) resolveDeath();
  }

  // -------------------------------------------------------------------------
  // Entity movement helpers
  // -------------------------------------------------------------------------

  function moveEntityX(e, dt) {
    e.x += e.vx * dt;
    let hit = false;
    if (e.vx > 0) {
      const c = Math.floor((e.x + e.w - 0.001) / TILE);
      const rTop = Math.floor(e.y / TILE);
      const rBottom = Math.floor((e.y + e.h - 0.001) / TILE);
      for (let r = rTop; r <= rBottom; r++) {
        if (solidAt(c, r)) {
          e.x = c * TILE - e.w;
          hit = true;
          break;
        }
      }
    } else if (e.vx < 0) {
      const c = Math.floor(e.x / TILE);
      const rTop = Math.floor(e.y / TILE);
      const rBottom = Math.floor((e.y + e.h - 0.001) / TILE);
      for (let r = rTop; r <= rBottom; r++) {
        if (solidAt(c, r)) {
          e.x = (c + 1) * TILE;
          hit = true;
          break;
        }
      }
    }
    return hit;
  }

  function moveEntityY(e, dt) {
    e.vy = Math.min(e.vy + GRAV_ENTITY * dt, MAX_FALL_ENTITY);
    e.y += e.vy * dt;
    let landed = false;
    if (e.vy > 0) {
      const r = Math.floor((e.y + e.h - 0.001) / TILE);
      const cLeft = Math.floor(e.x / TILE);
      const cRight = Math.floor((e.x + e.w - 0.001) / TILE);
      for (let c = cLeft; c <= cRight; c++) {
        if (solidAt(c, r)) {
          e.y = r * TILE - e.h;
          e.vy = 0;
          landed = true;
          break;
        }
      }
    } else if (e.vy < 0) {
      const r = Math.floor(e.y / TILE);
      const cLeft = Math.floor(e.x / TILE);
      const cRight = Math.floor((e.x + e.w - 0.001) / TILE);
      for (let c = cLeft; c <= cRight; c++) {
        if (solidAt(c, r)) {
          e.y = (r + 1) * TILE;
          e.vy = 0;
          break;
        }
      }
    }
    return landed;
  }

  // -------------------------------------------------------------------------
  // Scoring, popups, particles
  // -------------------------------------------------------------------------

  function showPopup(text, x, y, duration = 0.85) {
    popups.push({ text: String(text), x, y, t: 0, dur: duration });
  }

  function addScore(points, x, y, label) {
    score += points;
    if (x !== undefined && x !== null) {
      showPopup(label || String(points), x, y);
    }
  }

  function giveCoin() {
    coins += 1;
    if (coins >= 100) {
      coins -= 100;
      lives += 1;
      showPopup('1UP', player.x + player.w / 2, player.y - 4);
      audio.sfx('oneup');
    }
  }

  function spawnSparkles(x, y, colors, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 30 + Math.random() * 120;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        gravity: 220,
        t: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        size: 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: 'spark',
      });
    }
  }

  function spawnBurst(x, y, colors, count = 8, speed = 130) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.9);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * s,
        vy: Math.sin(angle) * s - 50,
        gravity: 900,
        t: 0,
        maxLife: 0.35 + Math.random() * 0.35,
        size: 2 + Math.floor(Math.random() * 2),
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: 'square',
      });
    }
  }

  function updateEffects(dt) {
    for (const p of particles) {
      p.t += dt;
      if (p.t >= p.maxLife) continue;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    particles = particles.filter((p) => p.t < p.maxLife);

    for (const pop of popups) pop.t += dt;
    popups = popups.filter((pop) => pop.t < pop.dur);

    for (const cp of coinPops) {
      cp.t += dt;
      cp.vy += 1500 * dt;
      cp.y += cp.vy * dt;
    }
    coinPops = coinPops.filter((cp) => cp.t < cp.dur);
  }

  // -------------------------------------------------------------------------
  // Blocks
  // -------------------------------------------------------------------------

  function addBump(col, row) {
    bumpMap.set(tileKey(col, row), { t: 0, dur: 0.16 });
  }

  function updateBumps(dt) {
    for (const [k, b] of bumpMap) {
      b.t += dt;
      if (b.t >= b.dur) bumpMap.delete(k);
    }
  }

  function bumpOffset(col, row) {
    const b = bumpMap.get(tileKey(col, row));
    if (!b) return 0;
    return -Math.round(Math.sin(Math.PI * Math.min(1, b.t / b.dur)) * 4);
  }

  function breakBrick(col, row) {
    map[row][col] = T.EMPTY;
    blockMeta.delete(tileKey(col, row));
    bumpMap.delete(tileKey(col, row));
    const cx = col * TILE + TILE / 2;
    const cy = row * TILE + TILE / 2;
    for (let i = 0; i < 6; i++) {
      particles.push({
        x: cx,
        y: cy,
        vx: (Math.random() - 0.5) * 190,
        vy: -120 - Math.random() * 190,
        gravity: 1350,
        t: 0,
        maxLife: 0.65 + Math.random() * 0.35,
        size: 2 + Math.floor(Math.random() * 2),
        color: i % 2 ? C.brickBase : C.brickLight,
        shape: 'square',
      });
    }
    addScore(50);
    audio.sfx('brick');
  }

  function spawnCoinPop(col, row) {
    coinPops.push({
      x: col * TILE + TILE / 2,
      y: row * TILE - 2,
      vy: -300,
      t: 0,
      dur: 0.42,
    });
    giveCoin();
    addScore(200);
    audio.sfx('coin');
  }

  function makeItem(kind, col, row) {
    return {
      kind,
      x: col * TILE + 1,
      y: row * TILE + 2,
      w: 14,
      h: 14,
      vx: 0,
      vy: 0,
      emerge: 0,
      blockTop: row * TILE,
      active: false,
      dead: false,
      bob: Math.random() * Math.PI * 2,
    };
  }

  function spawnBlockContent(col, row, content) {
    if (content === 'coin') {
      spawnCoinPop(col, row);
      return;
    }
    if (content === 'power') {
      content = player.power === 'small' ? 'mushroom' : 'flower';
    }
    if (content === 'mushroom' || content === 'flower' || content === 'star' || content === '1up') {
      items.push(makeItem(content, col, row));
      audio.sfx('sprout');
    }
  }

  function bumpKillEnemies(col, row) {
    const wx = col * TILE;
    const topY = row * TILE;
    for (const e of enemies) {
      if (e.dead || !e.active) continue;
      if (e.type !== 'goomba' && e.type !== 'koopa') continue;
      if (e.state === 'squashed') continue;
      const feet = e.y + e.h;
      if (Math.abs(feet - topY) > 8) continue;
      if (e.x + e.w <= wx || e.x >= wx + TILE) continue;
      defeatEnemy(e, 100, e.x + e.w / 2, e.y);
    }
  }

  function hitBlock(col, row) {
    const id = map[row][col];
    const k = tileKey(col, row);
    const meta = blockMeta.get(k);

    if (id === T.HIDDEN) {
      map[row][col] = T.USED;
      addBump(col, row);
      const content = meta ? meta.content : '1up';
      blockMeta.delete(k);
      spawnBlockContent(col, row, content);
      bumpKillEnemies(col, row);
      return;
    }

    if (id === T.QUESTION) {
      map[row][col] = T.USED;
      blockMeta.delete(k);
      addBump(col, row);
      const content = meta ? meta.content : 'coin';
      spawnBlockContent(col, row, content);
      bumpKillEnemies(col, row);
      return;
    }

    if (id === T.BRICK) {
      if (meta && meta.content === 'multi') {
        addBump(col, row);
        meta.coinsLeft -= 1;
        if (meta.coinsLeft <= 0) {
          map[row][col] = T.USED;
          blockMeta.delete(k);
        }
        spawnCoinPop(col, row);
        bumpKillEnemies(col, row);
        return;
      }
      if (meta && (meta.content === 'star' || meta.content === '1up')) {
        map[row][col] = T.USED;
        blockMeta.delete(k);
        addBump(col, row);
        spawnBlockContent(col, row, meta.content);
        bumpKillEnemies(col, row);
        return;
      }
      if (player.power !== 'small') {
        breakBrick(col, row);
        return;
      }
      addBump(col, row);
      audio.sfx('bump');
      bumpKillEnemies(col, row);
      return;
    }

    // Used blocks and hard staircase blocks.
    addBump(col, row);
    audio.sfx('bump');
    bumpKillEnemies(col, row);
  }

  // -------------------------------------------------------------------------
  // Player update
  // -------------------------------------------------------------------------

  function updateMovers(dt) {
    for (const m of movers) {
      if (!m.range) {
        m.dx = 0;
        continue;
      }
      m.t += dt * m.speed;
      const nextX = m.baseX + m.range * 0.5 * (1 - Math.cos(m.t));
      m.dx = nextX - m.x;
      m.x = nextX;
    }
  }

  function updatePlayer(dt) {
    const p = player;
    // Carry a rider with the platform's current horizontal step. If the edge
    // has moved out from under him, drop the reference and let gravity decide.
    if (p.ride) {
      if (
        !p.grounded ||
        Math.abs(p.y + p.h - p.ride.y) > 2 ||
        p.x + p.w <= p.ride.x + 1 ||
        p.x >= p.ride.x + p.ride.w - 1
      ) {
        p.ride = null;
      } else {
        p.x += p.ride.dx;
      }
    }
    p.prevBottom = p.y + p.h;

    if (input.jumpPressed) p.jumpBuffer = JUMP_BUFFER;
    p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
    if (p.jumpBuffer > 0 && (p.grounded || p.coyote > 0)) {
      p.vy = JUMP_V;
      p.grounded = false;
      p.coyote = 0;
      p.jumpBuffer = 0;
      p.ride = null;
      audio.sfx('jump');
    }

    const dir = (held('right') ? 1 : 0) - (held('left') ? 1 : 0);
    if (dir !== 0) {
      p.facing = dir;
      const running = held('run');
      const maxSpeed = running ? MOVE.run : MOVE.walk;
      const accel = p.grounded ? (running ? MOVE.runAccel : MOVE.walkAccel) : MOVE.airAccel;
      if (p.vx === 0 || Math.sign(p.vx) === dir) {
        if (Math.abs(p.vx) < maxSpeed) {
          p.vx = approach(p.vx, dir * maxSpeed, accel * dt);
        } else if (Math.abs(p.vx) > maxSpeed) {
          p.vx = approach(p.vx, dir * maxSpeed, MOVE.friction * 0.55 * dt);
        }
      } else {
        p.vx = approach(
          p.vx,
          dir * maxSpeed,
          (p.grounded ? MOVE.turn : MOVE.airAccel) * dt
        );
      }
    } else {
      p.vx = approach(p.vx, 0, (p.grounded ? MOVE.friction : MOVE.airFriction) * dt);
    }

    movePlayerX(dt);
    movePlayerY(dt);

    // One-way landing on the moving cloud / stone platforms.
    if (p.vy >= 0 && movers.length) {
      let landed = null;
      for (const m of movers) {
        if (p.x + p.w <= m.x + 2 || p.x >= m.x + m.w - 2) continue;
        if (p.prevBottom <= m.y + 6 && p.y + p.h >= m.y) {
          if (!landed || m.y < landed.y) landed = m;
        }
      }
      if (landed) {
        p.y = landed.y - p.h;
        p.vy = 0;
        p.grounded = true;
        p.ride = landed;
      } else if (p.ride) {
        p.ride = null;
      }
    } else if (p.ride) {
      p.ride = null;
    }

    p.coyote = p.grounded ? COYOTE_TIME : Math.max(0, p.coyote - dt);

    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.starTimer > 0) {
      p.starTimer = Math.max(0, p.starTimer - dt);
      if (p.starTimer === 0) {
        spawnSparkles(p.x + p.w / 2, p.y + p.h / 2, ['#ffd23e', '#fff7e6'], 8);
      }
    }

    if (p.grounded) p.stompCombo = 0;
    if (p.grounded && Math.abs(p.vx) > 15) {
      p.walkPhase += Math.abs(p.vx) * dt * 0.055;
    } else if (Math.abs(p.vx) < 5) {
      p.walkPhase = 0;
    }
  }

  // -------------------------------------------------------------------------
  // Items
  // -------------------------------------------------------------------------

  function updateItems(dt) {
    for (const it of items) {
      if (it.dead) continue;
      if (it.emerge < 1) {
        it.emerge = Math.min(1, it.emerge + dt / 0.48);
        it.y = it.blockTop + 2 - 16 * it.emerge;
        if (it.emerge >= 1) {
          it.y = it.blockTop - 14;
          it.active = true;
          if (it.kind === 'mushroom' || it.kind === '1up') {
            it.vx = ITEM_SPEED;
          } else if (it.kind === 'star') {
            it.vx = STAR_SPEED;
            it.vy = -210;
          }
        }
        continue;
      }
      if (it.kind === 'flower') {
        it.bob += dt;
        continue;
      }
      const hitX = moveEntityX(it, dt);
      if (hitX) it.vx = -it.vx;
      const landed = moveEntityY(it, dt);
      if (it.kind === 'star' && landed) it.vy = STAR_BOUNCE;
      if (it.y > VIEW_H + 48 || it.x + it.w < cameraX - 80) it.dead = true;
    }
    items = items.filter((it) => !it.dead);
  }

  function collectItem(it) {
    const cx = it.x + it.w / 2;
    const cy = it.y + it.h / 2;
    if (it.kind === '1up') {
      lives += 1;
      showPopup('1UP', cx, it.y - 4);
      spawnSparkles(cx, cy, ['#7ed957', '#fff7e6', '#ffd23e'], 12);
      audio.sfx('oneup');
      return;
    }
    if (it.kind === 'star') {
      player.starTimer = STAR_DURATION;
      addScore(1000, cx, it.y - 4);
      spawnSparkles(cx, cy, ['#ffd23e', '#fff7e6', '#ff9f1c'], 16);
      audio.sfx('star');
      return;
    }
    if (it.kind === 'flower') {
      if (player.power !== 'fire') growPlayer('fire');
      addScore(1000, cx, it.y - 4);
      spawnSparkles(cx, cy, ['#ff7a45', '#ffd23e', '#fff7e6'], 14);
      audio.sfx('powerup');
      return;
    }
    if (it.kind === 'mushroom') {
      if (player.power === 'small') growPlayer('big');
      addScore(1000, cx, it.y - 4);
      spawnSparkles(cx, cy, ['#ff6a4d', '#fff7e6', '#ffd23e'], 14);
      audio.sfx('powerup');
    }
  }

  function handleItemPickups() {
    for (const it of items) {
      if (it.dead || !it.active) continue;
      if (overlaps(player, it)) {
        collectItem(it);
        it.dead = true;
      }
    }
    items = items.filter((it) => !it.dead);
  }

  // -------------------------------------------------------------------------
  // Enemies and plants
  // -------------------------------------------------------------------------

  function spawnGhostBurst(x, y) {
    spawnBurst(x, y, ['#ffd23e', '#fff7e6', '#ff8a3d'], 9, 150);
  }

  function defeatEnemy(e, points, x, y, silent = false) {
    if (e.dead) return;
    e.dead = true;
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    spawnGhostBurst(cx, cy);
    if (points) addScore(points, cx, e.y + 2);
    if (!silent) audio.sfx('kick');
  }

  function killPlant(pl) {
    if (pl.dead) return;
    pl.dead = true;
    spawnGhostBurst(pl.x, pl.topY - 18);
    addScore(200, pl.x, pl.topY - 22);
    audio.sfx('kick');
  }

  function stompGoomba(e) {
    e.state = 'squashed';
    e.squashTimer = 0.42;
    e.vx = 0;
    e.vy = 0;
    const pts = nextStompScore();
    addScore(pts, e.x + e.w / 2, e.y);
    bouncePlayer();
    audio.sfx('stomp');
  }

  function convertKoopaToShell(e) {
    const oldH = e.h;
    e.type = 'shell';
    e.state = 'idle';
    e.w = 14;
    e.h = 12;
    e.x -= 1;
    e.y += oldH - 12;
    e.vx = 0;
    e.vy = 0;
    e.dir = 1;
    e.anim = 0;
    e.shellGrace = 0.18;
  }

  function kickShell(e) {
    const dir = player.x + player.w / 2 < e.x + e.w / 2 ? 1 : -1;
    e.vx = dir * SHELL_SPEED;
    e.dir = dir;
    e.state = 'moving';
    e.shellGrace = 0.22;
    addScore(100, e.x + e.w / 2, e.y - 4);
    audio.sfx('kick');
  }

  function plantHitbox(pl) {
    if (!pl || pl.dead || pl.emerge < 0.55) return null;
    const h = 22 * pl.emerge;
    return { x: pl.x - 6, y: pl.topY - h, w: 12, h };
  }

  function updatePlants(dt) {
    const pcx = player.x + player.w / 2;
    for (const pl of plants) {
      if (pl.dead) continue;
      const near = Math.abs(pcx - pl.x) < 46;
      if (pl.phase === 'hidden') {
        if (!near) {
          pl.timer -= dt;
          if (pl.timer <= 0) pl.phase = 'rising';
        }
      } else if (pl.phase === 'rising') {
        pl.emerge = Math.min(1, pl.emerge + dt / 0.5);
        if (pl.emerge >= 1) {
          pl.phase = 'out';
          pl.timer = 1.25;
        }
      } else if (pl.phase === 'out') {
        pl.timer -= dt;
        if (pl.timer <= 0) pl.phase = 'lowering';
      } else if (pl.phase === 'lowering') {
        pl.emerge = Math.max(0, pl.emerge - dt / 0.45);
        if (pl.emerge <= 0) {
          pl.phase = 'hidden';
          pl.timer = 1.0 + (pl.pipe.col % 5) * 0.2;
        }
      }
    }
  }

  function updateEnemies(dt) {
    for (const e of enemies) {
      if (e.dead) continue;

      if (e.state === 'squashed') {
        if (e.active) {
          e.squashTimer -= dt;
          if (e.squashTimer <= 0) e.dead = true;
        }
        continue;
      }

      if (!e.active) {
        if (e.x < cameraX + VIEW_W + 48 && e.x + e.w > cameraX - 24) e.active = true;
        else continue;
      }

      if (e.x + e.w < cameraX - 96) {
        e.dead = true;
        continue;
      }

      e.anim += dt;
      if (e.shellGrace > 0) e.shellGrace = Math.max(0, e.shellGrace - dt);

      if (e.type === 'goomba' || e.type === 'koopa' || e.type === 'spiny') {
        const speed = e.type === 'koopa' ? KOOPA_SPEED : e.type === 'spiny' ? SPINY_SPEED : GOOMBA_SPEED;
        e.vx = e.dir * speed;
        const hitX = moveEntityX(e, dt);
        if (hitX) {
          e.dir *= -1;
          e.vx = e.dir * speed;
        }
        moveEntityY(e, dt);
      } else if (e.type === 'shell') {
        if (e.state === 'moving') {
          const hitX = moveEntityX(e, dt);
          if (hitX) {
            e.vx = -e.vx;
            e.dir = Math.sign(e.vx) || e.dir;
          }
        }
        moveEntityY(e, dt);
      }

      if (e.y > VIEW_H + 48) e.dead = true;
    }

    // Moving shells knock out other walkers.
    for (const sh of enemies) {
      if (sh.dead || !sh.active || sh.type !== 'shell' || sh.state !== 'moving') continue;
      for (const other of enemies) {
        if (other === sh || other.dead || !other.active) continue;
        if (other.type !== 'goomba' && other.type !== 'koopa' && other.type !== 'spiny') continue;
        if (other.state === 'squashed') continue;
        if (overlaps(sh, other)) defeatEnemy(other, 200, other.x + other.w / 2, other.y);
      }
    }

    enemies = enemies.filter((e) => !e.dead);
  }

  function handleEnemyCollisions() {
    const p = player;
    for (const e of enemies) {
      if (e.dead || !e.active) continue;
      if (e.type === 'goomba' && e.state === 'squashed') continue;
      if (!overlaps(p, e)) continue;

      if (p.starTimer > 0) {
        defeatEnemy(e, 200, e.x + e.w / 2, e.y);
        continue;
      }

      const stomp = p.vy > 0 && p.prevBottom <= e.y + 8;

      if (e.type === 'goomba') {
        if (stomp) {
          stompGoomba(e);
        } else {
          hurtPlayer();
        }
      } else if (e.type === 'koopa') {
        if (stomp) {
          convertKoopaToShell(e);
          const pts = nextStompScore();
          addScore(pts, e.x + e.w / 2, e.y);
          bouncePlayer();
          audio.sfx('stomp');
        } else {
          hurtPlayer();
        }
      } else if (e.type === 'spiny') {
        // Spinies are covered in spikes: never stomp-safe. Fireballs, shells
        // and a star still deal with them.
        hurtPlayer();
      } else if (e.type === 'shell') {
        if (stomp) {
          if (e.state === 'moving') {
            e.vx = 0;
            e.state = 'idle';
          }
          e.shellGrace = Math.max(e.shellGrace, 0.12);
          const pts = nextStompScore();
          addScore(pts, e.x + e.w / 2, e.y);
          bouncePlayer();
          audio.sfx('stomp');
        } else if (e.shellGrace > 0) {
          // Ignore the few frames right after a stomp or a kick.
        } else if (e.state === 'idle') {
          kickShell(e);
        } else {
          hurtPlayer();
        }
      }

      if (state !== 'playing') return;
    }

    for (const pl of plants) {
      if (pl.dead) continue;
      const box = plantHitbox(pl);
      if (!box || !overlaps(p, box)) continue;
      if (p.starTimer > 0) {
        killPlant(pl);
        continue;
      }
      hurtPlayer();
      if (state !== 'playing') return;
    }
  }

  // -------------------------------------------------------------------------
  // Fireballs
  // -------------------------------------------------------------------------

  function spawnFireball() {
    const p = player;
    const dir = p.facing || 1;
    fireballs.push({
      x: p.x + p.w / 2 + dir * 7 - 3.5,
      y: p.y + 10,
      w: 7,
      h: 7,
      vx: dir * 245,
      vy: 20,
      t: 0,
    });
    audio.sfx('fire');
  }

  function updateFireballs(dt) {
    const alive = [];
    for (const fb of fireballs) {
      fb.t += dt;
      fb.vy = Math.min(fb.vy + 1500 * dt, 520);

      // Horizontal collision
      fb.x += fb.vx * dt;
      let gone = false;
      const rTop = Math.floor(fb.y / TILE);
      const rBottom = Math.floor((fb.y + fb.h - 0.001) / TILE);
      if (fb.vx > 0) {
        const c = Math.floor((fb.x + fb.w - 0.001) / TILE);
        for (let r = rTop; r <= rBottom; r++) {
          if (!solidAt(c, r)) continue;
          if (map[r][c] === T.BRICK && !blockMeta.has(tileKey(c, r))) {
            breakBrick(c, r);
          }
          spawnBurst(fb.x + fb.w / 2, fb.y + fb.h / 2, ['#ffd23e', '#ff8a3d', '#fff7e6'], 5, 90);
          gone = true;
          break;
        }
      } else if (fb.vx < 0) {
        const c = Math.floor(fb.x / TILE);
        for (let r = rTop; r <= rBottom; r++) {
          if (!solidAt(c, r)) continue;
          if (map[r][c] === T.BRICK && !blockMeta.has(tileKey(c, r))) {
            breakBrick(c, r);
          }
          spawnBurst(fb.x + fb.w / 2, fb.y + fb.h / 2, ['#ffd23e', '#ff8a3d', '#fff7e6'], 5, 90);
          gone = true;
          break;
        }
      }
      if (gone) continue;

      // Vertical movement + bounce
      fb.y += fb.vy * dt;
      if (fb.vy > 0) {
        const r = Math.floor((fb.y + fb.h - 0.001) / TILE);
        const cLeft = Math.floor(fb.x / TILE);
        const cRight = Math.floor((fb.x + fb.w - 0.001) / TILE);
        for (let c = cLeft; c <= cRight; c++) {
          if (solidAt(c, r)) {
            fb.y = r * TILE - fb.h;
            fb.vy = -250;
            break;
          }
        }
      } else if (fb.vy < 0) {
        const r = Math.floor(fb.y / TILE);
        const cLeft = Math.floor(fb.x / TILE);
        const cRight = Math.floor((fb.x + fb.w - 0.001) / TILE);
        for (let c = cLeft; c <= cRight; c++) {
          if (solidAt(c, r)) {
            fb.y = (r + 1) * TILE;
            fb.vy = 0;
            break;
          }
        }
      }

      // Enemy hit
      let hitEnemy = false;
      for (const e of enemies) {
        if (e.dead || !e.active) continue;
        if (e.state === 'squashed') continue;
        if (!overlaps(fb, e)) continue;
        defeatEnemy(e, 200, e.x + e.w / 2, e.y);
        hitEnemy = true;
        break;
      }
      if (!hitEnemy) {
        for (const pl of plants) {
          if (pl.dead) continue;
          const box = plantHitbox(pl);
          if (box && overlaps(fb, box)) {
            killPlant(pl);
            hitEnemy = true;
            break;
          }
        }
      }
      if (
        !hitEnemy &&
        boss &&
        boss.active &&
        !boss.dead &&
        boss.state === 'walk' &&
        overlaps(fb, boss)
      ) {
        damageBoss(1);
        hitEnemy = true;
      }
      if (hitEnemy) {
        spawnBurst(fb.x + fb.w / 2, fb.y + fb.h / 2, ['#ffd23e', '#ff8a3d', '#fff7e6'], 6, 110);
        continue;
      }

      if (
        fb.t > 3.5 ||
        fb.x + fb.w < cameraX - 24 ||
        fb.x > cameraX + VIEW_W + 24
      ) {
        continue;
      }
      alive.push(fb);
    }
    fireballs = alive;
  }

  // -------------------------------------------------------------------------
  // Hazards — rotating fire bars
  // -------------------------------------------------------------------------

  function updateHazards(dt) {
    for (const h of hazards) h.angle += h.speed * dt;
  }

  function handleHazardCollisions() {
    if (state !== 'playing' || player.starTimer > 0) return;
    for (const h of hazards) {
      for (let i = 1; i <= h.length; i++) {
        const bx = h.x + Math.cos(h.angle) * i * TILE;
        const by = h.y + Math.sin(h.angle) * i * TILE;
        if (
          player.x < bx + 5 &&
          player.x + player.w > bx - 5 &&
          player.y < by + 5 &&
          player.y + player.h > by - 5
        ) {
          hurtPlayer();
          return;
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Bowser (final level boss)
  // -------------------------------------------------------------------------

  function spawnBossFireball() {
    if (!boss) return;
    const dir = boss.face || -1;
    bossFireballs.push({
      x: boss.x + (dir > 0 ? boss.w - 2 : -8),
      y: boss.y + 9,
      w: 10,
      h: 10,
      vx: dir * boss.fireSpeed,
      vy: 0,
      t: 0,
    });
    audio.sfx('bossfire');
  }

  function updateBossFalling(dt) {
    if (!boss) return;
    if (boss.fallDelay > 0) {
      boss.fallDelay -= dt;
      return;
    }
    boss.vy = Math.min((boss.vy || 0) + GRAV_FALL * dt, MAX_FALL);
    boss.y += boss.vy * dt;
    if (boss.y > VIEW_H + 50) boss.dead = true;
  }

  function updateBoss(dt) {
    if (!boss || boss.dead) return;
    if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);
    if (!boss.active) {
      if (boss.x < cameraX + VIEW_W + 40) {
        boss.active = true;
        boss.fireTimer = boss.firstShot;
      } else {
        return;
      }
    }
    if (boss.state === 'falling') {
      updateBossFalling(dt);
      return;
    }
    boss.anim += dt;
    boss.face = player.x + player.w / 2 < boss.x + boss.w / 2 ? -1 : 1;
    boss.x += boss.dir * boss.speed * dt;
    if (boss.x < boss.minX) {
      boss.x = boss.minX;
      boss.dir = 1;
    }
    if (boss.x + boss.w > boss.maxX) {
      boss.x = boss.maxX - boss.w;
      boss.dir = -1;
    }

    boss.fireTimer -= dt;
    if (boss.fireTimer <= 0) {
      const dx = Math.abs(player.x + player.w / 2 - (boss.x + boss.w / 2));
      if (dx < 280) {
        spawnBossFireball();
        boss.fireTimer = boss.fireMin + Math.random() * boss.fireSpread;
      } else {
        boss.fireTimer = 0.45;
      }
    }
  }

  function defeatBoss() {
    if (!boss || boss.dead || boss.state === 'falling') return;
    boss.hp = 0;
    boss.state = 'falling';
    boss.vy = -190;
    boss.fallDelay = 0;
    bossFireballs = [];
    spawnSparkles(boss.x + boss.w / 2, boss.y + 8, ['#ffd23e', '#fff7e6', '#ff7a45'], 20);
    addScore(1000, boss.x + boss.w / 2, boss.y - 8, '1000');
    audio.sfx('kick');
  }

  function damageBoss(amount = 1) {
    if (!boss || boss.dead || boss.state !== 'walk' || !boss.active) return;
    boss.hp = Math.max(0, boss.hp - amount);
    boss.hitFlash = 0.28;
    spawnSparkles(boss.x + boss.w / 2, boss.y + 6, ['#ffd23e', '#fff7e6', '#ff7a45'], 10);
    addScore(200, boss.x + boss.w / 2, boss.y - 4);
    audio.sfx('kick');
    if (boss.hp <= 0) defeatBoss();
  }

  function handleBossCollisions() {
    if (!boss || boss.dead || !boss.active || boss.state !== 'walk') return;
    if (!overlaps(player, boss)) return;
    if (player.starTimer > 0) {
      defeatBoss();
      return;
    }
    hurtPlayer();
  }

  function updateBossFireballs(dt) {
    const alive = [];
    for (const fb of bossFireballs) {
      fb.t += dt;
      fb.x += fb.vx * dt;
      fb.y += fb.vy * dt;
      if (fb.x + fb.w < cameraX - 24 || fb.x > cameraX + VIEW_W + 24 || fb.t > 5) {
        continue;
      }
      if (
        player.x < fb.x + fb.w &&
        player.x + player.w > fb.x &&
        player.y < fb.y + fb.h &&
        player.y + player.h > fb.y
      ) {
        spawnBurst(fb.x + fb.w / 2, fb.y + fb.h / 2, ['#ffd23e', '#ff7a45', '#fff7e6'], 6, 90);
        hurtPlayer();
        continue;
      }
      alive.push(fb);
    }
    bossFireballs = alive;
  }

  // -------------------------------------------------------------------------
  // Level-ending cutscenes (pipe exit / collapsed Bowser bridge)
  // -------------------------------------------------------------------------

  function startPipeExit() {
    if (state !== 'playing') return;
    state = 'exit';
    cutsceneTimer = 0.85;
    const p = player;
    p.vx = 0;
    p.vy = 0;
    p.hidden = true;
    p.grounded = true;
    const exitPipe = pipes.find((pipe) => pipe.exit);
    if (exitPipe) {
      spawnSparkles(
        exitPipe.col * TILE + 6,
        GROUND_Y - 16,
        ['#7bea61', '#c8ffb3', '#fff7e6'],
        12
      );
    }
    audio.stopMusic();
    audio.sfx('pipe');
    clearInputPressed();
  }

  function updateExitCutscene(dt) {
    cutsceneTimer -= dt;
    if (cutsceneTimer <= 0) finishLevel();
  }

  function startBossClear() {
    if (state !== 'playing' || !axe) return;
    axe.taken = true;
    state = 'bossfall';
    cutsceneTimer = 0;
    const p = player;
    p.vx = 0;
    p.vy = 0;
    p.facing = 1;
    p.grounded = true;
    p.y = GROUND_Y - p.h;
    updateCamera();
    bossFireballs = [];
    if (boss && !boss.dead && boss.state !== 'falling') {
      boss.fallDelay = 0.35;
      boss.vy = 0;
    }

    const cols = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (map[r][c] === T.BRIDGE) cols.push({ c, r });
      }
    }
    cols.sort((a, b) => a.c - b.c || a.r - b.r);
    bridgeCollapse = { active: true, t: 0, index: 0, cols };
    audio.stopMusic();
    audio.sfx('collapse');
    audio.sfx('flag');
    clearInputPressed();
  }

  function updateBossCutscene(dt) {
    cutsceneTimer += dt;
    if (bridgeCollapse.active) {
      bridgeCollapse.t += dt;
      while (
        bridgeCollapse.index < bridgeCollapse.cols.length &&
        bridgeCollapse.t >= bridgeCollapse.index * 0.036
      ) {
        const { c, r } = bridgeCollapse.cols[bridgeCollapse.index];
        if (map[r][c] === T.BRIDGE) {
          map[r][c] = T.EMPTY;
          const cx = c * TILE + TILE / 2;
          const cy = r * TILE + 6;
          for (let i = 0; i < 3; i++) {
            particles.push({
              x: cx + (Math.random() - 0.5) * 12,
              y: cy,
              vx: (Math.random() - 0.5) * 60,
              vy: 30 + Math.random() * 120,
              gravity: 900,
              t: 0,
              maxLife: 0.5 + Math.random() * 0.4,
              size: 2 + Math.floor(Math.random() * 2),
              color: i === 0 ? '#d89a55' : '#a8672c',
              shape: 'square',
            });
          }
          if (bridgeCollapse.index % 3 === 0) audio.sfx('bump');
        }
        bridgeCollapse.index += 1;
      }
    }
    if (boss && !boss.dead) {
      if (boss.state !== 'falling') {
        boss.state = 'falling';
        boss.vy = -60;
      }
      updateBossFalling(dt);
    }
    if (cutsceneTimer > 1.85) finishLevel();
  }

  // -------------------------------------------------------------------------
  // Flag sequence and level clear
  // -------------------------------------------------------------------------

  function startFlagSequence() {
    if (state !== 'playing' || getLevelDef().goalType !== 'flag') return;
    const p = player;
    state = 'flag';
    const grabY = p.y + p.h;
    let pts = 100;
    if (grabY <= 78) pts = 5000;
    else if (grabY <= 110) pts = 2000;
    else if (grabY <= 142) pts = 800;
    else if (grabY <= 174) pts = 400;
    addScore(pts, p.x + p.w / 2, Math.max(34, p.y - 4));
    p.vx = 0;
    p.vy = 0;
    p.grounded = false;
    p.jumpBuffer = 0;
    p.coyote = 0;
    p.facing = 1;
    p.stompCombo = 0;
    p.x = FLAG_X - p.w - 1;
    flag.active = true;
    flag.phase = 'slide';
    flag.wait = 0;
    flag.bannerTarget = FLAG_BANNER_END_Y;
    flag.playerTargetY = GROUND_Y - p.h;
    fireballs = [];
    audio.stopMusic();
    audio.sfx('flag');
  }

  function updateFlag(dt) {
    const p = player;

    if (flag.phase === 'slide') {
      p.y = Math.min(flag.playerTargetY, p.y + 105 * dt);
      flag.bannerY = Math.min(flag.bannerTarget, flag.bannerY + 115 * dt);
      if (
        p.y >= flag.playerTargetY - 0.01 &&
        flag.bannerY >= flag.bannerTarget - 0.01
      ) {
        p.y = flag.playerTargetY;
        flag.bannerY = flag.bannerTarget;
        flag.phase = 'walk';
        flag.wait = 0.22;
      }
      updateCamera();
      return;
    }

    if (flag.phase === 'walk') {
      if (flag.wait > 0) {
        flag.wait -= dt;
        updateCamera();
        return;
      }
      p.y = flag.playerTargetY;
      p.grounded = true;
      p.facing = 1;
      p.walkPhase += 78 * dt * 0.055;
      p.x += 78 * dt;
      if (p.x + p.w / 2 >= DOOR_CENTER_X) {
        p.hidden = true;
        flag.phase = 'enter';
        flag.wait = 0.55;
      }
      updateCamera();
      return;
    }

    if (flag.phase === 'enter') {
      flag.wait -= dt;
      updateCamera();
      if (flag.wait <= 0) finishLevel();
    }
  }

  function finishLevel() {
    const bonus = Math.max(0, levelTime) * 50;
    score += bonus;
    const def = getLevelDef();
    const world = levelWorld(def);
    const worldLevels = getWorldLevels(world);
    const lastWorldLabel = worldLevels.length ? worldLevels[worldLevels.length - 1].label : def.label;
    const isWorldFinal = def.label === lastWorldLabel;
    const isFinal = currentLevelIndex >= LEVELS.length - 1;
    let nextIndex = null;
    if (isWorldFinal) {
      clearWorldFlag(world);
      updateBest();
    }
    if (isFinal) {
      clearSavedRun();
    } else {
      nextIndex = currentLevelIndex + 1;
      saveRun(nextIndex, score, coins, lives, player.power);
    }
    clearInfo = {
      timeBonus: bonus,
      score,
      coins,
      time: levelTime,
      fromLabel: def.label,
      world,
      worldRange: worldRangeText(world),
      nextIndex,
      nextLabel: nextIndex === null ? null : LEVELS[nextIndex].label,
      isWorldFinal,
      isFinal,
    };
    flag.phase = 'done';
    flag.active = false;
    audio.stopMusic();
    audio.sfx('clear');
    clearInputPressed();
    if (isFinal) {
      state = 'victory';
      showOverlay('victory');
    } else {
      state = 'levelclear';
      showOverlay('levelclear');
    }
  }

  // -------------------------------------------------------------------------
  // Main gameplay update
  // -------------------------------------------------------------------------

  function updatePlaying(dt) {
    const def = getLevelDef();
    if (input.runPressed && player.power === 'fire' && fireballs.length < 2) {
      spawnFireball();
    }

    updateMovers(dt);
    updatePlayer(dt);
    updateCamera();

    updateItems(dt);
    updateEnemies(dt);
    updatePlants(dt);
    updateHazards(dt);
    updateFireballs(dt);
    if (def.goalType === 'boss') updateBoss(dt);
    updateBossFireballs(dt);

    handleItemPickups();
    handleEnemyCollisions();
    if (state !== 'playing') return;
    handleHazardCollisions();
    if (state !== 'playing') return;
    handleBossCollisions();
    if (state !== 'playing') return;

    tickTime(dt);
    if (state !== 'playing') return;

    if (isCastleTheme(def.theme)) {
      if (player.y + player.h > 238) {
        die('pit');
        return;
      }
    } else if (player.y > VIEW_H + 32) {
      die('pit');
      return;
    }

    if (axe && !axe.taken && overlaps(player, axe)) {
      startBossClear();
      return;
    }

    if (def.goalType === 'flag') {
      if (player.x + player.w >= FLAG_X - 3 && player.x < FLAG_X + 10) {
        startFlagSequence();
      }
    } else if (def.goalType === 'pipe') {
      const exitPipe = pipes.find((pipe) => pipe.exit);
      if (exitPipe && player.x + player.w >= exitPipe.col * TILE - 1) {
        startPipeExit();
      }
    }
  }

  function update(dt) {
    updateBumps(dt);
    updateEffects(dt);

    if (state === 'intro') updateIntro(dt);
    else if (state === 'playing') updatePlaying(dt);
    else if (state === 'dying') updateDying(dt);
    else if (state === 'flag') updateFlag(dt);
    else if (state === 'exit') updateExitCutscene(dt);
    else if (state === 'bossfall') updateBossCutscene(dt);

    input.jumpPressed = false;
    input.runPressed = false;
  }

  // -------------------------------------------------------------------------
  // Rendering — background
  // -------------------------------------------------------------------------

  const skyGradients = {};
  let hudGradient = null;
  const BACKGROUND_CACHE = {};

  function fillEllipseOn(g, cx, cy, rx, ry, color, step = 2, upperOnly = false) {
    if (rx <= 0 || ry <= 0) return;
    g.fillStyle = color;
    const endY = upperOnly ? 0 : ry;
    for (let y = -ry; y < endY; y += step) {
      const t = (y + step / 2) / ry;
      const half = rx * Math.sqrt(Math.max(0, 1 - t * t));
      if (half < 0.7) continue;
      const h = Math.min(step, endY - y);
      if (h <= 0) continue;
      g.fillRect(Math.round(cx - half), Math.round(cy + y), Math.round(half * 2), Math.ceil(h));
    }
  }

  function fillEllipseRows(cx, cy, rx, ry, color, step = 2, upperOnly = false) {
    fillEllipseOn(ctx, cx, cy, rx, ry, color, step, upperOnly);
  }

  function fillPxCircle(cx, cy, r, color) {
    ctx.fillStyle = color;
    for (let y = -r; y < r; y += 1) {
      const half = Math.sqrt(Math.max(0, r * r - (y + 0.5) * (y + 0.5)));
      if (half < 0.4) continue;
      ctx.fillRect(Math.round(cx - half), Math.round(cy + y), Math.round(half * 2), 1);
    }
  }

  function drawSky(themeName = 'overworld') {
    if (!skyGradients[themeName]) {
      const stops = {
        overworld: [BASE_COLORS.skyTop, BASE_COLORS.skyMid, BASE_COLORS.skyBottom],
        sky: ['#2875e8', '#65b4ff', '#d3f1ff'],
        desert: ['#3f8fe5', '#9dd7f4', '#ffe6b2'],
        dusk: ['#282667', '#a34a82', '#ffb56b'],
      }[themeName] || [BASE_COLORS.skyTop, BASE_COLORS.skyMid, BASE_COLORS.skyBottom];
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, stops[0]);
      grad.addColorStop(0.55, stops[1]);
      grad.addColorStop(1, stops[2]);
      skyGradients[themeName] = grad;
    }
    ctx.fillStyle = skyGradients[themeName];
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  const CLOUD_PARTS = [
    [-22, 6, 16, 8],
    [22, 6, 18, 9],
    [-8, -2, 14, 11],
    [8, 0, 14, 10],
    [0, 4, 25, 9],
  ];

  function drawCloud(cx, cy, s) {
    for (const part of CLOUD_PARTS) {
      fillEllipseRows(cx + part[0] * s, cy + (part[1] + 3) * s, part[2] * s, part[3] * s, C.cloudShade, 2);
    }
    for (const part of CLOUD_PARTS) {
      fillEllipseRows(cx + part[0] * s, cy + part[1] * s, part[2] * s - 1, part[3] * s - 1, C.cloud, 2);
    }
  }

  function drawClouds(cam) {
    const shift = cam * 0.28;
    for (const cloud of CLOUDS) {
      const sx = cloud.x - shift;
      if (sx < -80 || sx > VIEW_W + 80) continue;
      drawCloud(sx, cloud.y, cloud.s);
    }
  }

  function drawHill(cx, baseY, rx, ry) {
    fillEllipseRows(cx, baseY, rx, ry, C.hillShadow, 2, true);
    fillEllipseRows(cx, baseY, rx - 5, ry - 4, C.hill, 2, true);
    fillEllipseRows(cx - rx * 0.26, baseY - ry * 0.5, 5, 8, C.hillSpot, 2, false);
    fillEllipseRows(cx + rx * 0.2, baseY - ry * 0.31, 4, 6, C.hillSpot, 2, false);
    fillEllipseRows(cx - rx * 0.1, baseY - ry * 0.76, 6, 2, C.hillLight, 2, false);
  }

  function drawHills(cam) {
    const shift = cam * 0.5;
    for (const hill of HILLS) {
      const sx = hill.x - shift;
      if (sx < -hill.rx - 30 || sx > VIEW_W + hill.rx + 30) continue;
      drawHill(sx, GROUND_Y, hill.rx, hill.ry);
    }
  }

  const BUSH_LOBES = [
    [-22, 17, 16],
    [0, 25, 23],
    [22, 18, 17],
  ];

  function drawBush(cx, s) {
    for (const lobe of BUSH_LOBES) {
      fillEllipseRows(cx + lobe[0] * s, GROUND_Y, lobe[1] * s, lobe[2] * s, C.bushDark, 2, true);
    }
    for (const lobe of BUSH_LOBES) {
      fillEllipseRows(
        cx + lobe[0] * s,
        GROUND_Y,
        (lobe[1] - 4) * s,
        (lobe[2] - 4) * s,
        C.bush,
        2,
        true
      );
    }
    fillEllipseRows(cx - 8 * s, GROUND_Y - 12 * s, 5 * s, 2 * s, C.bushLight, 2, false);
  }

  function drawBushes(cam) {
    for (const bush of BUSHES) {
      const sx = bush.col * TILE - cam;
      if (sx < -70 || sx > VIEW_W + 70) continue;
      drawBush(sx, bush.s);
    }
  }

  function makePatternCanvas(w, h, drawFn) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    drawFn(g);
    return cv;
  }

  function makeUndergroundBackground() {
    return makePatternCanvas(512, VIEW_H, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#030912');
      grad.addColorStop(0.55, '#071725');
      grad.addColorStop(1, '#0a2132');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, VIEW_H);

      for (let row = 0, y = 0; y < VIEW_H; y += 20, row++) {
        const offset = row % 2 ? 32 : 0;
        for (let x = -offset; x < 512; x += 64) {
          g.fillStyle = row % 2 ? '#0a1e2f' : '#0c2234';
          g.fillRect(x + 1, y + 1, 62, 18);
          g.fillStyle = '#122d41';
          g.fillRect(x + 1, y + 1, 62, 1);
          g.fillRect(x + 1, y + 1, 1, 18);
          g.fillStyle = '#040d15';
          g.fillRect(x, y, 1, 20);
          g.fillRect(x, y + 19, 64, 1);
        }
      }

      for (const cx of [128, 384]) {
        g.fillStyle = 'rgba(2, 8, 14, 0.5)';
        g.fillRect(cx - 10, 0, 20, VIEW_H);
        g.fillStyle = '#17354a';
        g.fillRect(cx - 10, 0, 2, VIEW_H);
        g.fillRect(cx + 8, 0, 2, VIEW_H);
        g.fillStyle = '#1b4056';
        for (let y = 34; y < VIEW_H; y += 76) {
          g.fillRect(cx - 14, y, 28, 5);
        }
      }

      g.fillStyle = 'rgba(3, 10, 18, 0.42)';
      g.fillRect(0, 0, 512, 40);
    });
  }

  function makeCastleBackground() {
    return makePatternCanvas(512, VIEW_H, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#120810');
      grad.addColorStop(0.55, '#1e0d18');
      grad.addColorStop(1, '#2a1320');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, VIEW_H);

      for (let row = 0, y = 0; y < VIEW_H; y += 20, row++) {
        const offset = row % 2 ? 32 : 0;
        for (let x = -offset; x < 512; x += 64) {
          g.fillStyle = row % 2 ? '#1d0d16' : '#21101a';
          g.fillRect(x + 1, y + 1, 62, 18);
          g.fillStyle = '#3a1b2a';
          g.fillRect(x + 1, y + 1, 62, 1);
          g.fillRect(x + 1, y + 1, 1, 18);
          g.fillStyle = '#0b050a';
          g.fillRect(x, y, 1, 20);
          g.fillRect(x, y + 19, 64, 1);
        }
      }

      for (const cx of [64, 192, 320, 448]) {
        g.fillStyle = 'rgba(6, 2, 7, 0.55)';
        g.fillRect(cx - 15, 0, 30, VIEW_H);
        g.fillStyle = '#160a12';
        g.fillRect(cx - 13, 0, 26, VIEW_H);
        g.fillStyle = '#35192a';
        g.fillRect(cx - 13, 0, 2, VIEW_H);
        g.fillRect(cx + 11, 0, 2, VIEW_H);
        g.fillStyle = '#3e1f30';
        g.fillRect(cx - 18, 0, 36, 10);
        g.fillRect(cx - 16, 10, 32, 3);
        g.fillStyle = '#2a1420';
        g.fillRect(cx - 16, 198, 32, 8);
        // Static painted torch glow on the wall
        g.fillStyle = 'rgba(255, 136, 54, 0.07)';
        g.fillRect(cx - 20, 88, 40, 30);
        g.fillStyle = '#402414';
        g.fillRect(cx - 2, 102, 4, 19);
        g.fillStyle = '#ff8a2e';
        g.fillRect(cx - 5, 94, 10, 9);
        g.fillStyle = '#ffd45a';
        g.fillRect(cx - 2, 96, 4, 6);
      }

      g.fillStyle = 'rgba(6, 2, 8, 0.36)';
      g.fillRect(0, 0, 512, 38);
    });
  }

  function makeSkySeaBackground() {
    return makePatternCanvas(640, VIEW_H, (g) => {
      const drawCloudOn = (cx, cy, s) => {
        for (const part of CLOUD_PARTS) {
          fillEllipseOn(g, cx + part[0] * s, cy + (part[1] + 3) * s, part[2] * s, part[3] * s, '#c3e1ff', 2);
        }
        for (const part of CLOUD_PARTS) {
          fillEllipseOn(g, cx + part[0] * s, cy + part[1] * s, part[2] * s - 1, part[3] * s - 1, '#fffdf4', 2);
        }
      };
      const anchors = [
        [80, 238, 2.3],
        [270, 244, 2.8],
        [452, 236, 2.1],
        [592, 242, 2.5],
      ];
      for (const [ax, ay, s] of anchors) {
        for (const dx of [-640, 0, 640]) drawCloudOn(ax + dx, ay, s);
      }
    });
  }

  function makeDuskSeaBackground() {
    return makePatternCanvas(640, VIEW_H, (g) => {
      const drawCloudOn = (cx, cy, s) => {
        for (const part of CLOUD_PARTS) {
          fillEllipseOn(g, cx + part[0] * s, cy + (part[1] + 3) * s, part[2] * s, part[3] * s, '#a9577a', 2);
        }
        for (const part of CLOUD_PARTS) {
          fillEllipseOn(g, cx + part[0] * s, cy + part[1] * s, part[2] * s - 1, part[3] * s - 1, '#ffd9b8', 2);
        }
      };
      const anchors = [
        [80, 238, 2.3],
        [270, 244, 2.8],
        [452, 236, 2.1],
        [592, 242, 2.5],
      ];
      for (const [ax, ay, s] of anchors) {
        for (const dx of [-640, 0, 640]) drawCloudOn(ax + dx, ay, s);
      }
    });
  }

  function makeDesertBackdrop() {
    return makePatternCanvas(640, VIEW_H, (g) => {
      const wrap = (fn) => {
        for (const dx of [-640, 0, 640]) fn(dx);
      };
      const pyramid = (dx, px, baseY, halfW, h, light, shade) => {
        for (let i = 0; i < h; i++) {
          const w = Math.max(1, Math.round((halfW * (i + 1)) / h));
          const yy = baseY - h + i;
          g.fillStyle = light;
          g.fillRect(Math.round(px - w + dx), yy, w, 1);
          g.fillStyle = shade;
          g.fillRect(Math.round(px + dx), yy, w, 1);
          g.fillStyle = 'rgba(255, 240, 196, 0.14)';
          g.fillRect(Math.round(px - w + dx), yy, Math.max(1, Math.round(w * 0.12)), 1);
        }
      };
      const cactus = (dx, cx, baseY, s) => {
        const x = Math.round(cx + dx);
        const w = Math.max(3, Math.round(4 * s));
        const h = Math.round(22 * s);
        g.fillStyle = '#2f6049';
        g.fillRect(x - Math.floor(w / 2), baseY - h, w, h);
        g.fillStyle = '#4d8b68';
        g.fillRect(x - Math.floor(w / 2), baseY - h, Math.max(1, w - 2), h);
        g.fillRect(x - Math.round(w * 2), baseY - h + Math.round(h * 0.45), Math.round(w * 1.4), Math.max(2, Math.round(w * 0.7)));
        g.fillRect(x - Math.round(w * 2), baseY - h + Math.round(h * 0.25), Math.max(2, Math.round(w * 0.7)), Math.round(h * 0.3));
        g.fillRect(x + Math.round(w * 0.6), baseY - h + Math.round(h * 0.55), Math.round(w * 1.4), Math.max(2, Math.round(w * 0.7)));
        g.fillRect(x + Math.round(w * 1.2), baseY - h + Math.round(h * 0.35), Math.max(2, Math.round(w * 0.7)), Math.round(h * 0.35));
        g.fillStyle = '#d8b05e';
        g.fillRect(x - Math.floor(w / 2), baseY - 2, w, 2);
      };

      wrap((dx) => pyramid(dx, 160, 196, 72, 82, '#f1d08c', '#c39454'));
      wrap((dx) => pyramid(dx, 468, 196, 56, 60, '#e8c580', '#b98c50'));
      wrap((dx) => pyramid(dx, 316, 196, 34, 38, '#e6c27c', '#ba9156'));

      for (let x = 0; x < 640; x++) {
        const y = 168 + Math.round(6 * Math.sin((x * Math.PI) / 160) + 2 * Math.sin((x * Math.PI) / 80 + 1));
        g.fillStyle = '#e8c27a';
        g.fillRect(x, y, 1, VIEW_H - y);
      }
      wrap((dx) => cactus(dx, 392, 184, 1));
      wrap((dx) => cactus(dx, 58, 188, 0.8));

      for (let x = 0; x < 640; x++) {
        const y = 187 + Math.round(6 * Math.sin((x * Math.PI) / 320 + 2) + 2 * Math.sin((x * Math.PI) / 160));
        g.fillStyle = '#d8ad62';
        g.fillRect(x, y, 1, VIEW_H - y);
        g.fillStyle = '#e8c47c';
        g.fillRect(x, y, 1, 2);
      }
      for (let x = 0; x < 640; x++) {
        const y = 200 + Math.round(4 * Math.sin((x * Math.PI) / 160 + 1));
        g.fillStyle = '#c49348';
        g.fillRect(x, y, 1, VIEW_H - y);
      }
    });
  }

  function makeRuinsBackground() {
    return makePatternCanvas(512, VIEW_H, (g) => {
      const grad = g.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#180d08');
      grad.addColorStop(0.55, '#2b1810');
      grad.addColorStop(1, '#3e2415');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, VIEW_H);

      for (let row = 0, y = 0; y < VIEW_H; y += 20, row++) {
        const offset = row % 2 ? 32 : 0;
        for (let x = -offset; x < 512; x += 64) {
          g.fillStyle = row % 2 ? '#3c2716' : '#432c19';
          g.fillRect(x + 1, y + 1, 62, 18);
          g.fillStyle = '#6d4a2b';
          g.fillRect(x + 1, y + 1, 62, 1);
          g.fillRect(x + 1, y + 1, 1, 18);
          g.fillStyle = '#170b06';
          g.fillRect(x, y, 1, 20);
          g.fillRect(x, y + 19, 64, 1);
        }
      }

      for (const cx of [128, 384]) {
        g.fillStyle = 'rgba(8, 4, 2, 0.52)';
        g.fillRect(cx - 14, 0, 28, VIEW_H);
        g.fillStyle = '#3a2516';
        g.fillRect(cx - 11, 0, 22, VIEW_H);
        g.fillStyle = '#8f693c';
        g.fillRect(cx - 11, 0, 2, VIEW_H);
        g.fillRect(cx + 9, 0, 2, VIEW_H);
        g.fillStyle = '#6b4b29';
        for (let y = 34; y < VIEW_H; y += 76) {
          g.fillRect(cx - 16, y, 32, 6);
          g.fillRect(cx - 13, y + 6, 26, 2);
        }
        g.fillStyle = '#e2ac52';
        for (const gy of [78, 154]) {
          g.fillRect(cx - 2, gy, 4, 4);
          g.fillRect(cx - 5, gy + 4, 10, 2);
          g.fillRect(cx - 2, gy + 6, 4, 4);
        }
        g.fillStyle = 'rgba(255, 188, 92, 0.08)';
        g.fillRect(cx - 20, 70, 40, 36);
      }

      g.fillStyle = 'rgba(10, 5, 2, 0.4)';
      g.fillRect(0, 0, 512, 40);
    });
  }

  function makeFortressBackground() {
    const cv = makeCastleBackground();
    const g = cv.getContext('2d');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(33, 30, 96, 0.56)';
    g.fillRect(0, 0, 512, VIEW_H);
    g.globalCompositeOperation = 'source-over';
    for (const cx of [64, 192, 320, 448]) {
      g.fillStyle = 'rgba(90, 170, 255, 0.1)';
      g.fillRect(cx - 20, 88, 40, 32);
      g.fillStyle = '#282848';
      g.fillRect(cx - 2, 102, 4, 19);
      g.fillStyle = '#4bb4ff';
      g.fillRect(cx - 5, 94, 10, 9);
      g.fillStyle = '#d7f5ff';
      g.fillRect(cx - 2, 96, 4, 6);
    }
    return cv;
  }

  function drawSunDisc(cx, cy, r, core, halo) {
    fillEllipseRows(cx, cy, r * 1.8, r * 1.8, halo, 2);
    fillEllipseRows(cx, cy, r, r, core, 2);
    fillEllipseRows(cx - r * 0.2, cy - r * 0.25, r * 0.58, r * 0.55, '#fff7d8', 2);
  }

  function isCastleTheme(themeName) {
    return themeName === 'castle' || themeName === 'fortress';
  }

  function drawParallaxLayer(canvas, shift, y = 0) {
    const w = canvas.width;
    let x = -(((shift % w) + w) % w);
    for (; x < VIEW_W; x += w) {
      ctx.drawImage(canvas, Math.round(x), y);
    }
  }

  function drawThemeBackground(themeName, cam) {
    if (themeName === 'underground') {
      if (!BACKGROUND_CACHE.underground) BACKGROUND_CACHE.underground = makeUndergroundBackground();
      drawParallaxLayer(BACKGROUND_CACHE.underground, cam * 0.32);
      return;
    }
    if (themeName === 'ruins') {
      if (!BACKGROUND_CACHE.ruins) BACKGROUND_CACHE.ruins = makeRuinsBackground();
      drawParallaxLayer(BACKGROUND_CACHE.ruins, cam * 0.32);
      return;
    }
    if (isCastleTheme(themeName)) {
      if (themeName === 'fortress') {
        if (!BACKGROUND_CACHE.fortress) BACKGROUND_CACHE.fortress = makeFortressBackground();
        drawParallaxLayer(BACKGROUND_CACHE.fortress, cam * 0.24);
        return;
      }
      if (!BACKGROUND_CACHE.castle) BACKGROUND_CACHE.castle = makeCastleBackground();
      drawParallaxLayer(BACKGROUND_CACHE.castle, cam * 0.24);
      return;
    }
    if (themeName === 'desert') {
      drawSky('desert');
      drawSunDisc(258, 62, 18, '#fff0b8', 'rgba(255, 240, 184, 0.2)');
      drawClouds(cam);
      if (!BACKGROUND_CACHE.desert) BACKGROUND_CACHE.desert = makeDesertBackdrop();
      drawParallaxLayer(BACKGROUND_CACHE.desert, cam * 0.42);
      return;
    }
    if (themeName === 'dusk') {
      drawSky('dusk');
      drawSunDisc(232, 153, 30, '#ffd27a', 'rgba(255, 164, 110, 0.28)');
      drawClouds(cam);
      if (!BACKGROUND_CACHE.duskSea) BACKGROUND_CACHE.duskSea = makeDuskSeaBackground();
      drawParallaxLayer(BACKGROUND_CACHE.duskSea, cam * 0.55);
      return;
    }
    drawSky(themeName);
    drawClouds(cam);
    if (themeName === 'sky') {
      if (!BACKGROUND_CACHE.skySea) BACKGROUND_CACHE.skySea = makeSkySeaBackground();
      drawParallaxLayer(BACKGROUND_CACHE.skySea, cam * 0.55);
    } else {
      drawHills(cam);
      drawBushes(cam);
    }
  }

  function drawLava(cam, now) {
    const top = GROUND_Y + TILE;
    ctx.fillStyle = '#5f1109';
    ctx.fillRect(0, top, VIEW_W, VIEW_H - top);
    const t = now / 1000;
    for (let x = 0; x < VIEW_W; x += 8) {
      const wx = x + cam;
      const wave =
        Math.sin(wx * 0.105 + t * 2.2) * 2 + Math.cos(wx * 0.047 - t * 1.4) * 1.3;
      const y = top + Math.round(wave);
      ctx.fillStyle = '#c93e12';
      ctx.fillRect(x, y, 8, VIEW_H - y);
      ctx.fillStyle = '#ff8d2e';
      ctx.fillRect(x, y, 8, 2);
      ctx.fillStyle = '#ffd66b';
      if (Math.sin(wx * 0.16 + t * 3.4) > 0.5) ctx.fillRect(x + 2, y, 3, 1);
    }
  }

  // -------------------------------------------------------------------------
  // Rendering — flagpole and castle
  // -------------------------------------------------------------------------

  function drawHeart(x, y, scale, color) {
    ctx.fillStyle = color;
    for (let r = 0; r < HEART_MAP.length; r++) {
      const row = HEART_MAP[r];
      for (let c = 0; c < row.length; c++) {
        if (row[c] === 'X') {
          ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
        }
      }
    }
  }

  function drawCastleWall(x, y, w, h, rowOffset = 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = C.castleBase;
    ctx.fillRect(x, y, w, h);
    let row = 0;
    for (let yy = y; yy < y + h; yy += 8, row++) {
      ctx.fillStyle = 'rgba(255,255,255,0.075)';
      ctx.fillRect(x, yy, w, 1);
      ctx.fillStyle = 'rgba(40,18,10,0.55)';
      ctx.fillRect(x, yy + 7, w, 1);
      const offset = ((row + rowOffset) % 2) * 8;
      ctx.fillStyle = C.castleMortar;
      for (let xx = x + offset; xx < x + w; xx += 16) {
        ctx.fillRect(xx, yy, 1, 8);
      }
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(38,16,10,0.35)';
    ctx.fillRect(x, y, 1, h);
    ctx.fillRect(x + w - 2, y, 2, h);
    ctx.fillRect(x, y + h - 2, w, 2);
  }

  function drawCastleWindow(x, y, w, h) {
    ctx.fillStyle = C.castleDark;
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = C.window;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = C.windowGlow;
    ctx.fillRect(x + 1, y + 1, w - 2, 2);
    ctx.fillStyle = C.castleLight;
    ctx.fillRect(x - 3, y + h + 2, w + 6, 2);
  }

  function drawCastleDoor(cx, baseY) {
    const w = 22;
    const h = 28;
    const x = cx - w / 2;
    const y = baseY - h;
    ctx.fillStyle = C.castleLight;
    ctx.fillRect(x - 3, y + 2, w + 6, h - 2);
    ctx.fillRect(x - 2, y - 2, w + 4, 4);
    ctx.fillRect(x + 2, y - 5, w - 4, 3);
    ctx.fillStyle = C.castleDark;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = C.door;
    ctx.fillRect(x + 2, y + 2, w - 4, h - 2);
    ctx.fillStyle = C.castleDark;
    ctx.fillRect(x + 5, y - 3, w - 10, 3);
    ctx.fillStyle = '#3b2117';
    ctx.fillRect(cx - 1, y + 4, 2, h - 4);
    ctx.fillStyle = '#ffd36a';
    ctx.fillRect(cx + 5, y + 14, 2, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(x, y + h - 3, w, 3);
  }

  function drawCastle(x, baseY) {
    if (x > VIEW_W + 180 || x + CASTLE_W < -180) return;
    const towerX = x + 48;
    const towerW = 32;
    const towerH = 94;
    const towerY = baseY - towerH;
    const bodyX = x + 8;
    const bodyY = baseY - 64;
    const bodyW = 112;

    // Central tower (drawn first so the parapet passes in front of its base).
    drawCastleWall(towerX, towerY, towerW, bodyY - towerY, 1);
    ctx.fillStyle = C.castleMortar;
    ctx.fillRect(towerX - 3, towerY - 4, towerW + 6, 4);
    ctx.fillStyle = C.castleLight;
    ctx.fillRect(towerX - 3, towerY - 4, towerW + 6, 1);
    for (let i = 0; i < 4; i++) {
      const mx = towerX + 1 + i * 8;
      ctx.fillStyle = C.castleBase;
      ctx.fillRect(mx, towerY - 10, 6, 6);
      ctx.fillStyle = C.castleLight;
      ctx.fillRect(mx, towerY - 10, 6, 1);
      ctx.fillStyle = C.castleMortar;
      ctx.fillRect(mx + 5, towerY - 9, 1, 5);
    }
    drawCastleWindow(towerX + 12, towerY + 10, 8, 12);

    // Main wall.
    drawCastleWall(bodyX, bodyY, bodyW, baseY - bodyY, 0);
    ctx.fillStyle = C.castleMortar;
    ctx.fillRect(bodyX - 2, bodyY - 4, bodyW + 4, 4);
    ctx.fillStyle = C.castleLight;
    ctx.fillRect(bodyX - 2, bodyY - 4, bodyW + 4, 1);
    for (let i = 0; i < 6; i++) {
      const mx = bodyX + i * 20;
      ctx.fillStyle = C.castleBase;
      ctx.fillRect(mx, bodyY - 12, 12, 8);
      ctx.fillStyle = C.castleLight;
      ctx.fillRect(mx, bodyY - 12, 12, 1);
      ctx.fillStyle = C.castleMortar;
      ctx.fillRect(mx + 11, bodyY - 11, 1, 7);
    }

    drawCastleWindow(bodyX + 22, baseY - 56, 10, 14);
    drawCastleWindow(bodyX + 80, baseY - 56, 10, 14);
    drawCastleDoor(x + 64, baseY);
  }

  function drawFlagpole(cam) {
    const sx = FLAG_X - cam;
    if (sx < -70 || sx > VIEW_W + 70) return;
    const poleBottom = GROUND_Y - 8;
    const poleHeight = poleBottom - FLAG_TOP_Y;

    // Stone base
    ctx.fillStyle = C.hardDark;
    ctx.fillRect(sx - 8, GROUND_Y - 8, 16, 8);
    ctx.fillStyle = C.hardBase;
    ctx.fillRect(sx - 7, GROUND_Y - 7, 14, 6);
    ctx.fillStyle = C.hardLight;
    ctx.fillRect(sx - 7, GROUND_Y - 7, 14, 1);

    // Pole
    ctx.fillStyle = C.flagPoleDark;
    ctx.fillRect(sx - 3, FLAG_TOP_Y, 6, poleHeight);
    ctx.fillStyle = C.flagPole;
    ctx.fillRect(sx - 2, FLAG_TOP_Y, 4, poleHeight);
    ctx.fillStyle = C.flagPoleLight;
    ctx.fillRect(sx - 1, FLAG_TOP_Y, 1, poleHeight);

    // Top ball
    fillPxCircle(sx, FLAG_TOP_Y - 6, 7.5, C.flagPoleDark);
    fillPxCircle(sx, FLAG_TOP_Y - 6, 6, C.flagPole);
    fillPxCircle(sx - 2, FLAG_TOP_Y - 8, 1.7, C.pipeHighlight);

    // Banner
    const bx = sx + 2;
    const by = Math.round(flag.bannerY);
    ctx.fillStyle = C.flagBorder;
    ctx.fillRect(bx, by, 26, 16);
    ctx.fillStyle = C.flagCloth;
    ctx.fillRect(bx + 2, by + 2, 22, 12);
    drawHeart(bx + 6, by + 2, 2, C.flagAccent);
    ctx.fillStyle = C.flagShadow;
    ctx.fillRect(bx + 2, by + 13, 22, 1);
  }

  function drawSetPieces(cam) {
    drawCastle(CASTLE_X - cam, GROUND_Y);
    drawFlagpole(cam);
  }

  // -------------------------------------------------------------------------
  // Rendering — pipes and tiles
  // -------------------------------------------------------------------------

  function drawPipeRim(x, y) {
    ctx.fillStyle = C.pipeDark;
    ctx.fillRect(x, y, 36, 16);
    ctx.fillStyle = C.pipeBase;
    ctx.fillRect(x + 2, y + 2, 32, 12);
    ctx.fillStyle = C.pipeLight;
    ctx.fillRect(x + 5, y + 2, 4, 12);
    ctx.fillStyle = C.pipeMid;
    ctx.fillRect(x + 14, y + 2, 7, 12);
    ctx.fillStyle = C.pipeHighlight;
    ctx.fillRect(x + 7, y + 3, 2, 10);
    ctx.fillStyle = C.pipeDark;
    ctx.fillRect(x + 26, y + 2, 5, 12);
    ctx.fillStyle = C.pipeLight;
    ctx.fillRect(x + 2, y + 2, 32, 1);
  }

  function drawPipeBody(x, y, h) {
    if (h <= 0) return;
    ctx.fillStyle = C.pipeDark;
    ctx.fillRect(x + 1, y, 30, h);
    ctx.fillStyle = C.pipeBase;
    ctx.fillRect(x + 3, y, 26, h);
    ctx.fillStyle = C.pipeLight;
    ctx.fillRect(x + 6, y, 4, h);
    ctx.fillStyle = C.pipeMid;
    ctx.fillRect(x + 13, y, 7, h);
    ctx.fillStyle = C.pipeHighlight;
    ctx.fillRect(x + 8, y, 2, h);
    ctx.fillStyle = C.pipeDark;
    ctx.fillRect(x + 23, y, 5, h);
  }

  function drawPipes(cam) {
    for (const pipe of pipes) {
      const x = pipe.col * TILE - cam;
      const top = pipe.topRow * TILE;
      if (x < -42 || x > VIEW_W + 42) continue;
      drawPipeBody(x, top + 16, GROUND_Y - (top + 16));
      drawPipeRim(x, top);
      if (pipe.exit) {
        // A dark doorway cut into the left side of the final pipe, plus a
        // small bobbing arrow above the rim so the exit reads clearly.
        const bx = x - 1;
        ctx.fillStyle = '#06100d';
        ctx.fillRect(bx, GROUND_Y - 26, 12, 24);
        ctx.fillRect(bx + 2, GROUND_Y - 29, 8, 3);
        ctx.fillRect(bx + 4, GROUND_Y - 31, 4, 2);
        ctx.fillStyle = '#17392c';
        ctx.fillRect(bx + 2, GROUND_Y - 20, 8, 1);
        ctx.fillRect(bx + 2, GROUND_Y - 14, 8, 1);
        const ay = top - 13 + Math.round(Math.sin(performance.now() / 180) * 2);
        ctx.fillStyle = '#ffd45a';
        ctx.fillRect(x + 11, ay, 10, 3);
        ctx.fillRect(x + 13, ay + 3, 6, 3);
        ctx.fillRect(x + 15, ay + 6, 2, 3);
      }
    }
  }

  function drawGroundTile(x, y) {
    ctx.fillStyle = C.groundBase;
    ctx.fillRect(x, y, 16, 16);
    for (let row = 0; row < 2; row++) {
      const ty = y + row * 8;
      ctx.fillStyle = row === 0 ? C.groundMid : C.groundBase;
      ctx.fillRect(x, ty, 16, 8);
      ctx.fillStyle = C.groundLight;
      ctx.fillRect(x, ty, 16, 1);
      ctx.fillStyle = C.groundShade;
      ctx.fillRect(x, ty + 7, 16, 1);
      ctx.fillStyle = C.groundDark;
      if (row === 0) {
        ctx.fillRect(x + 7, ty + 1, 1, 6);
      } else {
        ctx.fillRect(x + 3, ty + 1, 1, 6);
        ctx.fillRect(x + 11, ty + 1, 1, 6);
      }
    }
  }

  function drawBrickTile(x, y) {
    ctx.fillStyle = C.brickBase;
    ctx.fillRect(x, y, 16, 16);
    for (let row = 0; row < 4; row++) {
      const ty = y + row * 4;
      if (row % 2 === 0) {
        ctx.fillStyle = C.brickMid;
        ctx.fillRect(x, ty, 16, 4);
      }
      ctx.fillStyle = C.brickLight;
      ctx.fillRect(x, ty, 16, 1);
      ctx.fillStyle = C.brickDark;
      ctx.fillRect(x, ty + 3, 16, 1);
      const joints = row % 2 === 0 ? [7] : [3, 11];
      for (const jx of joints) {
        ctx.fillRect(x + jx, ty + 1, 1, 2);
      }
    }
  }

  function drawQuestionTile(x, y, col, row, now) {
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.006 + col * 1.7 + row * 0.9);
    ctx.fillStyle = C.qDark;
    ctx.fillRect(x, y, 16, 16);
    ctx.fillStyle = C.qBase;
    ctx.fillRect(x + 1, y + 1, 14, 14);
    ctx.fillStyle = C.qMid;
    ctx.fillRect(x + 2, y + 2, 12, 12);
    ctx.fillStyle = `rgba(255, 240, 170, ${(0.08 + 0.17 * pulse).toFixed(3)})`;
    ctx.fillRect(x + 2, y + 2, 12, 12);
    ctx.fillStyle = C.qLight;
    ctx.fillRect(x + 1, y + 1, 14, 2);
    ctx.fillRect(x + 1, y + 1, 2, 14);
    ctx.fillStyle = C.qDark;
    ctx.fillRect(x + 2, y + 2, 1, 1);
    ctx.fillRect(x + 13, y + 2, 1, 1);
    ctx.fillRect(x + 2, y + 13, 1, 1);
    ctx.fillRect(x + 13, y + 13, 1, 1);
    drawPixelText(ctx, '?', x + 3, y + 1, {
      scale: 2,
      color: C.qInk,
      shadow: C.qDark,
    });
  }

  function drawUsedTile(x, y) {
    ctx.fillStyle = C.usedDark;
    ctx.fillRect(x, y, 16, 16);
    ctx.fillStyle = C.usedBase;
    ctx.fillRect(x + 1, y + 1, 14, 14);
    ctx.fillStyle = C.usedLight;
    ctx.fillRect(x + 1, y + 1, 14, 2);
    ctx.fillRect(x + 1, y + 1, 2, 14);
    ctx.fillStyle = 'rgba(60, 28, 10, 0.3)';
    ctx.fillRect(x + 3, y + 3, 10, 10);
    ctx.fillStyle = C.usedLight;
    ctx.fillRect(x + 4, y + 4, 8, 1);
    ctx.fillRect(x + 4, y + 4, 1, 8);
    ctx.fillStyle = C.usedDark;
    ctx.fillRect(x + 11, y + 5, 1, 7);
    ctx.fillRect(x + 5, y + 11, 6, 1);
  }

  function drawHardTile(x, y) {
    ctx.fillStyle = C.hardDark;
    ctx.fillRect(x, y, 16, 16);
    ctx.fillStyle = C.hardBase;
    ctx.fillRect(x + 1, y + 1, 14, 14);
    ctx.fillStyle = C.hardLight;
    ctx.fillRect(x + 1, y + 1, 14, 2);
    ctx.fillRect(x + 1, y + 1, 2, 14);
    ctx.fillStyle = 'rgba(82, 36, 8, 0.42)';
    ctx.fillRect(x + 2, y + 13, 12, 1);
    ctx.fillRect(x + 13, y + 2, 1, 12);
    ctx.fillStyle = C.hardBase;
    ctx.fillRect(x + 4, y + 4, 8, 8);
    ctx.fillStyle = C.hardLight;
    ctx.fillRect(x + 4, y + 4, 8, 1);
    ctx.fillRect(x + 4, y + 4, 1, 8);
    ctx.fillStyle = 'rgba(82, 36, 8, 0.45)';
    ctx.fillRect(x + 5, y + 10, 7, 1);
    ctx.fillRect(x + 11, y + 5, 1, 6);
  }

  function drawBridgeTile(x, y) {
    ctx.fillStyle = '#2a170c';
    ctx.fillRect(x, y, 16, 16);
    ctx.fillStyle = '#9a612f';
    ctx.fillRect(x + 1, y + 2, 14, 9);
    ctx.fillStyle = '#d09a5a';
    ctx.fillRect(x + 1, y + 2, 14, 2);
    ctx.fillStyle = '#6d4421';
    ctx.fillRect(x + 5, y + 4, 1, 7);
    ctx.fillRect(x + 11, y + 4, 1, 7);
    ctx.fillStyle = '#4a2c15';
    ctx.fillRect(x + 2, y + 11, 4, 5);
    ctx.fillRect(x + 10, y + 11, 4, 5);
    ctx.fillStyle = '#e3ad6b';
    ctx.fillRect(x + 2, y + 3, 3, 1);
    ctx.fillRect(x + 8, y + 3, 3, 1);
    ctx.fillStyle = '#1d1009';
    ctx.fillRect(x, y + 15, 16, 1);
  }

  function drawTiles(cam, now) {
    const c0 = Math.max(0, Math.floor(cam / TILE) - 1);
    const c1 = Math.min(COLS - 1, Math.floor((cam + VIEW_W) / TILE) + 1);
    for (let c = c0; c <= c1; c++) {
      for (let r = 0; r < ROWS; r++) {
        const id = map[r][c];
        if (id === T.EMPTY || id === T.HIDDEN) continue;
        if (PIPE_TILES.has(id)) continue;
        const x = c * TILE - cam;
        const y = r * TILE;
        if (id === T.GROUND) {
          drawGroundTile(x, y);
        } else if (id === T.BRICK) {
          drawBrickTile(x, y + bumpOffset(c, r));
        } else if (id === T.QUESTION) {
          drawQuestionTile(x, y + bumpOffset(c, r), c, r, now);
        } else if (id === T.USED) {
          drawUsedTile(x, y + bumpOffset(c, r));
        } else if (id === T.HARD) {
          drawHardTile(x, y + bumpOffset(c, r));
        } else if (id === T.BRIDGE) {
          drawBridgeTile(x, y);
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // Rendering — entities
  // -------------------------------------------------------------------------

  function drawPlants(cam) {
    for (const pl of plants) {
      if (pl.dead || pl.emerge <= 0.002) continue;
      const sx = pl.x - cam;
      if (sx < -36 || sx > VIEW_W + 36) continue;
      const bottomY = pl.topY + 2 + 24 * (1 - pl.emerge);
      drawSprite(ctx, SPR.plant, sx, bottomY, false);
    }
  }

  function drawItems(cam, emergingPass) {
    for (const it of items) {
      if (it.dead) continue;
      const isEmerging = it.emerge < 1;
      if (isEmerging !== emergingPass) continue;
      const cx = it.x + it.w / 2 - cam;
      if (cx < -36 || cx > VIEW_W + 36) continue;

      let spr = SPR.mushroom;
      if (it.kind === '1up') spr = SPR.oneup;
      else if (it.kind === 'star') spr = SPR.star;
      else if (it.kind === 'flower') spr = SPR.flower[Math.floor(it.bob * 8) % 2];

      let bottom = it.y + it.h;
      if (!isEmerging && it.kind === 'flower') {
        bottom += Math.sin(it.bob * 4) * 1;
      }
      drawSprite(ctx, spr, cx, bottom, false);
    }
  }

  function drawMovers(cam) {
    for (const m of movers) {
      const sx = m.x - cam;
      if (sx + m.w < -28 || sx > VIEW_W + 28) continue;
      const x = Math.round(sx);
      const y = Math.round(m.y);
      if (m.look === 'stone') {
        ctx.fillStyle = '#2a190f';
        ctx.fillRect(x, y, m.w, 12);
        ctx.fillStyle = '#8b5a31';
        ctx.fillRect(x + 2, y + 1, m.w - 4, 8);
        ctx.fillStyle = '#d2a05a';
        ctx.fillRect(x + 2, y + 1, m.w - 4, 2);
        ctx.fillStyle = '#6d4323';
        for (let i = 9; i < m.w - 8; i += 14) ctx.fillRect(x + i, y + 4, 2, 5);
        ctx.fillStyle = '#e8c27f';
        ctx.fillRect(x + 4, y + 3, 5, 1);
        ctx.fillStyle = '#2a190f';
        ctx.fillRect(x + 5, y + 10, 5, 2);
        ctx.fillRect(x + m.w - 10, y + 10, 5, 2);
      } else {
        const cx = sx + m.w / 2;
        const cy = m.y + 5;
        fillEllipseRows(cx, cy + 1, m.w / 2 + 2, 6, C.cloudShade, 2);
        fillEllipseRows(cx, cy, m.w / 2, 5, C.cloud, 2);
        fillEllipseRows(cx - m.w * 0.16, cy - 1, m.w * 0.15, 2, '#fffaf0', 2);
        ctx.fillStyle = C.cloudShade;
        ctx.fillRect(Math.round(cx - m.w / 2 + 3), y + 11, 4, 2);
        ctx.fillRect(Math.round(cx + m.w / 2 - 7), y + 11, 4, 2);
      }
    }
  }

  function drawEnemies(cam) {
    for (const e of enemies) {
      if (!e.active || e.dead) continue;
      const cx = e.x + e.w / 2 - cam;
      if (cx < -40 || cx > VIEW_W + 40) continue;
      const bottom = e.y + e.h;

      if (e.state === 'squashed') {
        drawSprite(ctx, SPR.goombaSquash, cx, bottom, false);
      } else if (e.type === 'goomba') {
        const flip = Math.floor(e.anim * 7) % 2 === 0;
        drawSprite(ctx, SPR.goomba, cx, bottom, flip);
      } else if (e.type === 'spiny') {
        drawSprite(ctx, SPR.spiny, cx, bottom, e.dir < 0);
      } else if (e.type === 'koopa') {
        const frame = Math.floor(e.anim * 8) % 2;
        drawSprite(ctx, SPR.koopa[frame], cx, bottom, e.dir < 0);
      } else if (e.type === 'shell') {
        let flip = false;
        if (e.state === 'moving') {
          flip = Math.floor(e.anim * 14) % 2 === 0;
        }
        drawSprite(ctx, SPR.shell, cx, bottom, flip);
      }
    }
  }

  function drawFireballs(cam) {
    for (const fb of fireballs) {
      const x = fb.x + fb.w / 2 - cam;
      const y = fb.y + fb.h / 2;
      if (x < -12 || x > VIEW_W + 12) continue;
      const flicker = Math.floor(fb.t * 30) % 2 === 0;
      fillPxCircle(x, y, 4.5, '#a5300d');
      fillPxCircle(x, y, 3.6, flicker ? '#ffd23e' : '#ff9b2e');
      fillPxCircle(x - 0.5, y - 0.5, 1.6, '#fff7d2');
    }
  }

  function drawHazards(cam, now) {
    for (const h of hazards) {
      const cx = h.x - cam;
      const cy = h.y;
      const reach = h.length * TILE;
      if (cx + reach < -20 || cx - reach > VIEW_W + 20) continue;

      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));
      ctx.rotate(h.angle);
      ctx.fillStyle = '#8d2a10';
      ctx.fillRect(0, -2, reach, 4);
      ctx.fillStyle = '#ff9d2e';
      ctx.fillRect(0, -1, reach, 1);
      ctx.restore();

      for (let i = 0; i <= h.length; i++) {
        const bx = cx + Math.cos(h.angle) * i * TILE;
        const by = cy + Math.sin(h.angle) * i * TILE;
        if (i === 0) {
          fillPxCircle(bx, by, 7, '#3f2412');
          fillPxCircle(bx, by, 5, '#8b4a22');
          fillPxCircle(bx - 1, by - 1, 1.5, '#ffd45a');
          continue;
        }
        const flicker = (Math.floor(now / 70) + i) % 2 === 0;
        fillPxCircle(bx, by, 5.4, '#7a1d0b');
        fillPxCircle(bx, by, 4.3, flicker ? '#ff8a2e' : '#ffb23e');
        fillPxCircle(bx - 1, by - 1, 1.7, '#fff1b6');
      }
    }
  }

  function drawAxe(cam) {
    if (!axe || axe.taken) return;
    const sx = axe.x + axe.w / 2 - cam;
    if (sx < -24 || sx > VIEW_W + 24) return;
    const bob = Math.round(Math.sin(performance.now() / 260) * 1);
    drawSprite(ctx, SPR.axe, sx, GROUND_Y + bob, false);
  }

  function drawBoss(cam) {
    if (!boss || boss.dead) return;
    const cx = boss.x + boss.w / 2 - cam;
    if (cx < -80 || cx > VIEW_W + 80 || boss.y > VIEW_H + 50) return;

    const flashing =
      boss.hitFlash > 0 && Math.floor(boss.hitFlash * 40) % 2 === 0 ? 0.62 : 1;
    ctx.globalAlpha = flashing;
    drawSprite(ctx, SPR.bowser, cx, boss.y + boss.h, boss.face < 0);
    ctx.globalAlpha = 1;

    if (boss.active && boss.state === 'walk' && boss.hp < boss.maxHp) {
      const pipW = 5;
      const gap = 2;
      const totalW = boss.maxHp * pipW + (boss.maxHp - 1) * gap;
      const startX = Math.round(cx - totalW / 2);
      const y = Math.round(boss.y - 10);
      for (let i = 0; i < boss.maxHp; i++) {
        ctx.fillStyle = '#1b0e0d';
        ctx.fillRect(startX + i * (pipW + gap) - 1, y - 1, pipW + 2, 5);
        ctx.fillStyle = i < boss.hp ? '#ff9b2e' : '#4a1c14';
        ctx.fillRect(startX + i * (pipW + gap), y, pipW, 3);
      }
    }
  }

  function drawBossFireballs(cam) {
    for (const fb of bossFireballs) {
      const x = fb.x + fb.w / 2 - cam;
      const y = fb.y + fb.h / 2;
      if (x < -16 || x > VIEW_W + 16) continue;
      const flicker = Math.floor(fb.t * 24) % 2 === 0;
      fillPxCircle(x, y, 6.2, '#5d160b');
      fillPxCircle(x, y, 5, flicker ? '#ff7a2e' : '#ffb23e');
      fillPxCircle(x - 1, y - 1, 1.9, '#fff2c0');
    }
  }

  function getPlayerPose() {
    const p = player;
    if (state === 'dying') return 'jump';
    if (state === 'flag') {
      if (flag.phase === 'slide') return 'climb';
      if (flag.phase === 'walk') {
        const frames = ['walk1', 'idle', 'walk2', 'idle'];
        return frames[Math.floor(p.walkPhase) % 4];
      }
      return 'idle';
    }
    if (!p.grounded) return 'jump';
    if (Math.abs(p.vx) > 15) {
      const frames = ['walk1', 'idle', 'walk2', 'idle'];
      return frames[Math.floor(p.walkPhase) % 4];
    }
    return 'idle';
  }

  function drawPlayer(cam, now) {
    const p = player;
    if (!p || p.hidden) return;
    if (state === 'dying' && p.y > VIEW_H + 24) return;

    const star = p.starTimer > 0;
    if (!star && p.invuln > 0 && state === 'playing' && Math.floor(now / 70) % 2 === 0) return;

    let paletteName = 'normal';
    if (star) {
      const names = ['normal', 'fire', 'starA', 'starB'];
      paletteName = names[Math.floor(now / 80) % names.length];
    } else if (p.power === 'fire') {
      paletteName = 'fire';
    }

    const size = p.power === 'small' ? 'small' : 'big';
    const pose = getPlayerPose();
    const spr = getPlayerSprite(size, paletteName, pose);
    drawSprite(ctx, spr, p.x + p.w / 2 - cam, p.y + p.h, p.facing < 0);
  }

  // -------------------------------------------------------------------------
  // Rendering — particles, coin pops, score popups, HUD
  // -------------------------------------------------------------------------

  function drawParticles(cam) {
    for (const p of particles) {
      const alpha = Math.max(0, 1 - p.t / p.maxLife);
      if (alpha <= 0) continue;
      const sx = Math.round(p.x - cam);
      const sy = Math.round(p.y);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'spark') {
        const s = p.size;
        ctx.fillRect(sx - s, sy - 1, s * 2, 2);
        ctx.fillRect(sx - 1, sy - s, 2, s * 2);
      } else {
        ctx.fillRect(sx, sy, p.size, p.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawCoinShape(cx, cy, width, height) {
    const w = Math.max(2, Math.round(width));
    const h = height;
    const x = Math.round(cx - w / 2);
    const y = Math.round(cy - h / 2);
    ctx.fillStyle = '#7b4a0b';
    ctx.fillRect(x + 1, y, w - 2, 1);
    ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillRect(x + 1, y + h - 1, w - 2, 1);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(x + 1, y + 1, Math.max(1, w - 2), h - 2);
    if (w >= 5) {
      ctx.fillStyle = '#fff0a8';
      ctx.fillRect(x + 2, y + 2, Math.max(1, Math.floor(w / 3)), h - 4);
      ctx.fillStyle = '#e8a71c';
      ctx.fillRect(x + w - 3, y + 2, 1, Math.max(1, h - 4));
    }
  }

  function drawCoinPops(cam) {
    for (const cp of coinPops) {
      const x = cp.x - cam;
      const spin = Math.abs(Math.cos(cp.t * 24));
      drawCoinShape(x, cp.y, 3 + 5 * spin, 12);
    }
  }

  function drawPopups(cam) {
    for (const pop of popups) {
      const fadeStart = pop.dur * 0.64;
      let alpha = 1;
      if (pop.t > fadeStart) {
        alpha = Math.max(0, 1 - (pop.t - fadeStart) / (pop.dur - fadeStart));
      }
      const y = pop.y - Math.min(28, pop.t * 38);
      drawPixelText(ctx, pop.text, Math.round(pop.x - cam), Math.round(y), {
        scale: 1,
        color: pop.text === '1UP' ? '#b8ff8f' : C.text,
        shadow: C.textShadow,
        align: 'center',
        alpha,
      });
    }
  }

  function drawHudCoin(x, y) {
    ctx.fillStyle = '#7b4a0b';
    ctx.fillRect(x + 1, y, 5, 8);
    ctx.fillRect(x, y + 1, 7, 6);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(x + 1, y + 1, 5, 6);
    ctx.fillRect(x + 2, y, 3, 8);
    ctx.fillStyle = '#fff0a8';
    ctx.fillRect(x + 2, y + 2, 1, 4);
    ctx.fillStyle = '#d9971a';
    ctx.fillRect(x + 4, y + 2, 1, 4);
  }

  function drawHUD() {
    if (!hudGradient) {
      hudGradient = ctx.createLinearGradient(0, 0, 0, 36);
      hudGradient.addColorStop(0, 'rgba(8, 16, 38, 0.5)');
      hudGradient.addColorStop(0.68, 'rgba(8, 16, 38, 0.2)');
      hudGradient.addColorStop(1, 'rgba(8, 16, 38, 0)');
    }
    ctx.fillStyle = hudGradient;
    ctx.fillRect(0, 0, VIEW_W, 36);

    const label = { color: C.text, shadow: C.textShadow };
    const value = { color: '#ffffff', shadow: C.textShadow };

    drawPixelText(ctx, 'MARIO', 10, 6, label);
    drawPixelText(ctx, formatScore(score), 10, 16, value);

    drawPixelText(ctx, 'COINS', 78, 6, label);
    drawHudCoin(78, 16);
    drawPixelText(ctx, '×' + String(coins).padStart(2, '0'), 88, 16, value);

    drawPixelText(ctx, 'WORLD', 144, 6, label);
    drawPixelText(ctx, getLevelDef().label, 144, 16, value);

    drawPixelText(ctx, 'LIVES', 208, 6, label);
    drawPixelText(ctx, '×' + lives, 208, 16, value);

    drawPixelText(ctx, 'TIME', 264, 6, label);
    drawPixelText(ctx, String(Math.max(0, levelTime)).padStart(3, '0'), 264, 16, {
      color: levelTime <= 100 ? '#ffb3a3' : '#ffffff',
      shadow: C.textShadow,
    });

    // A tiny progress marker under the coins column feels nice on wide screens
    // without changing the classic HUD layout.
    const progress = clamp((player ? player.x : 0) / Math.max(120, LEVEL_GOAL_X - 40), 0, 1);
    ctx.fillStyle = 'rgba(8, 16, 38, 0.45)';
    ctx.fillRect(0, 35, VIEW_W, 2);
    ctx.fillStyle = C.yellow;
    ctx.fillRect(0, 35, Math.round(VIEW_W * progress), 2);
  }

  function renderIntro(now) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    drawPixelText(ctx, 'WORLD ' + getLevelDef().label, VIEW_W / 2, 92, {
      scale: 2,
      color: C.text,
      shadow: '#333333',
      align: 'center',
    });

    const spr = getPlayerSprite('small', 'normal', 'idle');
    const scale = 2;
    const spriteW = spr.canvas.width * scale;
    const spriteH = spr.canvas.height * scale;
    const label = '× ' + lives;
    const labelW = pixelTextWidth(label, 2, 1);
    const startX = Math.round((VIEW_W - (spriteW + 10 + labelW)) / 2);
    const iconY = 130;
    ctx.drawImage(spr.canvas, startX, iconY, spriteW, spriteH);
    drawPixelText(ctx, label, startX + spriteW + 10, iconY + (spriteH - 14) / 2, {
      scale: 2,
      color: C.text,
      shadow: '#333333',
    });

    // Small blinking prompt (uses pixel font so it matches the rest of the game).
    if (Math.floor(now / 500) % 2 === 0) {
      drawPixelText(ctx, 'PRESS JUMP TO START', VIEW_W / 2, 190, {
        scale: 1,
        color: 'rgba(255,255,255,0.55)',
        shadow: null,
        align: 'center',
      });
    }
  }

  function render(now) {
    const def = getLevelDef();
    applyTheme(def.theme);
    if (state === 'intro') {
      renderIntro(now);
      return;
    }

    ctx.imageSmoothingEnabled = false;
    const cam = Math.round(cameraX);

    drawThemeBackground(def.theme, cam);
    if (def.goalType === 'flag') drawSetPieces(cam);
    if (isCastleTheme(def.theme)) drawLava(cam, now);
    drawPlants(cam);
    drawPipes(cam);
    drawItems(cam, true);
    drawTiles(cam, now);
    drawMovers(cam);
    drawItems(cam, false);
    drawHazards(cam, now);
    drawAxe(cam);
    drawEnemies(cam);
    drawBoss(cam);
    drawBossFireballs(cam);
    drawFireballs(cam);
    drawPlayer(cam, now);
    drawParticles(cam);
    drawCoinPops(cam);
    drawPopups(cam);

    if (state !== 'title') drawHUD();
  }

  // -------------------------------------------------------------------------
  // UI helpers
  // -------------------------------------------------------------------------

  function updateSoundButton() {
    if (!soundBtn) return;
    soundBtn.textContent = soundEnabled ? '声音：开' : '声音：关';
    soundBtn.setAttribute('aria-pressed', String(soundEnabled));
  }

  function toggleSound() {
    soundEnabled = !soundEnabled;
    storageSet('smb11_sound', soundEnabled ? 'on' : 'off');
    updateSoundButton();
    audio.unlock();
    audio.setMuted(!soundEnabled);
    if (soundEnabled) {
      audio.unlock();
      if (state === 'playing') audio.startMusic(currentMusicTrack());
    }
  }

  function isFullscreen() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function updateFullscreenButton() {
    if (!fullBtn) return;
    fullBtn.textContent = isFullscreen() ? '退出全屏' : '全屏';
  }

  function toggleFullscreen() {
    const root = document.documentElement;
    if (isFullscreen()) {
      const exit = document.exitFullscreen || document.webkitExitFullscreen;
      if (exit) {
        const result = exit.call(document);
        if (result && result.catch) result.catch(() => {});
      }
    } else {
      const enter = root.requestFullscreen || root.webkitRequestFullscreen;
      if (enter) {
        const result = enter.call(root);
        if (result && result.catch) result.catch(() => {});
      }
    }
  }

  // -------------------------------------------------------------------------
  // Input wiring
  // -------------------------------------------------------------------------

  function isActivationKey(code) {
    return code === 'Enter' || code === 'NumpadEnter' || code === 'Space';
  }

  function onKeyDown(event) {
    const code = event.code;
    const target = event.target;
    const inControl =
      target &&
      (target.tagName === 'BUTTON' ||
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT');
    const activate = isActivationKey(code);

    if (code === 'KeyM') {
      event.preventDefault();
      if (!event.repeat) toggleSound();
      return;
    }

    // Let the focused button receive Enter / Space natively.
    if (inControl && activate) return;

    if (state === 'title' || state === 'gameover' || state === 'victory') {
      if (activate) {
        event.preventDefault();
        if (!event.repeat) {
          if (state === 'title' && savedRun) continueSavedRun();
          else startNewRun();
        }
      } else if (ACTION_KEYS[code]) {
        event.preventDefault();
      }
      return;
    }

    if (state === 'levelclear') {
      if (activate) {
        event.preventDefault();
        if (!event.repeat) advanceToNextLevel();
      } else if (ACTION_KEYS[code]) {
        event.preventDefault();
      }
      return;
    }

    if (state === 'paused') {
      if (code === 'KeyP' || code === 'Escape' || activate) {
        event.preventDefault();
        if (!event.repeat) resumeGame();
        return;
      }
      if (code === 'KeyR') {
        event.preventDefault();
        if (!event.repeat) startNewRun();
        return;
      }
      if (ACTION_KEYS[code]) event.preventDefault();
      return;
    }

    if (code === 'KeyP' || code === 'Escape') {
      event.preventDefault();
      if (!event.repeat) togglePause();
      return;
    }

    if (code === 'KeyR') {
      event.preventDefault();
      if (!event.repeat) startNewRun();
      return;
    }

    const action = ACTION_KEYS[code];
    if (action) {
      event.preventDefault();
      if (event.repeat) return;
      setKeyboardAction(action, true);
    }
  }

  function onKeyUp(event) {
    const action = ACTION_KEYS[event.code];
    if (!action) return;
    setKeyboardAction(action, false);
  }

  function bindTouchControls() {
    const buttons = document.querySelectorAll('.tbtn');
    buttons.forEach((btn) => {
      const action = btn.dataset.action;
      btn.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        event.preventDefault();
        audio.unlock();
        document.body.classList.add('touch-mode');
        if (touchPointers.has(event.pointerId)) return;
        touchPointers.set(event.pointerId, { action, btn });
        try {
          btn.setPointerCapture(event.pointerId);
        } catch (err) {
          // Pointer capture is a nice-to-have; the button still works without it.
        }
        touchState[action] = true;
        btn.classList.add('is-held');
        pressAction(action);
      });

      const release = (event) => {
        const info = touchPointers.get(event.pointerId);
        if (!info) return;
        touchPointers.delete(event.pointerId);
        let stillHeld = false;
        for (const value of touchPointers.values()) {
          if (value.action === info.action) {
            stillHeld = true;
            break;
          }
        }
        if (!stillHeld) {
          touchState[info.action] = false;
          info.btn.classList.remove('is-held');
        }
      };

      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('contextmenu', (event) => event.preventDefault());
    });
  }

  // -------------------------------------------------------------------------
  // Debug / test bridge (harmless in normal play, handy for automated tests)
  // -------------------------------------------------------------------------

  function debugSnapshot() {
    return {
      state,
      overlay: overlayMode,
      level: currentLevelIndex,
      levelLabel: getLevelDef().label,
      world: levelWorld(getLevelDef()),
      theme: getLevelDef().theme,
      goalType: getLevelDef().goalType,
      score,
      coins,
      lives,
      time: levelTime,
      timeAcc: Number(timeAcc.toFixed(3)),
      best,
      world1Cleared,
      world2Cleared,
      clearedWorlds: [world1Cleared ? 1 : null, world2Cleared ? 2 : null].filter(Boolean),
      savedRun: savedRun ? { ...savedRun } : null,
      soundEnabled,
      cameraX: Number(cameraX.toFixed(2)),
      player: player
        ? {
            x: Number(player.x.toFixed(2)),
            y: Number(player.y.toFixed(2)),
            w: player.w,
            h: player.h,
            vx: Number(player.vx.toFixed(2)),
            vy: Number(player.vy.toFixed(2)),
            power: player.power,
            grounded: player.grounded,
            invuln: Number(player.invuln.toFixed(2)),
            starTimer: Number(player.starTimer.toFixed(2)),
            hidden: player.hidden,
            facing: player.facing,
            ride: player.ride ? player.ride.id : null,
          }
        : null,
      flag: flag
        ? {
            phase: flag.phase,
            active: flag.active,
            bannerY: Number(flag.bannerY.toFixed(1)),
          }
        : null,
      enemies: enemies
        .filter((e) => !e.dead)
        .map((e) => ({
          type: e.type,
          state: e.state,
          x: Math.round(e.x),
          y: Math.round(e.y),
          active: e.active,
        })),
      items: items.map((it) => ({
        kind: it.kind,
        x: Math.round(it.x),
        y: Math.round(it.y),
        emerge: Number(it.emerge.toFixed(2)),
        active: it.active,
      })),
      plants: plants.map((pl) => ({
        x: pl.x,
        phase: pl.phase,
        emerge: Number(pl.emerge.toFixed(2)),
        dead: pl.dead,
      })),
      fireballs: fireballs.length,
      bossFireballs: bossFireballs.length,
      hazards: hazards.length,
      movers: movers.map((m) => ({
        id: m.id,
        x: Number(m.x.toFixed(2)),
        y: m.y,
        w: m.w,
        dx: Number(m.dx.toFixed(3)),
        look: m.look,
      })),
      hazardList: hazards.map((h) => ({
        x: Math.round(h.x),
        y: Math.round(h.y),
        angle: Number(h.angle.toFixed(3)),
        length: h.length,
      })),
      bridgeRemaining: map
        ? map.reduce((n, row) => n + Array.from(row).filter((id) => id === T.BRIDGE).length, 0)
        : 0,
      boss: boss
        ? {
            x: Math.round(boss.x),
            y: Math.round(boss.y),
            hp: boss.hp,
            maxHp: boss.maxHp,
            state: boss.state,
            active: boss.active,
            dead: boss.dead,
            face: boss.face,
          }
        : null,
      axe: axe ? { x: Math.round(axe.x), y: Math.round(axe.y), taken: axe.taken } : null,
      cutsceneTimer: Number(cutsceneTimer.toFixed(2)),
      bridgeCollapse: {
        active: bridgeCollapse.active,
        index: bridgeCollapse.index,
        total: bridgeCollapse.cols.length,
      },
      particles: particles.length,
      popups: popups.length,
      audio: {
        available: !!audio.ctx,
        state: audio.ctx ? audio.ctx.state : 'none',
        musicOn: audio.musicOn,
        muted: audio.muted,
        track: audio.track
          ? Object.keys(MUSIC_TRACKS).find((name) => MUSIC_TRACKS[name] === audio.track) || null
          : null,
      },
    };
  }

  function debugWarp(col, row = GROUND_ROW) {
    if (state === 'intro') finishIntro();
    if (state !== 'playing') return false;
    player.x = col * TILE;
    player.y = row * TILE - player.h;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    player.coyote = 0;
    player.jumpBuffer = 0;
    player.prevBottom = player.y + player.h;
    player.hidden = false;
    cameraX = clamp(player.x + player.w / 2 - 112, 0, MAX_CAMERA);
    return true;
  }

  function debugSetPower(power) {
    if (state === 'intro') finishIntro();
    if (state !== 'playing') return false;
    if (power !== 'small' && power !== 'big' && power !== 'fire') return false;
    if (power === 'small') {
      if (player.power !== 'small') {
        player.power = 'small';
        player.w = SMALL_W;
        player.h = SMALL_H;
        player.y += BIG_H - SMALL_H;
        player.x += (BIG_W - SMALL_W) / 2;
      }
    } else if (player.power === 'small') {
      growPlayer(power);
    } else {
      player.power = power;
    }
    return true;
  }

  function debugPlace(x, y, vx = 0, vy = 0) {
    if (state === 'intro') finishIntro();
    if (state !== 'playing') return false;
    player.x = x;
    player.y = y;
    player.vx = vx;
    player.vy = vy;
    player.grounded = false;
    player.coyote = 0;
    player.jumpBuffer = 0;
    player.prevBottom = y + player.h;
    player.hidden = false;
    cameraX = clamp(x + player.w / 2 - 112, 0, MAX_CAMERA);
    return true;
  }

  function debugMapAt(col, row) {
    if (!map[row] || map[row][col] === undefined) return null;
    const id = map[row][col];
    const meta = blockMeta.get(tileKey(col, row));
    return {
      id,
      content: meta ? meta.content : null,
      coinsLeft: meta && meta.coinsLeft !== undefined ? meta.coinsLeft : null,
    };
  }

  function debugHitBlock(col, row) {
    if (state === 'intro') finishIntro();
    if (state !== 'playing') return false;
    if (!map[row] || map[row][col] === undefined) return false;
    hitBlock(col, row);
    return true;
  }

  function debugValidateMaps() {
    const issues = [];
    const sources = {
      GOOMBA_MAP,
      GOOMBA_SQUASH_MAP,
      SPINY_MAP,
      KOOPA_FRAME_A,
      KOOPA_FRAME_B,
      KOOPA_SHELL_MAP,
      PLANT_MAP,
      MUSHROOM_MAP,
      FLOWER_MAP,
      STAR_MAP,
      AXE_MAP,
    };
    for (const name of Object.keys(sources)) {
      sources[name].forEach((row, index) => {
        if (row.length !== 16) {
          issues.push(`${name} row ${index}: expected 16 chars, got ${row.length}`);
        }
      });
    }
    for (const ch of Object.keys(FONT)) {
      if (FONT[ch].length !== 35) {
        issues.push(`font glyph ${ch}: expected 35 bits, got ${FONT[ch].length}`);
      }
    }
    for (const name of Object.keys(MUSIC_TRACKS)) {
      const track = MUSIC_TRACKS[name];
      if (!track.lead || track.lead.length === 0 || track.lead.length % 8 !== 0) {
        issues.push(`MUSIC_TRACKS.${name}.lead invalid length`);
      }
      if (!track.bassRoots || track.bassRoots.length === 0) {
        issues.push(`MUSIC_TRACKS.${name}.bassRoots missing`);
      }
    }
    LEVELS.forEach((def, index) => {
      if (!def.label || !def.theme || !def.goalType || !def.cols) {
        issues.push(`LEVELS[${index}] is missing required metadata`);
      }
      if (def.goalType === 'flag' && (def.flagCol === undefined || def.castleCol === undefined)) {
        issues.push(`LEVELS[${index}] flag goal is missing positions`);
      }
      if (def.goalType === 'pipe' && (!def.exitPipe || !(def.pipes || []).some((p) => p.exit))) {
        issues.push(`LEVELS[${index}] pipe goal is missing exit pipe`);
      }
      if (def.goalType === 'boss' && (!def.boss || !def.axe)) {
        issues.push(`LEVELS[${index}] boss goal is missing boss or axe`);
      }
    });
    return issues;
  }

  function installDebugBridge() {
    window.__marioDebug = {
      start: () => startNewRun(),
      continue: () => continueSavedRun(),
      startAt: (index, power = 'small') => {
        if (!Number.isInteger(index) || index < 0 || index >= LEVELS.length) return false;
        beginLevel(index, { score: 0, coins: 0, lives: 3, power });
        return true;
      },
      next: () => {
        if (state === 'levelclear') advanceToNextLevel();
      },
      skipIntro: () => {
        if (state === 'intro') finishIntro();
      },
      warp: debugWarp,
      setPower: debugSetPower,
      place: debugPlace,
      press: (action) => pressAction(action),
      hitBlockAt: debugHitBlock,
      setTime: (value) => {
        levelTime = Math.max(0, Math.floor(Number(value) || 0));
      },
      snapshot: debugSnapshot,
      mapAt: debugMapAt,
      levels: () => JSON.parse(JSON.stringify(LEVELS)),
      validate: debugValidateMaps,
    };
  }

  // -------------------------------------------------------------------------
  // Event bindings
  // -------------------------------------------------------------------------

  function bindEvents() {
    if (overlayEl) {
      overlayEl.addEventListener('click', (event) => {
        const btn = event.target.closest ? event.target.closest('[data-action]') : null;
        if (!btn) return;
        btn.blur();
        const action = btn.dataset.action;
        audio.unlock();
        if (action === 'start' || action === 'restart') startNewRun();
        else if (action === 'continue') continueSavedRun();
        else if (action === 'next') advanceToNextLevel();
        else if (action === 'resume') resumeGame();
      });
    }

    if (soundBtn) {
      soundBtn.addEventListener('click', () => {
        soundBtn.blur();
        toggleSound();
      });
    }

    if (fullBtn) {
      if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) {
        fullBtn.hidden = true;
      } else {
        fullBtn.addEventListener('click', () => {
          fullBtn.blur();
          toggleFullscreen();
        });
      }
    }
    document.addEventListener('fullscreenchange', updateFullscreenButton);
    document.addEventListener('webkitfullscreenchange', updateFullscreenButton);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseAllHeld);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && state === 'playing') pauseGame();
      if (!document.hidden) lastFrame = performance.now();
    });

    window.addEventListener(
      'touchstart',
      () => {
        document.body.classList.add('touch-mode');
      },
      { passive: true, once: true }
    );

    bindTouchControls();

    if (stageEl) {
      stageEl.addEventListener('contextmenu', (event) => event.preventDefault());
    }
    const touchControls = document.getElementById('touchControls');
    if (touchControls) {
      touchControls.addEventListener('contextmenu', (event) => event.preventDefault());
    }
  }

  // -------------------------------------------------------------------------
  // Main loop and boot
  // -------------------------------------------------------------------------

  function isSimulationState() {
    return (
      state === 'playing' ||
      state === 'intro' ||
      state === 'dying' ||
      state === 'flag' ||
      state === 'exit' ||
      state === 'bossfall'
    );
  }

  function frame(now) {
    requestAnimationFrame(frame);

    const elapsedRaw = (now - lastFrame) / 1000;
    lastFrame = now;
    const elapsed = Math.min(Math.max(elapsedRaw, 0), 0.1);

    if (isSimulationState()) {
      accumulator += elapsed;
      let guard = 0;
      while (accumulator >= FIXED_STEP && guard < 4) {
        update(FIXED_STEP);
        accumulator -= FIXED_STEP;
        guard += 1;
        if (!isSimulationState()) {
          accumulator = 0;
          break;
        }
      }
      if (guard >= 4) accumulator = 0;
    } else {
      accumulator = 0;
    }

    render(now);
  }

  function boot() {
    loadPreferences();
    updateSoundButton();
    updateFullscreenButton();
    initSprites();
    currentLevelIndex = 0;
    const def = applyLevelGeometry(LEVELS[0]);
    applyTheme(def.theme);
    buildLevel(def);
    resetPlayer('small');
    state = 'title';
    levelTime = def.time || 400;
    score = 0;
    coins = 0;
    lives = 3;
    showOverlay('title');
    bindEvents();
    installDebugBridge();

    lastFrame = performance.now();
    requestAnimationFrame(frame);
  }

  boot();

})();
