import * as THREE from 'three';

/**
 * High-craft True-Voxel Grid Builder with Baked Per-Vertex Voxel Ambient Occlusion.
 * Renders thousands of hand-placed voxels with crisp face culling, MagicaVoxel-style
 * crevice AO darkening, anisotropy-free quad splitting, and PBR bucket separation
 * (matte craft voxels, brushed metallic voxels, and warm emissive light voxels).
 */

const FACES = [
  // +X
  {
    dir: [1, 0, 0],
    shade: 0.96,
    corners: [
      { pos: [1, 0, 1], s1: [1, -1, 0], s2: [1, 0, 1], c: [1, -1, 1] },
      { pos: [1, 0, 0], s1: [1, -1, 0], s2: [1, 0, -1], c: [1, -1, -1] },
      { pos: [1, 1, 0], s1: [1, 1, 0], s2: [1, 0, -1], c: [1, 1, -1] },
      { pos: [1, 1, 1], s1: [1, 1, 0], s2: [1, 0, 1], c: [1, 1, 1] }
    ]
  },
  // -X
  {
    dir: [-1, 0, 0],
    shade: 0.90,
    corners: [
      { pos: [0, 0, 0], s1: [-1, -1, 0], s2: [-1, 0, -1], c: [-1, -1, -1] },
      { pos: [0, 0, 1], s1: [-1, -1, 0], s2: [-1, 0, 1], c: [-1, -1, 1] },
      { pos: [0, 1, 1], s1: [-1, 1, 0], s2: [-1, 0, 1], c: [-1, 1, 1] },
      { pos: [0, 1, 0], s1: [-1, 1, 0], s2: [-1, 0, -1], c: [-1, 1, -1] }
    ]
  },
  // +Y (top)
  {
    dir: [0, 1, 0],
    shade: 1.04,
    corners: [
      { pos: [0, 1, 1], s1: [-1, 1, 0], s2: [0, 1, 1], c: [-1, 1, 1] },
      { pos: [1, 1, 1], s1: [1, 1, 0], s2: [0, 1, 1], c: [1, 1, 1] },
      { pos: [1, 1, 0], s1: [1, 1, 0], s2: [0, 1, -1], c: [1, 1, -1] },
      { pos: [0, 1, 0], s1: [-1, 1, 0], s2: [0, 1, -1], c: [-1, 1, -1] }
    ]
  },
  // -Y (bottom)
  {
    dir: [0, -1, 0],
    shade: 0.78,
    corners: [
      { pos: [0, 0, 0], s1: [-1, -1, 0], s2: [0, -1, -1], c: [-1, -1, -1] },
      { pos: [1, 0, 0], s1: [1, -1, 0], s2: [0, -1, -1], c: [1, -1, -1] },
      { pos: [1, 0, 1], s1: [1, -1, 0], s2: [0, -1, 1], c: [1, -1, 1] },
      { pos: [0, 0, 1], s1: [-1, -1, 0], s2: [0, -1, 1], c: [-1, -1, 1] }
    ]
  },
  // +Z (front)
  {
    dir: [0, 0, 1],
    shade: 0.98,
    corners: [
      { pos: [0, 0, 1], s1: [-1, 0, 1], s2: [0, -1, 1], c: [-1, -1, 1] },
      { pos: [1, 0, 1], s1: [1, 0, 1], s2: [0, -1, 1], c: [1, -1, 1] },
      { pos: [1, 1, 1], s1: [1, 0, 1], s2: [0, 1, 1], c: [1, 1, 1] },
      { pos: [0, 1, 1], s1: [-1, 0, 1], s2: [0, 1, 1], c: [-1, 1, 1] }
    ]
  },
  // -Z (back)
  {
    dir: [0, 0, -1],
    shade: 0.88,
    corners: [
      { pos: [1, 0, 0], s1: [1, 0, -1], s2: [0, -1, -1], c: [1, -1, -1] },
      { pos: [0, 0, 0], s1: [-1, 0, -1], s2: [0, -1, -1], c: [-1, -1, -1] },
      { pos: [0, 1, 0], s1: [-1, 0, -1], s2: [0, 1, -1], c: [-1, 1, -1] },
      { pos: [1, 1, 0], s1: [1, 0, -1], s2: [0, 1, -1], c: [1, 1, -1] }
    ]
  }
];

const AO_LEVELS = [1.0, 0.80, 0.63, 0.46];

export class VoxelGrid {
  constructor() {
    this.voxels = new Map();
  }

  _key(x, y, z) {
    return `${x},${y},${z}`;
  }

  set(x, y, z, color, type = 'matte') {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    this.voxels.set(this._key(ix, iy, iz), { x: ix, y: iy, z: iz, color, type });
  }

  clear(x, y, z) {
    this.voxels.delete(this._key(Math.round(x), Math.round(y), Math.round(z)));
  }

  has(x, y, z) {
    return this.voxels.has(this._key(x, y, z));
  }

  get(x, y, z) {
    return this.voxels.get(this._key(Math.round(x), Math.round(y), Math.round(z)));
  }

  box(x0, y0, z0, x1, y1, z1, color, type = 'matte') {
    const minX = Math.round(Math.min(x0, x1));
    const maxX = Math.round(Math.max(x0, x1));
    const minY = Math.round(Math.min(y0, y1));
    const maxY = Math.round(Math.max(y0, y1));
    const minZ = Math.round(Math.min(z0, z1));
    const maxZ = Math.round(Math.max(z0, z1));
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          const c = typeof color === 'function' ? color(x, y, z) : color;
          if (c) this.set(x, y, z, c, type);
        }
      }
    }
  }

  cylinder(cx, y0, y1, cz, radius, color, type = 'matte', innerRadius = 0) {
    const minY = Math.round(Math.min(y0, y1));
    const maxY = Math.round(Math.max(y0, y1));
    const rCeil = Math.ceil(radius);
    const r2 = radius * radius;
    const rIn2 = innerRadius * innerRadius;
    for (let y = minY; y <= maxY; y++) {
      for (let dx = -rCeil; dx <= rCeil; dx++) {
        for (let dz = -rCeil; dz <= rCeil; dz++) {
          const d2 = dx * dx + dz * dz;
          if (d2 <= r2 && d2 >= rIn2) {
            const x = Math.round(cx + dx);
            const z = Math.round(cz + dz);
            const c = typeof color === 'function' ? color(x, y, z, Math.sqrt(d2)) : color;
            if (c) this.set(x, y, z, c, type);
          }
        }
      }
    }
  }

  sphere(cx, cy, cz, radius, color, type = 'matte', scaleY = 1.0) {
    const rCeil = Math.ceil(radius);
    const rYCeil = Math.ceil(radius * scaleY);
    for (let dx = -rCeil; dx <= rCeil; dx++) {
      for (let dy = -rYCeil; dy <= rYCeil; dy++) {
        for (let dz = -rCeil; dz <= rCeil; dz++) {
          const ny = dy / scaleY;
          if (dx * dx + ny * ny + dz * dz <= radius * radius) {
            const x = Math.round(cx + dx);
            const y = Math.round(cy + dy);
            const z = Math.round(cz + dz);
            const c = typeof color === 'function' ? color(x, y, z) : color;
            if (c) this.set(x, y, z, c, type);
          }
        }
      }
    }
  }

  /**
   * Builds culled, AO-baked Three.js meshes grouped by material bucket.
   */
  buildGroup(voxelSize = 0.05) {
    const buckets = {
      matte: { positions: [], normals: [], colors: [], indices: [] },
      metal: { positions: [], normals: [], colors: [], indices: [] },
      emissive: { positions: [], normals: [], colors: [], indices: [] }
    };

    const tmpColor = new THREE.Color();

    for (const v of this.voxels.values()) {
      const bucket = buckets[v.type] || buckets.matte;
      tmpColor.set(v.color);
      const isEmissive = v.type === 'emissive';

      for (const face of FACES) {
        const nx = v.x + face.dir[0];
        const ny = v.y + face.dir[1];
        const nz = v.z + face.dir[2];

        // Skip internal hidden faces (unless emissive voxel borders matte voxel? Actually culled is cleaner)
        if (this.has(nx, ny, nz)) continue;

        const baseIndex = bucket.positions.length / 3;
        const cornerAOs = [1, 1, 1, 1];

        for (let ci = 0; ci < 4; ci++) {
          const corner = face.corners[ci];
          const px = (v.x + corner.pos[0] - 0.5) * voxelSize;
          const py = (v.y + corner.pos[1]) * voxelSize;
          const pz = (v.z + corner.pos[2] - 0.5) * voxelSize;
          bucket.positions.push(px, py, pz);
          bucket.normals.push(face.dir[0], face.dir[1], face.dir[2]);

          let ao = 1.0;
          if (!isEmissive) {
            const side1 = this.has(v.x + corner.s1[0], v.y + corner.s1[1], v.z + corner.s1[2]) ? 1 : 0;
            const side2 = this.has(v.x + corner.s2[0], v.y + corner.s2[1], v.z + corner.s2[2]) ? 1 : 0;
            const diag = this.has(v.x + corner.c[0], v.y + corner.c[1], v.z + corner.c[2]) ? 1 : 0;
            const occ = side1 && side2 ? 3 : side1 + side2 + diag;
            ao = AO_LEVELS[occ];
          }
          cornerAOs[ci] = ao;

          const shade = isEmissive ? 1.0 : face.shade * ao;
          // Tiny cool indigo shadow richness inside deep AO crevices for HD-2D warmth/depth!
          const creviceCool = isEmissive ? 0 : (1 - ao) * 0.04;
          bucket.colors.push(
            Math.min(1, tmpColor.r * shade),
            Math.min(1, tmpColor.g * (shade + creviceCool * 0.3)),
            Math.min(1, tmpColor.b * (shade + creviceCool))
          );
        }

        // Flip quad diagonal to eliminate voxel AO interpolation artifacts
        if (cornerAOs[0] + cornerAOs[2] > cornerAOs[1] + cornerAOs[3]) {
          bucket.indices.push(
            baseIndex, baseIndex + 1, baseIndex + 2,
            baseIndex, baseIndex + 2, baseIndex + 3
          );
        } else {
          bucket.indices.push(
            baseIndex + 1, baseIndex + 2, baseIndex + 3,
            baseIndex + 1, baseIndex + 3, baseIndex
          );
        }
      }
    }

    const group = new THREE.Group();

    const makeMesh = (data, material, cast = true, receive = true) => {
      if (data.positions.length === 0) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
      geo.setIndex(data.indices);
      const mesh = new THREE.Mesh(geo, material);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      group.add(mesh);
      return mesh;
    };

    const matteMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.04
    });

    const metalMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.72
    });

    const emissiveMat = new THREE.MeshBasicMaterial({
      vertexColors: true
    });

    const matteMesh = makeMesh(buckets.matte, matteMat, true, true);
    const metalMesh = makeMesh(buckets.metal, metalMat, true, true);
    const emissiveMesh = makeMesh(buckets.emissive, emissiveMat, false, false);

    return { group, matteMesh, metalMesh, emissiveMesh };
  }
}
