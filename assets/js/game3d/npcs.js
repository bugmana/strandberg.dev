import * as THREE from 'three';
import { NPC_DEFS, MAX_LEVEL, COMBAT_LEASH } from './config.js';
import { getHeightAt } from './world.js';
import { loadGLTF, findClip, cloneModel, playOneShotClip } from './model-loader.js';

const PATROL_SPEED = 2.4;
const CHASE_SPEED = 4.2;

export class NPC3D {
  constructor(def, scene) {
    this.def = def;
    this.id = def.id;
    this.name = def.name;
    this.hostile = Boolean(def.hostile);
    this.dialogueIndex = 0;
    this.patrolIndex = 0;
    this.patrolWait = 0;

    this._mixer = null;
    this._animations = null;
    this._idleAction = null;
    this._walkAction = null;
    this._deathAction = null;
    this._isMoving = false;
    this._boxGroup = new THREE.Group();

    this.group = new THREE.Group();
    scene.add(this.group);

    this._buildFallbackMesh();
    this.group.add(this._boxGroup);
    this._buildLabel();

    this.maxHp = (def.level || 1) * 25;
    this.hp = this.maxHp;
    this.isDead = false;
    this.combatTarget = null;
    this.attackCooldown = 0;
    this.spawnPos = [def.pos[0], def.pos[1]];
    this.respawnTimer = 0;

    const [wx, wz] = def.pos;
    this.group.position.set(wx, getHeightAt(wx, wz), wz);

    this._patrolPoints = (def.patrol || [def.pos]).map(
      ([px, pz]) => new THREE.Vector3(px, getHeightAt(px, pz), pz)
    );
  }

  get position() {
    return this.group.position;
  }

  takeDamage(amount, player, hud) {
    if (this.isDead) {
      return;
    }
    this.hp = Math.max(0, this.hp - amount);
    hud.updateTargetHp(this.hp, this.maxHp);

    if (this.hp <= 0) {
      this.die(player, hud);
    } else if (!this.combatTarget) {
      this.combatTarget = player;
      hud.addChat(`${this.name} attacks!`, 'err');
    }
  }

  die(player, hud) {
    this.isDead = true;
    this.hp = 0;
    this.combatTarget = null;
    this.respawnTimer = 8.0;

    if (this._idleAction) {
      this._idleAction.setEffectiveWeight(0);
    }
    if (this._walkAction) {
      this._walkAction.setEffectiveWeight(0);
    }
    this._isMoving = false;

    this._deathAction = playOneShotClip(this._mixer, this._animations, ['Death_A'], {
      clamp: true,
    });
    if (!this._deathAction) {
      this.group.rotation.z = Math.PI / 2;
      this.group.position.y = getHeightAt(this.group.position.x, this.group.position.z) + 0.2;
    }

    if (player && player.level < MAX_LEVEL) {
      hud.addChat(`${this.name} dies! (+100 XP)`, 'sys');
      player.gainXp(100, hud);
    } else {
      hud.addChat(`${this.name} dies.`, 'sys');
    }
    hud.setTarget(null);
  }

  respawn() {
    this.isDead = false;
    this.hp = this.maxHp;
    this.group.rotation.z = 0;
    if (this._deathAction) {
      this._deathAction.stop();
      this._deathAction = null;
    }
    if (this._idleAction) {
      this._idleAction.setEffectiveWeight(1);
    }
    if (this._walkAction) {
      this._walkAction.setEffectiveWeight(0);
    }
    this._isMoving = false;

    const [sx, sz] = this.spawnPos;
    this.group.position.set(sx, getHeightAt(sx, sz), sz);
    this.patrolIndex = 0;
    this.patrolWait = 0;
    this.combatTarget = null;
  }

  _setMoving(moving) {
    if (!this._mixer || this._isMoving === moving) {
      return;
    }
    this._isMoving = moving;
    if (this._idleAction && this._walkAction) {
      this._idleAction.setEffectiveWeight(moving ? 0 : 1);
      this._walkAction.setEffectiveWeight(moving ? 1 : 0);
    }
  }

  _buildFallbackMesh() {
    const color = this.def.color;
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.4, 1.6, 8),
      new THREE.MeshLambertMaterial({ color })
    );
    body.position.y = 0.8;
    body.castShadow = true;

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 10, 8),
      new THREE.MeshLambertMaterial({ color: this.hostile ? 0x806040 : 0xe0b880 })
    );
    head.position.y = 1.9;
    head.castShadow = true;

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.5, 10),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;

    this._boxGroup.add(body, head, shadow);
  }

  _buildLabel() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 48;
    const ctx2d = canvas.getContext('2d');

    ctx2d.font = 'bold 22px Georgia, serif';
    ctx2d.shadowColor = 'rgba(0,0,0,0.9)';
    ctx2d.shadowBlur = 6;
    ctx2d.fillStyle = this.hostile ? '#ff6060' : '#ffe890';
    ctx2d.textAlign = 'center';
    ctx2d.fillText(this.name, 128, 28);

    if (this.def.title) {
      ctx2d.font = '16px Georgia, serif';
      ctx2d.fillStyle = this.hostile ? '#c04040' : '#90a870';
      ctx2d.fillText(this.def.title, 128, 46);
    }

    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
    this._label = new THREE.Sprite(mat);
    this._label.scale.set(3.0, 0.6, 1);
    this._label.position.y = 2.8;
    this.group.add(this._label);
  }

  async initModel() {
    if (!this.def.model) {
      return;
    }
    const gltf = await loadGLTF(this.def.model);
    if (!gltf) {
      return;
    }

    this._boxGroup.visible = false;
    const model = cloneModel(gltf);
    const bbox = new THREE.Box3().setFromObject(model);
    const scale = 1.72 / (bbox.max.y - bbox.min.y);
    model.scale.setScalar(scale);
    model.position.y = -bbox.min.y * scale;
    model.traverse(c => {
      if (c.isMesh) {
        c.castShadow = true;
      }
    });
    this.group.add(model);
    this._label.position.y = 2.12;

    if (gltf.animations && gltf.animations.length > 0) {
      this._mixer = new THREE.AnimationMixer(model);
      this._animations = gltf.animations;

      const idleClip = findClip(gltf.animations, 'Idle', 'Unarmed_Idle');
      const walkClip = findClip(gltf.animations, 'Walking_A', 'Running_A');

      if (idleClip) {
        this._idleAction = this._mixer.clipAction(idleClip);
        this._idleAction.play();
      }
      if (walkClip) {
        this._walkAction = this._mixer.clipAction(walkClip);
        this._walkAction.setEffectiveWeight(0);
        this._walkAction.play();
      }
    }
  }

  update(delta, player, hud) {
    this._frameTick = (this._frameTick || 0) + 1;
    let effectiveDelta = delta;

    const dxP = this.group.position.x - player.position.x;
    const dzP = this.group.position.z - player.position.z;
    if (dxP * dxP + dzP * dzP > 100 * 100 && !this.combatTarget && !this.isDead) {
      if (this._frameTick % 15 !== 0) {
        return;
      }
      effectiveDelta = delta * 15;
    }

    if (this._mixer) {
      this._mixer.update(effectiveDelta);
    }

    if (this.isDead) {
      this.respawnTimer -= effectiveDelta;
      if (this.respawnTimer <= 0) {
        this.respawn();
      }
      return;
    }

    if (this.attackCooldown > 0) {
      this.attackCooldown -= effectiveDelta;
    }

    if (this.combatTarget && player && hud) {
      const current = this.group.position;
      const pPos = this.combatTarget.position;
      const dx = pPos.x - current.x;
      const dz = pPos.z - current.z;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (this.combatTarget.hp <= 0 || dist > COMBAT_LEASH) {
        this.combatTarget = null;
        this._setMoving(false);
        hud.addChat(`${this.name} evades.`, 'sys');
        return;
      }

      if (dist > 2.0) {
        const step = CHASE_SPEED * effectiveDelta;
        current.x += (dx / dist) * step;
        current.z += (dz / dist) * step;
        current.y = getHeightAt(current.x, current.z);
        this.group.rotation.y = Math.atan2(dx, dz);
        this._setMoving(true);
      } else {
        this._setMoving(false);
        this.group.rotation.y = Math.atan2(dx, dz);
        if (this.attackCooldown <= 0) {
          const dmg = (this.def.level || 1) * 3 + Math.floor(Math.random() * 3);
          this.combatTarget.takeDamage(dmg, this, hud);
          this.attackCooldown = 1.6;
          playOneShotClip(this._mixer, this._animations, [
            '1H_Melee_Attack_Slice_Diagonal',
            '1H_Melee_Attack_Chop',
          ]);
        }
      }
      return;
    }

    if (this._patrolPoints.length < 2) {
      return;
    }
    if (this.patrolWait > 0) {
      this.patrolWait -= effectiveDelta;
      this._setMoving(false);
      return;
    }

    const target = this._patrolPoints[this.patrolIndex];
    const current = this.group.position;
    const dx = target.x - current.x;
    const dz = target.z - current.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    if (dist < 0.25) {
      this.patrolIndex = (this.patrolIndex + 1) % this._patrolPoints.length;
      this.patrolWait = 1.5 + Math.random() * 2;
      this._setMoving(false);
      return;
    }

    this._setMoving(true);
    const step = Math.min(dist, PATROL_SPEED * effectiveDelta);
    current.x += (dx / dist) * step;
    current.z += (dz / dist) * step;
    current.y = getHeightAt(current.x, current.z);
    this.group.rotation.y = Math.atan2(dx, dz);
  }

  getNextDialogue() {
    const line = this.def.dialogue[this.dialogueIndex];
    this.dialogueIndex = (this.dialogueIndex + 1) % this.def.dialogue.length;
    return line;
  }

  distanceTo(pos) {
    return this.group.position.distanceTo(pos);
  }
}

export function createNPCs(scene) {
  return NPC_DEFS.map(def => new NPC3D(def, scene));
}
