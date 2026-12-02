import * as THREE from 'three';
import { WORLD_SIZE } from './config.js';

const TERRAIN_SEGS = 96;
const SHADOW_MAP_SIZE = 1024;
const SHADOW_HALF_EXTENT = 80;
const SHADOW_TEXEL_SIZE = (SHADOW_HALF_EXTENT * 2) / SHADOW_MAP_SIZE;
const SUN_OFFSET = new THREE.Vector3(120, 180, -80);

function terrainHeight(u, v) {
  const dx = u - 0.5;
  const dz = v - 0.5;
  const dist = Math.sqrt(dx * dx + dz * dz);

  let base = 0;
  if (dist > 0.3) {
    base = Math.pow((dist - 0.3) * 8, 2) * 15;
  }

  // Crystal Lake basin centered at (70, 20) -> u = 0.773, v = 0.578
  const ldx = u - 0.773;
  const ldz = v - 0.578;
  const ldist = Math.sqrt(ldx * ldx + ldz * ldz);
  if (ldist < 0.15) {
    base -= (1.0 - ldist / 0.15) * 4.5;
  }

  const bump = Math.sin(u * 20) * Math.cos(v * 20) * 0.5;
  return Math.max(-5.0, base + bump);
}

export function buildTerrain(scene) {
  const geo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, TERRAIN_SEGS, TERRAIN_SEGS);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const count = pos.count;

  for (let i = 0; i < count; i++) {
    const u = (pos.getX(i) + WORLD_SIZE / 2) / WORLD_SIZE;
    const v = (pos.getZ(i) + WORLD_SIZE / 2) / WORLD_SIZE;
    pos.setY(i, terrainHeight(u, v));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const y = pos.getY(i);
    const x = (pos.getX(i) + WORLD_SIZE / 2) / WORLD_SIZE;
    const z = (pos.getZ(i) + WORLD_SIZE / 2) / WORLD_SIZE;

    let r, g, b;
    if (y < 0.5) {
      r = 0.18;
      g = 0.32;
      b = 0.1;
    } else if (y < 6) {
      r = 0.2 + Math.sin(x * 18) * 0.03;
      g = 0.42 + Math.cos(z * 14) * 0.04;
      b = 0.12;
    } else if (y < 16) {
      r = 0.22;
      g = 0.37;
      b = 0.13;
    } else if (y < 26) {
      r = 0.28;
      g = 0.33;
      b = 0.14;
    } else {
      r = 0.35;
      g = 0.28;
      b = 0.16;
    }
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  scene.add(mesh);

  return { mesh, geo };
}

const _heightCache = new Map();
const _HEIGHT_CACHE_MAX = 512;
const _HEIGHT_CACHE_STEP = 0.5;

export function getHeightAt(x, z) {
  const qx = Math.round(x / _HEIGHT_CACHE_STEP);
  const qz = Math.round(z / _HEIGHT_CACHE_STEP);
  const key = (qx << 16) ^ (qz & 0xffff);

  const cached = _heightCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  const u = (x + WORLD_SIZE / 2) / WORLD_SIZE;
  const v = (z + WORLD_SIZE / 2) / WORLD_SIZE;
  const h = u < 0 || u > 1 || v < 0 || v > 1 ? 0 : terrainHeight(u, v);

  if (_heightCache.size >= _HEIGHT_CACHE_MAX) {
    let evicted = 0;
    for (const k of _heightCache.keys()) {
      _heightCache.delete(k);
      if (++evicted >= _HEIGHT_CACHE_MAX / 2) {
        break;
      }
    }
  }
  _heightCache.set(key, h);
  return h;
}

export function buildLighting(scene) {
  const ambient = new THREE.AmbientLight(0xb8c8e8, 0.7);
  scene.add(ambient);

  const sun = new THREE.DirectionalLight(0xfff4d8, 1.2);
  sun.position.copy(SUN_OFFSET);
  sun.castShadow = true;
  sun.shadow.mapSize.width = SHADOW_MAP_SIZE;
  sun.shadow.mapSize.height = SHADOW_MAP_SIZE;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 500;
  sun.shadow.camera.left = -SHADOW_HALF_EXTENT;
  sun.shadow.camera.right = SHADOW_HALF_EXTENT;
  sun.shadow.camera.top = SHADOW_HALF_EXTENT;
  sun.shadow.camera.bottom = -SHADOW_HALF_EXTENT;
  sun.shadow.bias = -0.0005;
  scene.add(sun);
  scene.add(sun.target);

  const hemi = new THREE.HemisphereLight(0x8ab4f8, 0x6a8840, 0.45);
  scene.add(hemi);

  return { sun, ambient, hemi };
}

export function updateSunShadow(sun, targetPos) {
  if (!sun) {
    return;
  }
  const snapX = Math.round(targetPos.x / SHADOW_TEXEL_SIZE) * SHADOW_TEXEL_SIZE;
  const snapZ = Math.round(targetPos.z / SHADOW_TEXEL_SIZE) * SHADOW_TEXEL_SIZE;
  sun.target.position.set(snapX, 0, snapZ);
  sun.position.set(snapX + SUN_OFFSET.x, SUN_OFFSET.y, snapZ + SUN_OFFSET.z);
}

export function buildSky(scene) {
  const geo = new THREE.SphereGeometry(900, 8, 6);
  geo.scale(-1, 1, 1);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) + 900) / 1800;
    colors[i * 3] = Math.max(0, Math.min(1, 0.6 - t * 0.15));
    colors[i * 3 + 1] = Math.max(0, Math.min(1, 0.75 - t * 0.1));
    colors[i * 3 + 2] = Math.max(0, Math.min(1, 0.92 - t * 0.08));
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const dome = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })
  );
  dome.name = 'sky';
  scene.add(dome);

  const sunDisc = new THREE.Mesh(
    new THREE.CircleGeometry(22, 24),
    new THREE.MeshBasicMaterial({ color: 0xfffae0, fog: false })
  );
  sunDisc.position.set(200, 350, -350);
  sunDisc.lookAt(0, 0, 0);
  scene.add(sunDisc);

  return { dome };
}

export function buildFog(scene) {
  scene.fog = new THREE.Fog(0xb8d8e8, 40, 180);
}
