import * as THREE from 'three';

function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createFloorTexture() {
  return makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#0d1424';
      ctx.fillRect(0, 0, s, s);

      // Subtle inner tile shading
      ctx.fillStyle = '#121c30';
      ctx.fillRect(6, 6, s - 12, s - 12);

      // Inner sub-grid
      ctx.strokeStyle = 'rgba(0, 210, 255, 0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s / 2, 0);
      ctx.lineTo(s / 2, s);
      ctx.moveTo(0, s / 2);
      ctx.lineTo(s, s / 2);
      ctx.stroke();

      // Outer neon grid border
      ctx.strokeStyle = 'rgba(0, 238, 255, 0.38)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, s - 4, s - 4);

      // Corner bolts
      ctx.fillStyle = 'rgba(0, 238, 255, 0.5)';
      const r = 4;
      [14, s - 14].forEach((x) => {
        [14, s - 14].forEach((y) => {
          ctx.fillRect(x - r / 2, y - r / 2, r, r);
        });
      });
    },
    20,
    20
  );
}

export function createWallTexture() {
  return makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#162033';
      ctx.fillRect(0, 0, s, s);

      // Horizontal armor panels
      ctx.fillStyle = '#1b2840';
      ctx.fillRect(8, 12, s - 16, s * 0.4);
      ctx.fillRect(8, s * 0.56, s - 16, s * 0.36);

      // Panel borders
      ctx.strokeStyle = '#0b111d';
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 12, s - 16, s * 0.4);
      ctx.strokeRect(8, s * 0.56, s - 16, s * 0.36);

      // Glowing accent stripe
      ctx.fillStyle = '#00d8ff';
      ctx.fillRect(0, s * 0.52, s, 6);
    },
    10,
    2
  );
}

export function createCrateTexture() {
  return makeCanvasTexture(
    256,
    (ctx, s) => {
      ctx.fillStyle = '#1f2b42';
      ctx.fillRect(0, 0, s, s);

      // Frame
      ctx.strokeStyle = '#33486b';
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, s - 14, s - 14);

      // Diagonal tech brace
      ctx.strokeStyle = '#273857';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(20, 20);
      ctx.lineTo(s - 20, s - 20);
      ctx.moveTo(s - 20, 20);
      ctx.lineTo(20, s - 20);
      ctx.stroke();

      // Glowing center core strip
      ctx.fillStyle = '#ff2a85';
      ctx.fillRect(s * 0.25, s * 0.46, s * 0.5, 16);
      ctx.fillStyle = '#ff92c2';
      ctx.fillRect(s * 0.3, s * 0.48, s * 0.4, 6);
    },
    1,
    1
  );
}
