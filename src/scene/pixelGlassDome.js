import * as THREE from 'three';

export const PIXEL_DOME_RADIUS = 1.72;
export const PIXEL_DOME_CENTER_Y = 1.66;
export const PIXEL_DOME_SEAT_Y = 0.78;

/**
 * Hybrid HD-2D Glass Dome bridging 2025 Pixel Xmas's iconic dotted pixel rim
 * with crystal-clear blown glass Fresnel curvature and subtle window reflections.
 */
export function createPixelGlassDome() {
  const group = new THREE.Group();

  const thetaLength = Math.acos((PIXEL_DOME_SEAT_Y - PIXEL_DOME_CENTER_Y) / PIXEL_DOME_RADIUS);

  const domeGeo = new THREE.SphereGeometry(
    PIXEL_DOME_RADIUS,
    64,
    48,
    0,
    Math.PI * 2,
    0,
    thetaLength
  );

  const glassMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uRetroMode: { value: 0.0 },
      uTime: { value: 0.0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uRetroMode;
      uniform float uTime;

      varying vec3 vNormalWorld;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vec3 N = normalize(vNormalWorld);
        vec3 Nv = normalize(vNormalView);
        vec3 V = normalize(vViewDir);
        float ndotv = clamp(dot(N, V), 0.0, 1.0);

        // Crisp HD-2D Fresnel rim
        float fresnel = pow(1.0 - ndotv, 3.2);
        float tightRim = pow(1.0 - ndotv, 8.5);

        // Curved studio window crescent reflection on upper-left glass shoulder
        float arcAngle = atan(Nv.y, -Nv.x);
        float arcRad = length(Nv.xy);
        float windowBand =
          smoothstep(0.69, 0.75, arcRad) *
          (1.0 - smoothstep(0.81, 0.87, arcRad)) *
          smoothstep(0.32, 0.56, arcAngle) *
          (1.0 - smoothstep(1.06, 1.24, arcAngle)) *
          step(0.0, -Nv.x);
        float paneGap = 1.0 - 0.65 * exp(-pow((arcAngle - 0.78) * 16.0, 2.0));
        float curvedWindow = windowBand * paneGap;

        // Subtle cool moonlight arc on upper-right shoulder
        float rightAngle = atan(Nv.y, Nv.x);
        float rightArc =
          smoothstep(0.76, 0.82, arcRad) *
          (1.0 - smoothstep(0.86, 0.92, arcRad)) *
          smoothstep(0.24, 0.50, rightAngle) *
          (1.0 - smoothstep(0.95, 1.15, rightAngle)) *
          step(0.0, Nv.x);

        // Affectionate subtle pixel-dotted arc sparkle along the upper rim (2025 homage!)
        float rimAngle = atan(Nv.y, Nv.x);
        float dotPattern = step(0.42, fract(rimAngle * 16.0));
        float dottedHalo = smoothstep(0.91, 0.965, arcRad) * step(0.12, Nv.y) * dotPattern;

        float baseSeam = smoothstep(-0.70, -0.88, vLocalPos.y) * 0.25;

        vec3 hdColor = vec3(0.0);
        hdColor += vec3(0.76, 0.86, 1.0) * (fresnel * 0.42 + tightRim * 0.62);
        hdColor += vec3(1.0, 0.97, 0.90) * (curvedWindow * 0.56);
        hdColor += vec3(0.65, 0.84, 1.0) * (rightArc * 0.34);
        hdColor += vec3(0.94, 0.97, 1.0) * (dottedHalo * mix(0.38, 0.85, uRetroMode));
        hdColor += vec3(0.95, 0.84, 0.58) * baseSeam;

        float alpha = 0.022
          + fresnel * 0.24
          + tightRim * mix(0.38, 0.68, uRetroMode)
          + curvedWindow * mix(0.32, 0.18, uRetroMode)
          + rightArc * 0.16
          + dottedHalo * mix(0.24, 0.62, uRetroMode)
          + baseSeam * 0.28;

        gl_FragColor = vec4(hdColor, clamp(alpha, 0.0, 0.84));
      }
    `
  });

  const domeMesh = new THREE.Mesh(domeGeo, glassMat);
  domeMesh.position.y = PIXEL_DOME_CENTER_Y;
  domeMesh.renderOrder = 22;
  group.add(domeMesh);

  return {
    group,
    setRetroMode(isRetro) {
      glassMat.uniforms.uRetroMode.value = isRetro ? 1.0 : 0.0;
    },
    update(time) {
      glassMat.uniforms.uTime.value = time;
    }
  };
}
