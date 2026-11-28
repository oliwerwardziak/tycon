import * as THREE from 'three';

export interface MaterialLibrary {
  factoryFloorTex: THREE.CanvasTexture;
  beltTex: THREE.CanvasTexture;
  hazardTex: THREE.CanvasTexture;
  woodFloorTex: THREE.CanvasTexture;
  brickWallTex: THREE.CanvasTexture;
  giftWrapTex: THREE.CanvasTexture;
  pcbTex: THREE.CanvasTexture;

  darkSteel: THREE.MeshStandardMaterial;
  brushedMetal: THREE.MeshStandardMaterial;
  chromeTrim: THREE.MeshStandardMaterial;
  hazardMat: THREE.MeshStandardMaterial;
  beltSurfaceMat: THREE.MeshStandardMaterial;
  spawnerBlue: THREE.MeshStandardMaterial;
  assemblerAmber: THREE.MeshStandardMaterial;
  packerEmerald: THREE.MeshStandardMaterial;
  warehouseIndigo: THREE.MeshStandardMaterial;
  rubberBlack: THREE.MeshStandardMaterial;
  giftBoxMat: THREE.MeshStandardMaterial;
  ribbonRed: THREE.MeshStandardMaterial;
  glassPanel: THREE.MeshPhysicalMaterial;
  brokenOverlay: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createMaterialLibrary(maxAnisotropy: number, isSoftwareGl: boolean): MaterialLibrary {
  const factoryFloorTex = makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#2c3340';
      ctx.fillRect(0, 0, w, h);
      // Checker subtle industrial concrete tiles
      ctx.fillStyle = '#333b4a';
      ctx.fillRect(0, 0, w / 2, h / 2);
      ctx.fillRect(w / 2, h / 2, w / 2, h / 2);
      // Tile seams
      ctx.strokeStyle = '#1e2430';
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, w / 2, h / 2);
      ctx.strokeRect(w / 2, 0, w / 2, h / 2);
      ctx.strokeRect(0, h / 2, w / 2, h / 2);
      ctx.strokeRect(w / 2, h / 2, w / 2, h / 2);
      // Micro-speckle concrete grain
      for (let i = 0; i < 400; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
    },
    maxAnisotropy
  );

  const beltTex = makeCanvasTex(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#1e242d';
      ctx.fillRect(0, 0, w, h);
      // Rubber slats
      ctx.fillStyle = '#2d3644';
      for (let x = 0; x < w; x += 32) {
        ctx.fillRect(x, 6, 8, h - 12);
      }
      // Yellow chevron direction arrows pointing +X
      ctx.fillStyle = '#f59e0b';
      for (let x = 16; x < w; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x - 10, h * 0.28);
        ctx.lineTo(x + 6, h * 0.5);
        ctx.lineTo(x - 10, h * 0.72);
        ctx.lineTo(x - 2, h * 0.72);
        ctx.lineTo(x + 14, h * 0.5);
        ctx.lineTo(x - 2, h * 0.28);
        ctx.closePath();
        ctx.fill();
      }
    },
    maxAnisotropy
  );

  const hazardTex = makeCanvasTex(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#18181b';
      for (let i = -h; i < w + h; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 16, 0);
        ctx.lineTo(i + 16 - h, h);
        ctx.lineTo(i - h, h);
        ctx.closePath();
        ctx.fill();
      }
    },
    maxAnisotropy
  );

  const woodFloorTex = makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d4a373';
      ctx.fillRect(0, 0, w, h);
      const plankH = 32;
      for (let y = 0; y < h; y += plankH) {
        ctx.fillStyle = (y / plankH) % 2 === 0 ? '#ddb892' : '#cfa06e';
        ctx.fillRect(0, y, w, plankH - 2);
        ctx.fillStyle = '#9c6644';
        ctx.fillRect(0, y + plankH - 2, w, 2);
        const jointX = ((y * 3) % (w - 40)) + 20;
        ctx.fillRect(jointX, y, 2, plankH);
      }
    },
    maxAnisotropy,
    6,
    5
  );

  const brickWallTex = makeCanvasTex(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(0, 0, w, h);
      const bh = 32;
      const bw = 64;
      for (let r = 0; r < h / bh; r++) {
        const offset = (r % 2) * (bw / 2);
        for (let c = -1; c <= w / bw; c++) {
          ctx.fillStyle = (r + c) % 3 === 0 ? '#991b1b' : '#881337';
          ctx.fillRect(c * bw + offset + 3, r * bh + 3, bw - 6, bh - 6);
        }
      }
    },
    maxAnisotropy,
    5,
    2
  );

  const giftWrapTex = makeCanvasTex(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#fef3c7';
      for (let y = 16; y < h; y += 32) {
        for (let x = 16; x < w; x += 32) {
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    maxAnisotropy
  );

  const pcbTex = makeCanvasTex(
    128,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#065f46';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      for (let i = 16; i < w; i += 24) {
        ctx.beginPath();
        ctx.moveTo(12, i);
        ctx.lineTo(w - 12, i);
        ctx.stroke();
      }
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(36, 36, 56, 56);
      ctx.fillStyle = '#fbbf24';
      for (let i = 40; i < 88; i += 10) {
        ctx.fillRect(i, 28, 5, 8);
        ctx.fillRect(i, 92, 5, 8);
      }
    },
    maxAnisotropy
  );

  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.38,
  });

  const brushedMetal = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.24,
  });

  const chromeTrim = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.14,
  });

  const hazardMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.65,
    metalness: 0.15,
  });

  const beltSurfaceMat = new THREE.MeshStandardMaterial({
    map: beltTex,
    roughness: 0.85,
    metalness: 0.08,
  });

  const spawnerBlue = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.35,
    metalness: 0.45,
  });

  const assemblerAmber = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.32,
    metalness: 0.48,
  });

  const packerEmerald = new THREE.MeshStandardMaterial({
    color: 0x059669,
    roughness: 0.35,
    metalness: 0.4,
  });

  const warehouseIndigo = new THREE.MeshStandardMaterial({
    color: 0x4f46e5,
    roughness: 0.38,
    metalness: 0.42,
  });

  const rubberBlack = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.9,
    metalness: 0.05,
  });

  const giftBoxMat = new THREE.MeshStandardMaterial({
    map: giftWrapTex,
    roughness: 0.55,
    metalness: 0.05,
  });

  const ribbonRed = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.3,
    metalness: 0.1,
  });

  const glassPanel = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.82,
    transparent: true,
    opacity: isSoftwareGl ? 0.38 : 1.0,
    ior: 1.5,
    thickness: 0.25,
    depthWrite: false,
  });

  const brokenOverlay = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.8,
    roughness: 0.4,
    metalness: 0.2,
  });

  const allTex = [
    factoryFloorTex,
    beltTex,
    hazardTex,
    woodFloorTex,
    brickWallTex,
    giftWrapTex,
    pcbTex,
  ];
  const allMat = [
    darkSteel,
    brushedMetal,
    chromeTrim,
    hazardMat,
    beltSurfaceMat,
    spawnerBlue,
    assemblerAmber,
    packerEmerald,
    warehouseIndigo,
    rubberBlack,
    giftBoxMat,
    ribbonRed,
    glassPanel,
    brokenOverlay,
  ];

  return {
    factoryFloorTex,
    beltTex,
    hazardTex,
    woodFloorTex,
    brickWallTex,
    giftWrapTex,
    pcbTex,
    darkSteel,
    brushedMetal,
    chromeTrim,
    hazardMat,
    beltSurfaceMat,
    spawnerBlue,
    assemblerAmber,
    packerEmerald,
    warehouseIndigo,
    rubberBlack,
    giftBoxMat,
    ribbonRed,
    glassPanel,
    brokenOverlay,
    dispose: () => {
      allTex.forEach((t) => t.dispose());
      allMat.forEach((m) => m.dispose());
    },
  };
}
