/**
 * 3D 原創「神域小靈獸化身（Spirit Guardian Tactician）」
 * 手術 3 升級：精雕 Q 版表情臉龐（腮紅／雙高光動漫眼／口鼻喙）、鎏金領巾寶石、
 * 玉鱗小神龍（分叉龍角＋背鰭＋懸浮玉龍珠）／廣寒小玉兔（內耳粉暈＋星月光輪＋飄帶）／聖日小獅鷲（多層扇羽飛翼＋日輪冠＋焰尾）、
 * 雙層逆轉連勝火焰光環與動態跳躍小爪動畫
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
    this.streakRingInner = null;
    this.orbitProp = null;
    this.wingLeft = null;
    this.wingRight = null;
    this.footLeft = null;
    this.footRight = null;
    this.earLeft = null;
    this.earRight = null;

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
    root.scale.setScalar(0.74);

    // 柔和腳底接觸陰影
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.32, 1.32),
      new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.8,
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.035;
    root.add(shadow);

    // 雙層逆轉連勝黃金符文光環
    const streakMatOuter = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.streakRing = new THREE.Mesh(new THREE.RingGeometry(0.52, 0.78, 24), streakMatOuter);
    this.streakRing.rotation.x = -Math.PI / 2;
    this.streakRing.position.y = 0.055;
    root.add(this.streakRing);

    const streakMatInner = new THREE.MeshBasicMaterial({
      color: 0xff6b35,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.streakRingInner = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 18), streakMatInner);
    this.streakRingInner.rotation.x = -Math.PI / 2;
    this.streakRingInner.position.y = 0.06;
    root.add(this.streakRingInner);

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.34, metalness: 0.16 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: cfg.bellyColor, roughness: 0.42, metalness: 0.08 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: cfg.accentColor,
      emissive: cfg.accentColor,
      emissiveIntensity: 0.32,
      roughness: 0.22,
      metalness: 0.74,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: cfg.accentColor,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.3,
    });
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xff8fab, transparent: true, opacity: 0.58 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.12, metalness: 0.3 });
    const irisMat = new THREE.MeshBasicMaterial({ color: cfg.accentColor });
    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Q 彈圓潤身軀＋柔軟肚皮
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), bodyMat);
    torso.position.y = 0.44;
    torso.scale.set(1.02, 0.94, 1.08);
    torso.castShadow = true;
    bodyGroup.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.26, 16, 14), bellyMat);
    belly.position.set(0, 0.4, 0.17);
    belly.scale.set(0.95, 0.92, 0.82);
    bodyGroup.add(belly);

    // 精緻鎏金神域領巾＋胸前靈石
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.055, 10, 20), accentMat);
    collar.rotation.x = Math.PI / 2 + 0.15;
    collar.position.set(0, 0.68, 0.03);
    bodyGroup.add(collar);

    const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.072, 0), gemMat);
    chestGem.position.set(0, 0.65, 0.3);
    bodyGroup.add(chestGem);

    // 可愛左右小爪（走路時交替擺動）
    const footGeo = new THREE.SphereGeometry(0.11, 12, 10);
    const fl = new THREE.Mesh(footGeo, bodyMat);
    fl.scale.set(0.9, 0.68, 1.25);
    fl.position.set(-0.18, 0.12, 0.08);
    bodyGroup.add(fl);
    const fr = new THREE.Mesh(footGeo, bodyMat);
    fr.scale.set(0.9, 0.68, 1.25);
    fr.position.set(0.18, 0.12, 0.08);
    bodyGroup.add(fr);
    this.footLeft = fl;
    this.footRight = fr;

    // 圓潤大頭
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 18, 16), bodyMat);
    head.position.set(0, 0.92, 0.06);
    head.scale.set(1.06, 0.96, 1.0);
    head.castShadow = true;
    bodyGroup.add(head);

    // 動漫雙高光亮眼＋粉嫩腮紅
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.066, 12, 10), eyeMat);
      eye.position.set(s * 0.135, 0.94, 0.355);
      eye.scale.set(0.92, 1.08, 0.72);
      bodyGroup.add(eye);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), irisMat);
      iris.position.set(s * 0.135, 0.918, 0.388);
      iris.scale.set(1, 0.72, 0.5);
      bodyGroup.add(iris);

      const hiMain = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 6), shineMat);
      hiMain.position.set(s * 0.115, 0.965, 0.398);
      bodyGroup.add(hiMain);

      const hiSub = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), shineMat);
      hiSub.position.set(s * 0.155, 0.922, 0.4);
      bodyGroup.add(hiSub);

      const blush = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), blushMat);
      blush.position.set(s * 0.22, 0.86, 0.31);
      blush.scale.set(1.2, 0.65, 0.5);
      bodyGroup.add(blush);
    }

    // 重置專屬動態部件參考
    this.wingLeft = null;
    this.wingRight = null;
    this.earLeft = null;
    this.earRight = null;
    this.orbitProp = null;

    if (cfg.id === 'jade_dragon') {
      // 玉鱗小神龍：圓潤龍吻＋分叉金鹿角＋背鰭＋雲尾＋環繞懸浮玉龍珠
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bellyMat);
      snout.position.set(0, 0.84, 0.37);
      snout.scale.set(1.25, 0.78, 0.85);
      bodyGroup.add(snout);

      for (const s of [-1, 1]) {
        const hornMain = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.28, 7), accentMat);
        hornMain.position.set(s * 0.17, 1.24, 0.02);
        hornMain.rotation.set(-0.22, 0, -s * 0.32);
        bodyGroup.add(hornMain);

        const hornBranch = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.14, 6), accentMat);
        hornBranch.position.set(s * 0.24, 1.28, 0.06);
        hornBranch.rotation.set(0.1, 0, -s * 0.82);
        bodyGroup.add(hornBranch);
      }

      // 頭頂至背部玉鰭
      for (let i = 0; i < 3; i += 1) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 5), accentMat);
        fin.position.set(0, 1.18 - i * 0.22, -0.18 - i * 0.08);
        fin.rotation.x = -0.75;
        bodyGroup.add(fin);
      }

      const tail = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.072, 10, 16, Math.PI * 1.28), bodyMat);
      tail.position.set(0, 0.42, -0.34);
      tail.rotation.y = Math.PI / 2;
      bodyGroup.add(tail);

      const tailTuft = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), accentMat);
      tailTuft.position.set(0, 0.64, -0.52);
      bodyGroup.add(tailTuft);

      // 繞身懸浮發光玉龍珠
      const orbGroup = new THREE.Group();
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), gemMat);
      const pearlRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.016, 8, 18),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 })
      );
      pearlRing.rotation.x = Math.PI / 3;
      orbGroup.add(pearl, pearlRing);
      orbGroup.position.set(0.55, 0.96, 0.1);
      bodyGroup.add(orbGroup);
      this.orbitProp = orbGroup;
    } else if (cfg.id === 'moon_rabbit') {
      // 廣寒小玉兔：粉鼻＋內粉長兔耳＋蓬鬆圓尾＋星月光輪＋飄浮月星
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), blushMat);
      nose.position.set(0, 0.87, 0.39);
      bodyGroup.add(nose);

      const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xfbcfe8, roughness: 0.5 });
      for (const s of [-1, 1]) {
        const earPivot = new THREE.Group();
        earPivot.position.set(s * 0.14, 1.16, 0.02);
        earPivot.rotation.z = -s * 0.2;

        const earOuter = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.32, 8, 10), bodyMat);
        earOuter.position.y = 0.18;
        earOuter.scale.set(0.95, 1, 0.68);
        earPivot.add(earOuter);

        const earInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.22, 6, 8), innerEarMat);
        earInner.position.set(0, 0.17, 0.032);
        earInner.scale.set(0.9, 1, 0.5);
        earPivot.add(earInner);

        bodyGroup.add(earPivot);
        if (s < 0) this.earLeft = earPivot;
        else this.earRight = earPivot;
      }

      const puffTail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bellyMat);
      puffTail.position.set(0, 0.34, -0.36);
      bodyGroup.add(puffTail);

      // 背後星月光輪
      const haloGroup = new THREE.Group();
      haloGroup.position.set(0, 0.96, -0.26);
      const moonHalo = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.034, 10, 24), accentMat);
      const starGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), gemMat);
      starGem.position.set(0, 0.4, 0);
      haloGroup.add(moonHalo, starGem);
      bodyGroup.add(haloGroup);
      this.orbitProp = haloGroup;
    } else {
      // 聖日小獅鷲：精雕黃金彎喙＋日輪王冠＋多層羽毛飛翼＋金焰獅尾
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.18, 6), accentMat);
      beak.position.set(0, 0.86, 0.4);
      beak.rotation.x = Math.PI / 2 + 0.22;
      bodyGroup.add(beak);

      // 三尖日輪王冠
      for (let i = -1; i <= 1; i += 1) {
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.045, i === 0 ? 0.22 : 0.15, 5),
          accentMat
        );
        spike.position.set(i * 0.11, 1.24 + (i === 0 ? 0.03 : 0), 0.06);
        spike.rotation.z = -i * 0.28;
        bodyGroup.add(spike);
      }

      // 多層扇羽雙翼（取代生硬方塊）
      for (const s of [-1, 1]) {
        const wingPivot = new THREE.Group();
        wingPivot.position.set(s * 0.33, 0.56, -0.06);
        for (let f = 0; f < 3; f += 1) {
          const feather = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.055 - f * 0.008, 0.28 - f * 0.04, 6, 8),
            f === 0 ? accentMat : bellyMat
          );
          feather.rotation.z = s * (Math.PI / 2 - 0.15 - f * 0.28);
          feather.position.set(s * (0.18 - f * 0.02), 0.04 - f * 0.08, -f * 0.02);
          feather.scale.set(1, 1, 0.45);
          wingPivot.add(feather);
        }
        bodyGroup.add(wingPivot);
        if (s < 0) this.wingLeft = wingPivot;
        else this.wingRight = wingPivot;
      }

      const lionTail = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 14, Math.PI * 1.15), bodyMat);
      lionTail.position.set(0, 0.38, -0.34);
      lionTail.rotation.y = Math.PI / 2;
      bodyGroup.add(lionTail);

      const flameTip = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), gemMat);
      flameTip.position.set(0, 0.56, -0.5);
      bodyGroup.add(flameTip);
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
    const active = streak >= 2;
    if (this.streakRing) {
      this.streakRing.material.opacity = active ? Math.min(0.92, 0.38 + streak * 0.12) : 0;
    }
    if (this.streakRingInner) {
      this.streakRingInner.material.opacity = streak >= 3 ? Math.min(0.85, 0.35 + streak * 0.1) : 0;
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

    // 小爪交替踢動
    if (this.footLeft && this.footRight) {
      const kick = moving ? Math.sin(time * 16) * 0.08 : 0;
      this.footLeft.position.z = 0.08 + kick;
      this.footRight.position.z = 0.08 - kick;
    }

    // 兔耳隨跳躍輕輕擺動
    if (this.earLeft && this.earRight) {
      const bob = Math.sin(time * (moving ? 14 : 3.8)) * (moving ? 0.18 : 0.06);
      this.earLeft.rotation.z = 0.2 + bob;
      this.earRight.rotation.z = -0.2 - bob;
    }

    // 獅鷲扇羽拍翼
    if (this.wingLeft && this.wingRight) {
      const flap = Math.sin(time * (moving ? 16 : 6)) * 0.42;
      this.wingLeft.rotation.z = 0.18 + flap;
      this.wingRight.rotation.z = -0.18 - flap;
    }

    // 專屬環繞靈物動態（神龍玉珠公轉 / 玉兔月輪自轉）
    if (this.orbitProp) {
      if (this.tacticianId === 'jade_dragon') {
        const a = time * 1.9;
        this.orbitProp.position.set(Math.cos(a) * 0.56, 0.94 + Math.sin(time * 3.2) * 0.08, Math.sin(a) * 0.56);
        this.orbitProp.rotation.y += dt * 2.4;
      } else {
        this.orbitProp.rotation.z += dt * 0.85;
      }
    }

    if (this.streakRing && this.streak >= 2) {
      this.streakRing.rotation.z += dt * 1.8;
      const s = 1 + Math.sin(time * 4.5) * 0.08;
      this.streakRing.scale.setScalar(s);
    }
    if (this.streakRingInner && this.streak >= 3) {
      this.streakRingInner.rotation.z -= dt * 2.6;
    }
  }
}
