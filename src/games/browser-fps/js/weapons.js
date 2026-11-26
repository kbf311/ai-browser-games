import * as THREE from 'three';

export const WEAPON_CONFIGS = [
  {
    id: 'ar',
    name: 'PULSE RIFLE',
    damage: 24,
    headshotMult: 2.0,
    fireRate: 0.11,
    magSize: 30,
    reloadTime: 1.35,
    spread: 0.012,
    adsSpread: 0.0025,
    pellets: 1,
    auto: true,
    recoil: 0.032,
    adsFov: 56,
    isScope: false,
    tracerColor: 0x00eeff,
    hipPos: new THREE.Vector3(0.26, -0.24, -0.48),
    adsPos: new THREE.Vector3(0.0, -0.17, -0.36),
  },
  {
    id: 'sg',
    name: 'SCATTER BLASTER',
    damage: 17,
    headshotMult: 1.65,
    fireRate: 0.72,
    magSize: 8,
    reloadTime: 1.65,
    spread: 0.072,
    adsSpread: 0.048,
    pellets: 7,
    auto: false,
    recoil: 0.085,
    adsFov: 64,
    isScope: false,
    tracerColor: 0xffaa00,
    hipPos: new THREE.Vector3(0.28, -0.26, -0.45),
    adsPos: new THREE.Vector3(0.0, -0.2, -0.35),
  },
  {
    id: 'rail',
    name: 'RAIL LANCE',
    damage: 98,
    headshotMult: 2.25,
    fireRate: 1.0,
    magSize: 5,
    reloadTime: 1.85,
    spread: 0.018,
    adsSpread: 0.0005,
    pellets: 1,
    auto: false,
    recoil: 0.11,
    adsFov: 26,
    isScope: true,
    tracerColor: 0xff2a85,
    hipPos: new THREE.Vector3(0.26, -0.25, -0.52),
    adsPos: new THREE.Vector3(0.0, -0.18, -0.32),
  },
];

export class WeaponManager {
  constructor(camera, scene, sound) {
    this.camera = camera;
    this.scene = scene;
    this.sound = sound;

    this.currentIndex = 0;
    this.ammo = WEAPON_CONFIGS.map((w) => w.magSize);
    this.cooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.isAds = false;

    this.recoilOffset = 0;
    this.recoilRot = 0;
    this.bobTimer = 0;
    this.muzzleFlashTimer = 0;

    this.tracers = [];
    this.sparks = [];

    // Root attached to camera
    this.holder = new THREE.Group();
    this.camera.add(this.holder);

    // Build 3D models for each weapon
    this.models = [
      this._buildPulseRifle(),
      this._buildShotgun(),
      this._buildRailgun(),
    ];
    this.models.forEach((m, i) => {
      m.visible = i === 0;
      this.holder.add(m);
    });

    // Muzzle flash light
    this.muzzleLight = new THREE.PointLight(0x00eeff, 0, 8);
    this.muzzleLight.position.set(0, 0.04, -0.55);
    this.holder.add(this.muzzleLight);

    const flashGeo = new THREE.SphereGeometry(0.06, 6, 6);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
    });
    this.muzzleMesh = new THREE.Mesh(flashGeo, flashMat);
    this.muzzleMesh.position.set(0, 0.04, -0.52);
    this.muzzleMesh.visible = false;
    this.holder.add(this.muzzleMesh);
  }

  get current() {
    return WEAPON_CONFIGS[this.currentIndex];
  }

  get currentAmmo() {
    return this.ammo[this.currentIndex];
  }

  reset() {
    this.ammo = WEAPON_CONFIGS.map((w) => w.magSize);
    this.cooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.isAds = false;
    this.recoilOffset = 0;
    this.recoilRot = 0;
    this.switchWeapon(0, true);
    this._clearEffects();
  }

  _clearEffects() {
    for (const t of this.tracers) this.scene.remove(t.mesh);
    this.tracers.length = 0;
    for (const s of this.sparks) this.scene.remove(s.mesh);
    this.sparks.length = 0;
  }

  _buildPulseRifle() {
    const g = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e2838, roughness: 0.4, metalness: 0.7 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x384b66, roughness: 0.3, metalness: 0.6 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0x00eeff });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.11, 0.48), darkMat);
    g.add(body);

    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.36), trimMat);
    topRail.position.set(0, 0.065, -0.02);
    g.add(topRail);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), trimMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.34);
    g.add(barrel);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.15, 0.08), darkMat);
    mag.position.set(0, -0.1, -0.05);
    mag.rotation.x = 0.2;
    g.add(mag);

    const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.018, 0.34), glowMat);
    stripL.position.set(-0.045, 0.015, -0.04);
    g.add(stripL);

    const stripR = stripL.clone();
    stripR.position.x = 0.045;
    g.add(stripR);

    // Holo sight frame
    const sightBase = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 0.05), darkMat);
    sightBase.position.set(0, 0.09, 0.04);
    g.add(sightBase);
    const sightDot = new THREE.Mesh(new THREE.SphereGeometry(0.005, 6, 6), glowMat);
    sightDot.position.set(0, 0.095, 0.04);
    g.add(sightDot);

    return g;
  }

  _buildShotgun() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.45, metalness: 0.65 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x555c68, roughness: 0.3, metalness: 0.8 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });

    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.44), bodyMat);
    g.add(receiver);

    // Twin barrels
    const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.36, 8), steelMat);
    barrelL.rotation.x = Math.PI / 2;
    barrelL.position.set(-0.026, 0.03, -0.34);
    g.add(barrelL);

    const barrelR = barrelL.clone();
    barrelR.position.x = 0.026;
    g.add(barrelR);

    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.065, 0.2), bodyMat);
    pump.position.set(0, -0.04, -0.26);
    g.add(pump);

    const core = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.025, 0.24), glowMat);
    core.position.set(0, 0.015, -0.02);
    g.add(core);

    return g;
  }

  _buildRailgun() {
    const g = new THREE.Group();
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x161b29, roughness: 0.3, metalness: 0.8 });
    const accentMat = new THREE.MeshStandardMaterial({ color: 0x303c54, roughness: 0.35, metalness: 0.7 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff2a85 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.56), darkMat);
    g.add(body);

    // Split magnetic rails
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.024, 0.54), accentMat);
    railTop.position.set(0, 0.042, -0.44);
    g.add(railTop);

    const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.024, 0.54), accentMat);
    railBot.position.set(0, -0.022, -0.44);
    g.add(railBot);

    // Glowing plasma core between rails
    const beamCore = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.56), glowMat);
    beamCore.position.set(0, 0.01, -0.4);
    g.add(beamCore);

    // Sniper scope cylinder
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.22, 10), darkMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.095, -0.04);
    g.add(scope);

    return g;
  }

  switchWeapon(index, silent = false) {
    if (index < 0 || index >= WEAPON_CONFIGS.length) return;
    if (index === this.currentIndex && !silent) return;
    this.currentIndex = index;
    this.reloading = false;
    this.reloadTimer = 0;
    this.cooldown = 0.18;
    this.models.forEach((m, i) => {
      m.visible = i === index;
    });
    this.muzzleLight.color.setHex(this.current.tracerColor);
  }

  startReload() {
    if (this.reloading) return;
    if (this.ammo[this.currentIndex] >= this.current.magSize) return;
    this.reloading = true;
    this.reloadTimer = this.current.reloadTime;
    this.sound.playReload();
  }

  canShoot() {
    return !this.reloading && this.cooldown <= 0 && this.ammo[this.currentIndex] > 0;
  }

  consumeShot() {
    this.ammo[this.currentIndex]--;
    this.cooldown = this.current.fireRate;
    this.recoilOffset = Math.min(0.18, this.recoilOffset + this.current.recoil * 1.6);
    this.recoilRot = Math.min(0.32, this.recoilRot + this.current.recoil * 2.2);
    this.muzzleFlashTimer = 0.045;
    this.muzzleLight.intensity = 10;
    this.muzzleMesh.visible = true;
    this.muzzleMesh.scale.setScalar(0.8 + Math.random() * 0.6);

    this.sound.playShoot(this.current.id);

    if (this.ammo[this.currentIndex] === 0) {
      this.startReload();
    }
  }

  getMuzzleWorldPosition() {
    const v = new THREE.Vector3(0, 0.03, -0.58);
    return this.holder.localToWorld(v);
  }

  spawnTracer(start, end) {
    const color = this.current.tracerColor;
    const thickness = this.current.id === 'rail' ? 0.038 : 0.014;
    const dir = new THREE.Vector3().subVectors(end, start);
    const len = dir.length();
    if (len < 0.05) return;

    const geo = new THREE.CylinderGeometry(thickness, thickness, len, 5);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: this.current.id === 'rail' ? 0.95 : 0.75,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(start).addScaledVector(dir, 0.5);
    mesh.lookAt(end);
    this.scene.add(mesh);

    this.tracers.push({
      mesh,
      life: this.current.id === 'rail' ? 0.24 : 0.075,
      maxLife: this.current.id === 'rail' ? 0.24 : 0.075,
    });
  }

  spawnImpactSpark(point, color = 0x00eeff) {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const geo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.copy(point);
      this.scene.add(mesh);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 7,
        Math.random() * 5 + 1,
        (Math.random() - 0.5) * 7
      );
      this.sparks.push({ mesh, vel, life: 0.22, maxLife: 0.22 });
    }
  }

  update(dt, moveSpeed, isGrounded) {
    if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        this.ammo[this.currentIndex] = this.current.magSize;
      }
    }

    // Muzzle flash decay
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleLight.intensity = 0;
        this.muzzleMesh.visible = false;
      }
    }

    // Recoil recovery
    this.recoilOffset = THREE.MathUtils.lerp(this.recoilOffset, 0, Math.min(1, dt * 14));
    this.recoilRot = THREE.MathUtils.lerp(this.recoilRot, 0, Math.min(1, dt * 14));

    // Walk bobbing
    if (isGrounded && moveSpeed > 0.5) {
      this.bobTimer += dt * (moveSpeed > 9 ? 13 : 9);
    } else {
      this.bobTimer = THREE.MathUtils.lerp(this.bobTimer, 0, Math.min(1, dt * 5));
    }
    const bobScale = this.isAds ? 0.0025 : 0.011;
    const bobX = Math.cos(this.bobTimer) * bobScale * Math.min(1, moveSpeed / 6);
    const bobY = Math.abs(Math.sin(this.bobTimer)) * bobScale * Math.min(1, moveSpeed / 6);

    // Hide 3D model when looking through sniper scope
    this.holder.visible = !(this.isAds && this.current.isScope);

    // Smooth ADS & Hip positioning
    const targetPos = this.isAds ? this.current.adsPos : this.current.hipPos;
    this.holder.position.x = THREE.MathUtils.lerp(this.holder.position.x, targetPos.x + bobX, Math.min(1, dt * 16));
    this.holder.position.y = THREE.MathUtils.lerp(
      this.holder.position.y,
      targetPos.y - bobY - (this.reloading ? 0.14 : 0),
      Math.min(1, dt * 14)
    );
    this.holder.position.z = THREE.MathUtils.lerp(
      this.holder.position.z,
      targetPos.z + this.recoilOffset,
      Math.min(1, dt * 20)
    );

    const targetRotX = this.recoilRot + (this.reloading ? -0.55 : 0);
    const targetRotZ = this.reloading ? 0.35 : 0;
    this.holder.rotation.x = THREE.MathUtils.lerp(this.holder.rotation.x, targetRotX, Math.min(1, dt * 14));
    this.holder.rotation.z = THREE.MathUtils.lerp(this.holder.rotation.z, targetRotZ, Math.min(1, dt * 14));

    // Update tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        t.mesh.geometry.dispose();
        t.mesh.material.dispose();
        this.tracers.splice(i, 1);
      } else {
        t.mesh.material.opacity = (t.life / t.maxLife) * 0.9;
      }
    }

    // Update impact sparks
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
        this.sparks.splice(i, 1);
      } else {
        s.vel.y -= 16 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.material.opacity = s.life / s.maxLife;
      }
    }
  }
}
