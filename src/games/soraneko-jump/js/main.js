(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const stage=$('stage'), canvas=$('play'), menu=$('menu'), cover=$('cover');
  const c=canvas.getContext('2d',{alpha:false}), hud=$('hud'), guide=$('guide');
  const saveId='soraneko-jump-v1', audio=window.GameAudio;
  const save={best:Array(32).fill(-1),sound:true,next:0};
  try {
    const data=JSON.parse(localStorage.getItem(saveId));
    if(Array.isArray(data?.best)&&data.best.length===32&&data.best.every(x=>Number.isInteger(x)&&x>=-1&&x<=3)){
      save.best=data.best;
      save.sound=data.sound!==false;
      if(Number.isInteger(data.next)&&data.next>=0&&data.next<32) save.next=data.next;
    }
  } catch {}
  function store() {
    try { localStorage.setItem(saveId,JSON.stringify(save)); } catch {}
  }
  let g,land,drawTerrain,w,h,cam=0,look=0,mode='play',back='play',elapsed=0;
  let started=false,shot=0,acc=0,pressed=false,guideTime=0,winTime=0;
  const keys=new Set(), touches=new Map(), particles=[];
  const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
  const stageId=i=>(1+Math.floor(i/4))+'-'+(i%4+1);
  const stageName=i=>SkyLevels.worlds[Math.floor(i/4)][1+i%4];
  const touchMode=enabled=>{ document.body.classList.toggle('touch',enabled); resize(); };
  function resize() {
    let a=window.innerWidth, b=window.innerHeight;
    if(document.body.classList.contains('touch') && b>a) b=Math.min(b*.76,b-105);
    const ratio=clamp(a/b,.87,2.45);
    w=Math.max(320,Math.round(270*ratio));
    h=Math.round(w/ratio);
    const size=Math.min(a/w,b/h);
    stage.style.width=Math.floor(w*size)+'px';
    stage.style.height=Math.floor(h*size)+'px';
    if (canvas.width!==w) canvas.width=w;
    if (canvas.height!==h) canvas.height=h;
    c.imageSmoothingEnabled=false;
    const margin=w<410?6:10;
    Object.assign(hud.style,{right:(margin-2)/w*100+'%',top:(margin-2)/h*100+'%',
      width:81/w*100+'%',height:27/h*100+'%'});
  }
  function sound(on) {
    save.sound=on;
    hud.querySelector('[data-action="sound"]').setAttribute('aria-pressed',String(on));
    audio.setEnabled(on);
  }
  function resetKeys() {
    keys.clear(); touches.clear(); pressed=false;
    for(const button of document.querySelectorAll('#touch button')) button.classList.remove('down');
  }
  function start(i) {
    if(!g || g.level.world!==Math.floor(i/4)) land=Landscape.build(Math.floor(i/4));
    g=SkyGame.create(i);
    drawTerrain=Terrain.build(g.level,land.t);
    cam=0; look=0; acc=0; shot=0; winTime=0; elapsed=0; guideTime=0;
    particles.length=0; started=false;
    document.title='そらねこジャンプ！ '+stageId(i)+'　'+stageName(i);
    guide.style.opacity=i===0?1:0;
    audio.setStage(i); show('play');
  }
  function show(next) {
    const i=g.level.index;
    const tot=save.best.filter(n=>n>=0).length;
    const stars=save.best.reduce((a,b)=>a+Math.max(0,b),0);
    const btn=(action,text,primary=false)=>'<button data-action="'+action+'" class="'+(primary?'primary':'')+'">'+text+'</button>';
    const title=text=>'<h1 id="heading">'+text+'</h1>';
    const name='<div class="eyebrow">'+stageId(i)+'　'+stageName(i)+'</div>';
    if(next==='map') back=mode;
    mode=next; cover.hidden=mode==='play'; stage.inert=mode!=='play';
    menu.className=next;
    resetKeys(); audio.setPaused(next!=='play');
    if(mode==='play') { menu.replaceChildren(); return; }
    if(mode==='pause') {
      const hint=document.body.classList.contains('touch')?
        '◀ ▶ で移動　／　» でダッシュ<br>↑ 長押しで高くジャンプ':
        '← → または A D で移動　／　Shift でダッシュ<br>Space 長押しで高くジャンプ';
      menu.innerHTML=name+title('ポーズ')+
        '<p>'+hint+'<br>敵を踏んで、右端の<b>金の鐘</b>を鳴らそう！<br>トゲのある敵は飛び越えよう。</p>'+
        btn('resume','つづける',true)+btn('retry','このコースをやり直す')+btn('map','コース選択');
    } else if(mode==='map') {
      menu.innerHTML=title('コース選択')+'<p>クリア <b>'+tot+' / 32</b>　　★ <b>'+stars+' / 96</b></p>';
      SkyLevels.worlds.forEach(([title,...names],j)=>{
        const row=document.createElement('div');
        row.className='course-row';
        row.innerHTML='<div class="world-name"><i style="background:'+Landscape.themes[j][1]+'"></i>'+title+'</div>';
        names.forEach((name,k)=>{
          const n=j*4+k, value=save.best[n], b=document.createElement('button');
          b.dataset.action='course'; b.dataset.stage=n;
          b.title=stageId(n)+'　'+name;
          b.setAttribute('aria-label',b.title+(value>=0?' クリア 星'+value+'個':''));
          b.className=n===i?'current':value>=0?'done':'';
          b.innerHTML=stageId(n)+'<span>'+(value>=0?'★'.repeat(value)+'☆'.repeat(3-value):'···')+'</span>';
          row.append(b);
        });
        menu.append(row);
      });
      menu.insertAdjacentHTML('beforeend',btn('back','もどる'));
    } else if(mode==='clear') {
      menu.innerHTML=name+title(i===31?'夜明けの鐘が鳴った！':'コースクリア！')+
        '<div class="stars">'+'★'.repeat(g.stars)+'☆'.repeat(3-g.stars)+'</div>'+
        '<p>コイン <b>'+g.coins+'</b> 枚　　クリア <b>'+tot+' / 32</b></p>'+
        (tot===32?'<p>全32コース制覇！　★ '+stars+' / 96</p>':'')+
        (i===31?btn('map','コース選択',true):btn('next','次へ　'+stageId(i+1)+'　'+stageName(i+1),true)+btn('map','コース選択'))+
        btn('retry','もう一度あそぶ');
    }
    (menu.querySelector('.current, .primary')||menu.querySelector('button')).focus();
  }
  function action(type,element) {
    audio.unlock();
    if(g.cleared && mode==='play' && type!=='sound') return;
    if(type==='sound') { sound(!save.sound); store(); audio.play('select'); return; }
    audio.play('select');
    switch(type) {
      case 'pause': show('pause'); break;
      case 'resume': show('play'); break;
      case 'map': show('map'); break;
      case 'back': show(back); break;
      case 'course': start(Number(element.dataset.stage)); break;
      case 'next': start(g.level.index+1); break;
      case 'retry': start(g.level.index); break;
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-action]');
    if(b) { b.blur(); action(b.dataset.action,b); }
  });
  const moves={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
    Space:'jump',KeyZ:'jump',ArrowUp:'jump',KeyW:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyX:'dash'};
  const down=name=>[...keys].some(k=>moves[k]===name)||[...touches.values()].includes(name);
  function engage(name) {
    started=true;
    if(name==='jump') pressed=true;
    if(name==='dash') audio.play('dash');
  }
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey) return;
    const k=e.code;
    if (mode!=='play' && (k==='Space'||k==='Enter')) {
      if(e.repeat) e.preventDefault();
      return;
    }
    if(k==='Enter' && document.activeElement?.matches('button')) return;
    if(!moves[k]&&!['Escape','KeyP','KeyM','KeyV','ArrowDown'].includes(k)) return;
    e.preventDefault();
    if(e.repeat) return;
    audio.unlock();
    if(k==='KeyV') return action('sound');
    if(k==='Escape'||k==='KeyP') {
      if(mode==='play') action('pause');
      else if(mode==='pause') action('resume');
      else if(mode==='map') action('back');
      return;
    }
    if(k==='KeyM') return action(mode==='map'?'back':'map');
    if(mode!=='play') {
      const step=mode==='map'?4:1;
      const buttons=[...menu.querySelectorAll('button')];
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-step,ArrowDown:step}[k];
      if(delta) buttons[clamp(buttons.indexOf(document.activeElement)+delta,0,buttons.length-1)].focus();
      return;
    }
    if(moves[k]) {
      if(document.body.classList.contains('touch')) touchMode(false);
      if(document.activeElement?.matches('button')) document.activeElement.blur();
      keys.add(k); engage(moves[k]);
    }
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType==='touch' && !document.body.classList.contains('touch')) touchMode(true);
    audio.unlock();
  },true);
  for(const b of document.querySelectorAll('#touch button')) {
    b.addEventListener('pointerdown',e=>{
      e.preventDefault(); b.setPointerCapture(e.pointerId);
      b.classList.add('down'); touches.set(e.pointerId,b.dataset.key); engage(b.dataset.key);
    });
    b.addEventListener('lostpointercapture',e=>{
      if(touches.get(e.pointerId)===b.dataset.key) touches.delete(e.pointerId);
      if(!down(b.dataset.key)) b.classList.remove('down');
    });
    b.addEventListener('pointermove',e=>{
      const name=touches.get(e.pointerId);
      if(!['left','right'].includes(name)) return;
      const other=document.elementFromPoint(e.clientX,e.clientY);
      if(['left','right'].includes(other?.dataset.key) && other!==b) {
        b.releasePointerCapture(e.pointerId);
        other.setPointerCapture(e.pointerId);
        touches.set(e.pointerId,other.dataset.key);
        b.classList.remove('down'); other.classList.add('down');
      }
    });
  }
  function suspend() {
    resetKeys();
    if(mode==='play'&&started&&!g.cleared) show('pause');
  }
  window.addEventListener('blur',suspend);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) suspend();});
  window.addEventListener('resize',resize);
  function ping(type,x,y) {
    let n=8,force=43,colors=['#fff5cf','#ffffff','#e9d3ae'], kind='dust',life=.34;
    switch(type) {
      case 'land': n=5; break;
      case 'fall': cam=clamp(g.p.x-w*.33,0,g.level.width-w); shot=.14; return;
      case 'jump': n=4; break;
      case 'dust': n=1; break;
      case 'bonus': case 'heart':
        particles.push({x,y,kind:type,life:.59,total:.59,vx:0,vy:-97}); return;
      case 'coin': case 'star': case 'checkpoint': case 'block': case 'spring':
        kind='glitter'; colors=['#fff9a9','#ffca24','#ffffff']; n=type==='coin'?6:16;
        if(type==='star'||type==='checkpoint') {n=30;force=86;life=.6;} break;
      case 'hit': case 'bossHit':
        shot=.17; colors=['#ffa13d','#ffffff','#ff574c']; kind='glitter'; n=16;force=74;break;
      case 'defeat': case 'clear': case 'finish':
        n=110; force=176; life=1.45; kind='confetti';colors=['#ff5061','#66f9f2','#f9d447','#c3ff55','#ffffff'];break;
      case 'stomp': kind='glitter'; n=14;force=58;break;
    }
    for(let j=0;j<n;j++) {
      const a=Math.random()*Math.PI*2,f=force*(.35+Math.random()*.77);
      particles.push({x,y,kind,life:life*(.75+Math.random()*.35),total:life,vx:Math.cos(a)*f,
        vy:Math.sin(a)*f*.7-f*.75,color:colors[j%colors.length]});
    }
  }
  function advance(dt) {
    elapsed+=dt;
    if(g.cleared) {
      winTime+=dt;
      if(winTime>1.15) show('clear');
    } else {
      if(started) {
        guideTime+=dt;
        if(g.level.index===0 && guideTime>1.5) guide.style.opacity=0;
      }
      g.step(dt,{dir:Number(down('right'))-Number(down('left')),jump:down('jump'),press:pressed,dash:down('dash')});
      pressed=false;
      for(const {type,x,y} of g.events) {
        audio.play(type==='star'?'heart':type);
        ping(type,x,y);
      }
      g.events.length=0;
      if(g.cleared) {
        const i=g.level.index;
        save.best[i]=Math.max(save.best[i],g.stars);
        save.next=i===31?0:i+1; store(); resetKeys();
      }
    }
    for(const e of particles) {
      e.life-=dt; e.x+=e.vx*dt; e.y+=e.vy*dt; e.vy+=(e.kind==='dust'?140:275)*dt;
    }
    for(let i=particles.length-1;i>=0;i--) if(particles[i].life<=0) particles.splice(i,1);
    shot=Math.max(shot-dt,0);
    const target=clamp(g.p.x-w*(g.activeBoss?.44:.32),0,g.level.width-w);
    cam+=(target-cam)*dt*7;
    look+=(clamp(115-g.p.y,0,55)-look)*dt*6;
  }
  const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function draw() {
    const {p,level}=g, left=Math.round(cam), right=left+w;
    const screenY=Math.min(90,Math.round(h-208-Math.min(75,h*.22)+look));
    const pen=Pixel.tools(c),time=elapsed;
    c.save(); c.translate(0,screenY);
    land.draw(c,left,time,w);
    const shake=shot>0&&!reduceMotion;
    c.translate(-left+(shake?Math.round(shot*16*Math.sin(time*180)):0),0);
    drawTerrain(c,left,right,time,g);
    for(const o of level.items){
      if(o.got || o.x<left-12 || o.x>right+12) continue;
      const y=o.y+Math.round(Math.sin(time*4+o.x*.033)*(o.type==='coin'?1:2));
      if(o.type==='coin') Sprites.coin(pen,o.x,y,time);
      else Sprites.star(pen,o.x,y,time);
    }
    for(const e of level.enemies) {
      if(e.dead || e.x<left-30 || e.x>right+30) continue;
      drawCritter(c,e.kind,e.x,e.y,e.dir,time,level.world,e.hit>0 && time*15%2<1);
      if(e.warn) {
        pen.box(e.x-1,e.y-50,3,7,'#ffe454');pen.box(e.x-1,e.y-42,3,3,'#ff5b30');
      }
    }
    if(p.inv && time*13%2<1) c.globalAlpha=.52;
    if(p.ground) pen.oval(p.x,p.y-1,10,2,'#21204852');
    Sprites.kitten(c,p,time,g.cleared);
    c.globalAlpha=1;
    for(const e of particles) {
      c.globalAlpha=clamp(e.life/e.total*2,0,1);
      if(e.kind==='glitter') Sprites.gleam(pen,e.x,e.y,Math.ceil(e.life/e.total*1.5),e.color);
      else if(e.kind==='bonus') Sprites.coin(pen,e.x,e.y);
      else if(e.kind==='heart') Sprites.heart(pen,e.x,e.y);
      else pen.box(e.x,e.y,2,2,e.color);
    }
    c.restore();
    GameHud.draw(c,g,w,save.sound);
  }
  let last=performance.now();
  function frame(now) {
    const dt=Math.min(.075,(now-last)/1000); last=now;
    if(mode==='play') {
      acc+=dt;
      while(acc>=1/120 && mode==='play') { advance(1/120); acc-=1/120; }
    }
    if(mode==='play'||lastDrawW!==w||lastDrawH!==h||lastSound!==save.sound) {
      draw(); lastDrawW=w; lastDrawH=h; lastSound=save.sound;
    }
    requestAnimationFrame(frame);
  }
  let lastDrawW, lastDrawH, lastSound;
  touchMode(matchMedia('(pointer:coarse)').matches);
  sound(save.sound); start(save.next); draw();
  requestAnimationFrame(frame);
})();
