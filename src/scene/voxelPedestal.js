import * as THREE from 'three';
import { VoxelGrid } from './voxelEngine.js';

export const VOXEL_SIZE = 0.05;

// Crisp 3x5 pixel bitmap glyphs for "2026" inlaid into the wooden pedestal front
const DIGITS_3X5 = {
  '2': [
    '111',
    '001',
    '111',
    '100',
    '111'
  ],
  '0': [
    '111',
    '101',
    '101',
    '101',
    '111'
  ],
  '6': [
    '111',
    '100',
    '111',
    '101',
    '111'
  ]
};

function createCoasterTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Subtle retro dark slate-wood pixel desk mat fading radially into the midnight backdrop
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, size);

  const cell = 16;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const checker = ((x / cell) + (y / cell)) % 2 === 0;
      const woodBand = (Math.floor(y / cell) % 4 === 0) ? 4 : 0;
      ctx.fillStyle = checker
        ? `rgb(${24 + woodBand}, ${32 + woodBand}, ${54 + woodBand})`
        : `rgb(${20 + woodBand}, ${27 + woodBand}, ${46 + woodBand})`;
      ctx.fillRect(x, y, cell, cell);
    }
  }

  const alphaCanvas = document.createElement('canvas');
  alphaCanvas.width = size;
  alphaCanvas.height = size;
  const actx = alphaCanvas.getContext('2d');
  const rGrad = actx.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.49);
  rGrad.addColorStop(0, '#ffffff');
  rGrad.addColorStop(0.55, '#c0c0c0');
  rGrad.addColorStop(0.85, '#2b2b2b');
  rGrad.addColorStop(1, '#000000');
  actx.fillStyle = rGrad;
  actx.fillRect(0, 0, size, size);

  const map = new THREE.CanvasTexture(canvas);
  map.magFilter = THREE.NearestFilter;
  map.colorSpace = THREE.SRGBColorSpace;
  const alphaMap = new THREE.CanvasTexture(alphaCanvas);

  return { map, alphaMap };
}

function createShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.16, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0, 'rgba(2, 6, 18, 0.9)');
  grad.addColorStop(0.6, 'rgba(4, 9, 24, 0.52)');
  grad.addColorStop(1, 'rgba(4, 9, 24, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Builds the iconic 2025 Pixel Xmas 3-tiered pedestal (dark walnut brown, deep crimson red,
 * golden amber) remastered as a detailed AO-baked voxel music-box pedestal with an inlaid
 * pixel "2026" golden nameplate and an animated voxel brass wind-up key!
 */
export function createVoxelPedestal() {
  const tableRoot = new THREE.Group();
  const pedestalGroup = new THREE.Group();

  // Subtle grounded midnight-slate pixel tabletop + contact shadow
  const coasterTex = createCoasterTexture();
  const tableMat = new THREE.MeshStandardMaterial({
    map: coasterTex.map,
    alphaMap: coasterTex.alphaMap,
    transparent: true,
    roughness: 0.85,
    metalness: 0.08
  });
  const tableMesh = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), tableMat);
  tableMesh.rotation.x = -Math.PI / 2;
  tableMesh.position.y = 0;
  tableMesh.receiveShadow = true;
  tableRoot.add(tableMesh);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: createShadowTexture(),
    transparent: true,
    opacity: 0.84,
    depthWrite: false
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 4.7), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.004;
  tableRoot.add(contactShadow);

  // Build stepped voxel pedestal faithfully honoring 2025's 3-tier color heritage
  const grid = new VoxelGrid();

  // Tier 1 (bottom): Golden Amber stepped base (y = 0..2)
  grid.cylinder(0, 0, 0, 0, 35.4, (x, y, z) => (((x + z) & 3) === 0 ? '#d97706' : '#f59e0b'), 'metal');
  grid.cylinder(0, 1, 2, 0, 34.2, (x, y, z) => (y === 2 ? '#fbbf24' : '#e59209'), 'metal');

  // Tier 2 (middle): Deep Festive Crimson layer (y = 3..6)
  grid.cylinder(0, 3, 6, 0, 32.8, (x, y, z) => {
    if (y === 6) return '#b91c1c';
    return ((x * 3 + z * 5) & 7) === 0 ? '#7f1d1d' : '#991b1b';
  }, 'matte');

  // Subtle gold trim bead separating crimson & walnut tiers (y = 7)
  grid.cylinder(0, 7, 7, 0, 32.0, '#eab308', 'metal', 30.6);

  // Tier 3 (upper): Rich Dark Mahogany Walnut wood cylinder (y = 7..13)
  grid.cylinder(0, 7, 13, 0, 31.2, (x, y, z) => {
    const grain = Math.sin(x * 0.4 + z * 0.35 + y * 0.9);
    if (grain > 0.55) return '#59270c';
    if (grain < -0.55) return '#3b1706';
    return '#4a1f09';
  }, 'matte');

  // Upper Brushed Gold Glass-Seating Bezel Ring (y = 14..15)
  grid.cylinder(0, 14, 14, 0, 31.6, '#d97706', 'metal', 28.0);
  grid.cylinder(0, 15, 15, 0, 30.8, '#facc15', 'metal', 28.5);

  // Recessed interior wood floor inside pedestal top
  grid.cylinder(0, 14, 14, 0, 28.5, '#3b1706', 'matte');

  // Front Inlaid Golden Pixel Nameplate reading "2026" on the dark walnut tier (+Z face)
  // High-contrast champagne-gold plate + crisp deep-espresso "2026" pixel relief
  for (let px = -9; px <= 9; px++) {
    for (let py = 7; py <= 13; py++) {
      const curveZ = Math.round(Math.sqrt(Math.max(0, 31.6 * 31.6 - px * px)));
      const isBorder = px === -9 || px === 9 || py === 7 || py === 13;
      grid.set(px, py, curveZ, isBorder ? '#f59e0b' : '#fef08a', 'metal');
      grid.set(px, py, curveZ - 1, '#b45309', 'metal');
    }
  }

  // Stamp crisp pixel-art "2026" in deep dark espresso onto the bright golden plaque
  const text = '2026';
  const startX = -7; // 4 digits * 3 wide + 3 gaps * 1 = 15 cols -> [-7..7]
  const startY = 12; // top row of 5-tall digits (12 down to 8)
  for (let di = 0; di < text.length; di++) {
    const glyph = DIGITS_3X5[text[di]];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 3; c++) {
        if (glyph[r][c] === '1') {
          const vx = startX + di * 4 + c;
          const vy = startY - r;
          const vz = Math.round(Math.sqrt(Math.max(0, 31.6 * 31.6 - vx * vx)));
          grid.set(vx, vy, vz, '#291002', 'matte');
        }
      }
    }
  }

  const pedestalBuilt = grid.buildGroup(VOXEL_SIZE);
  // Pedestal rests on its contact shadow plane; disabling self shadow-casting halves shadow pass load
  if (pedestalBuilt.matteMesh) pedestalBuilt.matteMesh.castShadow = false;
  if (pedestalBuilt.metalMesh) pedestalBuilt.metalMesh.castShadow = false;
  pedestalGroup.add(pedestalBuilt.group);

  // Turning Voxel Golden Wind-Up Key mounted on the right flank (+X)
  const keyMount = new THREE.Group();
  keyMount.position.set(31.2 * VOXEL_SIZE, 10.5 * VOXEL_SIZE, 0);
  pedestalGroup.add(keyMount);

  const keyGrid = new VoxelGrid();
  // Shaft along +X
  keyGrid.box(0, 0, 0, 4, 0, 0, '#eab308', 'metal');
  keyGrid.box(0, -1, -1, 0, 1, 1, '#b45309', 'metal');
  // Butterfly key upper & lower pixel loops
  keyGrid.box(5, -3, 0, 8, 3, 0, '#facc15', 'metal');
  keyGrid.clear(6, 2, 0);
  keyGrid.clear(7, 2, 0);
  keyGrid.clear(6, 1, 0);
  keyGrid.clear(7, 1, 0);
  keyGrid.clear(6, -1, 0);
  keyGrid.clear(7, -1, 0);
  keyGrid.clear(6, -2, 0);
  keyGrid.clear(7, -2, 0);
  // Crisp loop outline pixels
  keyGrid.box(5, 3, 0, 8, 3, 0, '#fde047', 'metal');
  keyGrid.box(5, -3, 0, 8, -3, 0, '#fde047', 'metal');
  keyGrid.box(8, -3, 0, 8, 3, 0, '#f59e0b', 'metal');
  keyGrid.box(5, 0, 0, 8, 0, 0, '#f59e0b', 'metal');

  const keyBuilt = keyGrid.buildGroup(VOXEL_SIZE);
  const windUpKey = new THREE.Group();
  windUpKey.add(keyBuilt.group);
  keyMount.add(windUpKey);

  return {
    tableRoot,
    pedestalGroup,
    windUpKey,
    update(dt, isPlaying) {
      if (isPlaying) {
        windUpKey.rotation.x += dt * 1.25;
      }
    }
  };
}
