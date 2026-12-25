import * as THREE from 'three';
import { PIXEL_DOME_CENTER_Y, PIXEL_DOME_RADIUS } from './pixelGlassDome.js';

/**
 * Crisp square pixel snowflake system swirling smoothly inside the glass dome,
 * plus a tranquil retro pixel crescent moon and subtle twilight stars in the distant sky.
 */
export function createPixelSnowAndSky() {
  const snowGroup = new THREE.Group();
  const skyGroup = new THREE.Group();

  const count = 580;
  const maxR = PIXEL_DOME_RADIUS - 0.12;
  const maxR2 = maxR * maxR;
  const minY = 0.9;

  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  const baseSpeed = new Float32Array(count);

  const randomInDome = (topBias = false) => {
    for (let tries = 0; tries < 24; tries++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const r = Math.cbrt(Math.random()) * maxR;
      const x = r * Math.sin(phi) * Math.cos(theta);
      let y = PIXEL_DOME_CENTER_Y + r * Math.cos(phi);
      const z = r * Math.sin(phi) * Math.sin(theta);
      if (topBias) {
        y = PIXEL_DOME_CENTER_Y + Math.abs(r * Math.cos(phi)) * 0.92;
      }
      if (y > minY + 0.08 && x * x + (y - PIXEL_DOME_CENTER_Y) ** 2 + z * z < maxR * maxR) {
        return [x, y, z];
      }
    }
    return [0, PIXEL_DOME_CENTER_Y + 0.9, 0];
  };

  for (let i = 0; i < count; i++) {
    const [x, y, z] = randomInDome(false);
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    velocities[i * 3] = 0;
    velocities[i * 3 + 1] = -(0.09 + Math.random() * 0.14);
    velocities[i * 3 + 2] = 0;

    phases[i] = Math.random() * Math.PI * 2;
    const tier = Math.random();
    sizes[i] = tier > 0.85 ? 0.044 : tier > 0.45 ? 0.030 : 0.020;
    baseSpeed[i] = 0.085 + Math.random() * 0.125;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  // Crisp square glowing pixel snowflakes (honoring 2025 pixel snow with HD-2D luminance!)
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uFlurry: { value: 0 },
      uRetroScale: { value: 1.0 }
    },
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      uniform float uFlurry;
      uniform float uRetroScale;
      varying float vAlpha;

      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float twinkle = 0.72 + 0.28 * sin(uTime * 2.2 + aPhase);
        vAlpha = mix(0.75, 0.98, uFlurry) * twinkle;
        float ptSize = aSize * (320.0 / max(-mvPos.z, 0.5)) * uPixelRatio * uRetroScale;
        gl_PointSize = max(1.5, ptSize);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;

      void main() {
        // Crisp square pixel core with micro warm-white rim
        vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
        float box = max(p.x, p.y);
        if (box > 0.92) discard;
        vec3 col = mix(vec3(1.0, 0.99, 0.96), vec3(0.84, 0.92, 1.0), smoothstep(0.45, 0.92, box));
        gl_FragColor = vec4(col, vAlpha);
      }
    `
  });

  const snowPoints = new THREE.Points(geo, mat);
  snowPoints.renderOrder = 18;
  snowGroup.add(snowPoints);

  // Subtle tranquil distant twilight pixel stars (very quiet & tasteful — never cosmic clutter)
  const starCount = 34;
  const starPos = new Float32Array(starCount * 3);
  const starPhase = new Float32Array(starCount);
  for (let i = 0; i < starCount; i++) {
    const sx = (Math.random() - 0.5) * 14.5;
    const sy = 1.6 + Math.random() * 4.8;
    const sz = -6.5 - Math.random() * 3.0;
    // Keep center behind the dome clear so stars only whisper softly around the outer night sky
    if (Math.abs(sx) < 2.2 && sy < 4.2) {
      starPos[i * 3] = sx < 0 ? sx - 2.6 : sx + 2.6;
    } else {
      starPos[i * 3] = sx;
    }
    starPos[i * 3 + 1] = sy;
    starPos[i * 3 + 2] = sz;
    starPhase[i] = Math.random() * Math.PI * 2;
  }

  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));

  const starMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying float vAlpha;

      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vAlpha = 0.18 + 0.22 * (0.5 + 0.5 * sin(uTime * 1.4 + aPhase));
        gl_PointSize = 2.6 * uPixelRatio;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(0.98, 0.94, 0.78, vAlpha);
      }
    `
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  skyGroup.add(starPoints);

  // Tiny cozy pixel crescent moon tucked quietly in upper-right winter sky
  const moonCanvas = document.createElement('canvas');
  moonCanvas.width = 16;
  moonCanvas.height = 16;
  const mctx = moonCanvas.getContext('2d');
  const moonPattern = [
    '.....1111.......',
    '...1111111......',
    '..11111.........',
    '.1111...........',
    '.111............',
    '111.............',
    '111.............',
    '111.............',
    '111.............',
    '.111............',
    '.1111...........',
    '..11111.........',
    '...1111111......',
    '.....1111.......'
  ];
  mctx.fillStyle = '#fef08a';
  moonPattern.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === '1') mctx.fillRect(c + 1, r + 1, 1, 1);
    }
  });
  const moonTex = new THREE.CanvasTexture(moonCanvas);
  moonTex.magFilter = THREE.NearestFilter;
  moonTex.minFilter = THREE.NearestFilter;
  moonTex.colorSpace = THREE.SRGBColorSpace;
  const moonSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: moonTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false
    })
  );
  moonSprite.position.set(3.85, 3.85, -6.2);
  moonSprite.scale.set(0.52, 0.52, 1);
  skyGroup.add(moonSprite);

  let swirlEnergy = 0;

  return {
    snowGroup,
    skyGroup,
    shake(intensity = 1.0) {
      swirlEnergy = Math.min(1.6, swirlEnergy + 1.2 * intensity);
      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        const x = positions[ix];
        const y = positions[ix + 1];
        const z = positions[ix + 2];
        const rXZ = Math.hypot(x, z) + 0.001;
        const swirl = (0.8 + Math.random() * 1.05) * intensity;
        velocities[ix] += (-z / rXZ) * swirl + (Math.random() - 0.5) * 0.75;
        velocities[ix + 1] += (0.58 + Math.random() * 1.1) * intensity;
        velocities[ix + 2] += (x / rXZ) * swirl + (Math.random() - 0.5) * 0.75;
        if (y < minY + 0.3) {
          positions[ix + 1] = minY + 0.25 + Math.random() * 0.5;
        }
      }
    },
    setRenderScale(pr, isRetro) {
      mat.uniforms.uPixelRatio.value = pr;
      mat.uniforms.uRetroScale.value = isRetro ? 0.65 : 1.0;
      starMat.uniforms.uPixelRatio.value = pr;
    },
    update(dt, time) {
      const clampedDt = Math.min(dt, 0.05);
      swirlEnergy = Math.max(0, swirlEnergy - clampedDt * 0.26);
      mat.uniforms.uTime.value = time;
      mat.uniforms.uFlurry.value = Math.min(1, swirlEnergy);
      starMat.uniforms.uTime.value = time;

      const drag = Math.exp(-clampedDt * 1.25);

      for (let i = 0; i < count; i++) {
        const ix = i * 3;
        let x = positions[ix];
        let y = positions[ix + 1];
        let z = positions[ix + 2];

        const ph = phases[i];
        const targetVy = -baseSpeed[i];
        const rXZ = Math.sqrt(x * x + z * z) + 0.001;
        const gentleSwirl = 0.08 + swirlEnergy * 0.58;
        const breezeX = (-z / rXZ) * gentleSwirl * 0.35 + Math.sin(time * 0.85 + ph) * 0.055;
        const breezeZ = (x / rXZ) * gentleSwirl * 0.35 + Math.cos(time * 0.72 + ph * 1.3) * 0.055;

        velocities[ix] = velocities[ix] * drag + breezeX * clampedDt * 2.2;
        velocities[ix + 1] =
          velocities[ix + 1] * drag + targetVy * (1 - drag) + Math.sin(time + ph) * 0.005;
        velocities[ix + 2] = velocities[ix + 2] * drag + breezeZ * clampedDt * 2.2;

        x += velocities[ix] * clampedDt;
        y += velocities[ix + 1] * clampedDt;
        z += velocities[ix + 2] * clampedDt;

        const dy = y - PIXEL_DOME_CENTER_Y;
        const dist2 = x * x + dy * dy + z * z;
        if (dist2 > maxR2) {
          const s = (maxR - 0.02) / Math.sqrt(dist2);
          x *= s;
          y = PIXEL_DOME_CENTER_Y + dy * s;
          z *= s;
          velocities[ix] *= -0.25;
          velocities[ix + 2] *= -0.25;
        }

        if (y < minY) {
          const [nx, ny, nz] = randomInDome(true);
          x = nx;
          y = ny;
          z = nz;
          velocities[ix] = (Math.random() - 0.5) * 0.04;
          velocities[ix + 1] = -baseSpeed[i];
          velocities[ix + 2] = (Math.random() - 0.5) * 0.04;
        }

        positions[ix] = x;
        positions[ix + 1] = y;
        positions[ix + 2] = z;
      }

      geo.attributes.position.needsUpdate = true;
    }
  };
}
