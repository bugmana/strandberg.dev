import * as THREE from 'three';
import { PLAY_BOUND, MAX_LEVEL, PLAYER_HEIGHT, INTERACT_RANGE } from './config.js';
import { getHeightAt } from './world.js';
import { loadGLTF, findClip, cloneModel, playOneShotClip } from './model-loader.js';
import { resolveCollisions } from './physics.js';
import { loadProgress, saveProgress } from './storage.js';
import { playLevelUpChime } from './audio.js';
import { EffectsManager } from './effects.js';

const PLAYER_SPEED = 8.0;
const PLAYER_RUN_MULT = 1.85;

export class Player3D {
  constructor(scene) {
    this.hp = 100;
    this.maxHp = 100;
    this.mp = 100;
    this.maxMp = 100;
    this.level = 1;
    this.xp = 0;
    this.maxXp = 400;

    this.discoveredZones = [];
    this.talkedNpcs = [];

    this._mixer = null;
    this._animations = null;
    this._idleAction = null;
    this._walkAction = null;
    this._runAction = null;
    this._deathAction = null;
    this._isMoving = false;
    this._isRunning = false;
    this._isMovingForwardOrBack = false;

    this._boxGroup = new THREE.Group();
    this.group = new THREE.Group();
    this.group.position.set(0, getHeightAt(0, -45), -45);
    scene.add(this.group);

    this._buildFallbackMesh();
    this.group.add(this._boxGroup);

    this._effects = new EffectsManager(this.group);

    this.velocityY = 0;
    this.isGrounded = true;
  }

  get position() {
    return this.group.position;
  }

  get isMovingForwardOrBack() {
    return this._isMovingForwardOrBack;
  }

  _buildFallbackMesh() {
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 1.6, 8),
      new THREE.MeshLambertMaterial({ color: 0x3860c0 })
    );
    body.position.y = 0.8;
    body.castShadow = true;

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.35, 10, 8),
      new THREE.MeshLambertMaterial({ color: 0xe8b870 })
    );
    head.position.y = 1.88;
    head.castShadow = true;

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.45, 10),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;

    this._boxGroup.add(body, head, shadow);
  }

  async initModel() {
    const gltf = await loadGLTF('/assets/models/knight.glb');
    if (!gltf) {
      return;
    }

    this._boxGroup.visible = false;
    const model = cloneModel(gltf);

    const bbox = new THREE.Box3().setFromObject(model);
    const scale = PLAYER_HEIGHT / (bbox.max.y - bbox.min.y);
    model.scale.setScalar(scale);
    model.position.y = -bbox.min.y * scale;
    model.traverse(c => {
      if (c.isMesh) {
        c.castShadow = true;
      }
    });
    this.group.add(model);

    if (gltf.animations && gltf.animations.length > 0) {
      this._mixer = new THREE.AnimationMixer(model);
      this._animations = gltf.animations;

      const idleClip = findClip(gltf.animations, 'Idle', 'Unarmed_Idle');
      const walkClip = findClip(gltf.animations, 'Walking_A', 'Running_A');
      const runClip = findClip(gltf.animations, 'Running_A', 'Walking_A');

      if (idleClip) {
        this._idleAction = this._mixer.clipAction(idleClip);
        this._idleAction.play();
      }
      if (walkClip) {
        this._walkAction = this._mixer.clipAction(walkClip);
        this._walkAction.setEffectiveWeight(0);
        this._walkAction.play();
      }
      if (runClip && runClip !== walkClip) {
        this._runAction = this._mixer.clipAction(runClip);
        this._runAction.setEffectiveWeight(0);
        this._runAction.play();
      }
    }
  }

  playAttackAnimation() {
    playOneShotClip(this._mixer, this._animations, [
      '1H_Melee_Attack_Slice_Diagonal',
      '1H_Melee_Attack_Chop',
    ]);
  }

  performAction(action, hud, targetNPC) {
    if (this.hp <= 0) {
      return;
    }
    const levelMult = 1 + (this.level - 1) * 0.15;

    if (action.type === 'heal') {
      const baseHeal =
        action.minHeal + Math.floor(Math.random() * (action.maxHeal - action.minHeal + 1));
      const heal = Math.floor(baseHeal * levelMult);
      this.hp = Math.min(this.maxHp, this.hp + heal);
      hud.updatePlayer(this.hp, this.maxHp, this.mp, this.maxMp);
      hud.addChat(`${action.name} restores ${heal} health. (${this.hp}/${this.maxHp})`, 'sys');
      playOneShotClip(this._mixer, this._animations, ['Spellcast_Raise']);
      return;
    }

    if (action.id === 'mortal_strike') {
      playOneShotClip(this._mixer, this._animations, [
        '1H_Melee_Attack_Chop',
        '1H_Melee_Attack_Slice_Diagonal',
      ]);
    } else {
      this.playAttackAnimation();
    }

    if (!targetNPC || !targetNPC.hostile || targetNPC.isDead) {
      hud.addChat('No hostile target selected.', 'sys');
      return;
    }

    const dist = this.group.position.distanceTo(targetNPC.group.position);
    if (dist > INTERACT_RANGE) {
      hud.addChat('Target is out of range.', 'err');
      return;
    }

    this.mp = Math.max(0, this.mp - action.energy);
    const baseDmg =
      action.minDmg + Math.floor(Math.random() * (action.maxDmg - action.minDmg + 1));
    const dmg = Math.floor(baseDmg * levelMult);
    hud.addChat(`${action.name} hits ${targetNPC.name} for ${dmg} damage!`, 'sys');
    targetNPC.takeDamage(dmg, this, hud);
  }

  takeDamage(amount, attacker, hud) {
    if (this.hp <= 0) {
      return;
    }
    this.hp = Math.max(0, this.hp - amount);
    hud.updatePlayer(this.hp, this.maxHp, this.mp, this.maxMp);
    hud.addChat(`${attacker.name} hits you for ${amount} damage!`, 'err');

    if (this.hp <= 0) {
      this.die(hud);
    }
  }

  die(hud) {
    hud.addChat('You have died.', 'err');

    if (this._idleAction) {
      this._idleAction.setEffectiveWeight(0);
    }
    if (this._walkAction) {
      this._walkAction.setEffectiveWeight(0);
    }
    if (this._runAction) {
      this._runAction.setEffectiveWeight(0);
    }
    this._deathAction = playOneShotClip(this._mixer, this._animations, ['Death_A'], {
      clamp: true,
    });

    hud.showDeathScreen(() => {
      hud.hideDeathScreen();
      if (this._deathAction) {
        this._deathAction.stop();
        this._deathAction = null;
      }
      if (this._idleAction) {
        this._idleAction.setEffectiveWeight(1);
      }
      this._isMoving = false;
      this._isRunning = false;

      this.group.position.set(0, getHeightAt(0, -45), -45);
      this.hp = this.maxHp;
      this.mp = this.maxMp;
      this.velocityY = 0;
      this.isGrounded = true;
      hud.updatePlayer(this.hp, this.maxHp, this.mp, this.maxMp);
      hud.addChat('Resurrected at Northshire Abbey.', 'sys');
    });
  }

  gainXp(amount, hud) {
    if (this.hp <= 0 || this.level >= MAX_LEVEL) {
      return;
    }
    this.xp += amount;

    while (this.xp >= this.maxXp) {
      this.xp -= this.maxXp;
      this.level++;

      if (this.level >= MAX_LEVEL) {
        this.level = MAX_LEVEL;
        this.xp = 0;
        this.maxXp = 0;
      } else {
        this.maxXp = this.level * 400;
      }

      this.hp = this.maxHp;
      this.mp = this.maxMp;
      hud.updatePlayer(this.hp, this.maxHp, this.mp, this.maxMp);
      hud.updatePlayerLevel(this.level);
      hud.addChat(`Level ${this.level} reached!`, 'sys');
      if (this.level === MAX_LEVEL) {
        hud.addChat('Maximum level reached.', 'sys');
      }
      hud.flashLevelUp();
      playLevelUpChime();
      this._effects.spawnLevelUp();

      if (this.level === MAX_LEVEL) {
        break;
      }
    }

    hud.updateXpBar(this.xp, this.maxXp);
    saveProgress({
      level: this.level,
      xp: this.xp,
      zones: this.discoveredZones,
      npcs: this.talkedNpcs,
    });
  }

  loadProgress(hud) {
    const data = loadProgress();
    if (data) {
      if (data.level) {
        this.level = parseInt(data.level, 10) || 1;
      }
      if (this.level >= MAX_LEVEL) {
        this.level = MAX_LEVEL;
        this.xp = 0;
        this.maxXp = 0;
      } else {
        if (data.xp !== undefined) {
          this.xp = parseInt(data.xp, 10) || 0;
        }
        this.maxXp = this.level * 400;
      }
      if (Array.isArray(data.zones)) {
        this.discoveredZones = data.zones;
      }
      if (Array.isArray(data.npcs)) {
        this.talkedNpcs = data.npcs;
      }
    }
    hud.updatePlayerLevel(this.level);
    hud.updateXpBar(this.xp, this.maxXp);
  }

  discoverZone(zone, hud) {
    if (this.discoveredZones.includes(zone)) {
      return;
    }
    this.discoveredZones.push(zone);
    if (this.level < MAX_LEVEL) {
      hud.addChat(`Discovered: ${zone} (+50 XP)`, 'sys');
      this.gainXp(50, hud);
    } else {
      hud.addChat(`Discovered: ${zone}`, 'sys');
      saveProgress({
        level: this.level,
        xp: this.xp,
        zones: this.discoveredZones,
        npcs: this.talkedNpcs,
      });
    }
  }

  talkToNpc(npcId, npcName, hud) {
    if (this.talkedNpcs.includes(npcId)) {
      return;
    }
    this.talkedNpcs.push(npcId);
    if (this.level < MAX_LEVEL) {
      hud.addChat(`Spoke with ${npcName} (+35 XP)`, 'sys');
      this.gainXp(35, hud);
    } else {
      saveProgress({
        level: this.level,
        xp: this.xp,
        zones: this.discoveredZones,
        npcs: this.talkedNpcs,
      });
    }
  }

  update(inputState, delta, hud) {
    this._effects.update(delta);

    if (this.hp <= 0) {
      if (this._mixer) {
        this._mixer.update(delta);
      }
      return;
    }

    if (this.mp < this.maxMp) {
      this.mp = Math.min(this.maxMp, this.mp + 20.0 * delta);
      if (hud) {
        hud.updatePlayer(this.hp, this.maxHp, this.mp, this.maxMp);
      }
    }

    const prevX = this.group.position.x;
    const prevZ = this.group.position.z;
    const {
      forward,
      back,
      turnLeft,
      turnRight,
      strafeLeft,
      strafeRight,
      running,
      isSteering,
      isMobile,
      cameraYaw,
    } = inputState;

    const speed = PLAYER_SPEED * (running ? PLAYER_RUN_MULT : 1.0) * delta;
    let mx = 0;
    let mz = 0;

    if (isSteering) {
      const sLeft = strafeLeft || turnLeft;
      const sRight = strafeRight || turnRight;
      if (forward) {
        mx -= Math.sin(cameraYaw);
        mz -= Math.cos(cameraYaw);
      }
      if (back) {
        mx += Math.sin(cameraYaw);
        mz += Math.cos(cameraYaw);
      }
      if (sLeft) {
        mx -= Math.cos(cameraYaw);
        mz += Math.sin(cameraYaw);
      }
      if (sRight) {
        mx += Math.cos(cameraYaw);
        mz -= Math.sin(cameraYaw);
      }
    } else {
      const turnSpeed = 2.5 * delta;
      if (turnLeft) {
        this.group.rotation.y += turnSpeed;
      }
      if (turnRight) {
        this.group.rotation.y -= turnSpeed;
      }

      const rotY = this.group.rotation.y;
      if (forward) {
        mx += Math.sin(rotY);
        mz += Math.cos(rotY);
      }
      if (back) {
        mx -= Math.sin(rotY);
        mz -= Math.cos(rotY);
      }
      if (strafeLeft) {
        mx += Math.cos(rotY);
        mz -= Math.sin(rotY);
      }
      if (strafeRight) {
        mx -= Math.cos(rotY);
        mz += Math.sin(rotY);
      }
    }

    const wasMoving = this._isMoving;
    const moving = mx !== 0 || mz !== 0;
    this._isMoving = moving;
    this._isMovingForwardOrBack = moving && (forward || back);

    if (moving) {
      const len = Math.sqrt(mx * mx + mz * mz);
      mx = (mx / len) * speed;
      mz = (mz / len) * speed;

      this.group.position.x = Math.max(-PLAY_BOUND, Math.min(PLAY_BOUND, this.group.position.x + mx));
      this.group.position.z = Math.max(-PLAY_BOUND, Math.min(PLAY_BOUND, this.group.position.z + mz));

      resolveCollisions(this.group.position, 0.6);

      if (getHeightAt(this.group.position.x, this.group.position.z) > 4.0) {
        this.group.position.x = prevX;
        this.group.position.z = prevZ;
      }

      if (isSteering) {
        this.group.rotation.y = isMobile ? Math.atan2(mx, mz) : cameraYaw + Math.PI;
      }
    }

    const terrainY = getHeightAt(this.group.position.x, this.group.position.z);

    if (inputState.jump && this.isGrounded) {
      this.velocityY = 8.5;
      this.isGrounded = false;
      playOneShotClip(this._mixer, this._animations, ['Jump_Start']);
    }

    if (!this.isGrounded) {
      this.velocityY -= 22.0 * delta;
      this.group.position.y += this.velocityY * delta;
      if (this.group.position.y <= terrainY) {
        this.group.position.y = terrainY;
        this.velocityY = 0;
        this.isGrounded = true;
      }
    } else if (this.group.position.y - terrainY > 1.2) {
      this.isGrounded = false;
      this.velocityY = 0;
    } else {
      this.group.position.y = terrainY;
      this.velocityY = 0;
    }

    if (this._mixer) {
      const wasRunning = this._isRunning;
      this._isRunning = moving && running;

      if (moving !== wasMoving || (moving && this._isRunning !== wasRunning)) {
        if (this._idleAction) {
          this._idleAction.setEffectiveWeight(moving ? 0 : 1);
        }
        if (this._walkAction) {
          this._walkAction.setEffectiveWeight(
            moving && (!this._isRunning || !this._runAction) ? 1 : 0
          );
        }
        if (this._runAction) {
          this._runAction.setEffectiveWeight(moving && this._isRunning ? 1 : 0);
        }
      }
      this._mixer.update(delta);
    }
  }
}
