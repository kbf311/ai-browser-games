(() => {
  'use strict';

  // Store horizontal runs once. All coordinates are integer pixels relative to the feet.
  const sprite = rows => rows.flatMap((row, y) =>
    Array.from(row.matchAll(/([^.])\1*/g), m => [m.index, y, m[0].length, m[1]]));
  const reverse = row => [...row].reverse().join('');
  const pair = rows => sprite(rows.map(row => row + reverse(row)));
  const wings = rows => [sprite(rows), sprite(rows.map(reverse))];
  const ink = '#242146';
  const basic = {
    '#': ink, w: '#fffef1', y: '#ffeb68', o: '#ffa22f', r: '#d45238',
    p: '#ff9098', g: '#89e943', l: '#42af46', f: '#21845b'
  };

  const jelly = {
    ...basic, a: '#b4fffa', c: '#62f5ff', u: '#29c8fc', v: '#228bf5',
    b: '#3357d4', d: '#413caa'
  };
  const sprout = sprite([
    '####...####',
    '#yyg#.#ygg#',
    '.#glg#glg#.',
    '..###l###..',
    '....#f#....'
  ]);
  const dome = sprite([
    '......######......',
    '....##aacccc##....',
    '...#awwcuucccu#...',
    '..#acuuuuuuuuuv#..'
  ]);
  const smile = sprite([
    '..#cuuuuuuuuuuv#..',
    '.#cuuuuuuuuuuuvv#.',
    '.#uuuuuuuuuuuuvv#.',
    '.#uppu#u#uuppvvv#.',
    '#cuuuuu#uuuuuvvvb#'
  ]);
  const jellyEyes = sprite(['##...##', 'w#...w#', '##...##']);
  const blink = sprite(['##...##']);
  const rim = sprite(['#cvvuuuuuuuvvvvbb#']);
  const puddle = sprite([
    '#vvvuuuuuuuvvvvbb#',
    '#bvvvvvvvvvvbbbbd#',
    '.#bdbbbbbbbddddb#.',
    '..##############..'
  ]);

  const scarab = {
    ...basic, a: '#ff8749', c: '#ff423d', b: '#c52346', d: '#801e4d',
    h: '#bfa5de', m: '#70629f', s: '#413066'
  };
  const shell = sprite([
    '..##.....##.........',
    '.#h#.....#h#........',
    '.#hm#...#hm#........',
    '.#mm#...#mm####.....',
    '..#sm###ms#aacc##...',
    '..#smhhmms#wwaccc#..',
    '.##mmssmmm#wacbbcc#.',
    '.#msssssssm#cc#bcc#.',
    '#ssmsssmsss#ccccccb#',
    '#syy#s#yyss#cccbccb#',
    '#soy#s#yoss#bbb#bbd#',
    '.#ssssssss#bddb#dd#.',
    '..#sssss##sdddddd#..',
    '...##############...'
  ]);
  const claw = sprite(['.###.', '#yos#', '####.']);

  const dusk = {
    ...basic, a: '#e0b1ff', c: '#ad6bfb', b: '#7943d7', d: '#512792',
    h: '#f46caf', s: '#aa3796'
  };
  const batWings = [
    wings([
      '...###..',
      '..#acb#.',
      '.#abbbb#',
      '#acb#bb#',
      '#cbph#bb',
      '#bphsh#b',
      '#hs#ssh#',
      '#s#.##s#',
      '##....##'
    ]),
    wings([
      '...####.',
      '.##accb#',
      '#accbbbb',
      '#bb#hhbb',
      '#hhs#sh#',
      '#s##.#s#',
      '##....##'
    ]),
    wings([
      '......##',
      '....##cc',
      '..##accb',
      '.#acbbbb',
      '.#cbbhh#',
      '#cbhss#.',
      '#bhs##..',
      '#hs#....',
      '##......'
    ])
  ];
  const bat = sprite([
    '.##......##.',
    '.#c#....#c#.',
    '.#cp####pc#.',
    '.#acaaaccb#.',
    '#accccccbbb#',
    '#cbbbbbbbbd#',
    '#bbbbbbbbbd#',
    '#dbbbbbbbdd#',
    '#dd####dddd#',
    '.#dwwwwddd#.',
    '..#wddwdd#..',
    '...######...'
  ]);
  const batEyes = sprite(['yy..yy', 'yo..yo', 'oo..oo']);
  const batBlink = sprite(['##..##']);

  const burr = {
    ...basic, a: '#ffe8a6', c: '#ddf6ff', b: '#9bbce5', d: '#686fa3',
    h: '#b45439', s: '#713852'
  };
  const quills = [
    sprite([
      '.......##..........',
      '...#..#ww#..##.....',
      '..#w#.#ww#.#ww#....',
      '..#ww#www##www#....',
      '..#wwwwcwwwwc#...##',
      '..#wcccbcwccw####w#',
      '...#bbddbccb#wwww#.',
      '...#dddbddbcwccc#..',
      '...#bbbdddbbcbb####',
      '...#dddbdddbccwwww#',
      '...#bddbddbbcwwwc#.',
      '...#dbbdddbbccc##..',
      '...#ddbdddbbbb#....',
      '....#ddddddbbc#....',
      '.....##########....'
    ]),
    sprite([
      '..........##.......',
      '.....##..#ww#......',
      '....#ww##www#..##..',
      '.##.#www#wwc###w#..',
      '.#w##wwwwwc#wwww#..',
      '.#wwwwccwccwwww#...',
      '..#cccbccbbccc####.',
      '...#bbdbddbb##www#.',
      '...#bddbddbcwwww#..',
      '...#ddbdddbcccc#...',
      '...#dddbdddbbb#####',
      '...#dbdddbbcwwwww#.',
      '...#ddbdddbcccc##..',
      '....#ddddddbb##....',
      '.....########......'
    ])
  ];
  const snout = sprite([
    '....#####....',
    '...#aaaoo#...',
    '..#aaooohh#..',
    '..#a##ohhh#..',
    '.#aa#ohhhs#..',
    '##aaaoohhs#..',
    '#waaaohhss#..',
    '.##aohhss#...',
    '...######....'
  ]);

  // The eight owl guardians share a feather pattern with individual plumage.
  const guardians = [
    ['#82faff', '#27c6f8', '#2773da', '#424497'],
    ['#d2ff78', '#81dd44', '#1caa63', '#205b68'],
    ['#ffec74', '#ffac32', '#ea5737', '#9a3554'],
    ['#ffbec2', '#ff718f', '#dd4577', '#942975'],
    ['#ebfdff', '#94edff', '#58b2ed', '#4563b2'],
    ['#fff487', '#ff8053', '#e22d44', '#91234f'],
    ['#ecb6ff', '#ac70fc', '#7641d2', '#4b317f'],
    ['#f369ad', '#ab3c90', '#612d7f', '#39235e']
  ].map(([a, c, b, d]) => ({
    ...basic, a, c, b, d, k: '#fff9ca', s: '#ffdb92', t: '#c68063'
  }));
  const owlWings = [
    wings([
      '..##......',
      '.#aa#.....',
      '.#aac#....',
      '.#acc##...',
      '..#ccc##..',
      '.##cccc##.',
      '#acccccc##',
      '#aacbccccc',
      '.#ccbcbccb',
      '..#bcbcbcb',
      '.#accbbbbb',
      '..#ccbbdbd',
      '...#bbdbdd',
      '....#ddddd',
      '.....#####'
    ]),
    wings([
      '.####.....',
      '#aaac#####',
      '#accccaaaa',
      '.#aacccccc',
      '..#ccccbbc',
      '.#acccbccb',
      '#accbcbcbc',
      '#aaccbcbcb',
      '.##ccbbbbb',
      '.#ccbbbdbd',
      '.#cbbbdbdd',
      '..##bdbddd',
      '...#bd#ddd',
      '...###.###'
    ]),
    wings([
      '.....#####',
      '....#aaaaa',
      '...#aacccc',
      '..#aaccbcc',
      '.#acccccbc',
      '#acccbcccb',
      '#accbcbcbc',
      '.##ccbcbcb',
      '.#ccbbbbbb',
      '#ccbbbbdbd',
      '###bbbdbdd',
      '..#cbdbddd',
      '.#cbdd#ddd',
      '.####..###'
    ])
  ];
  const owl = pair([
    '.......########',
    '.....##aaaaaaaa',
    '....#aacccccccc',
    '...#acccccccccc',
    '..#accccccccccc',
    '..#cccccccccccc',
    '.#acccccccccccb',
    '.#cccccccccbbbb',
    '.#cccccccbbbbbb',
    '#acccccbbbbbbbb',
    '#ccccbbbbbbbbbb',
    '#cccbbbbbbbbbbb',
    '#ccbbbbbbbbbbbb',
    '#ccbbbbbbbbbbbb',
    '#cbbbbbbbbbbbbb',
    '#cbbbbbbkkkkkkk',
    '#bbbbbbkkkwwwww',
    '.#bbbkkkwwwwwww',
    '.#bbbkkwwwwwwww',
    '..#dbkkwsswwwss',
    '..#dbbkkwssswws',
    '...#ddbkkwwwwww',
    '....#ddbsskkkkk',
    '.....##ddssssss',
    '.......########'
  ]);
  const owlMask = pair([
    '...###......',
    '..#www##....',
    '.#wwwwww##..',
    '#wwkkwwwww#.',
    '.##kkkwwwww#',
    '..#d##kkkww#',
    '..#dyy##kkk#',
    '.#ddyw#y####',
    '.#ddyo#yd##y',
    '.#kdooood#yo',
    '#wkkdddd#yoo',
    '#wwwkkkd#ooo',
    '.##wwkkk#roo',
    '...##kkks#rr',
    '.....##kks#r',
    '.......#####'
  ]);
  const owlBlink = pair([
    '....dd......',
    '....dddd....',
    '....####....',
    '....dddd....'
  ]);
  const crowns = [
    pair([ // Meadow
      '........##',
      '.##....#yy',
      '#wy#..#ywy',
      '#yy###yyyo',
      '.#oyyyyo##',
      '.#yyyr#aww',
      '..#yo#yacc',
      '..#ro#yccb',
      '..#wyy#bbd',
      '..#yooo###',
      '...#######'
    ]),
    pair([ // Laurel wreath
      '...###....',
      '...#wa#.##',
      '###.#ac##y',
      '#wa##cc#yy',
      '.#ac#bd#yo',
      '..#cb##roo',
      '###db#oy##',
      '#aacboy#ac',
      '.#bbooy#cb',
      '..##oyyo##',
      '....######'
    ]),
    pair([ // Solar disc
      '.........#',
      '.....#..#y',
      '.#..#y##yw',
      '#y#.#o#yww',
      '#oy###oyyy',
      '#oyyo#oyyo',
      '.#ccco#ooa',
      '..#ddyo###',
      '..#wyyyccc',
      '..#byyoddd',
      '...#######'
    ]),
    pair([ // Coral shell
      '........##',
      '....##.#ww',
      '...#wk#wwk',
      '.##kwk#kwk',
      '#kkwks#kkk',
      '#sksks#ssk',
      '.#sks#occ#',
      '..#s#occca',
      '..#yoy#bca',
      '..#oyooy#b',
      '...#######'
    ]),
    pair([ // Ice crystals
      '.........#',
      '....#...#w',
      '...#w#.#ww',
      '.#.#wa#aww',
      '#a##aa#caw',
      '#ac#cc#cca',
      '.#bc#b#bcc',
      '..#bb#y#bb',
      '..#yyyyy##',
      '..#coooyyy',
      '...#######'
    ]),
    pair([ // Ancient city
      '.........#',
      '.###....#y',
      '.#wy#..#yw',
      '.#yy#.#yyy',
      '.#yo##yyaa',
      '.#yoyyoacc',
      '.#b#yooccb',
      '..#bboy#bb',
      '..#oyyoo##',
      '..#yyyyyyy',
      '...#######'
    ]),
    pair([ // Thunderclouds
      '.......###',
      '###...#wyy',
      '#wy#.#wyyy',
      '.#yy#yoooy',
      '..#oy###yy',
      '.#oyycc#oy',
      '..#oycd#yo',
      '...#oc#yoo',
      '...#oyyodc',
      '...#doyydd',
      '....######'
    ]),
    pair([ // Lunar eclipse
      '.##.....##',
      '.#y#...#wy',
      '.#yo#.#wyy',
      '.#yo##yo##',
      '..#yo#o#cc',
      '..#oy##cca',
      '..#boy#bcc',
      '..#bboy#db',
      '..#daayyo#',
      '..#dbbboyy',
      '...#######'
    ])
  ];
  const talon = sprite([
    '..####..',
    '..#ro#..',
    '.#yyyoo#',
    '#yoyoyo#',
    '#ororor#',
    '.######.'
  ]);

  window.drawCritter = function drawCritter(ctx, kind, x, y, dir, time, variant = 0, hit = false) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (dir > 0) ctx.scale(-1, 1);
    const colors = kind === 'slime' ? jelly : kind === 'beetle' ? scarab :
      kind === 'bat' ? dusk : kind === 'spike' ? burr : guardians[variant];
    function put(runs, dx, dy) {
      for (const [u, v, width, color] of runs) {
        ctx.fillStyle = hit && color !== '#' ? '#fff' : colors[color];
        ctx.fillRect(dx + u, dy + v, width, 1);
      }
    }
    const closed = time % 3.6 > 3.46;
    const step = Math.floor(time * 8) % 4;
    const stride = [0, 1, 0, -1][step];
    const bob = step % 2;
    switch (kind) {
      case 'slime': {
        const wave = Math.sin(time * 7);
        const lift = Math.round(wave);
        put(sprout, -5 + Math.round(Math.cos(time * 7)), -17 - lift);
        put(dome, -9, -13 - lift);
        put(puddle, -9, -4);
        if (lift > 0) put(rim, -9, -5);
        put(smile, -9, -9 - lift);
        put(closed ? blink : jellyEyes, -5, -9 - lift + Number(closed));
        break;
      }
      case 'beetle':
      case 'spike':
        put(claw, -7 + stride, -3);
        put(claw, 2 - stride, -3);
        if (kind === 'beetle') {
          put(shell, -10, -16 + bob);
        } else {
          put(quills[Math.floor(time * 10) % 2], -9, -17);
          put(snout, -10, -11 + bob);
        }
        break;
      case 'bat': {
        const flap = [0, 1, 2, 1][Math.floor(time * 13) % 4];
        const wing = batWings[flap];
        const top = [-16, -12, -9][flap];
        put(wing[0], -12, top);
        put(wing[1], 4, top);
        put(bat, -6, -13);
        put(closed ? batBlink : batEyes, -4, closed ? -7 : -8);
        break;
      }
      case 'boss': {
        const flap = 1 - Math.round(Math.sin(time * 9));
        const wing = owlWings[flap];
        const top = -26 + 3 * flap;
        const lift = Math.round(Math.sin(time * 6));
        put(wing[0], -21, top);
        put(wing[1], 11, top);
        put(owl, -15, -28 - lift);
        put(crowns[variant], -10, -36 - lift);
        put(owlMask, -13, -24 - lift);
        if (closed) put(owlBlink, -13, -18 - lift);
        put(talon, -11 + stride, -6);
        put(talon, 3 - stride, -6);
        break;
      }
    }
    ctx.restore();
  };
})();
