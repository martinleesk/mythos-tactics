/**
 * 輕量化 .glb 風格化 3D 英雄模型載入管線（AGENTS.md 效能預算：每隻 <= 300 KB）
 * 若 manifest 無對應模型或載入失敗，自動無縫降級回程序化低模棋子，不阻塞首幀渲染
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const MAX_GLB_BYTES = 300 * 1024;

class HeroModelLoader {
  constructor() {
    this.loader = new GLTFLoader();
    this.manifest = {};
    this.cache = new Map();
    this.loadingPromises = new Map();
  }

  async init(manifestUrl = './assets/models/manifest.json') {
    try {
      const res = await fetch(manifestUrl);
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data.models === 'object') {
        this.manifest = data.models;
      }
    } catch {
      // 無 manifest 或離線時靜默降級回程序化低模
      this.manifest = {};
    }
  }

  hasGlbFor(heroId) {
    return Boolean(this.manifest[heroId]);
  }

  async preloadHero(heroId) {
    const url = this.manifest[heroId];
    if (!url) return null;
    if (this.cache.has(heroId)) return this.cache.get(heroId);
    if (this.loadingPromises.has(heroId)) return this.loadingPromises.get(heroId);

    const promise = new Promise((resolve) => {
      this.loader.load(
        url,
        (gltf) => {
          const root = gltf.scene;
          const box = new THREE.Box3().setFromObject(root);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxDim = Math.max(0.01, size.y, size.x, size.z);
          const normScale = 1.25 / maxDim;
          root.scale.setScalar(normScale);

          root.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });

          this.cache.set(heroId, root);
          this.loadingPromises.delete(heroId);
          resolve(root);
        },
        undefined,
        () => {
          this.loadingPromises.delete(heroId);
          resolve(null);
        }
      );
    });

    this.loadingPromises.set(heroId, promise);
    return promise;
  }

  /**
   * 若該英雄 .glb 已快取，將其克隆並替換到英雄群組的 bodyRoot 中
   */
  attachCachedModelIfReady(heroGroup, heroId) {
    const cached = this.cache.get(heroId);
    if (!cached || !heroGroup?.userData?.bodyRoot) return false;

    const bodyRoot = heroGroup.userData.bodyRoot;
    while (bodyRoot.children.length > 0) {
      const child = bodyRoot.children.pop();
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    }

    const cloned = cached.clone(true);
    cloned.position.y = 0.12;
    bodyRoot.add(cloned);
    return true;
  }
}

export const heroModelLoader = new HeroModelLoader();
