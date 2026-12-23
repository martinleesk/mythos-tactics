/**
 * 3D 原創「神域守護靈／弈使（Spirit Guardian Tacticians）」— 商業級浮空星晶神靈徽像
 * 徹底告別舊版原始圓柱火柴獸，改以高清守護靈立繪水晶浮像＋雙層雕金星環＋環繞光晶＋流暢飄浮動畫呈現
 */

import * as THREE from 'three';
import { getTacticianById } from '../data/tacticians.js';
import { getContactShadowTexture } from './textures.js';
import { lerpAngle } from './animController.js';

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
    this.streakRing = null;
    this.streakRingInner = null;
    this.orbitProp = null;
    this.orbitProp2 = null;
    this.portraitPivot = null;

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
    root.scale.setScalar(0.92);

    // 柔和接觸陰影
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.55, 1.55),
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

    // 連勝光環
    this.streakRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.88, 28),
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
    this.streakRing.position.y = 0.055;
    root.add(this.streakRing);

    this.streakRingInner = new THREE.Mesh(
      new THREE.RingGeometry(0.4, 0.52, 24),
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
    this.streakRingInner.position.y = 0.06;
    root.add(this.streakRingInner);

    // 精雕神殿浮空星台底座（不隨角色上下大跳動，穩重華麗）
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf6c453,
      metalness: 0.85,
      roughness: 0.22,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x161d2f,
      metalness: 0.35,
      roughness: 0.45,
    });
    const accentColor = cfg.accent ?? 0x38bdf8;
    const glowMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    });

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.66, 0.12, 16), darkStoneMat);
    plinth.position.y = 0.06;
    root.add(plinth);

    const plinthRim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.032, 8, 32), goldMat);
    plinthRim.rotation.x = Math.PI / 2;
    plinthRim.position.y = 0.12;
    root.add(plinthRim);

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // 核心浮空星晶徽像（雙面高清守護靈立繪＋雕金菱形星框）
    const portraitPivot = new THREE.Group();
    portraitPivot.position.y = 1.05;
    bodyGroup.add(portraitPivot);
    this.portraitPivot = portraitPivot;

    const tex = texLoader.load(`./assets/tacticians/${cfg.id}.jpg?v=6`);
    tex.colorSpace = THREE.SRGBColorSpace;
    const artMat = new THREE.MeshBasicMaterial({
      map: tex,
      side: THREE.DoubleSide,
    });
    const artPlane = new THREE.Mesh(new THREE.CircleGeometry(0.56, 32), artMat);
    portraitPivot.add(artPlane);

    // 雕金外環＋內發光靈環
    const frameRing = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.042, 10, 36), goldMat);
    portraitPivot.add(frameRing);

    const innerGlowRing = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.018, 8, 36), glowMat);
    portraitPivot.add(innerGlowRing);

    // 頂部王冠稜晶＋底部垂墜晶石
    const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), glowMat);
    crownGem.position.set(0, 0.68, 0);
    crownGem.scale.set(0.8, 1.35, 0.8);
    portraitPivot.add(crownGem);

    const bottomGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), goldMat);
    bottomGem.position.set(0, -0.68, 0);
    bottomGem.scale.set(0.75, 1.3, 0.75);
    portraitPivot.add(bottomGem);

    // 左右雙層反向自轉星象環＋環繞靈晶
    const orbitProp = new THREE.Group();
    orbitProp.position.y = 1.05;
    bodyGroup.add(orbitProp);
    this.orbitProp = orbitProp;

    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.02, 8, 36), glowMat);
    outerHalo.rotation.x = Math.PI / 2.3;
    orbitProp.add(outerHalo);

    for (let i = 0; i < 3; i += 1) {
      const a = (Math.PI * 2 * i) / 3;
      const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), glowMat);
      shard.position.set(Math.cos(a) * 0.78, Math.sin(a) * 0.16, Math.sin(a) * 0.78);
      orbitProp.add(shard);
    }

    const orbitProp2 = new THREE.Group();
    orbitProp2.position.y = 0.52;
    bodyGroup.add(orbitProp2);
    this.orbitProp2 = orbitProp2;

    const lowerRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.018, 8, 28), goldMat);
    lowerRing.rotation.x = Math.PI / 2;
    orbitProp2.add(lowerRing);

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
    if (this.root) {
      const dx = tx - this.root.position.x;
      const dz = tz - this.root.position.z;
      if (Math.hypot(dx, dz) > 0.05) {
        this.targetYaw = Math.atan2(dx, dz);
      }
    }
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
      const step = Math.min(dist, dt * 6.5);
      this.root.position.x += (dx / dist) * step;
      this.root.position.z += (dz / dist) * step;
    }

    // 讓浮空星晶徽像平順朝向玩家視角（正前方微仰）
    if (this.portraitPivot) {
      this.portraitPivot.rotation.y = Math.sin(elapsed * 1.1) * 0.18;
    }

    let bobY = Math.sin(elapsed * 2.4) * 0.08;
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
      bobY += Math.abs(Math.sin(elapsed * 12)) * 0.28;
      if (this.portraitPivot) this.portraitPivot.rotation.y += dt * 6;
    }
    if (this.hurtTimer > 0) {
      this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      this.bodyGroup.rotation.z = Math.sin(elapsed * 32) * 0.16;
    } else {
      this.bodyGroup.rotation.z *= 0.85;
    }

    this.bodyGroup.position.y = bobY;
    this.root.rotation.y = lerpAngle(this.root.rotation.y, 0.25, Math.min(1, dt * 5));

    if (this.orbitProp) {
      this.orbitProp.rotation.y = elapsed * 1.3;
      this.orbitProp.rotation.z = Math.sin(elapsed * 0.9) * 0.22;
    }
    if (this.orbitProp2) {
      this.orbitProp2.rotation.y = -elapsed * 1.8;
    }

    // 連勝光環脈動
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
