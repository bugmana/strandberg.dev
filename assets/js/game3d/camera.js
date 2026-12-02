import * as THREE from 'three';
import { PLAYER_HEIGHT } from './config.js';
import { getHeightAt } from './world.js';

export class ThirdPersonCamera {
  constructor(camera, player, canvas, { onLeftClick, onRightClick } = {}) {
    this.camera = camera;
    this.player = player;
    this._canvas = canvas;
    this._onLeftClick = onLeftClick || null;
    this._onRightClick = onRightClick || null;

    this._yaw = 0;
    this._pitch = 0.35;
    this._dist = 14;
    this._minDist = 2.0;
    this._maxDist = 42;
    this._minPitch = 0.05;
    this._maxPitch = 1.35;

    this._dragButton = null;
    this._dragStartX = 0;
    this._dragStartY = 0;
    this._lastMX = 0;
    this._lastMY = 0;
    this._moved = false;

    this._camTouchId = null;
    this._touchStartTime = 0;
    this._pinchDist = 0;
    this._lookAt = new THREE.Vector3();

    this._bindEvents();
  }

  get yaw() {
    return this._yaw;
  }

  get isOrbiting() {
    return this._dragButton === 0 || this._camTouchId !== null;
  }

  get isSteering() {
    return this._dragButton === 1 || this._dragButton === 2;
  }

  _bindEvents() {
    const el = this._canvas;

    el.addEventListener('mousedown', e => {
      if (e.button !== 0 && e.button !== 1 && e.button !== 2) {
        return;
      }
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        document.activeElement.blur();
      }
      this._dragButton = e.button;
      this._dragStartX = e.clientX;
      this._dragStartY = e.clientY;
      this._lastMX = e.clientX;
      this._lastMY = e.clientY;
      this._moved = false;
      if (e.button !== 0) {
        e.preventDefault();
      }
    });

    window.addEventListener('mousemove', e => {
      if (this._dragButton === null) {
        return;
      }
      const dx = e.clientX - this._lastMX;
      const dy = e.clientY - this._lastMY;
      this._lastMX = e.clientX;
      this._lastMY = e.clientY;

      if (!this._moved) {
        const totalX = e.clientX - this._dragStartX;
        const totalY = e.clientY - this._dragStartY;
        if (totalX * totalX + totalY * totalY > 36) {
          this._moved = true;
        }
      }

      if (this._moved) {
        this._yaw -= dx * 0.006;
        this._pitch = Math.max(
          this._minPitch,
          Math.min(this._maxPitch, this._pitch + dy * 0.005)
        );
      }
    });

    window.addEventListener('mouseup', e => {
      if (this._dragButton === null || e.button !== this._dragButton) {
        return;
      }
      const btn = this._dragButton;
      const wasDrag = this._moved;
      this._dragButton = null;
      this._moved = false;

      if (!wasDrag) {
        if (btn === 0 && this._onLeftClick) {
          this._onLeftClick(e.clientX, e.clientY);
        } else if (btn === 2 && this._onRightClick) {
          this._onRightClick(e.clientX, e.clientY);
        }
      }
    });

    el.addEventListener(
      'wheel',
      e => {
        this._dist = Math.max(
          this._minDist,
          Math.min(this._maxDist, this._dist + e.deltaY * 0.02)
        );
        e.preventDefault();
      },
      { passive: false }
    );

    el.addEventListener(
      'touchstart',
      e => {
        if (e.touches.length === 1 && this._camTouchId === null) {
          const t = e.changedTouches[0];
          this._camTouchId = t.identifier;
          this._dragStartX = t.clientX;
          this._dragStartY = t.clientY;
          this._lastMX = t.clientX;
          this._lastMY = t.clientY;
          this._touchStartTime = performance.now();
          this._moved = false;
        } else if (e.touches.length === 2) {
          this._camTouchId = null;
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          this._pinchDist = Math.sqrt(dx * dx + dy * dy);
          e.preventDefault();
        }
      },
      { passive: false }
    );

    window.addEventListener(
      'touchmove',
      e => {
        if (e.touches.length === 2) {
          e.preventDefault();
          const dx = e.touches[0].clientX - e.touches[1].clientX;
          const dy = e.touches[0].clientY - e.touches[1].clientY;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (this._pinchDist > 0) {
            this._dist = Math.max(
              this._minDist,
              Math.min(this._maxDist, this._dist + (this._pinchDist - dist) * 0.05)
            );
          }
          this._pinchDist = dist;
          return;
        }

        if (this._camTouchId === null) {
          return;
        }
        for (const t of e.changedTouches) {
          if (t.identifier === this._camTouchId) {
            const dx = t.clientX - this._lastMX;
            const dy = t.clientY - this._lastMY;
            this._lastMX = t.clientX;
            this._lastMY = t.clientY;

            const totalX = t.clientX - this._dragStartX;
            const totalY = t.clientY - this._dragStartY;
            if (totalX * totalX + totalY * totalY > 100) {
              this._moved = true;
            }

            if (this._moved) {
              this._yaw -= dx * 0.006;
              this._pitch = Math.max(
                this._minPitch,
                Math.min(this._maxPitch, this._pitch + dy * 0.005)
              );
            }
            e.preventDefault();
            break;
          }
        }
      },
      { passive: false }
    );

    const endTouch = e => {
      if (e.touches.length < 2) {
        this._pinchDist = 0;
      }
      if (this._camTouchId === null) {
        return;
      }
      for (const t of e.changedTouches) {
        if (t.identifier === this._camTouchId) {
          const wasDrag = this._moved;
          const duration = performance.now() - this._touchStartTime;
          this._camTouchId = null;
          this._moved = false;
          if (!wasDrag && duration < 300 && this._onLeftClick) {
            this._onLeftClick(t.clientX, t.clientY);
          }
          break;
        }
      }
    };

    window.addEventListener('touchend', endTouch);
    window.addEventListener('touchcancel', endTouch);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }

  update(inputState, delta) {
    const p = this.player.position;

    if (inputState && !this.isSteering && !this.isOrbiting) {
      const turnSpeed = 2.5 * delta;
      if (inputState.turnLeft) {
        this._yaw += turnSpeed;
      }
      if (inputState.turnRight) {
        this._yaw -= turnSpeed;
      }
    }

    if (this.player.isMovingForwardOrBack && !this.isSteering && !this.isOrbiting) {
      const targetYaw = this.player.group.rotation.y + Math.PI;
      let diff = targetYaw - this._yaw;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      const lerpAlpha = 1 - Math.exp(-3.5 * delta);
      this._yaw += diff * lerpAlpha;
    }

    const camX = p.x + Math.sin(this._yaw) * Math.cos(this._pitch) * this._dist;
    const camZ = p.z + Math.cos(this._yaw) * Math.cos(this._pitch) * this._dist;
    const camY = p.y + PLAYER_HEIGHT + Math.sin(this._pitch) * this._dist;

    const terrainAtCam = getHeightAt(camX, camZ) + 0.5;
    this.camera.position.set(camX, Math.max(terrainAtCam, camY), camZ);

    this._lookAt.set(p.x, p.y + PLAYER_HEIGHT * 1.1, p.z);
    this.camera.lookAt(this._lookAt);
  }
}
