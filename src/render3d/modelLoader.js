/**
 * 輕量化 .glb 風格化 3D 英雄模型載入管線（AGENTS.md 效能預算：每隻 <= 300 KB）
 * 支援 Meshopt 壓縮與 WebP PBR 貼圖；若 manifest 無對應模型或載入失敗，自動無縫降級回程序化低模
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { HeroAnimController } from './animController.js';

export const MAX_GLB_BYTES = 300 * 1024;

class HeroModelLoader {
  constructor() {
    this.loader = new GLTFLoader();
    this.manifest = {};
    this.cache = new Map();
    this.loadingPromises = new Map();
  }

  async init(manifestUrl = './assets/models/manifest.json?v=9') {
    try {
      const res = await fetch(manifestUrl, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      if (data && typeof data.models === 'object') {
        this.manifest = data.models;
      }
    } catch {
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
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);

          const maxDim = Math.max(0.01, size.y, size.x, size.z);
          // 放大至 1.85 單位，讓真 3D 英雄在固定遠距俯角下細節清晰突出
          const normScale = 1.85 / maxDim;

          // 包裹一層 pivot 群組：底部貼齊 y=0、水平置中
          const wrapper = new THREE.Group();
          root.scale.setScalar(normScale);
          root.position.set(
            -center.x * normScale,
            -box.min.y * normScale,
            -center.z * normScale
          );

          root.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
              if (child.material) {
                // 降低過度金屬吸光，令暗色鎧甲喺棋盤上依然層次分明
                if (typeof child.material.metalness === 'number') {
                  child.material.metalness = Math.min(child.material.metalness, 0.55);
                }
                if (typeof child.material.roughness === 'number') {
                  child.material.roughness = Math.max(child.material.roughness, 0.35);
                }
                child.material.needsUpdate = true;
              }
            }
          });

          wrapper.add(root);
          this.cache.set(heroId, { wrapper, animations: gltf.animations || [] });
          this.loadingPromises.delete(heroId);
          resolve(wrapper);
        },
        undefined,
        (err) => {
          console.warn(`[HeroModelLoader] Failed to load ${heroId}:`, err);
          this.loadingPromises.delete(heroId);
          resolve(null);
        }
      );
    });

    this.loadingPromises.set(heroId, promise);
    return promise;
  }

  /**
   * 若該英雄 .glb 已快取，將其克隆並替換到英雄群組的 bodyRoot 中，同時綁定受擊閃白材質
   */
  attachCachedModelIfReady(heroGroup, heroId) {
    const entry = this.cache.get(heroId);
    if (!entry || !heroGroup?.userData?.bodyRoot) return false;
    const cached = entry.wrapper;

    const bodyRoot = heroGroup.userData.bodyRoot;
    while (bodyRoot.children.length > 0) {
      const child = bodyRoot.children.pop();
      child.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    }

    // 使用 SkeletonUtils.clone 確保多隻同款帶骨骼英雄（如雙方哪吒）各自獨立播放動作不互相干擾
    const cloned = SkeletonUtils.clone(cached);
    cloned.position.y = 0.11;

    // 獨立克隆材質，確保每隻場上棋子的受擊閃白互不干擾
    const flashTargets = [];
    cloned.traverse((child) => {
      if (child.isMesh && child.material) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((m) => m.clone());
          child.material.forEach((m) => {
            if (m.emissive) {
              flashTargets.push({ mat: m, origHex: m.emissive.getHex(), origIntensity: m.emissiveIntensity });
            }
          });
        } else {
          child.material = child.material.clone();
          if (child.material.emissive) {
            flashTargets.push({
              mat: child.material,
              origHex: child.material.emissive.getHex(),
              origIntensity: child.material.emissiveIntensity,
            });
          }
        }
      }
    });

    bodyRoot.add(cloned);
    heroGroup.userData.flashTargets = flashTargets;
    heroGroup.userData.leftArm = null;
    heroGroup.userData.rightArm = null;
    heroGroup.userData.isGlb = true;

    // 若 .glb 內含骨骼動作軌道（如 Mixamo / Blender / Tripo 匯出），啟用完整狀態機
    if (entry.animations && entry.animations.length > 0) {
      heroGroup.userData.animCtrl = new HeroAnimController(cloned, entry.animations);
    }
    return true;
  }
}

export const heroModelLoader = new HeroModelLoader();
