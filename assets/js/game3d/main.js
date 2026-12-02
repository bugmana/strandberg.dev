import * as THREE from 'three';
import { ZONE_DEFS, INTERACT_RANGE, TARGET_LEASH, isTouchDevice } from './config.js';
import { buildTerrain, buildLighting, buildSky, buildFog, updateSunShadow } from './world.js';
import {
  buildAbbey,
  buildInn,
  buildBarracks,
  buildVineyards,
  buildRoad,
  loadBuildingModels,
} from './buildings.js';
import { buildForest, buildRiver, loadEnvironmentModels } from './environment.js';
import { createNPCs } from './npcs.js';
import { Player3D } from './player.js';
import { ThirdPersonCamera } from './camera.js';
import { HUD3D } from './hud.js';
import { input, initMobileControls } from './input.js';
import { clearColliders } from './physics.js';

const container = document.getElementById('renderer-container');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.3, 1000);

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

const hud = new HUD3D();
let sunLight = null;

function tick() {
  return new Promise(r => setTimeout(r, 0));
}

async function buildWorld() {
  clearColliders();
  hud.setLoadingProgress(5, 'Initializing...');

  buildFog(scene);
  buildSky(scene);
  const lighting = buildLighting(scene);
  sunLight = lighting.sun;
  hud.setLoadingProgress(15, 'Building terrain...');

  buildTerrain(scene);
  hud.setLoadingProgress(25, 'Loading world assets...');

  await Promise.all([loadBuildingModels(), loadEnvironmentModels()]);
  hud.setLoadingProgress(55, 'Placing landmarks...');

  await tick();
  buildRoad(scene);
  buildAbbey(scene);
  buildInn(scene);
  buildBarracks(scene);
  buildVineyards(scene);
  hud.setLoadingProgress(75, 'Populating forest...');

  await tick();
  buildRiver(scene);
  buildForest(scene);
  hud.setLoadingProgress(85, 'Loading character...');
}

function getZone(px, pz) {
  for (const z of ZONE_DEFS) {
    if (px >= z.xMin && px <= z.xMax && pz >= z.zMin && pz <= z.zMax) {
      return z.name;
    }
  }
  return 'Elwynn Forest';
}

(async () => {
  await buildWorld();

  const player = new Player3D(scene);
  const npcs = createNPCs(scene);

  initMobileControls();
  const isMobile = isTouchDevice();
  hud.player = player;
  player.loadProgress(hud);

  await player.initModel();
  hud.setLoadingProgress(98, 'Entering Elwynn Forest...');

  // Stream NPC models in the background after entering
  npcs.forEach(npc => npc.initModel());

  let targetNPC = null;
  let interactCooldown = 0;

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  const pickNPC = (clientX, clientY) => {
    mouse.x = (clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const hits = raycaster.intersectObjects(
      npcs.map(n => n.group),
      true
    );
    if (hits.length === 0) {
      return null;
    }
    let curr = hits[0].object;
    while (curr) {
      const found = npcs.find(n => n.group === curr);
      if (found) {
        return found;
      }
      curr = curr.parent;
    }
    return null;
  };

  const interactWithNPC = npc => {
    if (!npc || npc.isDead || interactCooldown > 0) {
      return;
    }
    interactCooldown = 0.4;
    if (targetNPC !== npc) {
      targetNPC = npc;
      hud.setTarget(npc);
    }

    const line = npc.getNextDialogue();
    if (npc.hostile) {
      player.playAttackAnimation();
      const dmg = 5 + Math.floor(Math.random() * 5);
      hud.addChat(`You hit ${npc.name} for ${dmg} damage!`, 'sys');
      npc.takeDamage(dmg, player, hud);
      hud.addChat(`${npc.name}: "${line}"`);
      hud.spawnSpeechBubble(npc.id, npc.group, line);
    } else {
      player.talkToNpc(npc.id, npc.name, hud);
      hud.showDialogue(npc.name, line);
      hud.addChat(`${npc.name}: "${line}"`);
      hud.spawnSpeechBubble(npc.id, npc.group, line);
    }
  };

  const camCtrl = new ThirdPersonCamera(camera, player, renderer.domElement, {
    onLeftClick: (x, y) => {
      const found = pickNPC(x, y);
      targetNPC = found;
      hud.setTarget(found);
    },
    onRightClick: (x, y) => {
      const found = pickNPC(x, y);
      if (!found) {
        return;
      }
      targetNPC = found;
      hud.setTarget(found);
      if (found.distanceTo(player.position) <= INTERACT_RANGE) {
        interactWithNPC(found);
      } else {
        hud.addChat(`${found.name} is too far away.`, 'err');
      }
    },
  });

  hud.updatePlayer(player.hp, player.maxHp, player.mp, player.maxMp);
  let currentZone = getZone(player.position.x, player.position.z);
  hud.showZone(currentZone, 'Elwynn Forest');
  player.discoverZone(currentZone, hud);
  hud.addChat('Welcome to Elwynn Forest.', 'sys');

  player.update(input, 0, hud);
  camCtrl.update(input, 0);
  updateSunShadow(sunLight, player.position);
  renderer.render(scene, camera);

  hud.setLoadingProgress(100, 'Ready');
  await tick();
  hud.hideLoading();

  let tabIndex = 0;
  window.addEventListener('keydown', e => {
    if (hud.isChatInputActive) {
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const alive = npcs.filter(n => !n.isDead);
      if (alive.length === 0) {
        return;
      }
      alive.sort((a, b) => a.distanceTo(player.position) - b.distanceTo(player.position));
      tabIndex = (tabIndex + 1) % alive.length;
      targetNPC = alive[tabIndex];
      hud.setTarget(targetNPC);
    } else if (e.key === 'Escape') {
      if (hud.isDialogueOpen) {
        hud.closeDialogue();
      } else {
        targetNPC = null;
        hud.setTarget(null);
      }
    }
  });

  const clock = new THREE.Clock();
  let frameTick = 0;

  function animate() {
    requestAnimationFrame(animate);

    if (document.hidden) {
      clock.getDelta();
      return;
    }

    const delta = Math.min(clock.getDelta(), 0.1);

    input.cameraYaw = camCtrl.yaw;
    input.isSteering = camCtrl.isSteering || isMobile;
    input.isMobile = isMobile;

    player.update(input, delta, hud);
    camCtrl.update(input, delta);
    updateSunShadow(sunLight, player.position);

    for (const npc of npcs) {
      npc.update(delta, player, hud);
    }

    if (++frameTick % 10 === 0) {
      const zone = getZone(player.position.x, player.position.z);
      if (zone !== currentZone) {
        currentZone = zone;
        hud.showZone(zone, 'Elwynn Forest');
        hud.addChat(`Entered ${zone}.`, 'sys');
        player.discoverZone(zone, hud);
      }
    }

    let nearest = null;
    let nearestDist = Infinity;
    for (const npc of npcs) {
      if (npc.isDead) {
        continue;
      }
      const d = npc.distanceTo(player.position);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = npc;
      }
    }

    if (targetNPC && (targetNPC.isDead || targetNPC.distanceTo(player.position) > TARGET_LEASH)) {
      targetNPC = null;
      hud.setTarget(null);
    }

    const canInteract = Boolean(nearest && nearestDist < INTERACT_RANGE && !hud.isDialogueOpen);
    hud.showInteractPrompt(canInteract, Boolean(nearest?.hostile));

    if (interactCooldown > 0) {
      interactCooldown -= delta;
    }

    if (input.interact) {
      input.interact = false;
      if (hud.isDialogueOpen) {
        hud.closeDialogue();
      } else if (canInteract) {
        interactWithNPC(nearest);
      }
    }

    if (input.actionSlot > 0) {
      const action = hud.triggerAction(input.actionSlot - 1);
      if (action) {
        player.performAction(action, hud, targetNPC);
      }
      input.actionSlot = 0;
    }

    hud.updateCooldowns(delta);
    hud.drawMinimap(player.position, player.group.rotation.y, npcs);
    hud.updateSpeechBubbles(camera);

    renderer.render(scene, camera);
  }

  animate();
})();
