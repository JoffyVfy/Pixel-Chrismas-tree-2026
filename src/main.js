import * as THREE from 'three';
import './styles.css';
import { createVoxelPedestal } from './scene/voxelPedestal.js';
import { createVoxelDiorama } from './scene/voxelDiorama.js';
import { createPixelGlassDome } from './scene/pixelGlassDome.js';
import { createPixelSnowAndSky } from './scene/pixelSnow.js';
import { PixelHolidayAudio } from './audio.js';
import { renderPixelTitle } from './pixelTitle.js';

const titleEl = document.getElementById('pixel-title');
if (titleEl) {
  renderPixelTitle(titleEl, '圣诞快乐');
}

const canvas = document.getElementById('scene-canvas');
const btnRender = document.getElementById('btn-render');
const renderLabel = document.getElementById('render-label');
const btnShake = document.getElementById('btn-shake');
const btnSoundMode = document.getElementById('btn-sound-mode');
const soundLabel = document.getElementById('sound-label');
const btnMusic = document.getElementById('btn-music');
const musicIcon = document.getElementById('music-icon');
const hintPill = document.getElementById('hint-pill');
const melodyToast = document.getElementById('melody-toast');

// 1. Renderer setup
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false
});
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.14;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

// 2. Scene matching 2025 Pixel Xmas's iconic deep midnight slate (#0f172a)
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0f172a');
scene.fog = new THREE.FogExp2('#0f172a', 0.056);

// 3. Camera cleanly framing the entire voxel snow globe + 3-tier pedestal with generous margins
const camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 40);
const LOOK_TARGET = new THREE.Vector3(0, 1.66, 0);
let cameraDistance = 8.65;
let targetDistance = 8.65;
let cameraPitch = 0.24;
let targetPitch = 0.24;

// 4. HD-2D Warm-vs-Cool Lighting Rig (crisp voxel shadows + cozy warm glows)
const hemiLight = new THREE.HemisphereLight('#94b8f0', '#3f281a', 0.72);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight('#fff2db', 1.32);
keyLight.position.set(-4.0, 6.4, 4.6);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1.0;
keyLight.shadow.camera.far = 16.0;
const d = 3.2;
keyLight.shadow.camera.left = -d;
keyLight.shadow.camera.right = d;
keyLight.shadow.camera.top = d;
keyLight.shadow.camera.bottom = -d;
keyLight.shadow.bias = -0.0005;
keyLight.shadow.normalBias = 0.02;
scene.add(keyLight);

// Crisp cool moonlight rim light sculpting voxel edges
const rimLight = new THREE.DirectionalLight('#7cb2ff', 0.78);
rimLight.position.set(4.5, 4.2, -4.5);
scene.add(rimLight);

// Warm front accent illuminating the 3-tier pedestal & golden "2026" voxel plaque
const frontFill = new THREE.PointLight('#ffd896', 1.6, 8.8, 1.4);
frontFill.position.set(0.8, 1.15, 4.1);
scene.add(frontFill);

// 5. Assemble Physical Snow Globe Hierarchy
const globeShakeGroup = new THREE.Group();
scene.add(globeShakeGroup);

const pedestal = createVoxelPedestal();
scene.add(pedestal.tableRoot);
globeShakeGroup.add(pedestal.pedestalGroup);

// Turntable assembly: snowy voxel platform + tree + village + pixel snow + glass dome rotate smoothly on pedestal!
const turntableGroup = new THREE.Group();
globeShakeGroup.add(turntableGroup);

const diorama = createVoxelDiorama();
turntableGroup.add(diorama.root);

const snowAndSky = createPixelSnowAndSky();
turntableGroup.add(snowAndSky.snowGroup);
scene.add(snowAndSky.skyGroup);

const glassDome = createPixelGlassDome();
turntableGroup.add(glassDome.group);

// 6. Dual-Mode Audio (8-bit Cozy Chiptune / Swiss Music Box)
let toastTimer = null;
const showMelodyToast = (text) => {
  melodyToast.textContent = `♪ ${text}`;
  melodyToast.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => melodyToast.classList.remove('is-visible'), 3600);
};

const audio = new PixelHolidayAudio((name) => {
  if (audio.isPlaying) showMelodyToast(name);
});

// 7. Render Mode Switching: HD-2D Crisp Voxel Glow vs Retro 2025 Pixelated Pass
let isRetroMode = false;

const applyViewportResolution = () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();

  if (isRetroMode) {
    // Crisp retro pixel-art quantization (310px vertical resolution scaled nearest-neighbor!)
    const targetH = Math.min(320, Math.max(220, Math.round(h * 0.36)));
    const targetW = Math.max(220, Math.round((w / h) * targetH));
    renderer.setPixelRatio(1);
    renderer.setSize(targetW, targetH, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.classList.add('is-pixelated');
    snowAndSky.setRenderScale(1, true);
    diorama.setPixelRatio(0.55);
  } else {
    const pr = Math.min(window.devicePixelRatio || 1, 1.5);
    renderer.setPixelRatio(pr);
    renderer.setSize(w, h, false);
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.classList.remove('is-pixelated');
    snowAndSky.setRenderScale(pr, false);
    diorama.setPixelRatio(pr);
  }

  glassDome.setRetroMode(isRetroMode);
  const aspectAdjust = w < h ? THREE.MathUtils.clamp((h / w - 1) * 1.65, 0, 2.2) : 0;
  camera.userData.aspectAdjust = aspectAdjust;
};

applyViewportResolution();
window.addEventListener('resize', applyViewportResolution);

// 8. Smooth Turntable Spin, Pointer Drag with Inertia, Zoom & Shake Physics
// Hero start angle showcases checkered gift + candy cane + lollipop + cabin (left) + snowman + streetlamp (right) + train!
let turntableAngle = 0.14;
let angularVelocity = 0;
let autoRotateSpeed = 0.175;
let isDragging = false;
let pointerDown = false;
let lastX = 0;
let lastY = 0;
let idleSeconds = 5;

let wobbleX = 0;
let wobbleZ = 0;
let wobbleVelX = 0;
let wobbleVelZ = 0;

let shakeAccum = 0;
let lastDragDir = 0;
let shakeCooldown = 0;

const hideHint = () => {
  if (!hintPill.classList.contains('is-hidden')) {
    hintPill.classList.add('is-hidden');
  }
};
setTimeout(hideHint, 6500);

const triggerShake = (intensity = 1.0) => {
  hideHint();
  snowAndSky.shake(intensity);
  wobbleVelZ += (Math.random() > 0.5 ? 1 : -1) * 0.44 * intensity;
  wobbleVelX += (Math.random() - 0.5) * 0.22 * intensity;
  audio.playShakeChime();

  btnShake.classList.add('is-active');
  setTimeout(() => btnShake.classList.remove('is-active'), 460);
};

canvas.addEventListener('pointerdown', (e) => {
  pointerDown = true;
  isDragging = true;
  lastX = e.clientX;
  lastY = e.clientY;
  angularVelocity = 0;
  idleSeconds = 0;
  shakeAccum = 0;
  canvas.setPointerCapture(e.pointerId);
  hideHint();
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointerDown) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;

  const rotDelta = dx * 0.0074;
  turntableAngle += rotDelta;
  angularVelocity = rotDelta * 54;
  targetPitch = THREE.MathUtils.clamp(targetPitch + dy * 0.0036, 0.08, 0.56);
  idleSeconds = 0;

  if (Math.abs(dx) > 10) {
    const dir = Math.sign(dx);
    if (lastDragDir !== 0 && dir !== lastDragDir) {
      shakeAccum += Math.abs(dx);
      if (shakeAccum > 85 && shakeCooldown <= 0) {
        triggerShake(0.95);
        shakeAccum = 0;
        shakeCooldown = 1.1;
      }
    }
    lastDragDir = dir;
  }
});

const endDrag = () => {
  pointerDown = false;
  isDragging = false;
};
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('dblclick', () => triggerShake(1.1));

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    targetDistance = THREE.MathUtils.clamp(targetDistance + e.deltaY * 0.0034, 4.5, 10.2);
    hideHint();
  },
  { passive: false }
);

btnRender.addEventListener('click', () => {
  hideHint();
  isRetroMode = !isRetroMode;
  btnRender.classList.toggle('is-active', isRetroMode);
  btnRender.setAttribute('aria-pressed', String(isRetroMode));
  renderLabel.textContent = isRetroMode ? '复古像素' : 'HD-2D';
  applyViewportResolution();
});

btnShake.addEventListener('click', () => triggerShake(1.1));

btnSoundMode.addEventListener('click', () => {
  hideHint();
  const mode = audio.toggleMode();
  const isBox = mode === 'musicbox';
  btnSoundMode.classList.toggle('is-active', isBox);
  btnSoundMode.setAttribute('aria-pressed', String(isBox));
  soundLabel.textContent = isBox ? '八音盒' : '8-bit';
});

btnMusic.addEventListener('click', () => {
  hideHint();
  const playing = audio.toggle();
  btnMusic.classList.toggle('is-playing', playing);
  btnMusic.setAttribute('aria-pressed', String(playing));
  btnMusic.setAttribute('aria-label', playing ? '停止音乐' : '播放音乐');
  musicIcon.textContent = playing ? '■' : '▶';
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    triggerShake(1.05);
  }
});

// 9. Animation Loop (automatically pauses when browser tab is hidden so multi-tab preview stays silky 60fps!)
const clock = new THREE.Clock();
let rafId = null;

function animate() {
  if (document.hidden) {
    rafId = null;
    return;
  }
  rafId = requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  if (shakeCooldown > 0) shakeCooldown -= dt;

  if (!isDragging) {
    idleSeconds += dt;
    turntableAngle += angularVelocity * dt;
    angularVelocity *= Math.exp(-dt * 3.6);
    const autoBlend = THREE.MathUtils.smoothstep(idleSeconds, 0.4, 2.2);
    turntableAngle += autoRotateSpeed * autoBlend * dt;
  }
  turntableGroup.rotation.y = turntableAngle;

  // Damped spring wobble on shake
  const k = 44.0;
  const damping = 5.4;
  wobbleVelX += (-k * wobbleX - damping * wobbleVelX) * dt;
  wobbleVelZ += (-k * wobbleZ - damping * wobbleVelZ) * dt;
  wobbleX += wobbleVelX * dt;
  wobbleZ += wobbleVelZ * dt;
  globeShakeGroup.rotation.x = wobbleX;
  globeShakeGroup.rotation.z = wobbleZ;

  cameraDistance += (targetDistance - cameraDistance) * (1 - Math.exp(-dt * 6.5));
  cameraPitch += (targetPitch - cameraPitch) * (1 - Math.exp(-dt * 6.5));
  const totalDist = cameraDistance + (camera.userData.aspectAdjust || 0);

  camera.position.set(
    0,
    LOOK_TARGET.y + Math.sin(cameraPitch) * totalDist,
    Math.cos(cameraPitch) * totalDist
  );
  camera.lookAt(LOOK_TARGET);

  const pulse = audio.consumePulse(dt);
  pedestal.update(dt, audio.isPlaying);
  diorama.update(dt, elapsed, pulse);
  snowAndSky.update(dt, elapsed);
  glassDome.update(elapsed);

  renderer.render(scene, camera);
}

animate();

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && rafId === null) {
    clock.getDelta();
    animate();
  }
});

// Clean QA helper
window.__PIXEL_GLOBE__ = {
  setAngle(rad) {
    turntableAngle = rad;
    angularVelocity = 0;
    autoRotateSpeed = 0;
  },
  setRetro(val) {
    isRetroMode = Boolean(val);
    btnRender.classList.toggle('is-active', isRetroMode);
    renderLabel.textContent = isRetroMode ? '复古像素' : 'HD-2D';
    applyViewportResolution();
  },
  shake() {
    triggerShake(1.2);
  }
};
