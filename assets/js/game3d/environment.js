import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getHeightAt } from './world.js';
import { loadGLTF } from './model-loader.js';
import { addCircleCollider } from './physics.js';

const ENV_MODELS = {
  tree_a: '/assets/models/tree_a.glb',
  tree_b: '/assets/models/tree_b.glb',
  trees_large: '/assets/models/trees_large.glb',
  trees_medium: '/assets/models/trees_medium.glb',
  rock_a: '/assets/models/rock_a.glb',
  rock_b: '/assets/models/rock_b.glb',
  rock_c: '/assets/models/rock_c.glb',
};

const envLoaded = {};

export async function loadEnvironmentModels() {
  await Promise.all(
    Object.entries(ENV_MODELS).map(async ([key, url]) => {
      envLoaded[key] = await loadGLTF(url);
    })
  );
}

function createInstancedModel(key, scene, instances, castShadow) {
  const gltf = envLoaded[key];
  if (!gltf || instances.length === 0) {
    return;
  }

  const template = gltf.scene;
  template.position.set(0, 0, 0);
  template.rotation.set(0, 0, 0);
  template.scale.set(1, 1, 1);
  template.updateMatrixWorld(true);

  const meshes = [];
  template.traverse(child => {
    if (child.isMesh) {
      meshes.push(child);
    }
  });

  const bbox = new THREE.Box3().setFromObject(template);
  const templateMinY = bbox.min.y;

  const instancedMeshes = meshes.map(mesh => {
    const instMesh = new THREE.InstancedMesh(mesh.geometry, mesh.material, instances.length);
    instMesh.castShadow = castShadow;
    instMesh.receiveShadow = castShadow;
    scene.add(instMesh);
    return { mesh, instMesh };
  });

  const dummy = new THREE.Object3D();
  instances.forEach((inst, index) => {
    const gy = getHeightAt(inst.x, inst.z);
    const yOffset = -templateMinY * inst.scale;

    dummy.position.set(inst.x, gy + yOffset, inst.z);
    dummy.rotation.set(0, inst.rotY, 0);
    dummy.scale.setScalar(inst.scale);
    dummy.updateMatrix();

    instancedMeshes.forEach(({ mesh, instMesh }) => {
      const matrix = dummy.matrix.clone().multiply(mesh.matrixWorld);
      instMesh.setMatrixAt(index, matrix);
    });
  });

  instancedMeshes.forEach(({ instMesh }) => {
    instMesh.instanceMatrix.needsUpdate = true;
  });
}

function renderInstancedGroup(key, scene, instances) {
  if (!instances || instances.length === 0) {
    return;
  }

  const shadowCastList = [];
  const noShadowList = [];

  for (const inst of instances) {
    if (inst.castShadow) {
      shadowCastList.push(inst);
    } else {
      noShadowList.push(inst);
    }
  }

  createInstancedModel(key, scene, shadowCastList, true);
  createInstancedModel(key, scene, noShadowList, false);
}

function collectTree(trunkGeos, canopyGeos, x, z, scale = 1.0) {
  const gy = getHeightAt(x, z);

  const trunkH = (5 + Math.random() * 3) * scale;
  const trunkGeo = new THREE.CylinderGeometry(0.3 * scale, 0.5 * scale, trunkH, 7);
  trunkGeo.applyMatrix4(new THREE.Matrix4().makeTranslation(x, gy + trunkH / 2, z));
  trunkGeos.push(trunkGeo);

  const cone1H = (7 + Math.random() * 4) * scale;
  const cone1R = (2.5 + Math.random() * 1) * scale;
  const cone1Geo = new THREE.ConeGeometry(cone1R, cone1H, 7);
  cone1Geo.applyMatrix4(new THREE.Matrix4().makeTranslation(x, gy + trunkH + cone1H * 0.45, z));
  canopyGeos.push(cone1Geo);

  const cone2H = cone1H * 0.65;
  const cone2Geo = new THREE.ConeGeometry(cone1R * 0.7, cone2H, 7);
  cone2Geo.applyMatrix4(
    new THREE.Matrix4().makeTranslation(x, gy + trunkH + cone1H * 0.85 + cone2H * 0.4, z)
  );
  canopyGeos.push(cone2Geo);
}

function seededRand(seed) {
  const s = Math.sin(seed * 9301 + 49297) * 233280;
  return s - Math.floor(s);
}

export function buildForest(scene) {
  const treeKeys = ['tree_a', 'tree_b'];
  const clusterKeys = ['trees_large', 'trees_medium'];
  const rockKeys = ['rock_a', 'rock_b', 'rock_c'];
  const hasModels = treeKeys.some(k => envLoaded[k]);

  let seed = 0;
  const treeInstances = [];

  for (let i = 0; i < 2500; i++) {
    const rx = -135 + seededRand(seed++) * 270;
    const rz = -135 + seededRand(seed++) * 270;
    const gy = getHeightAt(rx, rz);
    const ldx = rx - 70;
    const ldz = rz - 20;
    if (gy > 3.5 && ldx * ldx + ldz * ldz > 900) {
      treeInstances.push({ x: rx, z: rz, scale: 1.1 });
    }
  }

  const abbeyTrees = [
    [-15, -45],
    [15, -45],
    [-18, -60],
    [18, -60],
    [-12, -75],
    [12, -75],
    [-10, -35],
    [10, -35],
  ];
  for (const [tx, tz] of abbeyTrees) {
    treeInstances.push({ x: tx, z: tz, scale: 0.9 });
  }

  for (let i = 0; i < 20; i++) {
    const rx = -80 + seededRand(seed++) * 50;
    const rz = -110 + seededRand(seed++) * 40;
    if (getHeightAt(rx, rz) < 15) {
      treeInstances.push({ x: rx, z: rz, scale: 1.0 });
    }
  }

  for (let i = 0; i < 25; i++) {
    const angle = seededRand(seed++) * Math.PI * 2;
    const radius = 27 + seededRand(seed++) * 8;
    const tx = 70 + Math.cos(angle) * radius;
    const tz = 20 + Math.sin(angle) * radius;
    if (Math.abs(tz - 20) > 6 && tx < 115) {
      treeInstances.push({ x: tx, z: tz, scale: 1.0 });
    }
  }

  const placements = {
    tree_a: [],
    tree_b: [],
    trees_large: [],
    trees_medium: [],
    rock_a: [],
    rock_b: [],
    rock_c: [],
  };

  if (hasModels) {
    for (const t of treeInstances) {
      const rs = (0.75 + seededRand(seed++) * 0.6) * t.scale;
      const key = treeKeys[Math.floor(seededRand(seed++) * treeKeys.length)];
      const rotY = seededRand(seed++) * Math.PI * 2;
      const gy = getHeightAt(t.x, t.z);
      const isBoundary = gy > 4.0;

      placements[key].push({
        x: t.x,
        z: t.z,
        scale: rs * 6,
        rotY,
        castShadow: !isBoundary,
      });

      if (!isBoundary) {
        addCircleCollider(t.x, t.z, 0.8 * rs);
      }
    }
  } else {
    const trunkGeos = [];
    const canopyGeos = [];
    for (const t of treeInstances) {
      const rs = (0.75 + seededRand(seed++) * 0.6) * t.scale;
      collectTree(trunkGeos, canopyGeos, t.x, t.z, rs);
      if (getHeightAt(t.x, t.z) <= 4.0) {
        addCircleCollider(t.x, t.z, 0.6 * rs);
      }
    }
    if (trunkGeos.length > 0) {
      const trunkMesh = new THREE.Mesh(
        mergeGeometries(trunkGeos, false),
        new THREE.MeshLambertMaterial({ color: 0x4a2e12 })
      );
      trunkMesh.castShadow = true;
      scene.add(trunkMesh);
      trunkGeos.forEach(g => g.dispose());
    }
    if (canopyGeos.length > 0) {
      const canopyMesh = new THREE.Mesh(
        mergeGeometries(canopyGeos, false),
        new THREE.MeshLambertMaterial({ color: 0x2a5820 })
      );
      canopyMesh.castShadow = true;
      scene.add(canopyMesh);
      canopyGeos.forEach(g => g.dispose());
    }
  }

  if (envLoaded.trees_large) {
    const clusterPositions = [
      [-90, -90],
      [-60, -100],
      [90, -80],
      [100, 70],
      [-80, 80],
      [50, 90],
      [-100, -20],
      [110, 0],
    ];
    for (const [cx, cz] of clusterPositions) {
      const key = clusterKeys[Math.abs(cx + cz) % clusterKeys.length];
      placements[key].push({
        x: cx,
        z: cz,
        scale: 8,
        rotY: seededRand(cx * 7 + cz) * Math.PI * 2,
        castShadow: false,
      });
    }
  }

  if (envLoaded.rock_a) {
    let rseed = 1000;
    const rockInstances = [];

    for (let i = 0; i < 50; i++) {
      const rx = -120 + seededRand(rseed++) * 240;
      const rz = -120 + seededRand(rseed++) * 240;
      const gy = getHeightAt(rx, rz);
      if (gy > 5 && gy < 16) {
        rockInstances.push([rx, rz]);
      }
    }

    for (let i = 0; i < 15; i++) {
      const angle = seededRand(rseed++) * Math.PI * 2;
      const radius = 25 + seededRand(rseed++) * 4;
      const rx = 70 + Math.cos(angle) * radius;
      const rz = 20 + Math.sin(angle) * radius;
      if (Math.abs(rz - 20) > 6 && rx < 115) {
        rockInstances.push([rx, rz]);
      }
    }

    for (const [rx, rz] of rockInstances) {
      const key = rockKeys[Math.floor(seededRand(rseed++) * rockKeys.length)];
      const rs = 3 + seededRand(rseed++) * 5;
      const gy = getHeightAt(rx, rz);

      placements[key].push({
        x: rx,
        z: rz,
        scale: rs,
        rotY: seededRand(rseed++) * Math.PI * 2,
        castShadow: gy <= 5.0,
      });
    }
  }

  if (hasModels) {
    Object.keys(placements).forEach(key => {
      renderInstancedGroup(key, scene, placements[key]);
    });
  }
}

export function buildRiver(scene) {
  const waterMat = new THREE.MeshLambertMaterial({
    color: 0x1a5080,
    transparent: true,
    opacity: 0.78,
  });

  const lakeGeo = new THREE.CircleGeometry(26, 36);
  lakeGeo.rotateX(-Math.PI / 2);
  const lake = new THREE.Mesh(lakeGeo, waterMat);
  lake.scale.set(1.1, 1, 0.85);
  lake.position.set(70, -0.2, 20);
  lake.receiveShadow = true;
  scene.add(lake);

  const dockWoodMat = new THREE.MeshLambertMaterial({ color: 0x6a4a2a });
  const dock = new THREE.Mesh(new THREE.BoxGeometry(8, 0.3, 3), dockWoodMat);
  dock.position.set(46, 0.1, 20);
  dock.receiveShadow = true;
  scene.add(dock);

  const postGeo = new THREE.CylinderGeometry(0.15, 0.15, 2.5);
  const post1 = new THREE.Mesh(postGeo, dockWoodMat);
  post1.position.set(49, -1.0, 18.6);
  const post2 = new THREE.Mesh(postGeo, dockWoodMat);
  post2.position.set(49, -1.0, 21.4);
  scene.add(post1, post2);
}
