/**
 * 3D 原創「神域守護靈／弈使（Spirit Guardian Tacticians）」— v72 全身透明去背立體神靈（零壓扁）
 * 以 8 隻全身透明去背 WebP 做自動面向鏡頭立體神靈（Sprite），企於雕金石台＋神聖光環上，永遠挺拔清晰
 */

import * as THREE from 'three';
import { getTacticianById } from '../data/tacticians.js';
import { getContactShadowTexture } from './textures.js';

const texLoader = new THREE.TextureLoader();

function disposeGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

export class Tactician3D {
  constructor(scene, tacticianId = 'flame_hero') {
    this.scene = scene;
    this.tacticianId = tacticianId;
    this.root = null;
    this.bodyGroup = null;
    this.guardianSprite = null;
    this.streakRing = null;
    this.streakRingInner = null;
    this.orbitProp = null;

    this.homePos = new THREE.Vector3(-6.4, 0, 4.7);
    this.targetPos = this.homePos.clone();
    this.targetYaw = 0.6;
    this.celebrateTimer = 0;
    this.hurtTimer = 0;
    this.streak = 0;

    this.setTactician(tacticianId);
  }

  setTactician(id) {
    const prevPos = this.root ? this.root.position.clone() : this.homePos.clone();
    if (this.root) {
      this.scene.remove(this.root);
      disposeGroup(this.root);
    }

    const cfg = getTacticianById(id);
    this.tacticianId = cfg.id;
    const root = new THREE.Group();
    root.position.copy(prevPos);

    // 柔和落地陰影（貼合象牙石台頂面 y = 0.08）
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 1.5),
      new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.62,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.09;
    root.add(shadow);

    // 腳底神聖脈動光環
    const baseAura = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 32),
      new THREE.MeshBasicMaterial({
        color: cfg.glowColor ?? 0xfacc15,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    baseAura.rotation.x = -Math.PI / 2;
    baseAura.position.y = 0.1;
    root.add(baseAura);

    // 連勝光環
    this.streakRing = new THREE.Mesh(
      new THREE.RingGeometry(0.72, 0.96, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.streakRing.rotation.x = -Math.PI / 2;
    this.streakRing.position.y = 0.11;
    root.add(this.streakRing);

    this.streakRingInner = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 24),
      new THREE.MeshBasicMaterial({
        color: 0xff6b35,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.streakRingInner.rotation.x = -Math.PI / 2;
    this.streakRingInner.position.y = 0.115;
    root.add(this.streakRingInner);

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // 全身透明去背 WebP 神靈立像（Sprite 自動面向鏡頭，徹底告別扁橢圓煎餅）
    const tex = texLoader.load(`./assets/tacticians/${cfg.id}.webp?v=6`, (loadedTex) => {
      const img = loadedTex.image;
      if (img && img.width && img.height && this.guardianSprite) {
        const aspect = img.width / img.height;
        const h = 2.35;
        this.guardianSprite.scale.set(h * aspect, h, 1);
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    const spriteMat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.04,
      depthWrite: false,
    });
    const guardianSprite = new THREE.Sprite(spriteMat);
    guardianSprite.center.set(0.5, 0);
    guardianSprite.position.set(0, 0.12, 0);
    guardianSprite.scale.set(2.2, 2.35, 1);
    bodyGroup.add(guardianSprite);
    this.guardianSprite = guardianSprite;

    // 細緻繞身金光星塵粒子（增添 3D 空間層次）
    const orbitProp = new THREE.Group();
    orbitProp.position.y = 0.65;
    const shardMat = new THREE.MeshBasicMaterial({
      color: cfg.glowColor ?? 0xfde047,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i += 1) {
      const a = (Math.PI * 2 * i) / 4;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), shardMat);
      shard.position.set(Math.cos(a) * 0.85, Math.sin(a * 2) * 0.25, Math.sin(a) * 0.85);
      orbitProp.add(shard);
    }
    bodyGroup.add(orbitProp);
    this.orbitProp = orbitProp;

    this.root = root;
    this.bodyGroup = bodyGroup;
    this.scene.add(root);
  }

  setHomePosition(xOrVec, z) {
    if (xOrVec && typeof xOrVec === 'object') {
      this.homePos.set(xOrVec.x ?? 0, 0, xOrVec.z ?? 0);
    } else {
      this.homePos.set(xOrVec, 0, z);
    }
    this.targetPos.copy(this.homePos);
    if (this.root) this.root.position.copy(this.homePos);
  }

  returnHome() {
    this.targetPos.copy(this.homePos);
  }

  getPosition() {
    return this.root ? this.root.position.clone() : this.homePos.clone();
  }

  moveTo(xOrVec, z) {
    const tx = (xOrVec && typeof xOrVec === 'object') ? (xOrVec.x ?? 0) : xOrVec;
    const tz = (xOrVec && typeof xOrVec === 'object') ? (xOrVec.z ?? 0) : z;
    this.targetPos.set(tx, 0, tz);
  }

  setStreak(winStreak) {
    this.streak = winStreak;
  }

  setWinStreak(winStreak) {
    this.streak = winStreak;
  }

  celebrate() {
    this.celebrateTimer = 1.6;
  }

  triggerCelebrate() {
    this.celebrate();
  }

  hurt() {
    this.hurtTimer = 0.85;
  }

  triggerHurt() {
    this.hurt();
  }

  update(dt, elapsed) {
    if (!this.root || !this.bodyGroup) return;

    const dx = this.targetPos.x - this.root.position.x;
    const dz = this.targetPos.z - this.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.04) {
      const step = Math.min(dist, dt * 6.8);
      this.root.position.x += (dx / dist) * step;
      this.root.position.z += (dz / dist) * step;
    }

    // 自然呼吸浮動＋慶祝跳躍＋受擊震動
    let bobY = Math.sin(elapsed * 2.2) * 0.05;
    if (dist > 0.08) {
      bobY += Math.abs(Math.sin(elapsed * 11)) * 0.16;
    }
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
      bobY += Math.abs(Math.sin(elapsed * 12)) * 0.32;
    }
    if (this.hurtTimer > 0) {
      this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      this.bodyGroup.position.x = Math.sin(elapsed * 38) * 0.12;
    } else {
      this.bodyGroup.position.x *= 0.82;
    }

    this.bodyGroup.position.y = bobY;

    if (this.orbitProp) {
      this.orbitProp.rotation.y = elapsed * 1.1;
    }

    if (this.streakRing && this.streakRingInner) {
      if (this.streak >= 2) {
        const pulse = 0.55 + Math.sin(elapsed * 5) * 0.25;
        this.streakRing.material.opacity = pulse;
        this.streakRingInner.material.opacity = pulse * 0.8;
        this.streakRing.rotation.z = elapsed * 0.9;
        this.streakRingInner.rotation.z = -elapsed * 1.4;
      } else {
        this.streakRing.material.opacity = 0;
        this.streakRingInner.material.opacity = 0;
      }
    }
  }

  dispose() {
    if (this.root) {
      this.scene.remove(this.root);
      disposeGroup(this.root);
      this.root = null;
    }
  }
}
