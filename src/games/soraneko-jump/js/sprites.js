const Sprites = (() => {
  const ink='#242146', milk='#fff9df';
  const catColors={
    '#':ink, w:'#fffef2', c:'#ffe5b3', s:'#e79b6d', o:'#fc9741', l:'#ffc254',
    f:'#fa403f', r:'#c11f43', d:'#8a2042', a:'#ff8290', y:'#fff673'
  };
  const head=[
    '..##...........##...',
    '.#wo##.......##lo#..',
    '.#wll########lllo#..',
    '.#walwwwlllwwwalo#..',
    '.#waawwwclwwwwalo#..',
    '.#wwwwwwwwwwwwwwo#..',
    '#wwwwwwwwwwwwwwww#..',
    '#wlwwwww##wwww##ww#.',
    '#wowwwww##wwww##ww#.',
    '#wwwwwww##wwww##ww#.',
    '#wwwwwwaaww##wwaaw#.',
    '.#wwwwwwww#ww#www#..',
    '..#ccwwwwwwwwwwc#...',
    '...###cccccccc##....'
  ];
  const body=[
    '...##########...',
    '..#rfffffffff#..',
    '..#drrrrrryy#...',
    '..#wwwwwwwyo#...',
    '.#lowwwwwwww#...',
    '.#osccccwwwc#...',
    '..##sssssss#....'
  ];
  function kitten(c,state,time,won) {
    const p=Pixel.tools(c), {box,stamp,line}=p;
    const run=state.ground && Math.abs(state.vx)>8;
    const frame=run ? Math.floor(state.run/5)%4 : 0;
    const air=!state.ground||won;
    const bob=air?0:run?frame%2:Math.sin(time*3)>.78?1:0;
    c.save(); c.translate(Math.round(state.x),Math.round(state.y)); c.scale(state.dir,1);
    const tick=Math.floor(time*4)%2;
    const foot=(x,y)=>stamp(x,y,['.###.','#www#','#wcg#','.###.'],{...catColors,g:'#e79b6d'});
    const arm=(x,y)=>stamp(x,y,['.###.','#wcw#','#wwc#','.###.'],catColors);
    const tail=run || air ? ['..####.....','.#wwwc##...','#wwooows##.','#w####ooso#','.##...####.']
      : ['.###....','#www#...','#wcw#...','#owo#...','#looc###','.#lwoooc','..######'];
    stamp(run||air?-16:-13,-10+tick,tail,catColors);
    if(air) foot(3,-5);
    else foot([1,3,0,-3][frame],-4);
    if(air) foot(-8,-4);
    else foot([-6,-7,-5,-1][frame],frame===3?-6:-4);
    stamp(-8,-10+bob,body,catColors);
    if(air) arm(5,-10);
    arm(air?-9:run?[-5,-7,-5,-3][frame]:-6,-8+bob);
    const wave=Math.round(Math.sin(time*10)*1.5);
    for(let i=0;i<11;i++) {
      const dy=Math.round(Math.sin(time*9-i*.46)*(i*.15));
      const y=-10+bob+dy+(air?Math.round(i*.18):0);
      box(-5-i,y,1,5,ink); box(-5-i,y+1,1,2,'#fb3f39'); box(-5-i,y+3,1,1,'#b52349');
    }
    box(-16,-10+bob+wave+(air?2:0),1,4,ink);
    stamp(-9,-22+bob,head,catColors);
    if ((!run && time%4.3>4.16) || won) {
      for(const x of [-1,5]) {
        box(x,-15+bob,2,3,catColors.w); box(x-1,-14+bob,4,1,ink);
        if(won) box(x,-15+bob,2,1,ink);
      }
    }
    if(state.lock>0) {
      for (const x of [-1,5]){
        box(x,-15,2,3,catColors.w); line(x,-15,x+2,-13,ink); line(x,-13,x+2,-15,ink);
      }
    }
    c.restore();
  }
  const gold={d:'#743341',b:'#b55a1e',a:'#f19116',y:'#ffcf21',l:'#ffef58',w:'#ffffcf',k:ink};
  const coinRows=[
    '...bbbb...', '..blllyb..', '.blwylyab.', '.bwlaayab.', 'blwlbayyab', 'blwlbayyab',
    'blyybayyab','blyybayyab','.byylllab.', '.bayyyaab.', '..baaaab..','...dddd...'
  ];
  const starRows=[
    '......bbb......','......bwb......','.....bwlyb.....','.....bllyb.....','bbbbbwllyybbbbb',
    'bwlllllyyyyyyab','.byyykyyykyyab.','..byykyyykyab..','...bykyyykab...','...byyyyyyab...',
    '..blyyyyyyaab..','..byyaa.baayb..','..babbd.dbbab..','..dd.......dd..'
  ];
  const love=[
    '.###...###.','#llr#.#rrr#','#lwwrrrraa#','#lwrrrrraa#','#rrrrrrraa#',
    '.#rrrrraa#.','..#rrraa#..','...#raa#...','....#a#....','.....#.....'
  ];
  function heart(p,x,y,on=true) {
    p.stamp(x-5,y-5,love,on?{'#':'#681d48',l:'#ff9a90',w:'#ffefc8',r:'#ff4659',a:'#c41e49'}:{'#':'#1a1a3c',l:'#56507b',r:'#423c68',w:'#635a87',a:'#342e58'});
  }
  function gleam(p,x,y,size=2,col='#ffffd2') {
    p.box(x-size,y,size*2+1,1,col); p.box(x,y-size,1,size*2+1,col);
  }
  function coin(p,x,y,time=null) {
    const turn=time===null?0:(time*1.4+x*.006)%5.5;
    if(turn>3 && turn<3.56) {
      const w=turn<3.18||turn>3.38?3:1;
      p.box(x-w-1,y-5,w*2+2,10,gold.b); p.box(x-w,y-6,w*2,12,gold.a);
      p.box(x-w,y-5,w,9,gold.l); p.box(x-w,y-4,1,4,gold.w);
    } else p.stamp(x-5,y-6,coinRows,gold);
    if (turn>1.2 && turn<1.58) gleam(p,x-3,y-4,turn<1.45?2:1);
  }
  function star(p,x,y,time) {
    if (time!==undefined) {
      const {box}=p;
      for(const k of [-1,1]) for(let j=0;j<3;j++) {
        const a=x+k*(9+j*2), b=y-j+Math.round(Math.sin(time*9)*(j+1));
        box(a-1,b-3,3,6-j,'#706bb1'); box(a-1,b-4,3,6-j,'#fffcea');
      }
      gleam(p,x+9*Math.cos(time*3),y+9*Math.sin(time*3),2);
    }
    p.stamp(x-7,y-7,starRows,gold);
  }
  function bell(p,x,y,closed=false) {
    p.stamp(x-8,y-8,[
      '......dddd......','.....dbyybd.....','.....daddad.....','....ddabbadd....',
      '...dbwlllyaadd..','..dawwwlyyyabd..','..dlwwlyyyyabd..','..dwwlyyyyyaad..',
      '..dllyyyyyyaad..','..dlyyyyyyyaad..','.dayaaaaaaaabad.','dbwwlllllyyyyaad',
      'daaaaaaaaaaaaaad','.dddddddddddddd.','......byyb......','.......bb.......'
    ],closed?{d:ink,b:'#52446b',a:'#605681',y:'#847ca2',l:'#afafcb',w:'#cbcde7'}:gold);
  }
  function sign(p,x,y) {
    const {box,stamp}=p;
    box(x-3,y-20,6,21,'#55344b'); box(x-2,y-19,4,19,'#925038'); box(x-2,y-15,1,15,'#db8644');
    for(let i=0;i<8;i++) {
      const w=i<4?i*2:7;
      box(x-12,y-23+i,20+w,1,'#64364a'); box(x-12,y-9-i,20+w,1,'#64364a');
      if(i) {
        box(x-11,y-23+i,19+w-1,1,i===1?'#ffcf66':'#e08a3d');
        box(x-11,y-9-i,19+w-1,1,i===1?'#8e4837':'#c06a35');
      }
    }
    box(x-10,y-18,6,1,'#ffad4d');box(x-7,y-13,5,1,'#904331');
    stamp(x-6,y-20,['........ww....','........www...','........wwww..','wwwwwwwwwwwww.',
      'wwwwwwwwwwwwww','wwwwwwwwwwwww.','........wwww..','........www...','........ww....'],{w:milk});
    box(x-10,y-16,2,2,'#80434b');
  }
  function flag(p,x,y,time,active,warning) {
    const {box,oval,stamp}=p;
    box(x-2,y-42,4,42,ink); box(x-1,y-42,2,42,'#e6b76c');
    box(x-5,y-5,10,5,ink);box(x-4,y-4,8,3,'#a18aa2');
    oval(x,y-44,4,4,ink);oval(x,y-44,3,3,gold.y);box(x-2,y-46,2,2,gold.w);
    for(let i=0;i<25;i++) {
      const top=y-40+Math.round(Math.sin(i*.25-time*5));
      const h=i>16?14-Math.round((i-16)*1.5):14;
      box(x+2+i,top+7-h/2,1,h,warning?'#623771':active?'#ff5053':'#7361b6');
      box(x+2+i,top+6+h/2,1,1,ink);
    }
    if(warning) stamp(x+7,y-38,['..ww..','..ww..','..ww..','..ww..','..ww..','..ww..','......','..ww..','..ww..'],{w:milk});
    else heart(p,x+10,y-33,active);
  }
  function goal(p,x,y,time,closed) {
    const {box,oval,line}=p;
    for(const i of [-1,1]) {
      const a=x+20*i;
      box(a-4,y-48,8,48,ink); box(a-3,y-48,6,48,'#a64b45'); box(a-2,y-48,2,48,'#ec8049');
      box(a-6,y-8,12,8,ink);box(a-5,y-7,10,6,'#725674');
      box(a-5,y-44,10,5,gold.b);box(a-5,y-44,10,2,gold.y);
    }
    for(let j=0;j<11;j++){
      const w=33-j*2;
      box(x-w,y-48-j,w*2,1,ink); box(x-w+3,y-49-j,w*2-6,1,j%3?'#36669c':'#5699cd');
    }
    box(x-31,y-50,62,2,ink);box(x-29,y-48,58,2,'#ffbd47');
    box(x-1,y-46,2,15,gold.b);
    bell(p,x,y-26+Math.round(Math.sin(time*3)*2),closed);
    if(!closed) for(let j=0;j<5;j++) {
      gleam(p,x+Math.cos(j*12+time*2)*13,y-27+Math.sin(j*12+time*2)*13,1);
    }
    star(p,x,y-57);
  }
  return {kitten,heart,coin,star,gleam,bell,sign,flag,goal,ink};
})();
