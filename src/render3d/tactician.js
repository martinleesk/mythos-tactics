/**
 * 3D 原創「神域小靈獸化身（Spirit Guardian Tactician）」
 * 極簡圓潤萌系卡通 3D 設計（Vinyl-Clay 質感、飽滿梨形輪廓、大眼雙高光、腮紅與專屬小配件）：
 * - 玉雲小龍（jade_dragon）：薄荷翠玉胖龍＋奶油圓肚＋雙金角＋頭頂懸浮金光環＋雲朵尾
 * - 月宮玉兔（moon_rabbit）：麻糬白圓兔＋粉紫長耳＋新月金冠＋靛紫金邊領巾＋手捧發光圓月
 * - 聖日小獅鷲（sun_griffin）：暖金圓滾小騎士＋日輪金盔＋緋紅小披風＋黃金長槍＋拍翼小翅膀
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

function createCartoonEyes(parent, y, z, eyeSpacing = 0.145, scale = 1.0, browColor = 0x1e293b) {
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.0 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x161c2c, roughness: 0.1, metalness: 0.15 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xff8da8, transparent: true, opacity: 0.56 });
  const browMat = new THREE.MeshStandardMaterial({ color: browColor, roughness: 0.45, metalness: 0.1 });

  for (const s of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.088 * scale, 14, 12), scleraMat);
    sclera.position.set(s * eyeSpacing, y, z);
    sclera.scale.set(0.96, 1.08, 0.56);
    parent.add(sclera);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.068 * scale, 14, 12), pupilMat);
    pupil.position.set(s * (eyeSpacing - 0.008), y - 0.004, z + 0.028 * scale);
    pupil.scale.set(0.94, 1.06, 0.58);
    parent.add(pupil);

    const hiBig = new THREE.Mesh(new THREE.SphereGeometry(0.026 * scale, 8, 8), shineMat);
    hiBig.position.set(s * (eyeSpacing - 0.025), y + 0.026 * scale, z + 0.056 * scale);
    parent.add(hiBig);

    const hiSmall = new THREE.Mesh(new THREE.SphereGeometry(0.013 * scale, 8, 6), shineMat);
    hiSmall.position.set(s * (eyeSpacing + 0.018), y - 0.022 * scale, z + 0.055 * scale);
    parent.add(hiSmall);

    // 帥氣自信斜挑眉（QQ 大眼＋型格神態關鍵）
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.018 * scale, 0.09 * scale, 6, 8), browMat);
    brow.position.set(s * (eyeSpacing + 0.005), y + 0.095 * scale, z + 0.032 * scale);
    brow.rotation.z = s * 0.34;
    brow.rotation.y = s * 0.22;
    parent.add(brow);

    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.062 * scale, 10, 8), blushMat);
    blush.position.set(s * (eyeSpacing + 0.09), y - 0.085 * scale, z - 0.02);
    blush.scale.set(1.25, 0.62, 0.42);
    parent.add(blush);
  }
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
    this.armLeft = null;
    this.armRight = null;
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
    root.scale.setScalar(0.84);

    // 柔和腳底接觸陰影
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 1.36),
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

    // 雙層連勝黃金光環
    const streakMatOuter = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.streakRing = new THREE.Mesh(new THREE.RingGeometry(0.56, 0.82, 24), streakMatOuter);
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
    this.streakRingInner = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.47, 18), streakMatInner);
    this.streakRingInner.rotation.x = -Math.PI / 2;
    this.streakRingInner.position.y = 0.06;
    root.add(this.streakRingInner);

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    // Vinyl-Clay 柔和霧面卡通材質（避免塑膠反光感）
    const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.62, metalness: 0.02 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: cfg.bellyColor, roughness: 0.68, metalness: 0.0 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: cfg.accentColor,
      emissive: 0xd97706,
      emissiveIntensity: 0.18,
      roughness: 0.28,
      metalness: 0.72,
    });
    const mouthMat = new THREE.MeshStandardMaterial({ color: 0x9f2d42, roughness: 0.55 });

    this.wingLeft = null;
    this.wingRight = null;
    this.armLeft = null;
    this.armRight = null;
    this.footLeft = null;
    this.footRight = null;
    this.earLeft = null;
    this.earRight = null;
    this.orbitProp = null;

    if (cfg.id === 'jade_dragon') {
      this._buildJadeDragon(bodyGroup, bodyMat, bellyMat, goldMat, mouthMat);
    } else if (cfg.id === 'moon_rabbit') {
      this._buildMoonRabbit(bodyGroup, bodyMat, bellyMat, goldMat, mouthMat);
    } else {
      this._buildSunGriffin(bodyGroup, bodyMat, bellyMat, goldMat, mouthMat);
    }

    this.root = root;
    this.bodyGroup = bodyGroup;
    this.scene.add(root);
    this.setWinStreak(this.streak);
  }

  _buildJadeDragon(group, bodyMat, bellyMat, goldMat, mouthMat) {
    // 胖胖梨形身軀＋大奶油圓肚
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 22, 18), bodyMat);
    torso.position.set(0, 0.44, 0);
    torso.scale.set(1.06, 0.96, 1.04);
    torso.castShadow = true;
    group.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 16), bellyMat);
    belly.position.set(0, 0.41, 0.2);
    belly.scale.set(0.94, 0.92, 0.72);
    group.add(belly);

    // 圓潤小腳與帥氣武道起手雙手（左手前推聚氣、右手收腰蓄勢）
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), bodyMat);
      foot.scale.set(0.95, 0.68, 1.26);
      foot.position.set(s * 0.22, 0.11, s < 0 ? 0.14 : 0.02);
      group.add(foot);
      if (s < 0) this.footLeft = foot;
      else this.footRight = foot;

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.16, 8, 10), bodyMat);
      if (s < 0) {
        arm.position.set(-0.34, 0.58, 0.28);
        arm.rotation.set(1.15, 0.15, -0.35);
      } else {
        arm.position.set(0.38, 0.48, 0.06);
        arm.rotation.set(0.25, -0.2, 0.78);
      }
      group.add(arm);
      if (s < 0) this.armLeft = arm;
      else this.armRight = arm;
    }

    // 前掌凝聚翠金元氣球＋雙能量環（帥氣武道姿勢亮點）
    const chiOrbMat = new THREE.MeshStandardMaterial({
      color: 0x6ee7b7,
      emissive: 0x10b981,
      emissiveIntensity: 0.9,
      roughness: 0.15,
    });
    const chiGroup = new THREE.Group();
    chiGroup.position.set(-0.38, 0.62, 0.5);
    const chiCore = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), chiOrbMat);
    const chiRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.018, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 })
    );
    chiRing.rotation.x = Math.PI / 3;
    chiGroup.add(chiCore, chiRing);
    group.add(chiGroup);

    // 超萌大圓頭＋微突小龍吻＋微笑
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 18), bodyMat);
    head.position.set(0, 0.98, 0.05);
    head.scale.set(1.12, 0.96, 1.02);
    head.castShadow = true;
    group.add(head);

    const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), bodyMat);
    snout.position.set(0, 0.89, 0.36);
    snout.scale.set(1.35, 0.72, 0.82);
    group.add(snout);

    const smile = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mouthMat);
    smile.position.set(0, 0.83, 0.42);
    smile.scale.set(1.25, 0.55, 0.5);
    group.add(smile);

    createCartoonEyes(group, 1.01, 0.37, 0.155, 1.04);

    // 雙金小龍角＋腮邊小鰭
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.15, 8, 10), goldMat);
      horn.position.set(s * 0.2, 1.32, 0.03);
      horn.rotation.set(-0.18, 0, -s * 0.35);
      group.add(horn);

      const cheekFin = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.14, 8), bodyMat);
      cheekFin.position.set(s * 0.42, 0.94, 0.0);
      cheekFin.rotation.z = -s * 1.35;
      group.add(cheekFin);
    }

    // 頭頂懸浮金光環（呼應 2D 立繪標誌！）
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 12, 24), goldMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 1.5, 0.02);
    group.add(halo);
    this.orbitProp = halo;

    // 圓潤彎尾＋尾端奶油雲朵球
    const tail = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.09, 12, 18, Math.PI * 1.1), bodyMat);
    tail.position.set(0, 0.42, -0.34);
    tail.rotation.y = Math.PI / 2;
    group.add(tail);

    const cloudGroup = new THREE.Group();
    cloudGroup.position.set(0, 0.62, -0.54);
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), bellyMat);
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), bellyMat);
    c2.position.set(0.07, 0.05, -0.02);
    const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), bellyMat);
    c3.position.set(-0.07, 0.04, 0.02);
    cloudGroup.add(c1, c2, c3);
    group.add(cloudGroup);
  }

  _buildMoonRabbit(group, bodyMat, bellyMat, goldMat, mouthMat) {
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0x4c4899, roughness: 0.55, metalness: 0.08 });
    const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xf5b8d4, roughness: 0.65 });
    const moonOrbMat = new THREE.MeshStandardMaterial({
      color: 0xffef9f,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });

    // 超圓麻糬團子一體身軀
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 22, 18), bodyMat);
    body.position.set(0, 0.46, 0);
    body.scale.set(1.06, 0.94, 1.02);
    body.castShadow = true;
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.41, 22, 18), bodyMat);
    head.position.set(0, 0.96, 0.03);
    head.scale.set(1.1, 0.94, 1.0);
    head.castShadow = true;
    group.add(head);

    // 靛紫金邊領巾＋垂墜飄帶
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.072, 12, 24), scarfMat);
    scarf.rotation.x = Math.PI / 2 + 0.14;
    scarf.position.set(0, 0.69, 0.04);
    group.add(scarf);

    const scarfTrim = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.02, 8, 24), goldMat);
    scarfTrim.rotation.x = Math.PI / 2 + 0.14;
    scarfTrim.position.set(0, 0.66, 0.05);
    group.add(scarfTrim);

    // 可愛小腳＋抱月圓爪
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), bodyMat);
      foot.scale.set(0.96, 0.64, 1.28);
      foot.position.set(s * 0.2, 0.1, 0.08);
      group.add(foot);
      if (s < 0) this.footLeft = foot;
      else this.footRight = foot;

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.14, 8, 10), bodyMat);
      arm.position.set(s * 0.28, 0.52, 0.3);
      arm.rotation.set(0.65, -s * 0.45, s * 0.4);
      group.add(arm);
      if (s < 0) this.armLeft = arm;
      else this.armRight = arm;
    }

    // 手捧發光金月珠
    const moonOrb = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), moonOrbMat);
    moonOrb.position.set(0, 0.5, 0.43);
    group.add(moonOrb);
    this.orbitProp = moonOrb;

    // 可愛粉紅小鼻＋笑嘴＋大星眼
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), innerEarMat);
    nose.position.set(0, 0.91, 0.43);
    nose.scale.set(1.2, 0.85, 0.7);
    group.add(nose);

    const smile = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), mouthMat);
    smile.position.set(0, 0.84, 0.41);
    smile.scale.set(1.1, 0.65, 0.5);
    group.add(smile);

    createCartoonEyes(group, 0.99, 0.39, 0.15, 1.06);

    // 圓潤粉內長兔耳
    for (const s of [-1, 1]) {
      const earPivot = new THREE.Group();
      earPivot.position.set(s * 0.18, 1.24, 0.0);
      earPivot.rotation.z = -s * 0.22;

      const earOuter = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 10, 12), bodyMat);
      earOuter.position.y = 0.2;
      earOuter.scale.set(0.95, 1.0, 0.62);
      earPivot.add(earOuter);

      const earInner = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.24, 8, 10), innerEarMat);
      earInner.position.set(0, 0.19, 0.044);
      earInner.scale.set(0.9, 1.0, 0.45);
      earPivot.add(earInner);

      group.add(earPivot);
      if (s < 0) this.earLeft = earPivot;
      else this.earRight = earPivot;
    }

    // 額頭新月金冠
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.034, 10, 18, Math.PI * 1.25), goldMat);
    crescent.position.set(0, 1.35, 0.16);
    crescent.rotation.z = -Math.PI * 0.12;
    group.add(crescent);

    // 蓬鬆棉球尾
    const puffTail = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 12), bellyMat);
    puffTail.position.set(0, 0.34, -0.42);
    group.add(puffTail);
  }

  _buildSunGriffin(group, bodyMat, bellyMat, goldMat, mouthMat) {
    const capeMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.52, side: THREE.DoubleSide });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.72 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.38 });

    // 圓滾小騎士身軀＋金胸甲
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.41, 20, 18), bodyMat);
    torso.position.set(0, 0.43, 0);
    torso.scale.set(1.06, 0.94, 1.0);
    torso.castShadow = true;
    group.add(torso);

    const armor = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14, -Math.PI * 0.45, Math.PI * 0.9, 0.25, Math.PI * 0.55), goldMat);
    armor.position.set(0, 0.48, 0.09);
    armor.rotation.y = Math.PI / 2;
    group.add(armor);

    const sunEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), goldMat);
    sunEmblem.position.set(0, 0.5, 0.44);
    group.add(sunEmblem);

    // 背後緋紅小披風
    const cape = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.5, 0.52, 16, 1, true, Math.PI * 0.65, Math.PI * 0.7),
      capeMat
    );
    cape.position.set(0, 0.44, -0.1);
    cape.rotation.x = 0.22;
    group.add(cape);

    // 小腳爪＋騎士小手（右手持槍）
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), beakMat);
      foot.scale.set(1.0, 0.6, 1.25);
      foot.position.set(s * 0.19, 0.1, 0.08);
      group.add(foot);
      if (s < 0) this.footLeft = foot;
      else this.footRight = foot;

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.13, 8, 10), bodyMat);
      arm.position.set(s * 0.38, 0.5, 0.12);
      arm.rotation.set(0.35, 0, s * 0.65);
      group.add(arm);
      if (s < 0) this.armLeft = arm;
      else this.armRight = arm;
    }

    // 帥氣斜指前方嘅黃金騎士長槍＋日炎槍尖光效
    const lanceGroup = new THREE.Group();
    lanceGroup.position.set(0.46, 0.6, 0.28);
    lanceGroup.rotation.set(0.72, 0.1, -0.2);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 1.04, 10), woodMat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 8), goldMat);
    tip.position.y = 0.62;
    const tipGlow = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.72 })
    );
    tipGlow.position.y = 0.72;
    lanceGroup.add(shaft, tip, tipGlow);
    group.add(lanceGroup);

    // 圓滾頭＋開放式黃金聖騎士頭盔＋日輪冠
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 18), bodyMat);
    head.position.set(0, 0.95, 0.04);
    head.scale.set(1.08, 0.96, 1.0);
    head.castShadow = true;
    group.add(head);

    const helm = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
      goldMat
    );
    helm.position.set(0, 1.0, 0.02);
    helm.rotation.x = -0.16;
    group.add(helm);

    const helmCrown = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.028, 10, 18, Math.PI), goldMat);
    helmCrown.position.set(0, 1.38, 0.02);
    group.add(helmCrown);

    for (let i = -1; i <= 1; i += 1) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.045, i === 0 ? 0.18 : 0.13, 6), goldMat);
      ray.position.set(i * 0.12, 1.48 - Math.abs(i) * 0.04, 0.02);
      ray.rotation.z = -i * 0.4;
      group.add(ray);
    }

    // 可愛圓鈍金喙＋大眼
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.16, 10), beakMat);
    beak.position.set(0, 0.9, 0.42);
    beak.rotation.x = Math.PI / 2 + 0.12;
    group.add(beak);

    const smile = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), mouthMat);
    smile.position.set(0, 0.84, 0.39);
    group.add(smile);

    createCartoonEyes(group, 0.97, 0.36, 0.145, 0.98);

    // 圓潤卡通雙翼（左右對稱拍翼）
    for (const s of [-1, 1]) {
      const wingPivot = new THREE.Group();
      wingPivot.position.set(s * 0.34, 0.62, -0.14);
      for (let f = 0; f < 3; f += 1) {
        const feather = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.064 - f * 0.008, 0.24 - f * 0.03, 8, 10),
          f === 0 ? bodyMat : bellyMat
        );
        feather.rotation.z = s * (Math.PI / 2 - 0.18 - f * 0.28);
        feather.position.set(s * (0.17 - f * 0.02), 0.06 - f * 0.08, -f * 0.02);
        feather.scale.set(1, 1, 0.5);
        wingPivot.add(feather);
      }
      group.add(wingPivot);
      if (s < 0) this.wingLeft = wingPivot;
      else this.wingRight = wingPivot;
    }
  }

  getPosition() {
    return this.root ? this.root.position.clone() : this.homePos.clone();
  }

  moveTo(worldPos) {
    if (!worldPos) return;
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

    let yOff = Math.abs(Math.sin(time * 3.4)) * 0.08;
    let rotY = 0;
    let rotZ = Math.sin(time * 3.4) * 0.035;
    let squashY = 1 + Math.sin(time * 6.8) * 0.03;

    if (moving) {
      yOff = Math.abs(Math.sin(time * 13)) * 0.34;
      rotZ = Math.cos(time * 13) * 0.14;
      squashY = 1 + Math.sin(time * 26) * 0.06;
    }
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
      const p = 1 - this.celebrateTimer / 0.95;
      yOff = Math.sin(p * Math.PI) * 0.88;
      rotY = p * Math.PI * 2;
      squashY = 1 + Math.sin(p * Math.PI) * 0.12;
    } else if (this.hurtTimer > 0) {
      this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      rotZ = Math.sin(time * 32) * 0.28;
    }

    this.bodyGroup.position.y = yOff;
    this.bodyGroup.rotation.set(0, rotY, rotZ);
    this.bodyGroup.scale.set(1 / Math.sqrt(squashY), squashY, 1 / Math.sqrt(squashY));

    if (this.footLeft && this.footRight) {
      const kick = moving ? Math.sin(time * 15) * 0.09 : 0;
      this.footLeft.position.z = 0.08 + kick;
      this.footRight.position.z = 0.08 - kick;
    }

    if (this.armLeft && this.armRight) {
      const wave = Math.sin(time * (moving ? 14 : 4.2)) * (moving ? 0.3 : 0.14);
      this.armLeft.rotation.z = -0.65 - wave;
      this.armRight.rotation.z = 0.65 + wave;
    }

    if (this.earLeft && this.earRight) {
      const bob = Math.sin(time * (moving ? 14 : 3.6)) * (moving ? 0.2 : 0.07);
      this.earLeft.rotation.z = 0.22 + bob;
      this.earRight.rotation.z = -0.22 - bob;
    }

    if (this.wingLeft && this.wingRight) {
      const flap = Math.sin(time * (moving ? 16 : 6)) * 0.42;
      this.wingLeft.rotation.z = 0.18 + flap;
      this.wingRight.rotation.z = -0.18 - flap;
    }

    if (this.orbitProp) {
      if (this.tacticianId === 'jade_dragon') {
        this.orbitProp.position.y = 1.5 + Math.sin(time * 3.8) * 0.05;
        this.orbitProp.rotation.z += dt * 1.4;
      } else if (this.tacticianId === 'moon_rabbit') {
        this.orbitProp.position.y = 0.5 + Math.sin(time * 4.0) * 0.03;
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
