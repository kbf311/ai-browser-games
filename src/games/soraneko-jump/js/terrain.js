const Terrain = (() => {
  const soils=[
    ['4e2942','874435','a25134','b8683e','d98747','ffbb5b'],
    ['382344','532d44','703d45','914e3c','b26947','f9bd59'],
    ['592e4f','9b4545','bd6243','d87a49','eea853','ffe992'],
    ['372752','733857','9b5453','b76950','e29460','ffdb82'],
    ['312557','4e4187','6356a2','657ac2','88b8e4','cdfaff'],
    ['391d44','652442','97334d','af4b47','de7151','ffb858'],
    ['2a2048','383069','474384','595aa3','697fc2','a9cbf7'],
    ['1b1736','342052','462754','613868','8a4275','f56a83']
  ].map(t=>t.map(s=>'#'+s));
  function flower(p,x,y,type) {
    const {box}=p;
    const [a,b]=[['#ff4661','#ffafa0'],['#fffdf3','#fff5de'],['#ff961b','#ffef52']][type];
    box(x,y-6,1,7,'#186742'); box(x+1,y-3,2,2,'#209449'); box(x-2,y-4,2,2,'#82e23a');
    box(x-1,y-10,3,6,a); box(x-3,y-8,7,3,a);
    box(x-2,y-9,5,4,a); box(x-1,y-10,2,2,b);
    box(x-2,y-9,2,2,b); box(x-1,y-8,3,3,'#f47526'); box(x-1,y-8,2,2,'#fff960');
  }
  function shrub(p,x,y,r,t,rnd) {
    const {box,oval}=p;
    for(let j=0;j<6;j++) {
      const a=x+(j-2.5)*r*.56, h=Math.round((.5+.63*Math.sin(Math.PI*j/5))*r*(.7+rnd()*.45));
      oval(a,y,h+1,h+1,t[10]); oval(a,y,h,h,t[11]); oval(a-1,y-3,h-1,h-2,t[12]);
      for(let k=0;k<7;k++) {
        const u=a+(rnd()-.5)*h*1.38, v=y-2-h*.7+rnd()*h*.7;
        box(u,v,2,2,t[11]);box(u+2,v-1,2,2,t[13]);
      }
      box(a-3,y-h,5,2,t[13]); box(a-1,y-h-1,3,2,t[14]);
    }
  }
  function tree(p,x,y,t,seed) {
    const {line,box}=p;
    line(x-7,y-72,x-1,y-12,'#4c2e50',14);
    line(x-9,y-65,x-3,y-10,'#7c4050',11);
    line(x-5,y-27,x+22,y-54,'#4e304b',7);
    line(x-4,y-28,x+21,y-54,'#ac5742',4);
    line(x-5,y-58,x+2,y-8,'#ad5943',5);
    line(x+1,y-32,x+4,y-10,'#dd854c',2);
    box(x-1,y-68,5,17,'#643850');
    Landscape.canopy(p,x+17,y-59,18,t,seed+1);
    Landscape.canopy(p,x-14,y-56,25,t,seed+3);
    Landscape.canopy(p,x+1,y-81,26,t,seed+5);
  }
  function fence(p,x,y,count) {
    const {box,line}=p;
    for(const a of [6,13]){
      box(x,y-a,count*14,4,'#8d4e47'); box(x,y-a,count*14,2,'#ffbf63');
    }
    for(let j=0;j<=count;j++){
      const i=x+j*14;
      box(i-2,y-17,5,17,'#764044');box(i-1,y-18,3,17,'#c67643');
      box(i-1,y-17,1,14,'#ffc66c');box(i-2,y-16,5,2,'#fdad5e');
      box(i,y-13,1,1,'#572f3c');box(i,y-6,1,1,'#572f3c');
    }
  }
  function grow(p,x,y,w,t,rnd,world,first) {
    const {box}=p;
    if(w>=72) {
      if (first) {
        if(world===2 || world===3) Landscape.palm(p,x+20,y,67,t);
        else if(world===4 || world>=6) Landscape.pine(p,x+12,y,101,t,world===4);
        else tree(p,x+7,y,t,1056);
        fence(p,x+15,y,2); shrub(p,x+14,y,13,t,rnd);
      } else if(rnd()<.48 && w>=112) {
        const a=x+23+rnd()*(w-46);
        if(world===1) tree(p,a,y,t,a);
        else if(world===2||world===3) Landscape.palm(p,a,y,39,t);
        else Landscape.pine(p,a,y,35+rnd()*27,t,world===4);
      }
      if (!first && rnd()<.48) fence(p,x+7,y,Math.min(4,Math.floor(w/16)-1));
      if (first && w>210) shrub(p,x+178,y,14,t,rnd);
      else shrub(p,x+27+rnd()*(w-54),y,7+rnd()*6,t,rnd);
    }
    for(let j=0;j<w/7;j++){
      const a=x+Math.floor(3+rnd()*(w-6)), h=Math.floor(3+rnd()*4);
      if (rnd()<.22) flower(p,a,y,Math.floor(rnd()*3));
      else {
        const color=rnd()<.5?t[12]:t[13];
        box(a,y-h+2,2,h,color);box(a-2,y-h,2,3,color);
        box(a+2,y-h+1,2,3,color);
      }
    }
    if(first) { flower(p,x+39,y,1); flower(p,x+46,y,0); flower(p,x+90,y,2); }
  }
  function earth(p,x,y,w,h,t,d,rnd,world,small=false) {
    const {box}=p;
    box(x,y+1,w,h-2,d[0]); box(x+2,y,w-4,h,d[0]);
    box(x+1,y+2,w-2,h-4,d[2]);
    for(let j=y+7;j<y+h-5;j+=9) {
      for(let i=x+2+Math.floor(rnd()*5);i<x+w-6;i+=7+Math.floor(rnd()*7)) {
        const e=rnd(), col=d[e<.26?1:e<.78?3:2];
        const a=Math.min(Math.floor(4+rnd()*8),x+w-i-1), b=Math.min(Math.floor(5+rnd()*5),y+h-j-1);
        box(i+1,j,a-2,b,col); box(i,j+2,a,b-4,col);
        if(e>.42) box(i+1,j,a*.6,1,d[4]);
        if(e<.23) { box(i,j+2,2,2,d[0]); box(i+2,j+1,2,2,d[0]); }
      }
    }
    for(let j=0;j<h*w/110;j++) {
      const a=x+2+rnd()*(w-6), b=y+4+rnd()*(h-8);
      box(a,b,2,2,d[rnd()<.53?1:4]); box(a+2,b+1,1,1,d[1]);
    }
    if(!small) {
      box(x+2,y+3,2,h-3,d[4]);box(x+w-4,y+3,3,h-3,d[1]);
      for(let j=14;j<h;j+=14) {
        box(x+w-6,y+j,4,3,d[1]);box(x+1,y+j,5,2,d[2]);
      }
    }
    box(x,y+2,w,7,t[10]);box(x+1,y+1,w-2,6,t[11]);
    box(x+2,y,w-4,1,t[10]);
    for(let j=x+1;j<x+w-3;j+=3) {
      const h0=Math.floor(5+rnd()*(small?4:7));
      box(j,y+4,3,h0-1,d[0]); box(j,y+3,3,h0-1,t[10]);
      box(j,y+3,3,h0-3,t[11]); box(j,y+2,3,h0-4,t[12]);
      box(j,y+2,3,Math.floor(2+rnd()*3),t[13]);
      if(rnd()>.6) box(j+1,y+3,1,2,t[14]);
    }
    box(x+2,y+1,w-4,2,t[14]);
    for(let j=0;j<w/5;j++) box(x+2+rnd()*(w-6),y+1,2,1,t[13]);
    if (small) {
      for(let j=0;j<w/12;j++){
        const a=x+4+rnd()*(w-12),len=Math.floor(rnd()*7);
        for(let i=0;i<len;i++) {
          box(a,y+h-3+2*i,1,3,t[10]); box(a+(i%2===1?1:-2),y+h-1+2*i,2,2,t[11]);
          box(a+(i%2===1?1:-2),y+h-1+2*i,1,1,t[13]);
        }
      }
    }
  }
  function makeSlab(s,world,t) {
    const fixed=s.type==='land'||s.type==='ice';
    const d=soils[world], rnd=Pixel.random(s.x*837+s.y+28);
    return Pixel.sheet(s.w+112,fixed?314:62,(c,p)=>{
      c.translate(56,fixed?120:23);
      const x=0,y=0,w=s.w, {box,line}=p;
      if(fixed) {
        if(s.type!=='ice') grow(p,x,y,w,t,rnd,world,s.x===0);
        earth(p,x,y,w,192,t,d,rnd,world);
        if(s.type==='ice') {
          box(x,y,w,14,'#4c8ac9');box(x,y,w,10,'#79dffe');box(x,y,w,3,'#e1ffff');
          for(let j=0;j<w-12;j+=19) line(x+j,y+9,x+j+8,y+1,'#c5fffc',2);
        }
      } else if(s.type==='ledge') {
        earth(p,x,y,w,17,t,d,rnd,world,true);
        if(rnd()>.6 || s.x===144) {
          flower(p,6,y,1); box(11,y-3,2,3,t[13]); box(13,y-5,2,3,t[12]);
        }
      } else if(s.type==='lift') {
        box(0,0,w,10,Sprites.ink);box(2,1,w-4,7,'#a3639a');
        box(1,1,w-2,4,'#eee4f9');box(4,2,w-8,2,'#fffdf3');
        for(let j=2;j<w;j+=8) box(j,6,4,2,'#ffcf5a');
      } else if(s.type==='crumble') {
        for(let j=0;j<w;j+=16) {
          box(j,0,16,15,d[0]);box(j+1,1,14,12,d[3]);box(j+1,1,14,3,d[5]);
          line(j+10,0,j+5,6,d[0]);line(j+5,6,j+10,9,d[0]);line(j+10,9,j+4,14,d[0]);
        }
      }
    });
  }
  function slab(p,s,time) {
    const {box,line,stamp}=p;
    let x=Math.round(s.x),y=Math.round(s.y);
    if(s.type==='spring') {
      box(x,y+5,24,3,Sprites.ink);
      if(s.timer>0) y+=Math.round(Math.sin(s.timer*Math.PI*4)*4);
      for(let j=0;j<3;j++) {
        line(x+3+j*7,y+5,x+6+j*7,y,'#623e82',2);
        line(x+3+j*7,y+4,x+6+j*7,y,'#d4b4ff');
      }
      box(x,y-4,24,6,Sprites.ink);box(x+1,y-3,22,4,'#ff4758');
      for(let j=0;j<3;j++) box(x+3+j*7,y-3,4,3,'#fff5de');
    } else {
      if(s.timer) y-=Math.round(Math.sin(s.timer/.22*Math.PI)*4);
      const used=s.type==='used', heart=s.type==='heart';
      box(x+1,y,14,16,'#5c2f43'); box(x,y+1,16,14,'#5c2f43');
      box(x+1,y+1,14,14,used?'#784853':heart?'#ae2958':'#c46524');
      box(x+1,y+1,13,12,used?'#af7470':heart?'#ff685a':'#ffb721');
      box(x+2,y+1,12,2,used?'#c58978':heart?'#ffb590':'#fff36a');
      box(x+1,y+3,1,9,used?'#dc9679':'#fff491');
      if(heart) Sprites.heart(p,x+8,y+8);
      else if(!used) {
        stamp(x+3,y+4,['...oo.oo...','o..oo.oo..o','oo.......oo','oo..ooo..oo','...ooooo...',
          '..ooooooo..','.ooooooooo.','.ooooooooo.','..oo...oo..'],{o:'#98442a'});
        if(Math.sin(time*4)>.65) Sprites.gleam(p,x+2,y+2);
      }
    }
  }
  function build(level,t) {
    const images=new Map();
    for(const s of level.terrain) {
      if(!['prize','heart','spring'].includes(s.type)) images.set(s,makeSlab(s,level.world,t));
    }
    return function draw(c,left,right,time,game) {
      const p=Pixel.tools(c),{box,line}=p;
      for(const s of level.terrain) {
        if(s.x+s.w+56<left||s.x-56>right) continue;
        const image=images.get(s);
        if(!image) { slab(p,s,time); continue; }
        const fixed=s.type==='land'||s.type==='ice';
        let x=Math.round(s.x), y=Math.round(s.y);
        if(s.type==='crumble' && s.timer>0) {
          if(s.timer<2.1) {
            if(s.timer>.4) continue;
            c.globalAlpha=1-s.timer*2.5;
          } else x+=Math.round(Math.sin(time*60));
        }
        c.drawImage(image,x-56,y-(fixed?120:23)); c.globalAlpha=1;
        if(s.type==='lift') {
          for(const dir of [-1,1]){
            const a=x+(dir<0?0:s.w);
            for(let j=0;j<4;j++){
              const b=y+3+Math.round(Math.sin(time*9)*j*.6)-j;
              box(a+j*dir*2-1,b,3,7-j,'#6656a4'); box(a+j*dir*2-1,b-1,3,6-j,'#fffef2');
            }
          }
        }
      }
      for(const h of level.hazards) {
        for(let j=0;j<h.w;j+=8) {
          for(let k=0;k<5;k++) {
            box(h.x+j+4-k,h.y+k*2,2*k+1,2,Sprites.ink);
            if(k) box(h.x+j+5-k,h.y+k*2,2*k-1,2,'#d94a5b');
            if(k>1) box(h.x+j+5-k,h.y+k*2,k-1,2,'#ffefc8');
          }
        }
      }
      for(const d of level.decor) {
        if(d.x<left-40||d.x>right+40) continue;
        if(d.type==='sign') Sprites.sign(p,d.x,d.y);
        else Sprites.flag(p,d.x,d.y,time,game.spawn>=d.x,d.type==='bossFlag');
      }
      if(level.goal<right+50) Sprites.goal(p,level.goal,208,time,game.boss&&!game.boss.dead);
    };
  }
  return {build};
})();
