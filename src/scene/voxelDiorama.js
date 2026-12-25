import * as THREE from 'three';
import { VoxelGrid } from './voxelEngine.js';
import { VOXEL_SIZE } from './voxelPedestal.js';

const TRACK_VOX_R = 23.8;
const TRACK_WORLD_R = TRACK_VOX_R * VOXEL_SIZE;
const SNOW_TOP_Y = 16;

function createGlowSpriteTex(core = 'rgba(255,248,218,1)', mid = 'rgba(255,204,96,0.45)') {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, core);
  g.addColorStop(0.28, mid);
  g.addColorStop(0.68, 'rgba(255,180,72,0.1)');
  g.addColorStop(1, 'rgba(255,180,72,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Helper to build a crisp AO-baked voxel gift box with crossed ribbon and 3D voxel bow.
 */
function placeVoxelGift(grid, cx, baseY, cz, w, h, d, colorFn, ribbonColor, bowColor = ribbonColor) {
  const x0 = Math.round(cx - Math.floor(w / 2));
  const x1 = x0 + w - 1;
  const z0 = Math.round(cz - Math.floor(d / 2));
  const z1 = z0 + d - 1;
  const y0 = baseY;
  const y1 = baseY + h - 1;
  const midX = Math.round((x0 + x1) / 2);
  const midZ = Math.round((z0 + z1) / 2);

  for (let x = x0; x <= x1; x++) {
    for (let y = y0; y <= y1; y++) {
      for (let z = z0; z <= z1; z++) {
        const isRib = x === midX || z === midZ;
        const c = isRib ? ribbonColor : typeof colorFn === 'function' ? colorFn(x, y, z) : colorFn;
        grid.set(x, y, z, c, 'matte');
      }
    }
  }

  // Sculpted 3D voxel bow loops on top
  const topY = y1 + 1;
  grid.set(midX, topY, midZ, bowColor, 'matte');
  grid.set(midX - 1, topY, midZ, bowColor, 'matte');
  grid.set(midX + 1, topY, midZ, bowColor, 'matte');
  grid.set(midX - 1, topY + 1, midZ, bowColor, 'matte');
  grid.set(midX + 1, topY + 1, midZ, bowColor, 'matte');
  grid.set(midX, topY, midZ - 1, bowColor, 'matte');
  grid.set(midX, topY, midZ + 1, bowColor, 'matte');
}

/**
 * Helper to build a tiny snow-dusted voxel pine sapling.
 */
function placeMiniVoxelPine(grid, cx, baseY, cz, height = 9) {
  grid.set(cx, baseY, cz, '#5c3317', 'matte');
  grid.set(cx, baseY + 1, cz, '#5c3317', 'matte');
  for (let dy = 0; dy < height; dy++) {
    const t = dy / height;
    const r = Math.max(0, Math.round((1 - t) * 3.2));
    const y = baseY + 2 + dy;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.abs(dx) + Math.abs(dz) <= r + 1 && dx * dx + dz * dz <= r * r + 0.5) {
          const isEdgeTop = dy % 2 === 1 && Math.abs(dx) + Math.abs(dz) >= r && r >= 1;
          grid.set(cx + dx, y, cz + dz, isEdgeTop ? '#f8fafc' : (dy % 2 === 0 ? '#15803d' : '#166534'), 'matte');
        }
      }
    }
  }
  grid.set(cx, baseY + 2 + height, cz, '#f8fafc', 'matte');
}

/**
 * Builds the entire HD-2D Voxel Winter Diorama:
 * - Faithfully remasters EVERY iconic 2025 Pixel Xmas prop (voxel tree, spiraling red garland,
 *   multicolor pixel lights, golden star, red checkered gift, green/blue/yellow gifts,
 *   striped candy cane, purple swirl lollipop, orange & purple wrapped candies)
 * - Elevates to 2026 HD-2D perfection with baked per-voxel AO + cozy glowing voxel cabin
 *   with animated voxel chimney smoke + voxel Victorian streetlamp + cute voxel snowman +
 *   animated miniature voxel holiday train on circular golden rails!
 */
export function createVoxelDiorama() {
  const root = new THREE.Group();
  const grid = new VoxelGrid();
  const rand = createSeededRandom(202688);
  const glowTex = createGlowSpriteTex();

  // 1. Crisp circular snow floor with gentle stepped drifts (track corridor r=21..26.5 flat at y=16!)
  grid.cylinder(0, 15, SNOW_TOP_Y, 0, 29.2, (x, y, z) => {
    if (y === 15) return '#cbd5e1';
    const shimmer = ((x * 7 + z * 13) & 15) === 0;
    return shimmer ? '#ffffff' : '#f1f5f9';
  }, 'matte');

  // Soft 1-voxel snow mound under the Christmas tree (r <= 9) and cozy outer rim snowbanks (r >= 27)
  grid.cylinder(0, SNOW_TOP_Y + 1, SNOW_TOP_Y + 1, 0, 7.5, '#f8fafc', 'matte');
  for (let x = -29; x <= 29; x++) {
    for (let z = -29; z <= 29; z++) {
      const r = Math.hypot(x, z);
      if (r >= 27.1 && r <= 28.9 && Math.sin(x * 0.32 + z * 0.25) > 0.25) {
        grid.set(x, SNOW_TOP_Y + 1, z, '#f8fafc', 'matte');
      }
    }
  }

  // 2. Hero Voxel Christmas Tree (centered, y = 17..58, honoring 2025 silhouette + lush HD-2D depth)
  // Chunky wooden trunk
  grid.cylinder(0, SNOW_TOP_Y + 1, SNOW_TOP_Y + 7, 0, 2.2, (x, y, z) => ((x + y + z) & 1 ? '#5c3317' : '#4a2610'), 'matte');

  const pineGreens = ['#14532d', '#166534', '#15803d', '#16a34a', '#22c55e'];
  const lightPalette = [
    { hex: '#fde047', glow: '#fde047' }, // warm gold
    { hex: '#fb7185', glow: '#ff6b8b' }, // bright festive red-rose
    { hex: '#38bdf8', glow: '#60d5ff' }, // crisp ice cyan (iconic 2025 pixel light!)
    { hex: '#f472b6', glow: '#f9a8d4' }, // joyful pink
    { hex: '#fef9c3', glow: '#fff4ba' }  // warm ivory bulb
  ];

  const fairyPos = [];
  const fairyColors = [];
  const fairyPhases = [];
  const fairySpeeds = [];
  const tmpCol = new THREE.Color();
  const treeStartY = SNOW_TOP_Y + 5; // 21
  const treeHeight = 35; // reaches y = 55

  for (let dy = 0; dy < treeHeight; dy++) {
    const t = dy / (treeHeight - 1);
    const y = treeStartY + dy;

    // Tiered scalloped pine silhouette (distinct cozy pine bough steps every ~4 voxels!)
    const tierPhase = (dy % 4) / 4;
    const tierSwell = (1 - tierPhase) * 1.45 * (1 - t * 0.65);
    const baseR = THREE.MathUtils.lerp(11.6, 0.9, Math.pow(t, 0.92)) + tierSwell;

    const rCeil = Math.ceil(baseR + 1);
    for (let dx = -rCeil; dx <= rCeil; dx++) {
      for (let dz = -rCeil; dz <= rCeil; dz++) {
        const dist = Math.hypot(dx, dz);
        const angle = Math.atan2(dz, dx);
        // Organic 7-frond scalloped bough ridges
        const frond = 0.87 + 0.16 * Math.cos(angle * 7 + Math.floor(dy / 4) * 1.15);
        const maxR = baseR * frond;

        if (dist <= maxR) {
          const isOuter = dist > maxR - 1.35;
          // Spiraling red ribbon garland (4.2 turns, unmistakable 2025 Pixel Xmas signature!)
          const spiralPhase = (((angle / (Math.PI * 2) + 1) + t * 4.2) % 1 + 1) % 1;
          const isGarland = isOuter && dy > 1 && dy < treeHeight - 3 && spiralPhase < 0.13;

          if (isGarland) {
            grid.set(dx, y, dz, ((dx + dy) & 1) ? '#dc2626' : '#ef4444', 'matte');
          } else {
            // Subtle snow frosting resting on the outer top rim of tiered branches
            const isSnowTip =
              isOuter &&
              tierPhase >= 0.72 &&
              dy > 2 &&
              dy < treeHeight - 2 &&
              ((Math.abs(dx * 7 + dz * 11 + dy * 5) % 5) < 2);

            if (isSnowTip) {
              grid.set(dx, y, dz, '#f8fafc', 'matte');
            } else {
              const shadeIdx = Math.min(
                pineGreens.length - 1,
                Math.floor((dist / Math.max(1, maxR)) * 3 + (dy % 2))
              );
              grid.set(dx, y, dz, pineGreens[shadeIdx], 'matte');
            }
          }
        }
      }
    }

    // Place multicolored twinkling emissive pixel ornaments & record GPU halo point attributes (1 draw call total!)
    if (dy >= 2 && dy <= treeHeight - 4 && dy % 2 === 0) {
      const bulbsThisRow = Math.max(2, Math.round(THREE.MathUtils.lerp(6, 2, t)));
      for (let b = 0; b < bulbsThisRow; b++) {
        const ba = (b / bulbsThisRow) * Math.PI * 2 + dy * 0.73;
        const br = baseR * (0.88 + 0.12 * Math.cos(ba * 7 + Math.floor(dy / 4) * 1.15));
        const bx = Math.round(Math.cos(ba) * br);
        const bz = Math.round(Math.sin(ba) * br);
        const pal = lightPalette[(dy * 3 + b) % lightPalette.length];

        grid.set(bx, y, bz, pal.hex, 'emissive');

        fairyPos.push(bx * VOXEL_SIZE, (y + 0.5) * VOXEL_SIZE, bz * VOXEL_SIZE);
        tmpCol.set(pal.glow);
        fairyColors.push(tmpCol.r, tmpCol.g, tmpCol.b);
        fairyPhases.push(rand() * Math.PI * 2);
        fairySpeeds.push(1.5 + rand() * 1.8);
      }
    }
  }

  // Batched GPU Fairy Light Halo Points (1 draw call instead of ~80 individual Sprites!)
  const fairyGeo = new THREE.BufferGeometry();
  fairyGeo.setAttribute('position', new THREE.Float32BufferAttribute(fairyPos, 3));
  fairyGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(fairyColors, 3));
  fairyGeo.setAttribute('aPhase', new THREE.Float32BufferAttribute(fairyPhases, 1));
  fairyGeo.setAttribute('aSpeed', new THREE.Float32BufferAttribute(fairySpeeds, 1));

  const fairyHaloMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMap: { value: glowTex },
      uTime: { value: 0 },
      uPulse: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) }
    },
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aPhase;
      attribute float aSpeed;
      uniform float uTime;
      uniform float uPulse;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float w = 0.65 + 0.35 * sin(uTime * aSpeed + aPhase);
        vColor = aColor;
        vAlpha = (0.34 + 0.42 * w) * (1.0 + uPulse * 0.25);
        float size = (0.125 + 0.06 * w) * (350.0 / max(-mvPos.z, 0.5)) * uPixelRatio;
        gl_PointSize = size;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec4 tex = texture2D(uMap, gl_PointCoord);
        if (tex.a < 0.02) discard;
        gl_FragColor = vec4(vColor * tex.rgb, tex.a * vAlpha);
      }
    `
  });
  const fairyHaloPoints = new THREE.Points(fairyGeo, fairyHaloMat);
  fairyHaloPoints.renderOrder = 14;
  root.add(fairyHaloPoints);

  // Sculpted 3D Golden Pixel Star Topper (y = 56..61)
  const starY = treeStartY + treeHeight; // 56
  grid.set(0, starY, 0, '#eab308', 'metal');
  // 3D 5-voxel cross star with bright glowing core
  const starPts = [
    [0, 1, 0], [0, 2, 0], [0, 3, 0], [0, 4, 0], [0, 5, 0],
    [-1, 3, 0], [-2, 3, 0], [1, 3, 0], [2, 3, 0],
    [0, 3, -1], [0, 3, 1],
    [-1, 2, 0], [1, 2, 0], [-1, 4, 0], [1, 4, 0],
    [-1, 1, 0], [1, 1, 0]
  ];
  for (const [sx, sy, sz] of starPts) {
    const isCore = Math.abs(sx) + Math.abs(sy - 3) + Math.abs(sz) <= 1;
    grid.set(sx, starY + sy, sz, isCore ? '#fef9c3' : '#facc15', 'emissive');
  }

  const starHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: '#fde047',
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const starHalo = new THREE.Sprite(starHaloMat);
  starHalo.position.set(0, (starY + 3) * VOXEL_SIZE, 0);
  starHalo.scale.setScalar(0.68);
  starHalo.renderOrder = 15;
  root.add(starHalo);

  // Real warm HD-2D PointLights from tree star & warm tree core
  const starLight = new THREE.PointLight('#fde047', 1.15, 2.8, 1.7);
  starLight.position.set(0, (starY + 3) * VOXEL_SIZE, 0);
  root.add(starLight);

  const treeWarmLight = new THREE.PointLight('#ffbd62', 1.35, 3.3, 1.65);
  treeWarmLight.position.set(0, 1.55, 0.2);
  root.add(treeWarmLight);

  // 3. ALL Iconic 2025 Pixel Xmas Gifts & Candies (Remastered with Baked Voxel AO!)
  const gBase = SNOW_TOP_Y + 1;

  // (a) Iconic Hero Red/Dark-Red Checkered Gift with Bright Green Ribbon & Bow (front center!)
  placeVoxelGift(
    grid, 1, gBase, 13, 5, 6, 5,
    (x, y, z) => (((x + y + z) & 1) === 0 ? '#dc2626' : '#7f1d1d'),
    '#22c55e', '#4ade80'
  );

  // (b) Yellow Gift with Red Ribbon & Bow (front-left)
  placeVoxelGift(grid, -12, gBase, 10, 4, 4, 4, '#facc15', '#ef4444');

  // (c) Blue Gift with Yellow Stripes & Bow (front-center-left)
  placeVoxelGift(
    grid, -4, gBase, 15, 4, 4, 4,
    (x, y, z) => (y % 2 === 0 ? '#2563eb' : '#1d4ed8'),
    '#fde047'
  );

  // (d) Forest Green Gift with Red Ribbon & Bow (front-right beside checkered gift)
  placeVoxelGift(grid, 7, gBase, 13, 5, 4, 4, '#15803d', '#ef4444');

  // (e) Red-and-White Striped Voxel Candy Cane (front-left between yellow & blue gifts)
  const caneX = -7;
  const caneZ = 13;
  for (let cy = 0; cy < 9; cy++) {
    grid.set(caneX, gBase + cy, caneZ, cy % 2 === 0 ? '#ffffff' : '#ef4444', 'matte');
  }
  grid.set(caneX, gBase + 9, caneZ, '#ef4444', 'matte');
  grid.set(caneX + 1, gBase + 10, caneZ, '#ffffff', 'matte');
  grid.set(caneX + 2, gBase + 10, caneZ, '#ef4444', 'matte');
  grid.set(caneX + 3, gBase + 9, caneZ, '#ffffff', 'matte');
  grid.set(caneX + 3, gBase + 8, caneZ, '#ef4444', 'matte');

  // (f) Purple-and-White Swirl Voxel Lollipop on a Yellow Stick (cleanly placed right-front beside snowman, leaving cabin door & window 100% open!)
  const lolX = 16;
  const lolZ = 8;
  for (let ly = 0; ly < 5; ly++) {
    grid.set(lolX, gBase + ly, lolZ, '#facc15', 'matte');
  }
  const lolPattern = [
    '01110',
    '12211',
    '12121',
    '11221',
    '01110'
  ];
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      const ch = lolPattern[r][c];
      if (ch !== '0') {
        grid.set(lolX + c - 2, gBase + 5 + (4 - r), lolZ, ch === '1' ? '#9333ea' : '#f8fafc', 'matte');
      }
    }
  }

  // (g) Orange & Purple Wrapped Voxel Candies (unobstructed foreground 2025 Easter eggs!)
  // Orange candy near yellow gift foreground
  grid.box(-10, gBase, 15, -8, gBase + 1, 16, '#f97316', 'matte');
  grid.set(-11, gBase, 15, '#fed7aa', 'matte');
  grid.set(-11, gBase + 1, 16, '#fed7aa', 'matte');
  grid.set(-7, gBase, 16, '#fed7aa', 'matte');
  grid.set(-7, gBase + 1, 15, '#fed7aa', 'matte');

  // Purple candy near green gift foreground
  grid.box(10, gBase, 15, 12, gBase + 1, 16, '#a855f7', 'matte');
  grid.set(9, gBase, 15, '#e9d5ff', 'matte');
  grid.set(9, gBase + 1, 16, '#e9d5ff', 'matte');
  grid.set(13, gBase, 16, '#e9d5ff', 'matte');
  grid.set(13, gBase + 1, 15, '#e9d5ff', 'matte');

  // 4. NEW 2026 HD-2D Voxel Cozy Timber Cabin (left flank, x = -16..-8, z = -8..0, max r = 17.9!)
  const cabX0 = -16;
  const cabX1 = -8;
  const cabZ0 = -8;
  const cabZ1 = 0;
  const cabY0 = gBase;

  // Stone foundation
  grid.box(cabX0, cabY0, cabZ0, cabX1, cabY0, cabZ1, (x, y, z) => ((x + z) & 1 ? '#64748b' : '#475569'), 'matte');

  // Timber corners, horizontal crossbeam & warm toasted alpine plaster walls (rich contrast for glowing amber windows!)
  for (let x = cabX0; x <= cabX1; x++) {
    for (let y = cabY0 + 1; y <= cabY0 + 6; y++) {
      for (let z = cabZ0; z <= cabZ1; z++) {
        const onBoundary = x === cabX0 || x === cabX1 || z === cabZ0 || z === cabZ1;
        if (!onBoundary) continue;
        const isCorner = (x === cabX0 || x === cabX1) && (z === cabZ0 || z === cabZ1);
        const isBeam = y === cabY0 + 6 || y === cabY0 + 1 || isCorner || (z === cabZ1 && x === cabX0 + 4);
        grid.set(x, y, z, isBeam ? '#542c15' : (((x + y) & 1) ? '#d6be96' : '#cbb186'), 'matte');
      }
    }
  }

  // Front oak door (+Z face) with miniature green wreath & red berry dot
  grid.box(cabX0 + 2, cabY0 + 1, cabZ1, cabX0 + 3, cabY0 + 4, cabZ1, '#6b3a1e', 'matte');
  grid.set(cabX0 + 2, cabY0 + 3, cabZ1 + 1, '#16a34a', 'matte');
  grid.set(cabX0 + 3, cabY0 + 3, cabZ1 + 1, '#dc2626', 'matte');

  // Warm Glowing Honey-Amber Voxel Windows with crisp dark timber sill/lintel
  grid.box(cabX0 + 5, cabY0 + 2, cabZ1, cabX0 + 7, cabY0 + 4, cabZ1, '#f59e0b', 'emissive');
  grid.set(cabX0 + 6, cabY0 + 3, cabZ1, '#fef08a', 'emissive'); // warm bright pane center
  grid.box(cabX0 + 5, cabY0 + 5, cabZ1, cabX0 + 7, cabY0 + 5, cabZ1, '#542c15', 'matte');
  grid.box(cabX0, cabY0 + 2, cabZ0 + 3, cabX0, cabY0 + 4, cabZ0 + 5, '#f59e0b', 'emissive');
  grid.set(cabX0, cabY0 + 3, cabZ0 + 4, '#fef08a', 'emissive');
  grid.box(cabX1, cabY0 + 2, cabZ0 + 3, cabX1, cabY0 + 4, cabZ0 + 5, '#f59e0b', 'emissive');

  // Stepped Pitched Gable Roof + Thick Crisp Snow Blanket
  const cabMidX = (cabX0 + cabX1) / 2; // -12
  for (let step = 0; step <= 5; step++) {
    const ry = cabY0 + 6 + step;
    const halfSpan = 5 - step;
    for (let z = cabZ0 - 1; z <= cabZ1 + 1; z++) {
      // Fill triangular gable wall under roof on front/back with warm alpine timber accent
      if (z === cabZ0 || z === cabZ1) {
        for (let gx = cabMidX - halfSpan + 1; gx <= cabMidX + halfSpan - 1; gx++) {
          if (gx >= cabX0 && gx <= cabX1) {
            const isTimberPost = gx === cabMidX && step < 2;
            grid.set(gx, ry, z, isTimberPost ? '#542c15' : '#cfb68d', 'matte');
          }
        }
      }
      // Roof timber shingles + white voxel snow resting directly on top
      grid.set(cabMidX - halfSpan, ry, z, '#7c2d12', 'matte');
      grid.set(cabMidX + halfSpan, ry, z, '#7c2d12', 'matte');
      grid.set(cabMidX - halfSpan, ry + 1, z, '#f8fafc', 'matte');
      grid.set(cabMidX + halfSpan, ry + 1, z, '#f8fafc', 'matte');
    }
  }
  // Tiny attic glowing window in front gable
  grid.set(cabMidX, cabY0 + 8, cabZ1, '#fef08a', 'emissive');
  // Snow ridge top
  for (let z = cabZ0 - 1; z <= cabZ1 + 1; z++) {
    grid.set(cabMidX, cabY0 + 12, z, '#ffffff', 'matte');
  }

  // Stone Chimney on left-back roof slope
  const chimX = cabMidX + 2;
  const chimZ = cabZ0 + 2;
  grid.box(chimX, cabY0 + 9, chimZ, chimX + 1, cabY0 + 13, chimZ + 1, (x, y, z) => ((x + y + z) & 1 ? '#64748b' : '#475569'), 'matte');
  grid.box(chimX, cabY0 + 14, chimZ, chimX + 1, cabY0 + 14, chimZ + 1, '#f8fafc', 'matte');

  // Real warm PointLight spilling out from the voxel cabin windows onto the voxel snow!
  const cabinLight = new THREE.PointLight('#ffac45', 1.3, 1.9, 1.8);
  cabinLight.position.set((cabX0 + 6) * VOXEL_SIZE, (cabY0 + 3.5) * VOXEL_SIZE, (cabZ1 + 2.5) * VOXEL_SIZE);
  root.add(cabinLight);

  const cabinGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ffbf5e',
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  cabinGlow.position.set((cabX0 + 6) * VOXEL_SIZE, (cabY0 + 3.2) * VOXEL_SIZE, (cabZ1 + 0.8) * VOXEL_SIZE);
  cabinGlow.scale.setScalar(0.36);
  root.add(cabinGlow);

  // Animated Voxel Chimney Smoke Cubes!
  const smokeCubes = [];
  const smokeGeo = new THREE.BoxGeometry(VOXEL_SIZE * 1.15, VOXEL_SIZE * 1.15, VOXEL_SIZE * 1.15);
  for (let i = 0; i < 9; i++) {
    const sMat = new THREE.MeshStandardMaterial({
      color: '#f1f5f9',
      roughness: 1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    const cube = new THREE.Mesh(smokeGeo, sMat);
    root.add(cube);
    smokeCubes.push({ mesh: cube, mat: sMat, life: i / 9, phase: i * 1.3 });
  }

  // 5. NEW 2026 Voxel Victorian Streetlamp (right flank, x = 16, z = -2 — cleanly separate from snowman!)
  const lampX = 16;
  const lampZ = -2;
  grid.box(lampX - 1, gBase, lampZ - 1, lampX + 1, gBase + 1, lampZ + 1, '#1e293b', 'matte');
  for (let ly = 2; ly <= 11; ly++) {
    grid.set(lampX, gBase + ly, lampZ, ly % 3 === 0 ? '#334155' : '#1e293b', 'matte');
  }
  // Crossbar + festive red voxel bow
  grid.set(lampX - 1, gBase + 10, lampZ, '#334155', 'matte');
  grid.set(lampX + 1, gBase + 10, lampZ, '#334155', 'matte');
  grid.set(lampX, gBase + 9, lampZ + 1, '#dc2626', 'matte');
  // Glowing golden lantern cage + snow-topped cap
  grid.box(lampX - 1, gBase + 12, lampZ - 1, lampX + 1, gBase + 12, lampZ + 1, '#1e293b', 'matte');
  grid.box(lampX - 1, gBase + 13, lampZ - 1, lampX + 1, gBase + 14, lampZ + 1, '#fde047', 'emissive');
  grid.set(lampX, gBase + 13, lampZ, '#fef9c3', 'emissive');
  grid.box(lampX - 1, gBase + 15, lampZ - 1, lampX + 1, gBase + 15, lampZ + 1, '#1e293b', 'matte');
  grid.set(lampX, gBase + 16, lampZ, '#f8fafc', 'matte');

  const lampHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#fde047',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  lampHalo.position.set(lampX * VOXEL_SIZE, (gBase + 13.5) * VOXEL_SIZE, lampZ * VOXEL_SIZE);
  lampHalo.scale.setScalar(0.5);
  lampHalo.renderOrder = 15;
  root.add(lampHalo);

  const lampLight = new THREE.PointLight('#ffca62', 1.35, 2.2, 1.75);
  lampLight.position.set(lampX * VOXEL_SIZE, (gBase + 13.5) * VOXEL_SIZE, lampZ * VOXEL_SIZE);
  root.add(lampLight);

  // 6. NEW 2026 Cute Voxel Snowman (unobstructed right-front clearing at x = 14, z = 6 — basking in streetlamp glow!)
  const smX = 14;
  const smZ = 6;
  // Bottom body (3x3x3 rounded)
  grid.box(smX - 1, gBase, smZ - 1, smX + 1, gBase + 2, smZ + 1, '#f8fafc', 'matte');
  // Middle torso (3x2x3)
  grid.box(smX - 1, gBase + 3, smZ - 1, smX + 1, gBase + 4, smZ + 1, '#ffffff', 'matte');
  // Coal belly buttons (+Z face)
  grid.set(smX, gBase + 3, smZ + 1, '#0f172a', 'matte');
  grid.set(smX, gBase + 1, smZ + 1, '#0f172a', 'matte');
  // Bright crimson knit voxel scarf + hanging tassel
  grid.box(smX - 1, gBase + 5, smZ - 1, smX + 1, gBase + 5, smZ + 1, '#dc2626', 'matte');
  grid.set(smX + 1, gBase + 4, smZ + 2, '#ef4444', 'matte');
  grid.set(smX + 1, gBase + 3, smZ + 2, '#dc2626', 'matte');
  // Head (3x3x3)
  grid.box(smX - 1, gBase + 6, smZ - 1, smX + 1, gBase + 7, smZ + 1, '#ffffff', 'matte');
  // Eyes & bright orange carrot nose facing +Z
  grid.set(smX - 1, gBase + 7, smZ + 1, '#0f172a', 'matte');
  grid.set(smX + 1, gBase + 7, smZ + 1, '#0f172a', 'matte');
  grid.set(smX, gBase + 6, smZ + 2, '#f97316', 'matte');
  grid.set(smX, gBase + 6, smZ + 3, '#fb923c', 'matte');
  // Black pixel top hat with red ribbon band
  grid.box(smX - 2, gBase + 8, smZ - 2, smX + 2, gBase + 8, smZ + 2, '#1e293b', 'matte');
  grid.box(smX - 1, gBase + 9, smZ - 1, smX + 1, gBase + 9, smZ + 1, '#dc2626', 'matte');
  grid.box(smX - 1, gBase + 10, smZ - 1, smX + 1, gBase + 11, smZ + 1, '#1e293b', 'matte');
  // Twig arms
  grid.set(smX - 2, gBase + 4, smZ, '#5c3317', 'matte');
  grid.set(smX - 3, gBase + 5, smZ, '#5c3317', 'matte');
  grid.set(smX + 2, gBase + 4, smZ, '#5c3317', 'matte');
  grid.set(smX + 3, gBase + 5, smZ, '#5c3317', 'matte');

  // 7. Three Snow-Dusted Mini Voxel Pine Saplings framing the back winter clearing
  placeMiniVoxelPine(grid, -2, gBase, -16, 9);
  placeMiniVoxelPine(grid, 7, gBase, -15, 7);
  placeMiniVoxelPine(grid, -11, gBase, -14, 8);

  // Build the entire static voxel village into 3 ultra-fast AO-baked meshes!
  const dioramaBuilt = grid.buildGroup(VOXEL_SIZE);
  root.add(dioramaBuilt.group);

  // 8. Circular Voxel Holiday Express Track (InstancedMesh sleepers = 1 draw call!) + Animated 3-Car Voxel Train!
  const trackY = (SNOW_TOP_Y + 1) * VOXEL_SIZE;
  const sleeperMat = new THREE.MeshStandardMaterial({ color: '#5c3219', roughness: 0.86 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.34, metalness: 0.78 });
  const sleeperGeo = new THREE.BoxGeometry(0.032, 0.018, 0.145);
  const sleeperCount = 52;
  const sleepersInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  sleepersInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sleeperCount; i++) {
    const a = (i / sleeperCount) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * TRACK_WORLD_R, trackY + 0.008, Math.cos(a) * TRACK_WORLD_R);
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sleepersInst.setMatrixAt(i, dummy.matrix);
  }
  sleepersInst.instanceMatrix.needsUpdate = true;
  root.add(sleepersInst);
  const innerRail = new THREE.Mesh(new THREE.TorusGeometry(TRACK_WORLD_R - 0.042, 0.01, 6, 84), railMat);
  innerRail.rotation.x = Math.PI / 2;
  innerRail.position.y = trackY + 0.022;
  root.add(innerRail);

  const outerRail = new THREE.Mesh(new THREE.TorusGeometry(TRACK_WORLD_R + 0.042, 0.01, 6, 84), railMat);
  outerRail.rotation.x = Math.PI / 2;
  outerRail.position.y = trackY + 0.022;
  root.add(outerRail);

  // Build crisp micro-voxel train cars (local +Z = forward!)
  const TV = 0.024; // fine micro-voxel size for charming crisp voxel train detail

  // Car 1: Voxel Steam Engine
  const locoGrid = new VoxelGrid();
  // Chassis & wheels
  locoGrid.box(-2, 1, -5, 2, 1, 5, '#1e293b', 'matte');
  for (const wz of [-4, 0, 4]) {
    locoGrid.set(-2, 0, wz, '#facc15', 'metal');
    locoGrid.set(2, 0, wz, '#facc15', 'metal');
  }
  // Crimson cylindrical-voxel boiler
  locoGrid.box(-1, 2, 0, 1, 4, 4, '#dc2626', 'matte');
  locoGrid.box(-2, 3, 0, 2, 3, 4, '#b91c1c', 'matte');
  locoGrid.box(-1, 2, 5, 1, 4, 5, '#1e293b', 'matte'); // black smokebox front
  // Brass smokestack & dome
  locoGrid.box(0, 5, 4, 0, 7, 4, '#1e293b', 'matte');
  locoGrid.set(0, 7, 4, '#facc15', 'metal');
  locoGrid.set(0, 5, 1, '#eab308', 'metal');
  // Cowcatcher
  locoGrid.box(-1, 1, 6, 1, 1, 6, '#facc15', 'metal');
  locoGrid.set(0, 1, 7, '#fde047', 'metal');
  // Green cab with glowing amber windows & red roof
  locoGrid.box(-2, 2, -5, 2, 5, -1, '#15803d', 'matte');
  locoGrid.box(-2, 4, -4, 2, 4, -2, '#fde047', 'emissive');
  locoGrid.box(-2, 6, -5, 2, 6, -1, '#dc2626', 'matte');
  // Warm glowing headlamp!
  locoGrid.set(0, 4, 6, '#fef08a', 'emissive');

  const locoBuilt = locoGrid.buildGroup(TV);
  const loco = locoBuilt.group;
  const locoLampHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: '#fde047',
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  locoLampHalo.position.set(0, 4.5 * TV, 6.8 * TV);
  locoLampHalo.scale.setScalar(0.18);
  loco.add(locoLampHalo);
  root.add(loco);

  // Tiny white voxel steam puffs rising from locomotive stack
  const locoPuffs = [];
  const lpGeo = new THREE.BoxGeometry(0.026, 0.026, 0.026);
  for (let i = 0; i < 5; i++) {
    const lpMat = new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });
    const m = new THREE.Mesh(lpGeo, lpMat);
    loco.add(m);
    locoPuffs.push({ mesh: m, mat: lpMat, life: i / 5 });
  }

  // Car 2: Voxel Gift Flatcar
  const flatGrid = new VoxelGrid();
  flatGrid.box(-2, 1, -4, 2, 1, 4, '#6b3a1e', 'matte');
  for (const wz of [-3, 3]) {
    flatGrid.set(-2, 0, wz, '#facc15', 'metal');
    flatGrid.set(2, 0, wz, '#facc15', 'metal');
  }
  // Two miniature voxel presents stacked on flatcar
  flatGrid.box(-1, 2, 1, 1, 4, 3, '#dc2626', 'matte');
  flatGrid.box(0, 2, 1, 0, 4, 3, '#facc15', 'matte');
  flatGrid.box(-1, 2, -3, 1, 3, -1, '#2563eb', 'matte');
  flatGrid.box(0, 2, -3, 0, 3, -1, '#4ade80', 'matte');
  const flatcar = flatGrid.buildGroup(TV).group;
  root.add(flatcar);

  // Car 3: Glowing Voxel Caboose
  const cabGrid = new VoxelGrid();
  cabGrid.box(-2, 1, -4, 2, 1, 4, '#1e293b', 'matte');
  for (const wz of [-3, 3]) {
    cabGrid.set(-2, 0, wz, '#facc15', 'metal');
    cabGrid.set(2, 0, wz, '#facc15', 'metal');
  }
  cabGrid.box(-2, 2, -3, 2, 4, 3, '#b91c1c', 'matte');
  cabGrid.box(-2, 3, -2, 2, 3, 2, '#fde047', 'emissive');
  cabGrid.box(-2, 5, -4, 2, 5, 4, '#15803d', 'matte');
  cabGrid.box(-1, 6, -3, 1, 6, 3, '#f8fafc', 'matte');
  const caboose = cabGrid.buildGroup(TV).group;
  root.add(caboose);

  const placeTrainCar = (car, theta) => {
    car.position.set(Math.sin(theta) * TRACK_WORLD_R, trackY + 0.025, Math.cos(theta) * TRACK_WORLD_R);
    car.rotation.y = theta + Math.PI / 2;
  };

  let trainAngle = -0.35;

  return {
    root,
    setPixelRatio(pr) {
      fairyHaloMat.uniforms.uPixelRatio.value = pr;
    },
    update(dt, time, musicPulse = 0) {
      const boost = 1 + musicPulse * 0.25;

      // GPU-driven multicolored fairy light halos (zero per-light CPU loop!)
      fairyHaloMat.uniforms.uTime.value = time;
      fairyHaloMat.uniforms.uPulse.value = musicPulse;

      const starW = 0.88 + 0.12 * Math.sin(time * 2.1);
      starHaloMat.opacity = 0.62 * starW * boost;
      starHalo.scale.setScalar(0.64 + 0.08 * starW);
      starLight.intensity = 1.15 * starW * boost;
      treeWarmLight.intensity = (1.3 + 0.12 * Math.sin(time * 1.4)) * boost;

      // Cozy hearth flicker in cabin & streetlamp
      const hearth = 0.92 + 0.08 * Math.sin(time * 3.2);
      cabinLight.intensity = 1.3 * hearth;
      lampLight.intensity = 1.35 * (0.95 + 0.05 * Math.sin(time * 2.0));

      // Rising voxel chimney smoke cubes
      for (const s of smokeCubes) {
        s.life = (s.life + dt * 0.26) % 1.0;
        const t = s.life;
        s.mesh.position.set(
          (chimX + 0.5) * VOXEL_SIZE + Math.sin(time * 1.3 + s.phase) * 0.045 * t + t * 0.04,
          (cabY0 + 15) * VOXEL_SIZE + t * 0.44,
          (chimZ + 0.5) * VOXEL_SIZE + Math.cos(time * 1.1 + s.phase) * 0.03 * t
        );
        const sc = 0.65 + t * 1.35;
        s.mesh.scale.setScalar(sc);
        s.mesh.rotation.y = time * 0.6 + s.phase;
        s.mat.opacity = 0.45 * Math.min(1, t * 5) * Math.pow(1 - t, 1.4);
      }

      // Smoothly glide the voxel train around the golden tracks!
      trainAngle += dt * 0.28;
      placeTrainCar(loco, trainAngle);
      placeTrainCar(flatcar, trainAngle - 0.22);
      placeTrainCar(caboose, trainAngle - 0.42);

      for (const p of locoPuffs) {
        p.life = (p.life + dt * 0.95) % 1.0;
        const t = p.life;
        p.mesh.position.set(0, 8 * TV + t * 0.18, 4 * TV - t * 0.14);
        p.mesh.scale.setScalar(0.65 + t * 1.25);
        p.mat.opacity = 0.5 * Math.min(1, t * 5) * (1 - t);
      }
    }
  };
}
