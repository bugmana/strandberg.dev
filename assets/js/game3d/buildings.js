import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getHeightAt } from './world.js';
import { loadGLTF } from './model-loader.js';
import { addBoxCollider, addCircleCollider } from './physics.js';

const MODELS = {
  church: '/assets/models/church.glb',
  tavern: '/assets/models/tavern.glb',
  barracks: '/assets/models/barracks.glb',
  tower_a: '/assets/models/tower_a.glb',
  tower_b: '/assets/models/tower_b.glb',
  well: '/assets/models/well.glb',
  castle: '/assets/models/castle.glb',
  home_a: '/assets/models/home_a.glb',
  home_b: '/assets/models/home_b.glb',
  blacksmith: '/assets/models/blacksmith.glb',
  fence_stone: '/assets/models/fence_stone.glb',
  fence_stone_gate: '/assets/models/fence_stone_gate.glb',
  fence_wood: '/assets/models/fence_wood.glb',
  barrel: '/assets/models/barrel.glb',
};

const loaded = {};

export async function loadBuildingModels() {
  await Promise.all(
    Object.entries(MODELS).map(async ([key, url]) => {
      loaded[key] = await loadGLTF(url);
    })
  );
}

function placeModel(key, scene, x, z, scale = 1, rotY = 0, colliderInset = null, centerXZ = false) {
  const gltf = loaded[key];
  if (!gltf) {
    return null;
  }
  const model = gltf.scene.clone(true);
  model.scale.setScalar(scale);
  model.rotation.y = rotY;
  model.position.set(0, 0, 0);
  model.updateMatrixWorld(true);

  const bbox = new THREE.Box3().setFromObject(model);
  const gy = getHeightAt(x, z);

  let posX = x;
  let posZ = z;
  if (centerXZ) {
    const center = new THREE.Vector3();
    bbox.getCenter(center);
    posX = x - center.x;
    posZ = z - center.z;
  }

  model.position.set(posX, gy - bbox.min.y, posZ);
  model.traverse(c => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  scene.add(model);

  if (colliderInset !== null) {
    model.updateMatrixWorld(true);
    const worldBox = new THREE.Box3().setFromObject(model);
    let xMin = worldBox.min.x;
    let xMax = worldBox.max.x;
    let zMin = worldBox.min.z;
    let zMax = worldBox.max.z;

    if (colliderInset > 0) {
      const w = xMax - xMin;
      const d = zMax - zMin;
      xMin += w * colliderInset;
      xMax -= w * colliderInset;
      zMin += d * colliderInset;
      zMax -= d * colliderInset;
    }
    addBoxCollider(xMin, xMax, zMin, zMax);
  }

  return model;
}

function placeInstancedModel(key, scene, instances) {
  const gltf = loaded[key];
  if (!gltf || instances.length === 0) {
    return;
  }
  const template = gltf.scene;
  template.position.set(0, 0, 0);
  template.rotation.set(0, 0, 0);
  template.scale.set(1, 1, 1);
  template.updateMatrixWorld(true);

  const bbox = new THREE.Box3().setFromObject(template);
  const center = new THREE.Vector3();
  bbox.getCenter(center);

  const meshes = [];
  template.traverse(c => {
    if (c.isMesh) {
      meshes.push(c);
    }
  });

  const instancedMeshes = meshes.map(mesh => {
    const inst = new THREE.InstancedMesh(mesh.geometry, mesh.material, instances.length);
    inst.castShadow = true;
    inst.receiveShadow = true;
    scene.add(inst);
    return { mesh, inst };
  });

  const dummy = new THREE.Object3D();
  instances.forEach((item, index) => {
    const gy = getHeightAt(item.x, item.z);
    dummy.position.set(
      item.x - center.x * item.scale,
      gy - bbox.min.y * item.scale,
      item.z - center.z * item.scale
    );
    dummy.rotation.set(0, item.rotY, 0);
    dummy.scale.setScalar(item.scale);
    dummy.updateMatrix();

    for (const { mesh, inst } of instancedMeshes) {
      inst.setMatrixAt(index, dummy.matrix.clone().multiply(mesh.matrixWorld));
    }
  });

  for (const { inst } of instancedMeshes) {
    inst.instanceMatrix.needsUpdate = true;
  }
}

export function buildAbbey(scene) {
  const AX = 0;
  const AZ = -60;
  placeModel('church', scene, AX, AZ, 14, 0, 0.08);

  const segmentWidth = 6.92;
  const backZ = AZ - 20;
  for (let i = 0; i < 5; i++) {
    const segmentX = AX + (i - 2) * segmentWidth;
    placeModel(
      i === 2 ? 'fence_stone_gate' : 'fence_stone',
      scene,
      segmentX,
      backZ,
      6,
      Math.PI / 2,
      0.0,
      true
    );
  }

  const leftX = AX - 2.5 * segmentWidth;
  const rightX = AX + 2.5 * segmentWidth;
  placeModel('fence_stone', scene, leftX, backZ + 0.5 * segmentWidth, 6, 0, 0.0, true);
  placeModel('fence_stone', scene, leftX, backZ + 1.5 * segmentWidth, 6, 0, 0.0, true);
  placeModel('fence_stone', scene, rightX, backZ + 0.5 * segmentWidth, 6, 0, 0.0, true);
  placeModel('fence_stone', scene, rightX, backZ + 1.5 * segmentWidth, 6, 0, 0.0, true);
}

export function buildInn(scene) {
  placeModel('tavern', scene, -22, 5, 10, Math.PI / 2, 0.08);

  placeModel('barrel', scene, -12, -2, 4, 0.2);
  placeModel('barrel', scene, -10, -1, 4, -0.4);
  placeModel('barrel', scene, -11, -4, 4, 1.1);

  if (loaded.blacksmith) {
    placeModel('blacksmith', scene, 22, 5, 8, -Math.PI / 2, 0.08);
  } else {
    placeModel('castle', scene, 22, 5, 6, -Math.PI / 2, 0.08);
  }
}

export function buildBarracks(scene) {
  if (loaded.barracks) {
    placeModel('barracks', scene, 22, 40, 8, -Math.PI / 2, 0.08);
  } else {
    placeModel('castle', scene, 22, 40, 6, -Math.PI / 2, 0.08);
  }

  placeModel('home_a', scene, -22, 40, 8, Math.PI / 2, 0.08);
  placeModel('home_b', scene, 50, 45, 8, Math.PI / 2 - 0.5, 0.08);

  // Instanced southern defense fences at z = 60
  const FENCE_Z = 60;
  const FENCE_SCALE = 5.5;
  const FENCE_STEP = 5.3;
  const fenceInstances = [];

  for (let fx = -120; fx <= -7; fx += FENCE_STEP) {
    if (getHeightAt(fx, FENCE_Z) <= 6.0) {
      fenceInstances.push({ x: fx, z: FENCE_Z, scale: FENCE_SCALE, rotY: Math.PI / 2 });
    }
  }
  for (let fx = 7; fx <= 120; fx += FENCE_STEP) {
    if (getHeightAt(fx, FENCE_Z) <= 6.0) {
      fenceInstances.push({ x: fx, z: FENCE_Z, scale: FENCE_SCALE, rotY: Math.PI / 2 });
    }
  }
  placeInstancedModel('fence_wood', scene, fenceInstances);

  addBoxCollider(-122.5, -5.5, FENCE_Z - 1.0, FENCE_Z + 1.0);
  addBoxCollider(5.5, 122.5, FENCE_Z - 1.0, FENCE_Z + 1.0);

  placeModel('tower_a', scene, -10.5, FENCE_Z, 10, 0, null, true);
  placeModel('tower_b', scene, 10.5, FENCE_Z, 10, 0, null, true);
}

export function buildVineyards(scene) {
  placeModel('well', scene, -6, 20, 5, 0);
  addCircleCollider(-6, 20, 1.8);
  placeModel('barrel', scene, 18, 35, 4, 0);
}

function createRoadRibbon(width, length, segs, mapPoint) {
  const geo = new THREE.PlaneGeometry(width, length, 4, segs);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i);
    const v = pos.getZ(i);
    const [wx, wz] = mapPoint(u, v);
    pos.setXYZ(i, wx, getHeightAt(wx, wz) + 0.06, wz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function buildRoad(scene) {
  // North-South road: z from -55 to 95 (length 150, centered at z = 20)
  const nsGeo = createRoadRibbon(8, 150, 48, (u, v) => {
    const wz = 20 + v;
    const wave = Math.sin((wz + 55) * 0.017) * 1.5;
    return [u + wave, wz];
  });

  // East-West road: x from -75 to 42 (stops short of Crystal Lake basin)
  const ewGeo = createRoadRibbon(8, 117, 36, (u, v) => {
    const wx = -16.5 + v;
    const wave = Math.sin((wx + 75) * 0.017) * 1.5;
    return [wx, 20 + wave - u];
  });

  const merged = mergeGeometries([nsGeo, ewGeo], false);
  nsGeo.dispose();
  ewGeo.dispose();

  const roadMesh = new THREE.Mesh(
    merged,
    new THREE.MeshLambertMaterial({ color: 0x7a7060 })
  );
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);
}
