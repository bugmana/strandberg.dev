import * as THREE from 'three';

export class EffectsManager {
  constructor(parentGroup) {
    this._parent = parentGroup;
    this._active = [];
  }

  spawnLevelUp() {
    const group = new THREE.Group();
    this._parent.add(group);

    const beamGeo = new THREE.CylinderGeometry(1.2, 1.2, 15, 12, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(0, 7.5, 0);
    group.add(beam);

    const ringGeo = new THREE.RingGeometry(0.1, 1.8, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff8800,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotateX(-Math.PI / 2);
    ring.position.set(0, 0.05, 0);
    group.add(ring);

    const sparkGeo = new THREE.SphereGeometry(0.12, 4, 4);
    const sparks = [];
    for (let i = 0; i < 25; i++) {
      const sparkMat = new THREE.MeshBasicMaterial({
        color: 0xffe680,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      });
      const spark = new THREE.Mesh(sparkGeo, sparkMat);
      const angle = Math.random() * Math.PI * 2;
      const radius = Math.random() * 1.0;
      spark.position.set(
        Math.cos(angle) * radius,
        0.1 + Math.random() * 0.5,
        Math.sin(angle) * radius
      );
      spark.userData = {
        speedY: 2.5 + Math.random() * 3.5,
        driftX: (Math.random() - 0.5) * 0.6,
        driftZ: (Math.random() - 0.5) * 0.6,
        age: 0,
        life: 0.8 + Math.random() * 0.8,
      };
      group.add(spark);
      sparks.push(spark);
    }

    this._active.push({
      group,
      beam,
      ring,
      sparkGeo,
      sparks,
      elapsed: 0,
      duration: 1.5,
    });
  }

  update(delta) {
    for (let i = this._active.length - 1; i >= 0; i--) {
      const fx = this._active[i];
      fx.elapsed += delta;

      if (fx.elapsed >= fx.duration) {
        this._parent.remove(fx.group);
        fx.beam.geometry.dispose();
        fx.beam.material.dispose();
        fx.ring.geometry.dispose();
        fx.ring.material.dispose();
        fx.sparkGeo.dispose();
        for (const s of fx.sparks) {
          s.material.dispose();
        }
        this._active.splice(i, 1);
        continue;
      }

      const progress = fx.elapsed / fx.duration;
      fx.beam.rotation.y += delta * 4.0;
      fx.beam.material.opacity = Math.max(0, 0.8 * (1.0 - progress));

      const ringScale = 1.0 + progress * 4.0;
      fx.ring.scale.set(ringScale, ringScale, 1.0);
      fx.ring.material.opacity = Math.max(0, 0.9 * (1.0 - progress * 1.2));

      for (const s of fx.sparks) {
        s.userData.age += delta;
        const lifeFrac = s.userData.age / s.userData.life;
        if (lifeFrac < 1.0) {
          s.position.y += s.userData.speedY * delta;
          s.position.x += s.userData.driftX * delta;
          s.position.z += s.userData.driftZ * delta;
          s.material.opacity = Math.max(0, 0.95 * (1.0 - lifeFrac));
        } else {
          s.material.opacity = 0;
        }
      }
    }
  }
}
