/**
 * 3D 原創「神域小靈獸化身（Spirit Guardian Tactician）」
 * 支援：3 款原創神話小靈獸切換、點地跳躍移動、連勝金色火焰光環、勝方神光扣血演出與慶祝跳躍
 */

import * as THREE from 'three';
import { getTacticianById } from '../data/tacticians.js';
import { getContactShadowTexture } from './textures.js';
import { lerpAngle } from './animController.js';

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
  constructor(scene, tacticianId = 'jade_dragon') {
    this.scene = scene;
    this.tacticianId = tacticianId;
    this.root = null;
    this.bodyGroup = null;
    this.streakRing = null;
    this.wingLeft = null;
    this.wingRight = null;

    this.homePos = new THREE.Vector3(-5.8, 0, 4.3);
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

    this.tacticianId = id;
    const cfg = getTacticianById(id);
    const root = new THREE.Group();
    root.position.copy(prevPos);

    // 柔和腳底接觸陰影
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 1.25),
      new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.78,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.035;
    root.add(shadow);

    // 連勝發光光環
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.streakRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 20), streakMat);
    this.streakRing.rotation.x = -Math.PI / 2;
    this.streakRing.position.y = 0.05;
    root.add(this.streakRing);

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.38, metalness: 0.14 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: cfg.bellyColor, roughness: 0.45, metalness: 0.08 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: cfg.accentColor,
      emissive: cfg.accentColor,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.68,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Q 彈圓潤身體＋大頭
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), bodyMat);
    torso.position.y = 0.42;
    torso.scale.set(1, 0.92, 1.08);
    torso.castShadow = true;
    bodyGroup.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.26, 14, 12), bellyMat);
    belly.position.set(0, 0.38, 0.16);
    bodyGroup.add(belly);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), bodyMat);
    head.position.set(0, 0.86, 0.08);
    head.castShadow = true;
    bodyGroup.add(head);

    // 雙眼＋高光
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), eyeMat);
      eye.position.set(s * 0.12, 0.88, 0.35);
      bodyGroup.add(eye);
      const hi = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), shineMat);
      hi.position.set(s * 0.105, 0.905, 0.395);
      bodyGroup.add(hi);
    }

    // 專屬造型部件（龍角＋雲尾 / 兔耳＋月輪 / 獅鷲羽翼＋日冠）
    this.wingLeft = null;
    this.wingRight = null;
    if (cfg.id === 'jade_dragon') {
      for (const s of [-1, 1]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 6), accentMat);
        horn.position.set(s * 0.15, 1.18, 0.05);
        horn.rotation.z = -s * 0.3;
        bodyGroup.add(horn);
      }
      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 8, 14, Math.PI * 1.25), bodyMat);
      tail.position.set(0, 0.4, -0.34);
      tail.rotation.y = Math.PI / 2;
      bodyGroup.add(tail);
    } else if (cfg.id === 'moon_rabbit') {
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.28, 6, 8), bodyMat);
        ear.position.set(s * 0.13, 1.26, 0.04);
        ear.rotation.z = -s * 0.18;
        bodyGroup.add(ear);
      }
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 8, 20), accentMat);
      halo.position.set(0, 0.92, -0.22);
      bodyGroup.add(halo);
    } else {
      // 聖日小獅鷲
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 5), accentMat);
      crown.position.set(0, 1.22, 0.08);
      bodyGroup.add(crown);
      const wingGeo = new THREE.BoxGeometry(0.36, 0.18, 0.06);
      const wl = new THREE.Mesh(wingGeo, accentMat);
      wl.position.set(-0.42, 0.56, -0.05);
      bodyGroup.add(wl);
      const wr = new THREE.Mesh(wingGeo, accentMat);
      wr.position.set(0.42, 0.56, -0.05);
      bodyGroup.add(wr);
      this.wingLeft = wl;
      this.wingRight = wr;
    }

    this.root = root;
    this.bodyGroup = bodyGroup;
    this.scene.add(root);
    this.setWinStreak(this.streak);
  }

  getPosition() {
    return this.root ? this.root.position.clone() : this.homePos.clone();
  }

  moveTo(worldPos) {
    if (!worldPos) return;
    // 限制喺浮空神殿安全半徑內
    const dist = Math.hypot(worldPos.x, worldPos.z);
    const maxR = 7.6;
    const x = dist > maxR ? (worldPos.x / dist) * maxR : worldPos.x;
    const z = dist > maxR ? (worldPos.z / dist) * maxR : worldPos.z;
    this.targetPos.set(x, 0, z);
    if (this.root) {
      const dx = x - this.root.position.x;
      const dz = z - this.root.position.z;
      if (Math.hypot(dx, dz) > 0.08) {
        this.targetYaw = Math.atan2(dx, dz);
      }
    }
  }

  returnHome() {
    this.moveTo(this.homePos);
  }

  setWinStreak(streak) {
    this.streak = streak;
    if (this.streakRing) {
      this.streakRing.material.opacity = streak >= 2 ? Math.min(0.9, 0.35 + streak * 0.12) : 0;
    }
  }

  triggerCelebrate() {
    this.celebrateTimer = 0.95;
  }

  triggerHurt() {
    this.hurtTimer = 0.45;
  }

  update(dt, time) {
    if (!this.root || !this.bodyGroup) return;

    const dist = this.root.position.distanceTo(this.targetPos);
    const moving = dist > 0.06;
    if (moving) {
      const step = Math.min(dist, dt * 6.8);
      const dir = this.targetPos.clone().sub(this.root.position).normalize();
      this.root.position.addScaledVector(dir, step);
    }

    this.root.rotation.y = lerpAngle(this.root.rotation.y, this.targetYaw, dt * 10);

    let yOff = Math.sin(time * 3.8) * 0.06;
    let rotY = 0;
    let rotZ = 0;

    if (moving) {
      yOff = Math.abs(Math.sin(time * 14)) * 0.32;
      rotZ = Math.cos(time * 14) * 0.14;
    }
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
      const p = 1 - this.celebrateTimer / 0.95;
      yOff = Math.sin(p * Math.PI) * 0.85;
      rotY = p * Math.PI * 2;
    } else if (this.hurtTimer > 0) {
      this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      rotZ = Math.sin(time * 32) * 0.28;
    }

    this.bodyGroup.position.y = yOff;
    this.bodyGroup.rotation.set(0, rotY, rotZ);

    if (this.wingLeft && this.wingRight) {
      const flap = Math.sin(time * (moving ? 16 : 6)) * 0.38;
      this.wingLeft.rotation.z = 0.25 + flap;
      this.wingRight.rotation.z = -0.25 - flap;
    }
    if (this.streakRing && this.streak >= 2) {
      this.streakRing.rotation.z += dt * 1.8;
      const s = 1 + Math.sin(time * 4.5) * 0.08;
      this.streakRing.scale.setScalar(s);
    }
  }
}
