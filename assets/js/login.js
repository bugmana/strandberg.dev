import * as THREE from 'three';

// ── Three.js night landscape background ──────────────────────────────────────

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.domElement.id = 'bg-canvas';
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03050e);
scene.fog = new THREE.FogExp2(0x04060f, 0.006);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(0, 6, 18);
camera.lookAt(0, 5, -80);

// ── Lighting ─────────────────────────────────────────────────────────────────
scene.add(new THREE.AmbientLight(0x1a1e38, 1.0));

const moonLight = new THREE.DirectionalLight(0x8090b8, 0.55);
moonLight.position.set(-40, 90, -80);
scene.add(moonLight);

// ── Sky dome (vertex-colour gradient) ────────────────────────────────────────
{
  const geo = new THREE.SphereGeometry(700, 28, 16);
  geo.scale(-1, 1, 1);
  const posAttr = geo.attributes.position;
  const cols = new Float32Array(posAttr.count * 3);
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i) / 700;
    const t = Math.max(0, y);
    cols[i * 3] = 0.024 * (1 - t) + 0.008 * t;
    cols[i * 3 + 1] = 0.043 * (1 - t) + 0.016 * t;
    cols[i * 3 + 2] = 0.094 * (1 - t) + 0.031 * t;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  scene.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
}

// ── Ground plane ─────────────────────────────────────────────────────────────
{
  const geo = new THREE.PlaneGeometry(1000, 800, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x0a1507 }));
  mesh.position.y = -1.5;
  scene.add(mesh);
}

// ── Moon ─────────────────────────────────────────────────────────────────────
{
  const moonMesh = new THREE.Mesh(
    new THREE.CircleGeometry(14, 36),
    new THREE.MeshBasicMaterial({ color: 0xc8d8ec, fog: false })
  );
  moonMesh.position.set(-70, 95, -300);
  moonMesh.lookAt(camera.position);
  scene.add(moonMesh);

  const coreMesh = new THREE.Mesh(
    new THREE.CircleGeometry(9, 32),
    new THREE.MeshBasicMaterial({ color: 0xe8f0f8, fog: false })
  );
  coreMesh.position.copy(moonMesh.position);
  coreMesh.position.z += 0.5;
  coreMesh.lookAt(camera.position);
  scene.add(coreMesh);

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({ color: 0x5060a0, transparent: true, opacity: 0.08, fog: false })
  );
  glow.scale.set(110, 110, 1);
  glow.position.copy(moonMesh.position);
  scene.add(glow);
}

// ── Stars ────────────────────────────────────────────────────────────────────
{
  const N = 1400;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(1 - Math.random());
    const r = 690;
    pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    pos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 15;
    pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(
    new THREE.Points(
      geo,
      new THREE.PointsMaterial({
        color: 0xe0e8ff,
        size: 1.6,
        sizeAttenuation: false,
        fog: false,
        transparent: true,
        opacity: 0.88,
      })
    )
  );
}

// ── Instanced hill silhouettes ───────────────────────────────────────────────
function seeded(s) {
  const v = Math.sin(s * 9301 + 49297) * 233280;
  return v - Math.floor(v);
}

{
  const hillGeo = new THREE.SphereGeometry(1, 14, 10);
  const hillDummy = new THREE.Object3D();

  const makeHillLayer = (zDepth, baseY, color, count) => {
    const inst = new THREE.InstancedMesh(
      hillGeo,
      new THREE.MeshBasicMaterial({ color, fog: false }),
      count
    );
    const xSpread = 500;
    for (let i = 0; i < count; i++) {
      const x = -xSpread / 2 + (i / (count - 1)) * xSpread;
      const height = 14 + seeded(i * 5 + zDepth * 0.1) * 28;
      const radius = 28 + seeded(i * 5 + zDepth * 0.1 + 1) * 52;
      const xOff = (seeded(i * 5 + 2) - 0.5) * 60;
      hillDummy.position.set(x + xOff, baseY - radius * 0.68, zDepth);
      hillDummy.scale.set(radius, height, radius * 1.2);
      hillDummy.updateMatrix();
      inst.setMatrixAt(i, hillDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    scene.add(inst);
  };

  makeHillLayer(-400, -1.5, 0x050b06, 14);
  makeHillLayer(-280, -1.5, 0x040a04, 11);
  makeHillLayer(-180, -1.5, 0x050e05, 9);
  makeHillLayer(-100, -1.5, 0x060f07, 7);
}

// ── Instanced tree silhouettes ───────────────────────────────────────────────
{
  const TREE_COUNT = 70;
  const trunkGeo = new THREE.CylinderGeometry(0.12, 0.2, 3.5, 5);
  const c1Geo = new THREE.ConeGeometry(2.2, 7, 6);
  const c2Geo = new THREE.ConeGeometry(1.5, 5, 6);
  const treeMat = new THREE.MeshBasicMaterial({ color: 0x030803, fog: false });

  const trunks = new THREE.InstancedMesh(trunkGeo, treeMat, TREE_COUNT);
  const canopies1 = new THREE.InstancedMesh(c1Geo, treeMat, TREE_COUNT);
  const canopies2 = new THREE.InstancedMesh(c2Geo, treeMat, TREE_COUNT);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < TREE_COUNT; i++) {
    const x = -150 + seeded(i * 3 + 200) * 300;
    const z = -250 + seeded(i * 3 + 201) * 175;
    const s = 0.45 + seeded(i * 3 + 202) * 1.1;

    dummy.scale.setScalar(s);
    dummy.position.set(x, 1.75 * s - 1.5, z);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 6.5 * s - 1.5, z);
    dummy.updateMatrix();
    canopies1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 10.5 * s - 1.5, z);
    dummy.updateMatrix();
    canopies2.setMatrixAt(i, dummy.matrix);
  }

  trunks.instanceMatrix.needsUpdate = true;
  canopies1.instanceMatrix.needsUpdate = true;
  canopies2.instanceMatrix.needsUpdate = true;
  scene.add(trunks, canopies1, canopies2);
}

// ── Fireflies ────────────────────────────────────────────────────────────────
const FF_COUNT = 90;
const ffPosArr = new Float32Array(FF_COUNT * 3);
const ffState = [];
for (let i = 0; i < FF_COUNT; i++) {
  ffPosArr[i * 3] = (seeded(i * 3 + 400) - 0.5) * 110;
  ffPosArr[i * 3 + 1] = seeded(i * 3 + 401) * 22 - 1.5;
  ffPosArr[i * 3 + 2] = -18 - seeded(i * 3 + 402) * 90;
  ffState.push({
    vy: 0.48 + seeded(i * 3 + 400) * 1.08,
    phase: seeded(i + 500) * Math.PI * 2,
  });
}
const ffGeo = new THREE.BufferGeometry();
ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPosArr, 3));
scene.add(
  new THREE.Points(
    ffGeo,
    new THREE.PointsMaterial({
      color: 0xffcc40,
      size: 3.2,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0.55,
      fog: false,
    })
  )
);

// ── Camera slow pan ──────────────────────────────────────────────────────────
const clock = new THREE.Clock();
let panAngle = 0;

function animate() {
  requestAnimationFrame(animate);

  if (document.hidden) {
    clock.getDelta();
    return;
  }

  const delta = Math.min(clock.getDelta(), 0.1);

  panAngle += 0.0036 * delta;
  camera.position.x = Math.sin(panAngle) * 28;
  camera.position.y = 6 + Math.sin(panAngle * 0.4) * 0.8;
  camera.lookAt(Math.sin(panAngle * 0.6) * 10, 5, -80);

  const pa = ffGeo.attributes.position;
  for (let i = 0; i < FF_COUNT; i++) {
    const st = ffState[i];
    st.phase += 0.72 * delta;
    pa.array[i * 3] += Math.sin(st.phase) * 1.08 * delta;
    pa.array[i * 3 + 1] += st.vy * delta;
    pa.array[i * 3 + 2] += Math.cos(st.phase * 0.8) * 0.48 * delta;
    if (pa.array[i * 3 + 1] > 24) {
      pa.array[i * 3] = (Math.random() - 0.5) * 110;
      pa.array[i * 3 + 1] = -1.5;
      pa.array[i * 3 + 2] = -18 - Math.random() * 90;
    }
  }
  pa.needsUpdate = true;

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

animate();

// ── Play button ──────────────────────────────────────────────────────────────
const playBtn = document.getElementById('play-btn');
const fadeOverlay = document.getElementById('fade-overlay');
const resumeLink = document.querySelector('.login-footer a');

playBtn.addEventListener('click', () => {
  playBtn.disabled = true;
  fadeOverlay.classList.add('fading');
  setTimeout(() => {
    window.location.href = '/world/';
  }, 450);
});

window.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && document.activeElement !== resumeLink) {
    if (!playBtn.disabled) {
      e.preventDefault();
      playBtn.click();
    }
  }
});

// ── Fetch latest commit hash ─────────────────────────────────────────────────
async function initCommitVersion() {
  const versionLink = document.getElementById('version-link');
  if (!versionLink) {
    return;
  }
  try {
    const res = await fetch('https://api.github.com/repos/bugmana/strandberg.dev/commits/main');
    if (res.ok) {
      const data = await res.json();
      const shortSha = data.sha ? data.sha.substring(0, 7) : null;
      if (shortSha) {
        versionLink.textContent = `Commit ${shortSha}`;
        versionLink.href =
          data.html_url || `https://github.com/bugmana/strandberg.dev/commit/${data.sha}`;
      }
    }
  } catch {
    // Graceful fallback to build-time link
  }
}

initCommitVersion();
