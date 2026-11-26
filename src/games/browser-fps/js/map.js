import * as THREE from 'three';
import { createFloorTexture, createWallTexture, createCrateTexture } from './textures.js';

export const ARENA_HALF = 40;

export class ArenaMap {
  constructor(scene) {
    this.scene = scene;
    this.colliders = []; // { minX, maxX, minY, maxY, minZ, maxZ }
    this.wallMeshes = [];
    this.minimapBlocks = []; // { x, z, w, d }
    this.spawnPoints = [];

    this._buildEnvironment();
    this._buildLayout();
  }

  _buildEnvironment() {
    // Sky fog & ambient lighting
    this.scene.background = new THREE.Color(0x060b16);
    this.scene.fog = new THREE.FogExp2(0x060b16, 0.015);

    const hemi = new THREE.HemisphereLight(0x88ccff, 0x162038, 0.9);
    this.scene.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xdff4ff, 1.15);
    dirLight.position.set(22, 42, 18);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 120;
    const d = 46;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    this.scene.add(dirLight);

    // Accent neon point lights
    const neonColors = [
      { pos: [0, 8, 0], color: 0x00eeff, intensity: 40 },
      { pos: [-24, 6, -24], color: 0xff2a85, intensity: 35 },
      { pos: [24, 6, 24], color: 0xff2a85, intensity: 35 },
      { pos: [-24, 6, 24], color: 0x00ffaa, intensity: 30 },
      { pos: [24, 6, -24], color: 0x00ffaa, intensity: 30 },
    ];
    for (const n of neonColors) {
      const pl = new THREE.PointLight(n.color, n.intensity, 42, 1.4);
      pl.position.set(...n.pos);
      this.scene.add(pl);
    }

    // Floor
    const floorTex = createFloorTexture();
    const floorGeo = new THREE.PlaneGeometry(ARENA_HALF * 2, ARENA_HALF * 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.45,
      metalness: 0.35,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.wallMeshes.push(floor);

    // Overhead cyber sky ring decorations
    const ringGeo = new THREE.RingGeometry(24, 24.7, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00eeff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35,
    });
    const skyRing = new THREE.Mesh(ringGeo, ringMat);
    skyRing.rotation.x = Math.PI / 2;
    skyRing.position.y = 22;
    this.scene.add(skyRing);
  }

  _addBox(x, y, z, w, h, d, material, addToMinimap = true) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.wallMeshes.push(mesh);

    this.colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: y - h / 2,
      maxY: y + h / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
    });

    if (addToMinimap) {
      this.minimapBlocks.push({ x, z, w, d });
    }
    return mesh;
  }

  _buildLayout() {
    const wallTex = createWallTexture();
    const crateTex = createCrateTexture();

    const wallMat = new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.5,
      metalness: 0.4,
    });
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x1a263d,
      roughness: 0.35,
      metalness: 0.55,
    });
    const crateMat = new THREE.MeshStandardMaterial({
      map: crateTex,
      roughness: 0.45,
      metalness: 0.3,
    });
    const neonTrimMat = new THREE.MeshBasicMaterial({ color: 0x00eeff });

    const H = 10;
    const T = 2;
    const S = ARENA_HALF * 2;

    // Outer perimeter walls
    this._addBox(0, H / 2, -ARENA_HALF - T / 2, S + T * 2, H, T, wallMat, false);
    this._addBox(0, H / 2, ARENA_HALF + T / 2, S + T * 2, H, T, wallMat, false);
    this._addBox(-ARENA_HALF - T / 2, H / 2, 0, T, H, S, wallMat, false);
    this._addBox(ARENA_HALF + T / 2, H / 2, 0, T, H, S, wallMat, false);

    // Central tactical fortress (4 corner pillars around center)
    const centerPillars = [
      [-8, -8],
      [8, -8],
      [-8, 8],
      [8, 8],
    ];
    for (const [px, pz] of centerPillars) {
      this._addBox(px, 3.5, pz, 2.6, 7, 2.6, pillarMat);
      // Glowing cap
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 2.8), neonTrimMat);
      cap.position.set(px, 7.1, pz);
      this.scene.add(cap);
    }

    // Low tactical covers near center
    this._addBox(0, 1.1, -11, 7, 2.2, 1.6, crateMat);
    this._addBox(0, 1.1, 11, 7, 2.2, 1.6, crateMat);
    this._addBox(-11, 1.1, 0, 1.6, 2.2, 7, crateMat);
    this._addBox(11, 1.1, 0, 1.6, 2.2, 7, crateMat);

    // Mid-ring bunker walls & cover crates
    const midWalls = [
      [-22, 2.2, -16, 8, 4.4, 2],
      [22, 2.2, 16, 8, 4.4, 2],
      [-22, 2.2, 16, 2, 4.4, 8],
      [22, 2.2, -16, 2, 4.4, 8],
      [0, 2.4, -26, 12, 4.8, 2.2],
      [0, 2.4, 26, 12, 4.8, 2.2],
      [-26, 2.4, 0, 2.2, 4.8, 12],
      [26, 2.4, 0, 2.2, 4.8, 12],
    ];
    for (const [x, y, z, w, h, d] of midWalls) {
      this._addBox(x, y, z, w, h, d, pillarMat);
    }

    // Scattered tactical crates
    const crates = [
      [-16, 1.2, -24, 2.4, 2.4, 2.4],
      [16, 1.2, 24, 2.4, 2.4, 2.4],
      [-24, 1.2, 26, 2.8, 2.4, 2.8],
      [24, 1.2, -26, 2.8, 2.4, 2.8],
      [-15, 0.9, 15, 2.2, 1.8, 2.2],
      [15, 0.9, -15, 2.2, 1.8, 2.2],
    ];
    for (const [x, y, z, w, h, d] of crates) {
      this._addBox(x, y, z, w, h, d, crateMat);
    }

    // Enemy spawn points around outer ring
    this.spawnPoints = [
      new THREE.Vector3(-33, 0, -33),
      new THREE.Vector3(33, 0, -33),
      new THREE.Vector3(-33, 0, 33),
      new THREE.Vector3(33, 0, 33),
      new THREE.Vector3(0, 0, -34),
      new THREE.Vector3(0, 0, 34),
      new THREE.Vector3(-34, 0, 0),
      new THREE.Vector3(34, 0, 0),
      new THREE.Vector3(-20, 0, -32),
      new THREE.Vector3(20, 0, 32),
    ];
  }

  /**
   * Resolves horizontal & vertical AABB collisions for a cylinder-like entity
   * pos represents the entity's feet position (y = ground level).
   */
  resolveCollision(pos, radius, height, velocityY = 0) {
    let grounded = false;

    if (pos.y <= 0) {
      pos.y = 0;
      grounded = true;
    }

    for (const c of this.colliders) {
      const entityBottom = pos.y;
      const entityTop = pos.y + height;

      // Vertical overlap check
      if (entityTop <= c.minY || entityBottom >= c.maxY) continue;

      // Closest point on AABB in XZ
      const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        // Check if landing on top of box
        if (velocityY <= 0 && entityBottom >= c.maxY - 0.55) {
          pos.y = c.maxY;
          grounded = true;
          continue;
        }

        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          // Center inside box: push out along smallest overlap axis
          const penLeft = Math.abs(pos.x - c.minX);
          const penRight = Math.abs(c.maxX - pos.x);
          const penFront = Math.abs(pos.z - c.minZ);
          const penBack = Math.abs(c.maxZ - pos.z);
          const minPen = Math.min(penLeft, penRight, penFront, penBack);
          if (minPen === penLeft) pos.x = c.minX - radius;
          else if (minPen === penRight) pos.x = c.maxX + radius;
          else if (minPen === penFront) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }

    // Clamp inside arena safety bounds
    const limit = ARENA_HALF - radius;
    pos.x = Math.max(-limit, Math.min(limit, pos.x));
    pos.z = Math.max(-limit, Math.min(limit, pos.z));

    return grounded;
  }

  /**
   * Simple point collision check for enemy projectiles
   */
  isPointInsideWall(p) {
    if (p.y <= 0 || Math.abs(p.x) >= ARENA_HALF || Math.abs(p.z) >= ARENA_HALF) {
      return true;
    }
    for (const c of this.colliders) {
      if (
        p.x >= c.minX && p.x <= c.maxX &&
        p.y >= c.minY && p.y <= c.maxY &&
        p.z >= c.minZ && p.z <= c.maxZ
      ) {
        return true;
      }
    }
    return false;
  }
}
