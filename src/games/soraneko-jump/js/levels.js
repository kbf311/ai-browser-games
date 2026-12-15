// One tile is 16 pixels. All route heights below are measured up from the meadow.
const SkyLevels = (() => {
  const worlds = [
    ['風車の丘', 'そよ風のさんぽ道', '木もれ日の坂', '空にかかる橋', '風車の門番'],
    ['しずくの森', 'こけむす小道', '葉っぱのトランポリン', 'ゆれる木の上', '森のばんにん'],
    ['太陽の砂海', 'オアシスへ', 'くずれる砂の道', '砂のピラミッド', '神殿の主'],
    ['サンゴの入江', '波打ちぎわ', '島から島へ', '潮風のリフト', '岬の大決戦'],
    ['星降る雪原', '粉雪の丘', 'つるつるスロープ', '星の降る夜', '氷の門番'],
    ['夕焼けの古都', '屋根の上の散歩', '古い時計塔', '夕暮れの大通り', '黄昏の決闘'],
    ['雷鳴の空', '雲海をこえて', '嵐の空中庭園', '稲妻の回廊', '雷雲の主'],
    ['月影の城', '月明かりの城壁', '夜空の階段', '最後の試練', '夜明けの鐘']
  ];

  // Every course has a hand-picked sequence, with a safe checkpoint at '|'.
  // Capitals mark the three optional star routes.
  const routes = [
    'trail Steps bridge | Hills garden Spring',
    'Garden hills trail Steps | bridge logs Loft',
    'steps Bridge logs spring | Loft lift Creek',
    'Hills creek Garden | logs Steps',

    'logs Loft creek Garden | hills thorns Bridge',
    'spring Canopy thorns steps | High spring creek Loft',
    'Creek lift logs Canopy | drift garden Lift hills',
    'Thorns garden High | creek Canopy logs',

    'hills Dunes thorns steps | Ruins loft Spring',
    'Crumble creek Loft ruins | bridge Canopy crumble dunes',
    'ruins Pyramid crumble dunes | High thorns pyramid Drift',
    'Dunes crumble Ruins | thorns Lift steps',

    'bridge Tide logs Drift | creek spring Loft lift',
    'Tide lift canopy creek | Drift crumble tide High',
    'drift Creek tide Lift | logs Drift high tide',
    'Lift dunes Tide | drift spring Canopy',

    'Hills ice bridge Steps | drift Ice garden high',
    'ice Slope steps ruins | Dunes ice Loft drift slope',
    'slope Drift ice high | tide crumble Ice slope Canopy',
    'Ice lift Slope | ruins steps High drift',

    'loft Ruins roofs crumble | Pyramid thorns roofs Lift',
    'Lift stairs roofs High | stairs drift Canopy crumble',
    'Roofs ruins stairs Thorns | slope roofs High dunes ruins',
    'Ruins loft Lift | roofs thorns Stairs tide',

    'drift Tide crumble Sky | canopy drift Stairs tide',
    'Canopy sky high lift | Sky crumble drift High roofs',
    'stairs Crumble tide ruins Sky | lift thorns Drift sky tide',
    'Sky drift Crumble | stairs canopy Lift high',

    'Roofs pyramid thorns drift Ruins | sky slope Stairs roofs high',
    'stairs Ice sky High lift | tide Stairs crumble roofs drift',
    'Sky thorns high tide Crumble roofs | drift ice stairs Sky ruins pyramid',
    'Pyramid stairs sky Ruins | thorns drift roofs High'
  ];

  function build(index) {
    const world = Math.floor(index / 4), boss = index % 4 === 3;
    const terrain = [], items = [], enemies = [], hazards = [], decor = [];
    let base = 0, checkpoint, hasStar, stars = 0, sequence = 0;
    const X = x => Math.round((base + x) * 16);
    const Y = h => Math.round(208 - h * 16);
    function slab(x, w, h = 0, type = 'land', dx = 0, dy = 0) {
      const left = X(x), top = Y(h);
      terrain.push({type, x:left, y:top, w:w*16, h:type==='land'||type==='ice' ? 220 : 16,
        x0:left, y0:top, dx:dx*16, dy:dy*16, phase:sequence++ * 1.68, timer:0});
    }
    const land = (x,w,h) => slab(x,w,h);
    const ledge = (x,w,h) => slab(x,w,h,'ledge');
    const lift = (x,w,h,dx=0,dy=0) => slab(x,w,h,'lift',dx,dy);
    const crumble = (x,w,h) => slab(x,w,h,'crumble');
    const block = (x,h=4,kind='prize') => slab(x,1,h,kind);
    const spring = (x,h=0) => slab(x,1.5,h+0.5,'spring');
    function coin(x,h) { items.push({x:X(x),y:Y(h),type:'coin'}); }
    function row(x,h,n=3) { for (let i=0;i<n;i++) coin(x+i,h); }
    function arc(x,h,n=5) { for(let i=0;i<n;i++) coin(x+i,h+Math.sin(i*Math.PI/(n-1))*0.9); }
    function star(x,h) {
      if (hasStar) items.push({type:'star',x:X(x),y:Y(h),id:stars++});
      else coin(x,h);
    }
    function foe(x,to,h=0,kind='slime') {
      const a=X(x), b=X(to);
      enemies.push({kind,x:(a+b)/2,y:Y(h),a,b,y0:Y(h),dir:-1,t:sequence++ * 1.13,vy:0,hit:0});
    }
    const danger = (x,w,h=0) => hazards.push({x:X(x), y:Y(h)-9, w:w*16});
    const prop = (x,h,type) => decor.push({x:X(x),y:Y(h),type});
    const walker = world >= 2 ? 'beetle' : 'slime';
    const air = (x,to,h) => foe(x,to,h,'bat');
    const chunks = {
      trail() {
        land(0,16); ledge(3,4,3); row(4,4.3); block(9,5); star(9.5,6.6);
        foe(8,12); arc(14,1.5); land(18,3); return 21;
      },
      steps() {
        land(0,4); land(4,3,1); land(7,4,2); land(11,4,3);
        row(5,2.4,2); block(8,6); star(8.5,7.45); arc(13,4.2);
        land(17,4,1); if(world>0) foe(11.7,14.3,3,walker); return 21;
      },
      hills() {
        land(0,6); land(6,5,2); land(11,6); land(17,4,1);
        foe(1,5,0,walker); arc(5,3.1); ledge(12,4,5); star(14,6.4);
        row(12.5,1.3,4); foe(17.7,20.3,1); return 21;
      },
      bridge() {
        land(0,4); ledge(6,4,1); ledge(12,4,2); land(18,4);
        arc(3,2); arc(9,3); block(14,6); star(14.5,7.5);
        if(world) air(15,19,4.7); return 22;
      },
      garden() {
        land(0,20); ledge(3,5,3); ledge(10,4,5);
        foe(3,7); row(4,4.3); row(10.5,6.3); star(13.5,6.4);
        block(16,4,'heart'); foe(10,14,0,walker); return 20;
      },
      logs() {
        land(0,4); land(6,3,2); land(11,3,1); land(16,5,2);
        arc(3,2.8); arc(9,3.5); block(12,5); star(12.5,6.6);
        foe(16.8,20.2,2,walker); return 21;
      },
      spring() {
        land(0,12); spring(4); row(4.75,2.2,1); coin(4.75,4.1); coin(4.75,6);
        ledge(6,6,7); row(7,8.25); star(10,8.5); ledge(14,4,4);
        land(15,6); arc(10,1.7); foe(7,10); return 21;
      },
      loft() {
        land(0,9); ledge(2,3,3); ledge(7,4,6); ledge(12,4,3); land(18,4,1);
        row(3,4.3,2); row(7.5,7.3,3); star(10.5,7.4); arc(14,4.2);
        foe(5,8); if(world>2) air(14,17,5.6); return 22;
      },
      creek() {
        land(0,5); lift(8,4,1,1.8); land(15,6,2);
        row(9,2.8); ledge(15,3,5); star(16.5,6.4);
        foe(16,20,2,walker); return 21;
      },
      thorns() {
        land(0,21); danger(4,2); danger(11,3); arc(3,1.5); arc(10,1.6,5);
        ledge(6,3,3); ledge(11,4,6); star(13,7.4);
        foe(16,20,0,'spike'); return 21;
      },
      canopy() {
        land(0,5); spring(3); ledge(6,4,6); ledge(13,4,4); land(19,4,1);
        coin(4,3); coin(4,5); star(8,7.5); arc(13,5.3);
        air(10,14,7); return 23;
      },
      high() {
        land(0,8); spring(4); land(8,5,6); ledge(15,3,4); land(20,4,2);
        coin(5,3); coin(5,5); coin(6,7); star(10,8.3); row(15.5,5.4);
        foe(8.8,12.2,6,walker); return 24;
      },
      lift() {
        land(0,5); lift(7,4,3,0,2.2); land(13,5,5); land(20,4,2);
        coin(9,4); coin(9,6); star(9,8); row(14,6.6);
        foe(13.8,17.2,5,walker); return 24;
      },
      drift() {
        land(0,4); lift(7,4,2,1.9); lift(14,4,3,1.5); land(21,4,1);
        row(8,3.5); row(15,4.6); star(16,6.5); air(17,21,6); return 25;
      },
      dunes() {
        land(0,5); land(5,4,2); land(9,5,4); land(14,3,2); land(17,6);
        foe(5.7,8.3,2); block(11,8); star(11.5,9.5); foe(18,22,0,'spike');
        row(9.5,5.5,4); arc(15,3.4); return 23;
      },
      ruins() {
        land(0,5); land(7,3,2); land(13,3,4); land(19,5,2);
        ledge(6,4,5); star(7,6.5); row(13.5,5.5); arc(15,5);
        air(10,14,6); foe(20,23,2,walker); return 24;
      },
      crumble() {
        land(0,5); crumble(7,3,1); crumble(12,3,2); crumble(17,3,3); land(22,4);
        row(7.5,2.3); row(12.5,3.3); star(13.5,5.5); row(17.5,4.3); return 26;
      },
      pyramid() {
        land(0,4); land(4,3,2); land(7,3,4); land(10,5,6);
        land(17,3,4); land(22,4,2); row(4.5,3.5); row(7.5,5.5);
        star(12.5,8.5); foe(11,14,6,'spike'); air(18,21,6.8); return 26;
      },
      tide() {
        land(0,4); lift(6,3,1,0,1.5); ledge(11,4,2);
        lift(17,3,2,0,1.8); land(22,4,2);
        row(6.5,3.75); star(13,5); row(17.5,4.9); foe(11.7,14.3,2); return 26;
      },
      ice() {
        land(0,5); slab(7,8,1,'ice'); slab(18,5,2,'ice'); land(23,3);
        danger(10,2,1); arc(9,2.6); ledge(14,3,4); star(15.5,5.4);
        row(19,3.5); return 26;
      },
      slope() {
        land(0,5); spring(3); slab(6,5,6,'ice'); slab(13,4,4,'ice');
        slab(20,5,2,'ice'); row(7,7.4); star(15,5.6); arc(16,4.5);
        foe(21,24,2,'spike'); return 25;
      },
      roofs() {
        land(0,5); land(7,4,3); crumble(13,3,4); land(18,6,3); land(24,3,1);
        foe(7.8,10.2,3,'beetle'); row(8,5); star(14.5,6.8); air(16,20,6);
        danger(20,2,3); arc(19,4.3); return 27;
      },
      stairs() {
        land(0,5); crumble(6,3,2); lift(11,3,4,0,1.6);
        ledge(16,4,7); land(16,5,3); land(23,4,1);
        row(6.5,3.3); star(18,8.4); air(14,18,5.6); arc(20,4.4); return 27;
      },
      sky() {
        land(0,5); spring(3); crumble(7,3,6); lift(13,4,5,2);
        crumble(20,3,4); land(26,4,2);
        coin(4,4); row(7.5,7.4); star(15,8.3); air(17,21,7); arc(21,5); return 30;
      }
    };

    // Give each course a distinct first screen. The first nine tiles are safe
    // and every opening meets its route at tile 27.
    const ice = (x,w,h) => slab(x,w,h,'ice');
    const openings = [
      // Meadow: a gentle introduction to ledges, stairs and gaps.
      () => {
        land(0,19); ledge(9,5,3); arc(9.5,4.25);
        foe(14.8,18.1,0,walker); arc(18,2); land(21,6,1);
        block(22,5); ledge(25,3,4); row(25.5,5.25);
      },
      () => {
        land(0,10); land(10,4,1); land(14,5,2); land(19,8);
        row(11,2.4); row(15,3.4); ledge(19,4,5); row(20,6.3); foe(21,25);
      },
      () => {
        land(0,12); ledge(13,5,1); ledge(19,4,2); land(24,3);
        arc(10,2.3); block(16,5); arc(18,3.2); foe(24.7,26.3);
      },
      () => {
        land(0,15); land(15,6,2); land(23,4,1);
        block(10); block(12); foe(11,14); arc(15.5,3.3); arc(20.5,3.1);
      },

      // Forest: logs, springboards, swaying branches and thorns.
      () => {
        land(0,11); land(13,4,1); land(19,3,2); land(23,4);
        arc(10,2); ledge(14,4,4); row(14.5,5.4,4); row(19.5,3.3); foe(24,26);
      },
      () => {
        land(0,21); spring(10); ledge(14,5,6); ledge(21,4,3); land(23,4);
        coin(10.75,2.2); coin(11.5,4.2); coin(12.5,6);
        arc(14.5,7.3); foe(15,20); row(22,4.4);
      },
      () => {
        land(0,12); lift(14,5,1,1.2); land(21,6,2); ledge(22,4,5);
        row(10,1.5); arc(14.5,2.4); foe(22,26,2); row(23,6.4);
      },
      () => {
        land(0,27); ledge(9,4,3); ledge(15,4,5); danger(15,2);
        row(10,4.3); row(16,6.3); arc(14,1.4); block(21); foe(22,26);
      },

      // Desert: a dune, a collapsing walkway, temple stairs and a ruin.
      () => {
        land(0,10); land(10,4,2); land(14,5,3); land(19,4,1); land(23,4);
        row(11,3.4); arc(14.5,4.4); block(21,5); foe(24,26,0,walker);
      },
      () => {
        land(0,12); crumble(13,4,1); crumble(18,3,2); land(23,4,1);
        row(10,1.6); arc(13,2.4); row(18.5,3.4); foe(24,26,1,walker);
      },
      () => {
        land(0,9); land(9,3,1); land(12,3,3); land(15,4,5);
        land(19,3,3); land(22,3,1); land(25,2);
        row(9.5,2.4); row(12.5,4.4); arc(15,6.3); row(19.5,4.4); foe(22.7,24.3,1,walker);
      },
      () => {
        land(0,14); crumble(16,4,2); land(22,5,2); ledge(10,4,3); ledge(16,4,6);
        row(11,4.4); row(17,7.4); row(17,3.4); foe(23,26,2,walker);
      },

      // Cove: gradually introduce vertical and horizontal ferries.
      () => {
        land(0,13); lift(15,4,1,0,1); land(21,6,1);
        block(10); row(16,3.3); ledge(21,4,4); row(22,5.3); foe(22,26,1,walker);
      },
      () => {
        land(0,11); land(13,4,2); lift(19,3,2,0,1.4); land(24,3,1);
        arc(10,3.2); block(15,6); row(19.5,4.7); air(23,26,4.4);
      },
      () => {
        land(0,11); lift(13,4,1,1.2); lift(20,4,2,1.2); land(26,1);
        arc(10,2.3); row(15,2.4,2); arc(19.5,3.4); air(24.8,26,5.4);
      },
      () => {
        land(0,16); ledge(9,4,3); lift(18,4,2,0,1.2); land(24,3,3);
        row(10,4.4); foe(12,15); row(19,4.6); row(24.5,4.4);
      },

      // Snowfield: teach ice on wide landings before slippery slopes.
      () => {
        land(0,11); ice(11,9,1); land(22,5,1);
        row(12,2.3,4); block(17,5); arc(19,2.3); foe(24,26,1,walker);
      },
      () => {
        land(0,14); spring(10); ice(14,5,5); ice(20,4,3); land(25,2,1);
        coin(10.75,2.3); coin(11.5,4.2); arc(14.5,6.3); row(21,4.4);
      },
      () => {
        land(0,12); ice(14,4,2); lift(20,3,2,0,1.1); land(25,2,2);
        arc(10,3.2); row(15,3.4); row(20.5,4.5); air(24,27,5);
      },
      () => {
        land(0,10); ice(10,5,1); ice(16,5,3); land(23,4);
        block(12,5); arc(14,4.3); row(19.5,4.4,2); foe(24,26,0,'spike');
      },

      // Ancient city: rooftop stairs and the clock tower's rising lift.
      () => {
        land(0,11); land(13,5,2); crumble(20,3,3); land(25,2,1);
        ledge(9,4,3); row(10,4.4); foe(14,17,2,walker); row(20.5,4.4);
      },
      () => {
        land(0,12); lift(14,4,2,0,1.45); land(20,5,4); land(25,2,2);
        row(9,1.4); row(15,4.8); arc(20.5,5.4); block(23,8);
      },
      () => {
        land(0,17); land(17,4,2); land(21,6);
        block(9); block(11); foe(12,16,0,walker); ledge(15,5,5);
        arc(15.5,6.3); danger(23,2); arc(22,1.5);
      },
      () => {
        land(0,10); land(10,4,2); land(14,4,4); crumble(20,3,4); land(25,2,2);
        row(11,3.4); foe(15,17,4,walker); arc(18,5.3); row(25.5,3.3,2);
      },

      // Storm: riding clouds, bouncing, crumbling steps and a high route.
      () => {
        land(0,12); lift(14,4,2,1.4); crumble(20,3,3); land(25,2,1);
        row(9,1.4); arc(14,3.4); row(20.5,4.4); air(23,26,6.3);
      },
      () => {
        land(0,19); spring(9); ledge(12,5,6); lift(19,5,4,1.4); land(21,6);
        coin(10,2.1); coin(10.5,4.1); arc(12.5,7.3); row(20,5.4); foe(14,18,0,walker);
      },
      () => {
        land(0,10); crumble(11,4,1); crumble(16,4,3); lift(22,3,3,0,1.3); land(26,1,1);
        arc(9,2.3); row(17,4.4); row(22.5,5.6); air(12,15,5.2);
      },
      () => {
        land(0,15); ledge(9,4,3); lift(15,4,5,0,1.2); crumble(17,3,1); land(22,5,2);
        row(10,4.4); row(16,7.5); row(17.5,2.1); foe(23,26,2,walker);
      },

      // Castle: combine battlements, ice, springboards and lifts.
      () => {
        land(0,10); land(10,4,2); land(16,4,2); land(22,5,2);
        row(11,3.4); ledge(15,5,5); arc(15.5,6.3); foe(17,19,2,walker); block(24,6);
      },
      () => {
        land(0,12); crumble(13,3,2); ice(17,5,4); land(24,3,2);
        block(9); row(13.5,3.4); arc(17.5,5.4); air(23,26,6);
      },
      () => {
        land(0,16); spring(10); crumble(14,4,6); lift(20,4,4,1.2); land(25,2,2);
        coin(10.75,2.3); coin(11.5,4.3); arc(14,7.3); row(21,5.3);
      },
      () => {
        land(0,10); land(10,3,1); land(13,3,3); land(16,5,5); land(23,4,2);
        row(10.5,2.4); row(13.5,4.4); foe(17,19.3,5,walker); block(18,9);
        arc(20.5,6.3); row(24,3.4);
      }
    ];
    prop(7,0,'sign');
    openings[index]();
    base = 27;
    for (const token of routes[index].split(' ')) {
      if (token === '|') {
        land(0,12); checkpoint = X(4); prop(4,0,'checkpoint');
        block(8,4,'heart'); base += 12;
      } else {
        hasStar = token[0] === token[0].toUpperCase();
        base += chunks[token.toLowerCase()]();
      }
    }
    land(0, boss ? 39 : 20);
    let arena;
    if (boss) {
      arena = X(7); prop(4,0,'bossFlag');
      foe(11,28,0,'boss');
      const guard = enemies.at(-1);
      guard.x = X(23); guard.t = 0; guard.hp = guard.maxHp = world<4 ? 3 : world<7 ? 4 : 5;
    }
    const goal = X(boss ? 34 : 14);
    if (!boss) arc(6,1.5);
    const width = X(boss ? 39 : 20);
    return {index,world,terrain,items,enemies,hazards,decor,checkpoint,goal,width,arena};
  }
  return {build, worlds};
})();
