import * as THREE from 'three';

const ENEMY_TYPES = {
  scout: {
    label: 'SCOUT BOT',
    hp: 65,
    speed: 6.4,
    damage: 10,
    fireInterval: 1.5,
    score: 100,
    color: 0xff5e2b,
    eyeColor: 0x00eeff,
    radius: 0.65,
    height: 2.1,
    preferredDist: 11,
    flying: false,
  },
  heavy: {
    label: 'HEAVY MECH',
    hp: 195,
    speed: 3.6,
    damage: 18,
    fireInterval: 1.85,
    score: 250,
    color: 0xd91c5c,
    eyeColor: 0xffd000,
    radius: 0.95,
    height: 2.7,
    preferredDist: 15,
    flying: false,
  },
  drone: {
    label: 'HOVER DRONE',
    hp: 52,
    speed: 6.0,
    damage: 9,
    fireInterval: 1.35,
    score: 150,
    color: 0x8a2be2,
    eyeColor: 0x00ffaa,
    radius: 0.65,
    height: 1.3,
    preferredDist: 16,
    flying: true,
  },
};

export class EnemyManager {
  constructor(scene, map, sound) {
    this.scene = scene;
    this.map = map;
    this.sound = sound;

    this.enemies = [];
    this.hitMeshes = [];
    this.projectiles = [];
    this.particles = [];
    this.pickups = [];
  }

  reset() {
    for (const e of this.enemies) this.scene.remove(e.group);
    this.enemies.length = 0;
    this.hitMeshes.length = 0;

    for (const p of this.projectiles) this.scene.remove(p.mesh);
    this.projectiles.length = 0;

    for (const pt of this.particles) this.scene.remove(pt.mesh);
    this.particles.length = 0;

    for (const pk of this.pickups) this.scene.remove(pk.mesh);
    this.pickups.length = 0;
  }

  spawnEnemy(typeKey, wave, playerPos) {
    const cfg = ENEMY_TYPES[typeKey] || ENEMY_TYPES.scout;

    // Pick a spawn point farthest enough from player
    const candidates = this.map.spawnPoints.filter((sp) => sp.distanceTo(playerPos) > 16);
    const pool = candidates.length > 0 ? candidates : this.map.spawnPoints;
    const baseSpawn = pool[Math.floor(Math.random() * pool.length)];

    const pos = baseSpawn.clone();
    pos.x += (Math.random() - 0.5) * 4;
    pos.z += (Math.random() - 0.5) * 4;
    if (cfg.flying) pos.y = 3.2 + Math.random() * 1.4;

    const maxHp = Math.round(cfg.hp * (1 + (wave - 1) * 0.12));

    const enemy = {
      type: typeKey,
      cfg,
      hp: maxHp,
      maxHp,
      group: new THREE.Group(),
      position: pos,
      fireCooldown: 0.8 + Math.random() * 1.2,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: 1.5 + Math.random() * 2,
      hitFlashTimer: 0,
      bobPhase: Math.random() * Math.PI * 2,
      bodyMaterials: [],
      hpFillMesh: null,
      hpBarGroup: null,
      meshes: [],
    };

    enemy.group.position.copy(pos);
    this._buildModel(enemy);
    this.scene.add(enemy.group);
    this.enemies.push(enemy);
    return enemy;
  }

  _buildModel(enemy) {
    const { cfg } = enemy;
    const armorMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      roughness: 0.35,
      metalness: 0.6,
      emissive: 0x000000,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1a2232,
      roughness: 0.5,
      metalness: 0.7,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: cfg.eyeColor });

    enemy.bodyMaterials.push(armorMat);

    const registerHitMesh = (mesh, isHead = false) => {
      mesh.castShadow = true;
      mesh.userData.enemy = enemy;
      mesh.userData.isHead = isHead;
      enemy.meshes.push(mesh);
      this.hitMeshes.push(mesh);
    };

    if (enemy.type === 'drone') {
      // Hover drone: central glowing orb + armored wings
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), armorMat);
      enemy.group.add(core);
      registerHitMesh(core, true); // Central eye/core is crit

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), eyeMat);
      eye.position.set(0, 0, 0.36);
      enemy.group.add(eye);
      registerHitMesh(eye, true);

      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.45), darkMat);
      wingL.position.set(-0.68, 0, 0);
      enemy.group.add(wingL);
      registerHitMesh(wingL, false);

      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.45), darkMat);
      wingR.position.set(0.68, 0, 0);
      enemy.group.add(wingR);
      registerHitMesh(wingR, false);
    } else {
      const scale = enemy.type === 'heavy' ? 1.32 : 1.0;

      // Legs
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scale, 0.75 * scale, 0.28 * scale), darkMat);
      legL.position.set(-0.22 * scale, 0.38 * scale, 0);
      enemy.group.add(legL);
      registerHitMesh(legL, false);

      const legR = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scale, 0.75 * scale, 0.28 * scale), darkMat);
      legR.position.set(0.22 * scale, 0.38 * scale, 0);
      enemy.group.add(legR);
      registerHitMesh(legR, false);

      // Torso
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8 * scale, 0.85 * scale, 0.52 * scale), armorMat);
      torso.position.set(0, 1.15 * scale, 0);
      enemy.group.add(torso);
      registerHitMesh(torso, false);

      // Shoulders / Arms
      const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.7 * scale, 0.26 * scale), darkMat);
      armL.position.set(-0.56 * scale, 1.15 * scale, 0.08 * scale);
      enemy.group.add(armL);
      registerHitMesh(armL, false);

      const armR = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.7 * scale, 0.26 * scale), darkMat);
      armR.position.set(0.56 * scale, 1.15 * scale, 0.08 * scale);
      enemy.group.add(armR);
      registerHitMesh(armR, false);

      // Head (headshot hitbox!)
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46 * scale, 0.42 * scale, 0.44 * scale), armorMat);
      head.position.set(0, 1.82 * scale, 0);
      enemy.group.add(head);
      registerHitMesh(head, true);

      // Visor
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38 * scale, 0.14 * scale, 0.08 * scale), eyeMat);
      visor.position.set(0, 1.84 * scale, 0.22 * scale);
      enemy.group.add(visor);
      registerHitMesh(visor, true);
    }

    // Floating HP bar above enemy
    const hpBarGroup = new THREE.Group();
    const barY = enemy.type === 'drone' ? 0.95 : enemy.type === 'heavy' ? 3.15 : 2.45;
    hpBarGroup.position.set(0, barY, 0);

    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.13),
      new THREE.MeshBasicMaterial({ color: 0x09111f, side: THREE.DoubleSide })
    );
    hpBarGroup.add(bg);

    const fillGeo = new THREE.PlaneGeometry(1.04, 0.08);
    fillGeo.translate(0.52, 0, 0); // Anchor left
    const fill = new THREE.Mesh(
      fillGeo,
      new THREE.MeshBasicMaterial({ color: 0xff3864, side: THREE.DoubleSide })
    );
    fill.position.set(-0.52, 0, 0.01);
    hpBarGroup.add(fill);

    enemy.group.add(hpBarGroup);
    enemy.hpBarGroup = hpBarGroup;
    enemy.hpFillMesh = fill;
  }

  damageEnemy(enemy, amount, isHeadshot, hitPoint) {
    enemy.hp -= amount;
    enemy.hitFlashTimer = 0.09;
    for (const mat of enemy.bodyMaterials) {
      mat.emissive.setHex(isHeadshot ? 0xff2a5f : 0x666666);
    }

    // Update HP bar
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    enemy.hpFillMesh.scale.x = Math.max(0.001, ratio);

    if (enemy.hp <= 0) {
      this._killEnemy(enemy, hitPoint);
      return true;
    }
    return false;
  }

  _killEnemy(enemy, hitPoint) {
    this.sound.playKill();

    // Explosion particles
    const center = hitPoint ? hitPoint.clone() : enemy.position.clone().add(new THREE.Vector3(0, 1.2, 0));
    for (let i = 0; i < 16; i++) {
      const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? enemy.cfg.color : enemy.cfg.eyeColor,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(center);
      this.scene.add(mesh);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 11,
        Math.random() * 8 + 2,
        (Math.random() - 0.5) * 11
      );
      this.particles.push({ mesh, vel, life: 0.65, maxLife: 0.65 });
    }

    // Chance to drop Health or Shield crystal
    if (Math.random() < 0.34) {
      const isHealth = Math.random() < 0.6;
      const dropPos = enemy.position.clone();
      dropPos.y = 0.75;
      this._spawnPickup(dropPos, isHealth ? 'hp' : 'shield');
    }

    // Remove from scene and arrays
    this.scene.remove(enemy.group);
    for (const m of enemy.meshes) {
      const idx = this.hitMeshes.indexOf(m);
      if (idx !== -1) this.hitMeshes.splice(idx, 1);
    }
    const eIdx = this.enemies.indexOf(enemy);
    if (eIdx !== -1) this.enemies.splice(eIdx, 1);
  }

  _spawnPickup(pos, kind) {
    const color = kind === 'hp' ? 0x00ff9d : 0x38c9ff;
    const geo = new THREE.OctahedronGeometry(0.38, 0);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.7,
      roughness: 0.2,
      metalness: 0.4,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.pickups.push({ mesh, kind, life: 18, baseY: pos.y });
  }

  _fireEnemyProjectile(enemy, playerEyePos) {
    const start = enemy.position.clone();
    start.y += enemy.cfg.flying ? 0 : enemy.type === 'heavy' ? 1.8 : 1.4;

    const target = playerEyePos.clone();
    // Slight aim inaccuracy so player can dodge
    target.x += (Math.random() - 0.5) * 1.1;
    target.y += (Math.random() - 0.5) * 0.6;
    target.z += (Math.random() - 0.5) * 1.1;

    const dir = target.sub(start).normalize();
    const speed = enemy.type === 'heavy' ? 21 : 25;

    const geo = new THREE.SphereGeometry(enemy.type === 'heavy' ? 0.22 : 0.16, 8, 8);
    const mat = new THREE.MeshBasicMaterial({ color: enemy.cfg.eyeColor });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(start);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      vel: dir.multiplyScalar(speed),
      damage: enemy.cfg.damage,
      life: 3.5,
    });
  }

  update(dt, playerPos, playerEyePos, camera, onPlayerHit, onPickup) {
    const toPlayer = new THREE.Vector3();
    const rightVec = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    // Update enemies
    for (const enemy of this.enemies) {
      // Hit flash decay
      if (enemy.hitFlashTimer > 0) {
        enemy.hitFlashTimer -= dt;
        if (enemy.hitFlashTimer <= 0) {
          for (const mat of enemy.bodyMaterials) mat.emissive.setHex(0x000000);
        }
      }

      // Strafe timer
      enemy.strafeTimer -= dt;
      if (enemy.strafeTimer <= 0) {
        enemy.strafeDir *= -1;
        enemy.strafeTimer = 1.4 + Math.random() * 2.2;
      }

      toPlayer.subVectors(playerPos, enemy.position);
      const horizDist = Math.hypot(toPlayer.x, toPlayer.z);
      const dirXZ = new THREE.Vector3(toPlayer.x, 0, toPlayer.z).normalize();
      rightVec.crossVectors(dirXZ, up).normalize();

      // Move toward player or strafe at preferred range
      const move = new THREE.Vector3();
      if (horizDist > enemy.cfg.preferredDist) {
        move.addScaledVector(dirXZ, enemy.cfg.speed);
        move.addScaledVector(rightVec, enemy.strafeDir * enemy.cfg.speed * 0.35);
      } else if (horizDist < enemy.cfg.preferredDist * 0.55) {
        move.addScaledVector(dirXZ, -enemy.cfg.speed * 0.5);
        move.addScaledVector(rightVec, enemy.strafeDir * enemy.cfg.speed * 0.75);
      } else {
        move.addScaledVector(rightVec, enemy.strafeDir * enemy.cfg.speed * 0.7);
      }

      // Simple separation from other enemies
      for (const other of this.enemies) {
        if (other === enemy) continue;
        const dx = enemy.position.x - other.position.x;
        const dz = enemy.position.z - other.position.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < 3.5 && dSq > 0.001) {
          const d = Math.sqrt(dSq);
          move.x += (dx / d) * 3.0;
          move.z += (dz / d) * 3.0;
        }
      }

      enemy.position.x += move.x * dt;
      enemy.position.z += move.z * dt;

      if (enemy.cfg.flying) {
        enemy.bobPhase += dt * 3.2;
        enemy.position.y = 3.2 + Math.sin(enemy.bobPhase) * 0.55;
        // Keep inside arena
        const lim = 38;
        enemy.position.x = Math.max(-lim, Math.min(lim, enemy.position.x));
        enemy.position.z = Math.max(-lim, Math.min(lim, enemy.position.z));
      } else {
        this.map.resolveCollision(enemy.position, enemy.cfg.radius, enemy.cfg.height, 0);
      }

      enemy.group.position.copy(enemy.position);

      // Face player
      const angle = Math.atan2(playerPos.x - enemy.position.x, playerPos.z - enemy.position.z);
      enemy.group.rotation.y = angle;

      // Billboard HP bar toward camera
      enemy.hpBarGroup.lookAt(camera.position);

      // Shooting logic
      enemy.fireCooldown -= dt;
      if (enemy.fireCooldown <= 0 && horizDist < 38) {
        this._fireEnemyProjectile(enemy, playerEyePos);
        enemy.fireCooldown = enemy.cfg.fireInterval * (0.85 + Math.random() * 0.35);
      }
    }

    // Update enemy projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);

      // Check player hit (capsule approximation)
      const dx = p.mesh.position.x - playerPos.x;
      const dz = p.mesh.position.z - playerPos.z;
      const dy = p.mesh.position.y - (playerPos.y + 1.0);
      if (dx * dx + dz * dz < 0.72 * 0.72 && Math.abs(dy) < 1.05) {
        onPlayerHit(p.damage);
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.projectiles.splice(i, 1);
        continue;
      }

      if (p.life <= 0 || this.map.isPointInsideWall(p.mesh.position)) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.projectiles.splice(i, 1);
      }
    }

    // Update explosion particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        pt.mesh.geometry.dispose();
        pt.mesh.material.dispose();
        this.particles.splice(i, 1);
      } else {
        pt.vel.y -= 18 * dt;
        pt.mesh.position.addScaledVector(pt.vel, dt);
        pt.mesh.rotation.x += dt * 6;
        pt.mesh.rotation.y += dt * 5;
        pt.mesh.material.opacity = pt.life / pt.maxLife;
      }
    }

    // Update pickups
    const now = performance.now() * 0.003;
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      pk.mesh.rotation.y += dt * 2.4;
      pk.mesh.position.y = pk.baseY + Math.sin(now + i) * 0.16;

      const dist = Math.hypot(pk.mesh.position.x - playerPos.x, pk.mesh.position.z - playerPos.z);
      if (dist < 1.5 && Math.abs(playerPos.y - 0) < 2.2) {
        onPickup(pk.kind);
        this.scene.remove(pk.mesh);
        pk.mesh.geometry.dispose();
        pk.mesh.material.dispose();
        this.pickups.splice(i, 1);
        continue;
      }

      if (pk.life <= 0) {
        this.scene.remove(pk.mesh);
        pk.mesh.geometry.dispose();
        pk.mesh.material.dispose();
        this.pickups.splice(i, 1);
      }
    }
  }
}
