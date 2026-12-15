const GameHud = (() => {
  const letters={
    '0':['01110','11011','11011','11011','11011','11011','01110'],
    '1':['00100','01100','11100','01100','01100','01100','11111'],
    '2':['11110','00011','00011','01110','11000','11000','11111'],
    '3':['11110','00011','00011','01110','00011','00011','11110'],
    '4':['11001','11001','11001','11011','11111','00011','00011'],
    '5':['11111','11000','11000','11110','00011','00011','11110'],
    '6':['01110','11000','11000','11110','11011','11011','01110'],
    '7':['11111','00011','00011','00110','00110','01100','01100'],
    '8':['01110','11011','11011','01110','11011','11011','01110'],
    '9':['01110','11011','11011','01111','00011','00011','01110'],
    '-':['00000','00000','00000','11111','11111','00000','00000'],
    '/':['00001','00001','00010','00100','01000','10000','10000'],
    W:['10001','10001','10001','10101','10101','11111','01010'],
    O:['01110','11011','11011','11011','11011','11011','01110'],
    R:['11110','11011','11011','11110','11100','11010','11011'],
    L:['11000','11000','11000','11000','11000','11000','11111'],
    D:['11110','11011','11011','11011','11011','11011','11110'],
    B:['11110','11011','11011','11110','11011','11011','11110'],
    S:['01111','11000','11000','01110','00011','00011','11110']
  };
  function label(p,x,y,str,color='#fffdf0') {
    for (const ch of str){
      p.stamp(x,y+1,letters[ch],{'1':'#15102d'});
      p.stamp(x,y,letters[ch],{'1':color}); x+=6;
    }
  }
  function panel(p,x,y,w) {
    const {box}=p;
    const r=(x,y,w,h,c)=>{
      box(x,y+3,w,h-6,c); box(x+3,y,w-6,h,c); box(x+1,y+1,w-2,h-2,c);
    };
    r(x,y+1,w,22,'#172048'); r(x,y,w,21,'#1c2144');
    r(x+1,y+1,w-2,19,'#88a7ce'); r(x+2,y+2,w-4,17,'#242548');
    box(x+3,y+3,w-6,7,'#303259');
    box(x+4,y+1,w-8,1,'#d7ecff');
  }
  function draw(c,g,w,sound) {
    const p=Pixel.tools(c),{box,stamp}=p;
    const m=w<410?6:10, small=w<398, y=m, a=m;
    const x=w-m-77;
    panel(p,a,y,small?117:136);
    for(let j=0;j<3;j++) Sprites.heart(p,a+11+j*(small?12:14),y+11,j<g.p.hp);
    if(!small) {box(a+51,y+5,1,11,'#697099');box(a+89,y+5,1,11,'#697099');}
    const cx=a+(small?50:62);
    Sprites.coin(p,cx,y+11); label(p,cx+8,y+7,String(g.coins).padStart(3,'0'));
    const sx=a+(small?84:101);
    Sprites.star(p,sx,y+11);
    label(p,sx+10,y+7,g.stars+'/3');
    const mid=Math.floor(w/2), size=small?31:72, left=mid-Math.floor(size/2);
    panel(p,left,y,size);
    if(!small) label(p,left+8,y+7,'WORLD','#fffdea');
    label(p,left+(small?7:46),y+7,(g.level.world+1)+'-'+(g.level.index%4+1),'#ffda4e');
    for(let j=0;j<3;j++) panel(p,x+j*27,y,23);
    stamp(x+5,y+5,[
      '....ww...wwww','..wwggwwwwyyw','wwyggewgggyyw','wyyggewgyyygw','wygyeewyyyggw',
      'wyyrrrwyyggyw','wgrrwrwgggyyw','wggrrrwgyyyww','wywgrrwygww..','wwwwwgwgww...',
      'w....wwww....'
    ],{w:'#ffeac0',y:'#ffc152',g:'#70d89b',e:'#41ac86',r:'#fa5452'});
    stamp(x+32,y+5,[
      '.....ww......','....www......','...wwww......','wwwwwww......','wwwwwww......',
      'wwwwwww......','wwwwwww......','wwwwwww......','...wwww......','....www......','.....ww......'
    ],{w:'#fffcea'});
    stamp(x+40,y+6,sound?['..w..','...w.','w..w.','.w..w','.w..w','.w..w','w..w.','...w.','..w..']
      :['.....','.....','w...w','.w.w.','..w..','.w.w.','w...w','.....','.....'],{w:sound?'#fffcea':'#ff716a'});
    box(x+61,y+6,3,10,'#fff9e4');box(x+67,y+6,3,10,'#fff9e4');
    if(g.activeBoss){
      const b=g.boss, n=b.maxHp;
      panel(p,mid-22-7*n,m+26,44+14*n); label(p,mid-15-7*n,m+33,'BOSS');
      for(let j=0;j<n;j++) Sprites.heart(p,mid+16-7*n+j*14,m+37,b.hp>j);
    }
  }
  return {draw};
})();
