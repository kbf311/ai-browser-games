const SkyGame = (() => {
  const clamp = (v,a,b) => Math.max(a, Math.min(v,b));
  const toward = (v,to,n) => v + clamp(to-v,-n,n);
  const solid = s => ['land','ice','prize','heart','used'].includes(s.type);
  const width = 6, height = 19;
  function create(index) {
    const level = SkyLevels.build(index);
    const p = {x:66, y:208, vx:0, vy:0, dir:1, hp:3, inv:0, ground:level.terrain[0],
      coyote:0, buffer:0, run:0, spring:false, lock:0};
    const game = {level, p, time:0, coins:0, stars:0, events:[], cleared:false, step,
      activeBoss:false, boss:level.enemies.find(e=>e.kind==='boss'), spawn:66, falls:0};
    const emit = (type,x=p.x,y=p.y) => game.events.push({type,x,y});
    function damage(from) {
      if (p.inv > 0) return;
      --p.hp; p.inv = 1.65; p.lock = 0.18;
      p.vx = from > p.x ? -118 : 118; p.vy = -190; p.ground = null;
      p.spring = true; p.coyote = 0;
      emit('hit');
      if (p.hp <= 0) respawn();
    }
    function respawn() {
      emit('fall'); game.falls++;
      if (p.hp <= 0) p.hp = 3;
      Object.assign(p,{x:game.spawn,y:208,vx:0,vy:0,dir:1,inv:2,lock:0,buffer:0,coyote:0,spring:false,
        ground:level.terrain.find(t=>t.type==='land' && t.x<=game.spawn && t.x+t.w>game.spawn)});
      for (const t of level.terrain) if(t.type==='crumble') t.timer=0;
      if (game.activeBoss) {
        const b = game.boss;
        b.x=b.b-50; b.dir=-1; b.y=b.y0; b.vy=0; b.t=0;
      }
    }
    function bounce(v) {
      p.vy = -v; p.ground=null; p.coyote=0; p.buffer=0; p.spring=true;
    }
    function hitBlock(s) {
      if (s.type === 'used' || s.type==='land' || s.type==='ice') return;
      const type = s.type;
      s.type='used'; s.timer=.22;
      emit('block',s.x+8,s.y);
      if(type==='heart' && p.hp<3) {
        p.hp++; emit('heart',s.x+8,s.y-10);
      } else {
        game.coins += type==='heart'?3:1;
        emit('bonus',s.x+8,s.y-10);
      }
    }
    function step(dt, input) {
      if (game.cleared) return;
      game.time += dt;
      p.inv=Math.max(0,p.inv-dt); p.lock=Math.max(0,p.lock-dt);
      const wasGround = p.ground;
      const surfaces = [];
      for(const s of level.terrain) {
        if(s.type==='lift') {
          const v = Math.sin(game.time*1.95+s.phase);
          const nx=s.x0+v*s.dx, ny=s.y0+v*s.dy;
          if (s===p.ground) { p.x+=nx-s.x; p.y+=ny-s.y; }
          s.x=nx; s.y=ny;
        }
        if(s.timer>0) s.timer=Math.max(0,s.timer-dt);
        if(s.type==='crumble' && s.timer>0 && s.timer<2.1) {
          if(p.ground===s) p.ground=null;
          continue;
        }
        if(s.x<p.x+16 && s.x+s.w>p.x-16) surfaces.push(s);
      }
      p.buffer = input.press ? .14 : Math.max(0,p.buffer-dt);
      p.coyote = p.ground ? .105 : Math.max(0,p.coyote-dt);
      if(p.buffer>0 && p.coyote>0 && !p.lock) {
        bounce(310); p.spring=false; emit('jump');
      }
      const icy = p.ground?.type==='ice';
      if(!p.lock) {
        if(input.dir) p.dir=input.dir;
        const speed = input.dash ? 174 : 124;
        const acc = icy ? (input.dir?500:145) : p.ground ? (input.dir?1050:1270) : 705;
        p.vx=toward(p.vx, input.dir*speed, dt*acc);
      }
      if (!input.jump && !p.spring && p.vy < -135) p.vy=-135;
      p.vy = Math.min(445,p.vy+dt*710);
      const oldX = p.x, oldY = p.y;
      p.x += p.vx*dt;
      for (const s of surfaces) {
        if (!solid(s) || p.y<=s.y || p.y-height>=s.y+s.h) continue;
        if (p.x+width<=s.x || p.x-width>=s.x+s.w) continue;
        if (oldX+width<=s.x) {p.x=s.x-width; p.vx=0;}
        if (oldX-width>=s.x+s.w) {p.x=s.x+s.w+width; p.vx=0;}
      }
      p.x=clamp(p.x,game.activeBoss ? level.arena : 8,
        game.activeBoss ? level.goal-30 : level.width-8);
      p.y+=p.vy*dt;
      p.ground=null;
      for(const s of surfaces) {
        if (p.x+width<=s.x || p.x-width>=s.x+s.w) continue;
        const onSpring=s.type==='spring' && wasGround && oldY<=s.y+8 && Math.abs(p.x-s.x-12)<11;
        if(p.vy>=0 && (oldY<=s.y+.01 || onSpring) && p.y>=s.y) {
          p.y=s.y; p.vy=0; p.ground=s; p.spring=false;
        } else if(solid(s) && p.vy<0 && oldY-height>=s.y+s.h && p.y-height<=s.y+s.h) {
          p.y=s.y+s.h+height; p.vy=0; hitBlock(s);
        }
      }
      if(p.ground) {
        if(p.ground.type==='spring') {
          p.ground.timer=.25; bounce(480); emit('spring');
        } else {
          if(p.ground.type==='crumble' && !p.ground.timer) p.ground.timer=2.73;
          if(!wasGround) emit('land');
          p.run+=Math.abs(p.vx)*dt;
          if(Math.abs(p.vx)>140 && Math.floor(game.time*13)!==Math.floor((game.time-dt)*13)) emit('dust');
        }
      }
      if (p.y>315) { --p.hp; respawn(); return; }
      if (p.x>=level.checkpoint && game.spawn<level.checkpoint) {
        game.spawn=level.checkpoint; p.hp=3; emit('checkpoint',level.checkpoint,177);
      }
      if(level.arena && p.x>=level.arena && !game.activeBoss && !game.boss.dead) {
        game.activeBoss=true; game.spawn=level.arena+16; p.hp=3; emit('checkpoint',p.x,177);
      }
      for(const o of level.items) {
        if(o.got || Math.abs(o.x-p.x)>(o.type==='star'?15:11) || Math.abs(o.y-p.y+10)>16) continue;
        o.got=true;
        if(o.type==='star') { game.stars++; p.hp=Math.min(3,p.hp+1); }
        else game.coins++;
        emit(o.type,o.x,o.y);
      }
      for(const h of level.hazards) {
        if(p.x+4>h.x && p.x-4<h.x+h.w && p.y>h.y+1 && p.y-height<h.y+9) damage(h.x+h.w*.5);
      }
      for(const e of level.enemies) {
        if(e.dead || Math.abs(e.x-p.x)>620) continue;
        const boss=e.kind==='boss';
        const prevY=e.y;
        e.hit=Math.max(0,e.hit-dt);
        if(boss) {
          if(!game.activeBoss) continue;
          e.t+=dt;
          const cycle=2.7-level.world*.095;
          if(e.t>=cycle) {
            e.t-=cycle; e.dir=p.x<e.x?-1:1;
            e.vy=-190-level.world*7;
          }
          e.warn=e.t>cycle-.4;
          e.y+=e.vy*dt; e.vy+=710*dt;
          if(e.y>=e.y0){ e.y=e.y0; e.vy=0; }
          e.x+=e.dir*dt*(e.warn || e.hit ? 0 : e.t<.68 ? 115+level.world*10 : 46+level.world*6);
        } else {
          e.t+=dt;
          const speed = {slime:22,beetle:39,bat:46,spike:30}[e.kind]+level.world*1.65;
          e.x+=e.dir*speed*dt;
          if(e.kind==='bat') e.y=e.y0+Math.sin(e.t*3)*13;
        }
        if(e.x<=e.a){ e.x=e.a; e.dir=1; }
        if(e.x>=e.b){ e.x=e.b; e.dir=-1; }
        if (e.hit || Math.abs(p.x-e.x)>(boss?21:12) || p.y-height>=e.y-1) continue;
        const tall=boss?32:e.kind==='slime'?13:15;
        if (p.y<e.y-tall) continue;
        if(e.kind!=='spike' && p.vy>=0 && oldY<=prevY-tall+7) {
          p.y=e.y-tall; bounce(input.jump?315:232);
          emit(boss?'bossHit':'stomp',e.x,e.y-tall/2);
          if (boss && --e.hp>0) {
            e.hit=.58; e.dir=p.x<e.x?1:-1;
          } else {
            e.dead=true;
            if(boss) { game.activeBoss=false; emit('defeat',e.x,e.y-18); }
          }
        } else damage(e.x);
      }
      if(p.x>=level.goal-5 && (!game.boss || game.boss.dead)) {
        game.cleared=true; emit(index===31?'finish':'clear',level.goal,170);
      }
    }
    return game;
  }
  return {create};
})();
