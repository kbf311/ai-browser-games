const Pixel = (() => {
  function random(seed) {
    return () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  }
  function sheet(w,h,paint) {
    const a=document.createElement('canvas');
    a.width=w; a.height=h;
    const c=a.getContext('2d');
    c.imageSmoothingEnabled=false;
    paint(c,tools(c));
    return a;
  }
  function tools(c) {
    function box(x,y,w,h,color) {
      c.fillStyle=color;
      c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    }
    function oval(x,y,rx,ry,color,step=1) {
      c.fillStyle=color;
      for(let j=-ry;j<ry;j+=step) {
        const half=Math.round(rx*Math.sqrt(Math.max(0,1-((j+step*.5)/ry)**2))/step)*step;
        c.fillRect(Math.round(x-half),Math.round(y+j),half*2,step);
      }
    }
    function line(x,y,u,v,color,n=1) {
      const d=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
      for(let j=0;j<=d;j++) box(x+(u-x)*j/d,y+(v-y)*j/d,n,n,color);
    }
    function stamp(x,y,rows,palette) {
      rows.forEach((row,j)=>{
        for(let i=0;i<row.length;i++) if(palette[row[i]]) box(x+i,y+j,1,1,palette[row[i]]);
      });
    }
    return {box,oval,line,stamp};
  }
  return {tools,sheet,random};
})();

const Landscape = (() => {
  // Skies, cloud highlights and shadows, distant cliffs, canopies and turf.
  const themes=[
    ['206def','58d3ff','fff6cb','fffffa','d4f4ff','a1dcff','80cced','57b5e0','3b9dbe','26798f','135468','11916c','24c360','72df46','c2f659'],
    ['209fbd','64eaca','fff8ad','fffbe3','c8ffee','91e6ce','5bbfb1','3b9c9e','328088','255c72','183f61','12625c','109260','4acb59','aff453'],
    ['439deb','ffe69f','fff5da','fffbe6','ffeed0','ffd79e','f3bc88','e69472','cc6c61','a3535e','723d64','bc5743','ed8943','ffc747','fff096'],
    ['357bea','62e4fe','bfffea','fffff8','d3f8fc','a7dfef','69cadb','45adc8','268da9','246593','204872','047f88','17cfa4','5cf58d','dcff84'],
    ['2f387b','757ce2','fcb1da','f0ecff','b7c2ff','989bea','9093e3','766fd1','565ab6','354188','263166','416bbc','6cc1ed','acf7fd','ffffff'],
    ['754ba9','ff977c','ffea98','fff19c','ffcd88','fa9679','e6877f','b76581','a44e71','803f6d','4d2853','9e3e51','ea693d','ffa634','ffec5d'],
    ['273d86','638cd3','d5fff7','d4f5ff','9fbeec','7891ce','717cc1','55599f','474684','37376d','282451','31587b','33869a','5fcbad','cdffbf'],
    ['161138','443892','ff828b','e198ca','a765b4','704aa2','6d469a','523477','3c2a67','2f2253','19183c','602668','9c3365','e05069','ffac70']
  ].map(t=>t.map(x=>'#'+x));
  const period=930;
  function canopy(p,x,y,r,t,seed) {
    const {box,oval}=p, rnd=Pixel.random(seed);
    oval(x,y+1,r+1,r*.74+1,t[10]);
    oval(x,y,r,r*.74,t[11]);
    for (let j=0;j<12;j++) {
      const rad=(j+1)/13*Math.PI, a=x+Math.cos(rad)*r*.82,b=y-Math.sin(rad)*r*.55;
      const size=3+Math.floor(rnd()*r*.27);
      oval(a,b,size+1,size,t[10]);
      oval(a,b,size,size-1,t[12]);
      oval(a-1,b-2,size-1,size-2,t[13]);
    }
    oval(x,y-1,r*.8,r*.54,t[12]);
    oval(x-2,y-r*.27,r*.72,r*.36,t[13]);
    for(let j=0;j<r*1.45;j++) {
      const a=x+(rnd()-.5)*r*1.7,b=y+(rnd()-.65)*r;
      const col=b<y-r*.34 ? t[14] : b<y ? t[12]:t[11];
      box(a,b,2,2,col); box(a+2,b-1,2,2,col);
    }
  }
  function pine(p,x,y,s,t,light=false) {
    const {box}=p;
    s=Math.max(11,Math.round(s));
    box(x-1,y-s*.62,3,s*.62,'#49345a');
    for(let k=0;k<3;k++) {
      const b=y-s*(.12+k*.21), depth=Math.round(s*.43);
      for(let j=0;j<depth;j++) {
        const w=Math.round((1-j/depth)*(s*(.27-k*.038)));
        box(x-w,b-j,w*2+1,1,t[10+Number(k>0)]);
        box(x-w,b-j-1,w+1,1,t[11+Number(k>0)]);
        if(j>depth*.37) box(x-w,b-j-1,w+1,1,t[light?14:12]);
      }
    }
  }
  function cloud(p,x,y,r,t,seed) {
    const {box,oval}=p, rnd=Pixel.random(seed);
    const parts=[[-.9,.1],[-.69,.16],[-.42,.27],[-.12,.23],[.1,.35],[.48,.24],[.72,.13],[.92,.08]];
    const flip=rnd()<.5?1:-1;
    for(const [dx,size] of parts) {
      const a=x+flip*dx*r,h=Math.floor(size*(.96+rnd()*.34)*r),b=y-h*.65;
      oval(a,b,h+2,h,t[5],2);
      oval(a-1,b-3,h+1,h,t[4],2);
      oval(a-2,b-h*.34-3,h*.94,h*.78,t[3],2);
    }
    oval(x,y-2,r*.84,r*.18,t[4],2);
    for(let j=0;j<12;j++) {
      const a=x+(rnd()-.5)*r*1.68, b=y-rnd()*r*.15;
      const w=3+Math.round(rnd()*r*.15);
      oval(a,b,w,Math.round(w*.72),t[4],2);
      oval(a-2,b-4,w,Math.round(w*.55),t[3],2);
    }
    box(x-r-3,y+1,r*1.7,2,t[4]);box(x-r+10,y+6,r*1.25,2,t[5]);
  }
  function tower(p,x,y,h,t,distant=false) {
    const {box}=p;
    const base=t[distant?8:10], edge=t[distant?7:9];
    box(x-7,y-h,14,h,base); box(x-7,y-h,5,h,edge);
    box(x-9,y-h-4,18,5,base); box(x-8,y-h+1,16,2,edge);
    for(let j=0;j<4;j++) box(x-9+5*j,y-h-7,3,4,base);
    for(let j=10;j<h;j+=12) box(x+1,y-j,2,4,t[4]);
  }
  function mill(p,x,y) {
    const {box,line}=p;
    for(let j=0;j<32;j++){
      const w=12-Math.floor(j/8);
      box(x-w-1,y-j,w*2+2,1,'#427899');
      box(x-w,y-j,w*2,1,'#e5c59c'); box(x-w,y-j,w*1.45,1,'#fff3c7');
    }
    for(let j=0;j<13;j++) {
      const w=14-j;
      box(x-w,y-31-j,w*2,1,'#b14e61');
      box(x-w+1,y-32-j,w*1.35,1,'#fa694b');
      box(x-w+1,y-32-j,2,1,'#ffac63');
    }
    box(x-14,y-31,28,2,'#844b63');
    box(x-13,y-30,26,1,'#f1a667');
    box(x-4,y-8,8,9,'#81546a'); box(x-3,y-10,6,2,'#81546a');
    box(x-2,y-8,4,9,'#b96a51'); box(x-7,y-22,4,6,'#447699');
    box(x-8,y-16,6,1,'#d18863'); box(x+5,y-14,3,4,'#447699');
    line(x,y-55,x,y-45,'#795974');
    box(x+1,y-55,9,4,'#fa5251'); box(x+8,y-54,6,4,'#db4959');
    box(x-10,y-5,3,2,'#e2b78f'); box(x-9,y-13,4,2,'#e2b78f');
  }
  function rotor(c,x,y,a) {
    const {box,line,oval}=Pixel.tools(c);
    for(let j=0;j<4;j++) {
      const b=a+j*Math.PI/2,u=Math.cos(b),v=Math.sin(b);
      for(let k=-1;k<6;k++) {
        const i=k<1?0:10;
        line(x+u*i-k*v,y+v*i+k*u,x+u*28-k*v,y+v*28+k*u,k<1?'#895368':k===5?'#e6aa78':'#fff5d3',2);
      }
      for(let k=10;k<=28;k+=6) line(x+u*k,y+v*k,x+u*k-5*v,y+v*k+5*u,'#cc8e69');
    }
    oval(x+1,y+1,4,4,'#71485b'); oval(x,y,3,3,'#ffac55'); box(x-1,y-2,2,2,'#fff7c7');
  }
  function build(world) {
    const t=themes[world], falls=[], mills=[];
    const sky=Pixel.sheet(1,400,(c,{box})=>{
      const gradient=c.createLinearGradient(0,60,0,305);
      gradient.addColorStop(0,t[0]); gradient.addColorStop(.59,t[1]); gradient.addColorStop(1,t[2]);
      box(0,0,1,400,gradient);
    });
    const far=Pixel.sheet(period,400,(c,p)=>{
      const {box,oval}=p, rnd=Pixel.random(188+world);
      c.translate(0,90);
      if(world>=4 || world===2) {
        const x=world===7?276:182;
        c.globalAlpha=.14; oval(x,72,40,40,t[3]); oval(x,72,32,32,t[3]);
        c.globalAlpha=1; oval(x,72,25,25,world===7?'#fff4c2':t[3]);
        if(world===4) oval(x+8,66,22,22,t[0]);
      }
      for(let j=0;j<135;j++) {
        const x=rnd()*period,y=rnd()*152-30;
        c.globalAlpha=.24+.58*rnd();
        if(world>=4 && world!==5) box(x,y,1,1,'#ffffff');
        else if(j%4===0) { box(x,y,4+rnd()*36,1,t[3]); box(x+5,y-2,8,1,t[3]); }
      }
      c.globalAlpha=1;
      for (const [a,b,r] of [[44,123,84],[133,78,32],[251,129,56],[450,108,93],[715,89,82],[838,104,47]]) {
        cloud(p,a,b,r,t,a);
        if(a<100) cloud(p,a+period,b,r,t,a);
      }
      for(let j=0;j<14;j++) cloud(p,26+j*71,172+Math.floor(17*rnd()),64+rnd()*50,t,j*42);
    });
    const hills=Pixel.sheet(period,400,(c,p)=>{
      const {box,oval}=p, rnd=Pixel.random(303+world);
      c.translate(0,90);
      for(let k=0;k<3;k++) {
        for(let x=0;x<period;x+=20+rnd()*45) {
          const h=Math.floor(100+rnd()*65+k*34);
          const w=Math.floor(15+rnd()*45);
          const color=t[6+k];
          for(const a of [x,x-period,x+period]) {
            if(a+w<0 || a-w>period) continue;
            const ht=world===2?7:w;
            oval(a,h+ht,w,ht,color,2); box(a-w,h+ht,w*2,250,color);
            for(let j=-w+4;j<w;j+=10){
              c.globalAlpha=.22;
              box(a+j,h+ht+rnd()*18,4+rnd()*7,110,t[7+k]);
              c.globalAlpha=1;
            }
            if(world===2) {
              for(let step=0;step<34;step++) {
                box(a-step,h-26+step,step*2,1,t[6+k]);
                box(a-step,h-26+step,step,1,t[7+k]);
              }
            }
            if(world===5 || world===7) tower(p,a,h+19,16+rnd()*52,t,true);
            if(world===4) oval(a,h+6,w*.55,8,t[5],2);
          }
        }
      }
    });
    const islands=Pixel.sheet(period,400,(c,p)=>{
      const {box,oval,line}=p, rnd=Pixel.random(780);
      c.translate(0,90);
      for (const [x,y,r,feature] of [[67,142,42,0],[216,91,18,0],[302,111,48,1],
          [504,182,67,0],[658,103,52,0],[805,158,61,1]]) {
        const deep=Math.round(r*.86);
        for(let i=-r;i<r;i+=4) {
          const h=deep*(.7+rnd()*.56)*(1-Math.abs(i/r)*.82);
          box(x+i,y,4,h,t[9]); box(x+i,y,2,h*.83,t[8]);
          box(x+i,y,4,h*.66,t[10]);
          box(x+i,y,4,4+rnd()*7,t[11]);
          box(x+i,y,4,1+rnd()*4,t[12]);
          if(h>22 && rnd()<.56) {
            box(x+i+1,y+h-8,3,3,t[9]);box(x+i+1,y+h+5,2,2,t[8]);
          }
        }
        for(let j=0;j<r/4;j++) {
          const a=x+(rnd()-.5)*r*1.83;
          if(world===2) {
            if(j%3===0) tower(p,a,y,rnd()*15+4,t);
          } else if(world===3) {
            if(j%3===0) palm(p,a,y,15+rnd()*17,t);
          } else pine(p,a,y,8+rnd()*(world===1?43:21),t,world===4);
        }
        if(feature) {
          if (world===0 || world===4 || world===6) {
            mill(p,x-4,y); mills.push([x-4,y-30]);
          } else if(world===2 || world===5 || world===7) {
            tower(p,x-17,y,33,t); tower(p,x+19,y,39,t); tower(p,x,y,57,t);
            if(world===7) {line(x,y-72,x,y-63,'#240e45'); box(x,y-72,14,5,'#ff677e');}
          } else if(world===1) {
            box(x-6,y-46,12,48,t[10]); canopy(p,x,y-50,28,t,43);
          } else { palm(p,x-9,y,46,t); palm(p,x+12,y,30,t); }
        }
        for(let j=-r;j<r;j+=5) {
          oval(x+j,y,6,3+rnd()*5,t[11]); oval(x+j-1,y-2,5,3+rnd()*4,t[12]);
        }
        box(x-r-2,y,2*r+4,2,t[13]);
        if(r>25 && world!==2) falls.push([x+(feature?17:12),y,feature?12:8]);
        if(r>50) {
          box(x+r-8,y+39,6,4,t[9]); box(x+r-11,y+49,3,3,t[9]);
        }
      }
    });
    function draw(c,cam,time,view) {
      const {box,oval,line}=Pixel.tools(c);
      c.drawImage(sky,0,-90,view,400);
      function scroll(layer,move,after) {
        const offset=((Math.round(move)%period)+period)%period;
        for(let x=-offset;x<view;x+=period) {
          c.drawImage(layer,x,-90);
          if (after) after(x);
        }
      }
      scroll(far,cam*.095+time*1.2);
      scroll(hills,cam*.18);
      if(world===3) {
        box(0,179,view,150,'#28b9e2');
        for(let j=0;j<96;j++){
          const dx=(j*73-cam*.2+period*6+time*4)%period;
          box(dx,178+j%17*3,6+j%13,1,j%2?'#adfff4':'#7af8ff');
        }
      }
      scroll(islands,cam*.32,offset=>{
        for(const [u,y,w] of falls) {
          const x=u+offset;
          if(x<-20||x>view) continue;
          const water=world===7?['#eb465e','#ff9647','#ffde74']:['#41bddc','#8af8ff','#e9ffff'];
          box(x,y,w,250,water[0]); box(x+3,y,w-4,250,water[1]);
          box(x-1,y-1,w+2,3,water[2]); box(x+1,y,1,250,water[2]);
          for(let j=0;j<15;j++) {
            box(x+2+(j*5)%(w-2),y+(j*31+time*64)%170,1,4+j%12,water[2]);
          }
        }
        for(const [x,y] of mills) rotor(c,x+offset,y,time*.53+.25);
      });
      // Aerial haze separates the play field from the landmarks.
      c.globalAlpha=.13; box(0,-90,view,410,t[1]); c.globalAlpha=1;
      for(let i=0;i<5;i++) {
        const x=Math.round((160+i*23+time*6-cam*.23+period*5)%period);
        const y=54+Math.round(Math.sin(i*13)*10+3*Math.sin(time+i));
        const f=2*Math.sin(i*3+time*4);
        line(x-3,y-f,x,y+1,t[3]); line(x,y+1,x+3,y-f,t[3]);
      }
      for(let j=0;j<44;j++) {
        const x=(j*83+time*(world===4?8:5)-cam*.55+period*8)%period;
        const y=(j*71+(world===4?time*22:Math.sin(j+time)*8)+270)%270;
        const v=Math.sin(time*2+j*8);
        if (v>0 || world===4) {
          box(x,y,1,1,'#ffffff');
          if(v>.95) {box(x-1,y,3,1,'#ffffff'); box(x,y-1,1,3,'#ffffff');}
        }
      }
    }
    return {draw,t};
  }
  function palm(p,x,y,h,t) {
    const {line}=p;
    line(x,y-h,x+3,y,t[9],4); line(x,y-h,x+3,y,t[10],2);
    for(let j=0;j<6;j++) {
      const k=j%2?1:-1;
      const b=y-h-8+j*2, a=x+k*(5+j);
      line(x,y-h,a,b,t[11],4); line(a,b,a+k*6,b+6,t[11],3);
      line(x,y-h-2,a,b-2,t[13],3); line(a,b-2,a+k*6,b+3,t[12],2);
    }
  }
  return {build,themes,canopy,palm,pine};
})();
