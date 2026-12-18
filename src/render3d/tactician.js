/**
 * 3D 原創「神域守護靈／弈使（Spirit Guardian Tacticians）」— 8 款專屬修長動漫 3D 造型
 * - 人形神使（2 位）：焚天靈俠（黑紅武袍＋肩扛金箍神棍）、星穹劍姬（白藍金袍＋浮空青金光劍）
 * - 星象靈體（1 位）：星象靈偶（曜黑金菱晶核心＋雙層反向自轉青金星象環）
 * - 高飽和修長靈獸（5 位）：幽月星狐（紫藍雙尾）、翡翠雲麟（翠綠金角）、熾陽神狼（赤紅日輪）、雷鳴黑虎（曜黑電金）、金曦天馬（流金藍翼）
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
  constructor(scene, tacticianId = 'flame_hero') {
    this.scene = scene;
    this.tacticianId = tacticianId;
    this.root = null;
    this.bodyGroup = null;
    this.streakRing = null;
    this.streakRingInner = null;
    this.orbitProp = null;
    this.orbitProp2 = null;
    this.wingLeft = null;
    this.wingRight = null;
    this.legs = [];

    this.homePos = new THREE.Vector3(-6.2, 0, 4.55);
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
    root.scale.setScalar(0.86);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 1.42),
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

    this.streakRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.84, 24),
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
      new THREE.RingGeometry(0.36, 0.48, 18),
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

    const bodyGroup = new THREE.Group();
    root.add(bodyGroup);

    this.wingLeft = null;
    this.wingRight = null;
    this.orbitProp = null;
    this.orbitProp2 = null;
    this.legs = [];

    if (cfg.kind === 'human') {
      this._buildHumanoid(bodyGroup, cfg);
    } else if (cfg.kind === 'astral') {
      this._buildAstralSpirit(bodyGroup, cfg);
    } else {
      this._buildSleekBeast(bodyGroup, cfg);
    }

    this.root = root;
    this.bodyGroup = bodyGroup;
    this.scene.add(root);
    this.setWinStreak(this.streak);
  }

  _buildHumanoid(group, cfg) {
    const isMaiden = cfg.id === 'sword_maiden';
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xfce1cc, roughness: 0.58 });
    const mainMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.48, metalness: 0.1 });
    const trimMat = new THREE.MeshStandardMaterial({ color: cfg.bellyColor, roughness: 0.45, metalness: 0.12 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5c542,
      emissive: 0xd97706,
      emissiveIntensity: 0.2,
      roughness: 0.25,
      metalness: 0.78,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: isMaiden ? 0xcbd5f5 : 0x6b1d22,
      roughness: 0.45,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: isMaiden ? 0x38bdf8 : 0xf59e0b });

    // 修長雙腿
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.36, 8, 10), isMaiden ? mainMat : mainMat);
      leg.position.set(s * 0.11, 0.24, 0);
      group.add(leg);
      this.legs.push(leg);
    }

    // 帥氣長袍／武道下擺
    const coat = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.29, 0.56, 16, 1, false),
      mainMat
    );
    coat.position.y = 0.62;
    coat.castShadow = true;
    group.add(coat);

    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 10, 20), isMaiden ? trimMat : goldMat);
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.72;
    group.add(sash);

    // 上身胸甲與肩甲
    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.36, 14), trimMat);
    chest.position.y = 0.94;
    chest.castShadow = true;
    group.add(chest);

    for (const s of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), goldMat);
      pauldron.position.set(s * 0.21, 1.07, 0);
      pauldron.scale.set(1.1, 0.72, 0.95);
      group.add(pauldron);

      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.28, 8, 8), skinMat);
      arm.position.set(s * 0.23, 0.9, 0.04);
      arm.rotation.z = s * 0.26;
      group.add(arm);
    }

    // 頭部＋動漫雙眼＋造型髮型
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 18, 16), skinMat);
    head.position.set(0, 1.32, 0.02);
    head.castShadow = true;
    group.add(head);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), eyeMat);
      eye.position.set(s * 0.072, 1.32, 0.19);
      group.add(eye);
    }

    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hairCap.position.set(0, 1.35, -0.01);
    group.add(hairCap);

    if (isMaiden) {
      // 星穹劍姬：飄逸銀藍長髮＋懸浮青金星劍
      const longHair = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.78, 12), hairMat);
      longHair.position.set(0, 0.98, -0.14);
      longHair.rotation.x = 0.18;
      group.add(longHair);

      const swordGroup = new THREE.Group();
      swordGroup.position.set(0.46, 1.15, 0.12);
      const bladeMat = new THREE.MeshStandardMaterial({
        color: 0x7dd3fc,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.9,
        roughness: 0.15,
      });
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.68, 4), bladeMat);
      blade.position.y = 0.22;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.06), goldMat);
      guard.position.y = -0.12;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.18, 8), trimMat);
      hilt.position.y = -0.22;
      swordGroup.add(blade, guard, hilt);
      group.add(swordGroup);
      this.orbitProp = swordGroup;
    } else {
      // 焚天靈俠：暗紅緋紅圍巾＋肩扛發光黃金神棍
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 10, 20), trimMat);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.y = 1.13;
      group.add(scarf);

      const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.03), trimMat);
      scarfTail.position.set(-0.14, 0.96, -0.2);
      scarfTail.rotation.set(0.45, 0, 0.28);
      group.add(scarfTail);

      const staffGroup = new THREE.Group();
      staffGroup.position.set(0.06, 1.16, -0.06);
      staffGroup.rotation.set(0.08, 0.2, -1.26);
      const staffBody = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.38, 10), goldMat);
      const staffGlow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.042, 0.22, 10),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      staffGlow.position.y = 0.58;
      const staffGlow2 = staffGlow.clone();
      staffGlow2.position.y = -0.58;
      staffGroup.add(staffBody, staffGlow, staffGlow2);
      group.add(staffGroup);
      this.orbitProp = staffGroup;
    }
  }

  _buildAstralSpirit(group, cfg) {
    const obsidianMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.28, metalness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf5c542,
      emissive: 0xb45309,
      emissiveIntensity: 0.22,
      roughness: 0.22,
      metalness: 0.85,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x14b8a6,
      emissiveIntensity: 1.0,
      roughness: 0.12,
    });

    // 浮空曜黑菱晶神核
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), obsidianMat);
    core.position.y = 0.98;
    core.scale.set(0.85, 1.25, 0.72);
    core.castShadow = true;
    group.add(core);

    const eyeCore = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 10, 20), cyanGlowMat);
    eyeCore.position.set(0, 0.98, 0.24);
    group.add(eyeCore);

    const lowerShard = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 6), obsidianMat);
    lowerShard.position.y = 0.42;
    lowerShard.rotation.x = Math.PI;
    group.add(lowerShard);

    // 雙層反向自轉青金星象環
    const ringOuter = new THREE.Group();
    ringOuter.position.y = 0.98;
    const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.032, 10, 32), goldMat);
    const r1Glow = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.015, 8, 28), cyanGlowMat);
    ringOuter.add(r1, r1Glow);
    for (let i = 0; i < 4; i += 1) {
      const a = (i * Math.PI) / 2;
      const spike = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), goldMat);
      spike.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0);
      ringOuter.add(spike);
    }
    group.add(ringOuter);
    this.orbitProp = ringOuter;

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 10, 28), cyanGlowMat);
    ringInner.position.y = 0.98;
    ringInner.rotation.x = Math.PI / 3;
    group.add(ringInner);
    this.orbitProp2 = ringInner;
  }

  _buildSleekBeast(group, cfg) {
    const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.bodyColor, roughness: 0.52, metalness: 0.08 });
    const subMat = new THREE.MeshStandardMaterial({ color: cfg.bellyColor, roughness: 0.45, metalness: 0.12 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: cfg.accentColor,
      emissive: cfg.glowColor,
      emissiveIntensity: 0.32,
      roughness: 0.24,
      metalness: 0.72,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const isTall = cfg.id === 'jade_kirin' || cfg.id === 'gold_pegasus';
    const legH = isTall ? 0.46 : 0.34;
    const torsoY = legH + 0.18;

    // 修長四足靈獸身軀
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(isTall ? 0.19 : 0.21, 0.52, 10, 14), bodyMat);
    torso.rotation.x = Math.PI / 2;
    torso.position.set(0, torsoY, 0);
    torso.castShadow = true;
    group.add(torso);

    // 四條修長動態靈足
    const legCoords = [
      [-0.14, 0.24],
      [0.14, 0.24],
      [-0.14, -0.24],
      [0.14, -0.24],
    ];
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, legH, 8, 8), bodyMat);
      leg.position.set(lx, legH * 0.52, lz);
      group.add(leg);
      this.legs.push(leg);
    }

    // 優雅昂揚頸部＋精悍頭部＋神獸眼眸
    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, isTall ? 0.36 : 0.22, 8, 10), bodyMat);
    neck.position.set(0, torsoY + (isTall ? 0.26 : 0.18), 0.32);
    neck.rotation.x = 0.34;
    group.add(neck);

    const headY = torsoY + (isTall ? 0.48 : 0.34);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 14), bodyMat);
    head.position.set(0, headY, 0.44);
    head.scale.set(0.92, 0.9, 1.18);
    head.castShadow = true;
    group.add(head);

    const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 8), bodyMat);
    muzzle.position.set(0, headY - 0.04, 0.62);
    muzzle.rotation.x = Math.PI / 2 + 0.1;
    group.add(muzzle);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), eyeMat);
      eye.position.set(s * 0.095, headY + 0.02, 0.56);
      group.add(eye);

      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.2, 6), bodyMat);
      ear.position.set(s * 0.11, headY + 0.19, 0.4);
      ear.rotation.z = -s * 0.22;
      group.add(ear);
    }

    // 各隻靈獸專屬標誌配件
    if (cfg.id === 'moon_fox') {
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.016, 8, 14, Math.PI * 1.25), goldMat);
      crescent.position.set(0, headY + 0.09, 0.59);
      group.add(crescent);

      for (const s of [-1, 1]) {
        const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.42, 8, 10), subMat);
        tail.position.set(s * 0.14, torsoY + 0.22, -0.44);
        tail.rotation.set(-0.65, s * 0.25, -s * 0.32);
        group.add(tail);
      }
    } else if (cfg.id === 'jade_kirin') {
      for (const s of [-1, 1]) {
        const antler = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.36, 6), goldMat);
        antler.position.set(s * 0.12, headY + 0.28, 0.42);
        antler.rotation.z = -s * 0.28;
        group.add(antler);
      }
      const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 10, 22), subMat);
      ribbon.position.set(0, torsoY + 0.18, 0.16);
      ribbon.rotation.x = Math.PI / 2 - 0.35;
      group.add(ribbon);
      this.orbitProp = ribbon;
    } else if (cfg.id === 'solar_wolf') {
      const sunHalo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 10, 22), goldMat);
      sunHalo.position.set(0, torsoY + 0.34, 0.02);
      group.add(sunHalo);
      this.orbitProp = sunHalo;

      const flameTail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 8), goldMat);
      flameTail.position.set(0, torsoY + 0.18, -0.46);
      flameTail.rotation.x = -0.68;
      group.add(flameTail);
    } else if (cfg.id === 'thunder_tiger') {
      const mane = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.068, 10, 18), subMat);
      mane.position.set(0, torsoY + 0.16, 0.28);
      mane.rotation.x = Math.PI / 2 - 0.4;
      group.add(mane);
      this.orbitProp = mane;

      const stripe1 = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.022, 8, 18), goldMat);
      stripe1.position.set(0, torsoY, 0.05);
      const stripe2 = stripe1.clone();
      stripe2.position.z = -0.14;
      group.add(stripe1, stripe2);
    } else if (cfg.id === 'gold_pegasus') {
      const mane = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 8, 10), subMat);
      mane.position.set(0, headY - 0.04, 0.26);
      mane.rotation.x = 0.5;
      group.add(mane);

      for (const s of [-1, 1]) {
        const wingPivot = new THREE.Group();
        wingPivot.position.set(s * 0.2, torsoY + 0.12, 0.06);
        for (let f = 0; f < 3; f += 1) {
          const feather = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.055 - f * 0.006, 0.44 - f * 0.05, 8, 10),
            f === 0 ? goldMat : subMat
          );
          feather.rotation.z = s * (Math.PI / 2 - 0.35 - f * 0.24);
          feather.position.set(s * (0.28 - f * 0.03), 0.16 - f * 0.08, -f * 0.03);
          feather.scale.set(1, 1, 0.38);
          wingPivot.add(feather);
        }
        group.add(wingPivot);
        if (s < 0) this.wingLeft = wingPivot;
        else this.wingRight = wingPivot;
      }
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

    const isFloating = this.tacticianId === 'astral_spirit';
    let yOff = isFloating ? 0.14 + Math.sin(time * 2.8) * 0.09 : Math.sin(time * 3.0) * 0.04;
    let rotY = 0;
    let rotZ = 0;

    if (moving) {
      yOff = isFloating ? 0.22 + Math.sin(time * 6) * 0.08 : Math.abs(Math.sin(time * 12)) * 0.2;
      rotZ = Math.cos(time * 12) * 0.08;
    }
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
      const p = 1 - this.celebrateTimer / 0.95;
      yOff = Math.sin(p * Math.PI) * 0.82;
      rotY = p * Math.PI * 2;
    } else if (this.hurtTimer > 0) {
      this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      rotZ = Math.sin(time * 32) * 0.25;
    }

    this.bodyGroup.position.y = yOff;
    this.bodyGroup.rotation.set(0, rotY, rotZ);

    if (this.legs.length > 0) {
      const swing = moving ? Math.sin(time * 15) * 0.42 : 0;
      this.legs.forEach((leg, idx) => {
        leg.rotation.x = idx % 2 === 0 ? swing : -swing;
      });
    }

    if (this.wingLeft && this.wingRight) {
      const flap = Math.sin(time * (moving ? 14 : 4.5)) * 0.34;
      this.wingLeft.rotation.z = 0.2 + flap;
      this.wingRight.rotation.z = -0.2 - flap;
    }

    if (this.orbitProp) {
      if (this.tacticianId === 'astral_spirit') {
        this.orbitProp.rotation.z += dt * 1.1;
      } else if (this.tacticianId === 'sword_maiden') {
        this.orbitProp.position.y = 1.15 + Math.sin(time * 3.4) * 0.08;
        this.orbitProp.rotation.y += dt * 1.6;
      } else if (this.tacticianId === 'solar_wolf') {
        this.orbitProp.rotation.z += dt * 0.9;
      }
    }
    if (this.orbitProp2) {
      this.orbitProp2.rotation.y -= dt * 1.6;
      this.orbitProp2.rotation.z -= dt * 0.8;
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
