import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const loader = new GLTFLoader();
const cache = new Map();

export function loadGLTF(url) {
  if (cache.has(url)) {
    return cache.get(url);
  }
  const promise = new Promise(resolve => {
    loader.load(
      url,
      gltf => resolve(gltf),
      undefined,
      err => {
        console.warn(`[model-loader] Could not load ${url}:`, err.message || err);
        resolve(null);
      }
    );
  });
  cache.set(url, promise);
  return promise;
}

export function cloneModel(gltf) {
  if (!gltf) {
    return null;
  }
  return SkeletonUtils.clone(gltf.scene);
}

export function findClip(clips, ...names) {
  for (const name of names) {
    const c = THREE.AnimationClip.findByName(clips, name);
    if (c) {
      return c;
    }
  }
  return clips[0] || null;
}

export function playOneShotClip(mixer, animations, clipNames, { clamp = false } = {}) {
  if (!mixer || !animations) {
    return null;
  }
  for (const name of clipNames) {
    const clip = THREE.AnimationClip.findByName(animations, name);
    if (clip) {
      const action = mixer.clipAction(clip);
      action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = clamp;
      action.reset().play();
      if (!clamp) {
        const onFinish = e => {
          if (e.action === action) {
            action.stop();
            mixer.removeEventListener('finished', onFinish);
          }
        };
        mixer.addEventListener('finished', onFinish);
      }
      return action;
    }
  }
  return null;
}
