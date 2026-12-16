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

  async init(manifestUrl = './assets/models/manifest.json?v=12') {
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
              if (child.geometry && !child.geometry.attributes.normal) {
                child.geometry.computeVertexNormals();
              }
              child.castShadow = true;
              child.receiveShadow = true;
              if (child.material) {
                child.material.flatShading = false;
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
      this._attachRigidWeaponToHandBone(cloned, heroId);
    }
    return true;
  }

  /**
   * 業界標準武器掛載：將剛性武器直接綁定到右手／左手骨骼（mixamorig:RightHand / LeftHand），
   * 確保揮棍／刺槍／劈錘／拉弓／施法／跑步時武器 100% 筆直唔變形，完全跟隨手部骨骼揮動。
   */
  _attachRigidWeaponToHandBone(clonedRoot, heroId) {
    const RIGHT_HAND_HEROES = new Set([
      'sun_wukong', 'nezha', 'zeus', 'athena', 'poseidon', 'thor',
      'loki', 'valkyrie', 'anubis', 'ra', 'susanoo',
    ]);
    const LEFT_HAND_HEROES = new Set(['horus', 'tsukuyomi']);
    const isLeft = LEFT_HAND_HEROES.has(heroId);
    if (!RIGHT_HAND_HEROES.has(heroId) && !isLeft) return;

    const boneRegex = isLeft ? /lefthand$/i : /righthand$/i;
    let handBone = null;
    clonedRoot.traverse((obj) => {
      if (!handBone && boneRegex.test(obj.name || '')) {
        handBone = obj;
      }
    });
    if (!handBone) return;

    clonedRoot.updateMatrixWorld(true);
    const worldScale = new THREE.Vector3(1, 1, 1);
    handBone.getWorldScale(worldScale);
    const invScale = 1 / Math.max(0.0001, worldScale.x);

    const weapon = new THREE.Group();
    weapon.name = 'hero_rigid_weapon';

    const makeMat = (color, metalness = 0.65, roughness = 0.28, emissive = 0x000000, emissiveIntensity = 0) =>
      new THREE.MeshStandardMaterial({ color, metalness, roughness, emissive, emissiveIntensity });

    if (heroId === 'sun_wukong') {
      const shaftMat = makeMat(0xb91c1c, 0.45, 0.35, 0x3b0707, 0.35);
      const goldMat = makeMat(0xfacc15, 0.72, 0.24, 0x92400e, 0.35);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.45, 10), shaftMat);
      shaft.castShadow = true;
      weapon.add(shaft);
      for (const dir of [-1, 1]) {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 0.24, 10), goldMat);
        collar.position.y = dir * 0.78;
        weapon.add(collar);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), goldMat);
        cap.position.y = dir * 0.92;
        weapon.add(cap);
      }
    } else if (heroId === 'nezha') {
      const shaftMat = makeMat(0x5c1a1a, 0.35, 0.48);
      const goldMat = makeMat(0xf59e0b, 0.72, 0.25, 0x78350f, 0.3);
      const flameMat = makeMat(0xff4500, 0.35, 0.25, 0xff2a00, 0.75);
      weapon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 1.55, 10), shaftMat));
      const guard = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 8), goldMat);
      guard.position.y = 0.76;
      guard.rotation.x = Math.PI;
      weapon.add(guard);
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.42, 6), flameMat);
      blade.position.y = 1.02;
      weapon.add(blade);
      const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 6), goldMat);
      pommel.position.y = -0.82;
      pommel.rotation.x = Math.PI;
      weapon.add(pommel);
    } else if (heroId === 'zeus') {
      const boltMat = makeMat(0xfde047, 0.55, 0.2, 0x38bdf8, 0.65);
      const gripMat = makeMat(0x78350f, 0.4, 0.55);
      weapon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.34, 8), gripMat));
      const segs = [
        [0, 0.32, 0, 0.055, 0.38, -0.25],
        [-0.06, 0.62, 0, 0.05, 0.36, 0.28],
        [0.02, 0.92, 0, 0.045, 0.34, -0.18],
        [0.04, -0.34, 0, 0.045, 0.36, 0.22],
        [-0.02, -0.64, 0, 0.035, 0.32, -0.2],
      ];
      for (const [x, y, z, r, h, rz] of segs) {
        const seg = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), boltMat);
        seg.position.set(x, y, z);
        seg.rotation.z = rz;
        if (y < 0) seg.rotation.x = Math.PI;
        weapon.add(seg);
      }
    } else if (heroId === 'athena') {
      const goldMat = makeMat(0xfbbf24, 0.78, 0.22, 0x92400e, 0.28);
      const brightGold = makeMat(0xfef08a, 0.72, 0.18, 0xd97706, 0.45);
      weapon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.026, 1.45, 10), goldMat));
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.05), goldMat);
      cross.position.y = 0.52;
      weapon.add(cross);
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.55, 4), brightGold);
      blade.position.y = 0.84;
      blade.scale.set(1.0, 1.0, 0.42);
      weapon.add(blade);
    } else if (heroId === 'poseidon') {
      const shaftMat = makeMat(0x0f766e, 0.58, 0.32);
      const goldMat = makeMat(0xeab308, 0.75, 0.24);
      const aquaMat = makeMat(0x38bdf8, 0.45, 0.2, 0x0ea5e9, 0.75);
      weapon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 1.5, 10), shaftMat));
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.055), goldMat);
      bar.position.y = 0.74;
      weapon.add(bar);
      const midProng = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 6), aquaMat);
      midProng.position.y = 0.96;
      weapon.add(midProng);
      for (const side of [-1, 1]) {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.34, 6), aquaMat);
        prong.position.set(side * 0.15, 0.92, 0);
        prong.rotation.z = -side * 0.14;
        weapon.add(prong);
      }
    } else if (heroId === 'thor') {
      const gripMat = makeMat(0x5c3a21, 0.3, 0.65);
      const ironMat = makeMat(0x475569, 0.78, 0.28, 0x0284c7, 0.28);
      const runeMat = makeMat(0x38bdf8, 0.4, 0.2, 0x38bdf8, 0.9);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.032, 0.65, 8), gripMat);
      handle.position.y = 0.16;
      weapon.add(handle);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.26), ironMat);
      head.position.y = 0.56;
      weapon.add(head);
      const runeBand = new THREE.Mesh(new THREE.BoxGeometry(0.435, 0.06, 0.275), runeMat);
      runeBand.position.y = 0.56;
      weapon.add(runeBand);
    } else if (heroId === 'loki') {
      // 翡翠符文法杖
      const shaftMat = makeMat(0x1f2937, 0.55, 0.38);
      const goldMat = makeMat(0xd4af37, 0.78, 0.24);
      const gemMat = makeMat(0x34d399, 0.3, 0.15, 0x10b981, 0.85);
      weapon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 1.5, 10), shaftMat));
      const cradle = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.024, 8, 12, Math.PI), goldMat);
      cradle.position.y = 0.78;
      cradle.rotation.z = Math.PI;
      weapon.add(cradle);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), gemMat);
      gem.position.y = 0.92;
      gem.scale.set(0.8, 1.55, 0.8);
      weapon.add(gem);
    } else if (heroId === 'valkyrie') {
      // 英靈符文冰光長劍
      const goldMat = makeMat(0xd4af37, 0.78, 0.22);
      const bladeMat = makeMat(0x7dd3fc, 0.45, 0.18, 0x38bdf8, 0.8);
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.28, 8), makeMat(0x475569, 0.5, 0.5));
      weapon.add(grip);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.055), goldMat);
      guard.position.y = 0.16;
      weapon.add(guard);
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.92, 4), bladeMat);
      blade.position.y = 0.64;
      blade.scale.set(1, 1, 0.35);
      weapon.add(blade);
    } else if (heroId === 'anubis') {
      // 冥界安卡權杖
      const goldMat = makeMat(0xeab308, 0.8, 0.22, 0x713f12, 0.25);
      const glowMat = makeMat(0x38bdf8, 0.3, 0.18, 0x06b6d4, 0.9);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.65, 8), makeMat(0x5c3a21, 0.35, 0.6));
      shaft.position.y = 0.12;
      weapon.add(shaft);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.055), goldMat);
      cross.position.y = 0.46;
      weapon.add(cross);
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.035, 8, 16), goldMat);
      loop.position.y = 0.66;
      weapon.add(loop);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glowMat);
      core.position.y = 0.46;
      weapon.add(core);
    } else if (heroId === 'ra') {
      // 太陽神金日權杖
      const goldMat = makeMat(0xfbbf24, 0.82, 0.2, 0xb45309, 0.35);
      const sunMat = makeMat(0xfef08a, 0.4, 0.15, 0xf59e0b, 0.95);
      weapon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.026, 1.55, 10), goldMat));
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.055), goldMat);
      cross.position.y = 0.66;
      weapon.add(cross);
      const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), sunMat);
      sunOrb.position.y = 0.88;
      weapon.add(sunOrb);
    } else if (heroId === 'susanoo') {
      // 天叢雲雷刃太刀
      const goldMat = makeMat(0xf59e0b, 0.78, 0.22);
      const bladeMat = makeMat(0xfef08a, 0.72, 0.18, 0x38bdf8, 0.65);
      weapon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.3, 8), makeMat(0x27272a, 0.3, 0.65)));
      const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), goldMat);
      tsuba.position.y = 0.16;
      weapon.add(tsuba);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.96, 0.024), bladeMat);
      blade.position.y = 0.66;
      weapon.add(blade);
    } else if (heroId === 'horus' || heroId === 'tsukuyomi') {
      // 黃金太陽弓（荷魯斯）／紫月彎弓（月讀）
      const isMoon = heroId === 'tsukuyomi';
      const bowMat = isMoon
        ? makeMat(0xc084fc, 0.65, 0.22, 0xa855f7, 0.6)
        : makeMat(0xfbbf24, 0.8, 0.22, 0xf59e0b, 0.45);
      const strMat = makeMat(isMoon ? 0xe9d5ff : 0xfef08a, 0.2, 0.2, isMoon ? 0xc084fc : 0xfde047, 0.85);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.038, 8, 18, Math.PI * 1.15), bowMat);
      arc.rotation.z = -Math.PI * 0.575;
      weapon.add(arc);
      const string = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.96, 6), strMat);
      string.position.x = -0.16;
      weapon.add(string);
    }

    // Mixamo Hand 骨骼局部座標：+Y 沿手指方向、+X 橫跨掌心（握柄軸線）
    weapon.rotation.set(0, 0, isLeft ? -Math.PI / 2 : Math.PI / 2);
    weapon.position.set(0, 0.08 * invScale, 0.02 * invScale);
    weapon.scale.setScalar(invScale);

    handBone.add(weapon);
  }
}

export const heroModelLoader = new HeroModelLoader();
