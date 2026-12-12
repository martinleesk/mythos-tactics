/**
 * 12 位公領域世界神話英雄 — 風格化低多邊形（Stylized Low-Poly）3D 棋子工廠
 * 每個角色具備獨特輪廓、神系配色、標誌神兵與星級光環（Ⅰ★ / Ⅱ★★ / Ⅲ★★★）
 */

import * as THREE from 'three';

const PANTHEON_PALETTE = Object.freeze({
  eastern:  { primary: 0xe63946, accent: 0xffd166, glow: 0x5ef2c0 },
  greek:    { primary: 0x3b82f6, accent: 0xf8fafc, glow: 0xfacc15 },
  norse:    { primary: 0x0ea5e9, accent: 0x94a3b8, glow: 0x67e8f9 },
  egyptian: { primary: 0xd97706, accent: 0xfef08a, glow: 0xff9f1c },
  japanese: { primary: 0xbe123c, accent: 0xfde68a, glow: 0xf472b6 },
});

const STAR_SCALE = Object.freeze({ 1: 1.0, 2: 1.18, 3: 1.38 });
const STAR_AURA_COLOR = Object.freeze({ 1: 0x94a3b8, 2: 0x60a5fa, 3: 0xfacc15 });

function makeMat(color, { emissive = 0x000000, emissiveIntensity = 0, metalness = 0.3, roughness = 0.45 } = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity,
    metalness,
    roughness,
  });
}

function addSignatureProp(group, heroId, palette) {
  const goldMat = makeMat(palette.accent, { metalness: 0.75, roughness: 0.25 });
  const glowMat = makeMat(palette.glow, { emissive: palette.glow, emissiveIntensity: 0.85 });

  switch (heroId) {
    case 'sun_wukong': {
      // 金箍棒＋金箍
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 6), goldMat);
      staff.position.set(0.38, 0.78, 0.12);
      staff.rotation.z = -0.22;
      group.add(staff);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 6, 12), goldMat);
      band.position.set(0, 1.15, 0);
      band.rotation.x = Math.PI / 2;
      group.add(band);
      break;
    }
    case 'nezha': {
      // 風火輪雙環＋火尖槍
      for (const sx of [-0.26, 0.26]) {
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12), glowMat);
        wheel.position.set(sx, 0.18, -0.05);
        wheel.rotation.y = Math.PI / 2;
        group.add(wheel);
      }
      const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 6), goldMat);
      spear.position.set(0.35, 0.75, 0.15);
      spear.rotation.z = -0.18;
      group.add(spear);
      break;
    }
    case 'nine_tailed_fox': {
      // 靈狐扇形尾＋浮空幻焰珠
      for (let i = -2; i <= 2; i += 1) {
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 5), glowMat);
        tail.position.set(i * 0.13, 0.55, -0.32);
        tail.rotation.x = -0.6;
        tail.rotation.z = -i * 0.28;
        group.add(tail);
      }
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), glowMat);
      orb.position.set(0.36, 0.92, 0.22);
      group.add(orb);
      break;
    }
    case 'zeus': {
      // 雷霆權杖＋金冠
      const bolt = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), glowMat);
      bolt.scale.set(0.55, 2.2, 0.55);
      bolt.position.set(0.4, 0.92, 0.15);
      bolt.rotation.z = -0.2;
      group.add(bolt);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.22, 6), goldMat);
      crown.position.set(0, 1.26, 0);
      group.add(crown);
      break;
    }
    case 'athena': {
      // 雅典娜神盾＋長矛
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 8), goldMat);
      shield.rotation.x = Math.PI / 2;
      shield.position.set(-0.34, 0.66, 0.24);
      group.add(shield);
      const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 6), goldMat);
      spear.position.set(0.36, 0.78, 0.12);
      group.add(spear);
      break;
    }
    case 'poseidon': {
      // 三叉戟
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.45, 6), goldMat);
      pole.position.set(0.38, 0.76, 0.12);
      group.add(pole);
      for (const ox of [-0.12, 0, 0.12]) {
        const prong = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.26, 5), glowMat);
        prong.position.set(0.38 + ox, 1.54, 0.12);
        group.add(prong);
      }
      break;
    }
    case 'thor': {
      // 雷神之錘
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.75, 6), goldMat);
      handle.position.set(0.38, 0.62, 0.18);
      handle.rotation.z = -0.35;
      group.add(handle);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.24), glowMat);
      head.position.set(0.49, 0.96, 0.18);
      group.add(head);
      break;
    }
    case 'loki': {
      // 雙角冠＋霜影雙刃
      for (const sx of [-0.14, 0.14]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.34, 5), goldMat);
        horn.position.set(sx, 1.24, 0.02);
        horn.rotation.z = sx > 0 ? -0.35 : 0.35;
        group.add(horn);
        const dagger = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.45, 4), glowMat);
        dagger.position.set(sx * 2.5, 0.62, 0.26);
        dagger.rotation.x = Math.PI / 2;
        group.add(dagger);
      }
      break;
    }
    case 'valkyrie': {
      // 英靈雙翼＋聖劍
      for (const sx of [-0.34, 0.34]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.55, 0.06), goldMat);
        wing.position.set(sx, 0.85, -0.24);
        wing.rotation.y = sx > 0 ? -0.35 : 0.35;
        wing.rotation.z = sx > 0 ? -0.25 : 0.25;
        group.add(wing);
      }
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.04), glowMat);
      blade.position.set(0.36, 0.78, 0.2);
      group.add(blade);
      break;
    }
    case 'anubis': {
      // 豺狼雙耳＋冥界權杖
      for (const sx of [-0.11, 0.11]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.32, 4), goldMat);
        ear.position.set(sx, 1.26, 0);
        group.add(ear);
      }
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.38, 6), goldMat);
      staff.position.set(0.36, 0.72, 0.14);
      group.add(staff);
      break;
    }
    case 'horus': {
      // 太陽神弓
      const bow = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 6, 12, Math.PI), glowMat);
      bow.position.set(0.34, 0.76, 0.18);
      bow.rotation.z = -Math.PI / 2;
      group.add(bow);
      break;
    }
    case 'ra': {
      // 頭頂日輪光盤＋聖杖
      const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 10), glowMat);
      sunDisk.position.set(0, 1.36, 0);
      group.add(sunDisk);
      const scepter = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.38, 6), goldMat);
      scepter.position.set(0.36, 0.74, 0.14);
      group.add(scepter);
      break;
    }
    case 'amaterasu': {
      // 八咫鏡光輪＋神聖玉杖
      const mirror = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 8, 16), glowMat);
      mirror.position.set(0, 1.02, -0.28);
      group.add(mirror);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
      orb.position.set(0.38, 0.92, 0.16);
      group.add(orb);
      break;
    }
    case 'susanoo': {
      // 天叢雲太刀
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.35, 0.03), glowMat);
      blade.position.set(0.38, 0.85, 0.18);
      blade.rotation.z = -0.24;
      group.add(blade);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.08), goldMat);
      guard.position.set(0.34, 0.42, 0.18);
      group.add(guard);
      break;
    }
    case 'tsukuyomi': {
      // 弦月光輪＋月刃
      const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 6, 14, Math.PI * 1.25), glowMat);
      crescent.position.set(0.34, 0.82, 0.16);
      crescent.rotation.z = -0.6;
      group.add(crescent);
      break;
    }
    case 'orochi': {
      // 多首蛇冠鱗角
      for (const sx of [-0.22, 0, 0.22]) {
        const serpent = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.44, 5), glowMat);
        serpent.position.set(sx, 1.24, -0.06);
        serpent.rotation.z = -sx * 1.2;
        group.add(serpent);
      }
      break;
    }
    default:
      break;
  }
}

export function createHeroMesh({ heroId, pantheon, star = 1, side = 'player', isBossUnit = false }) {
  const palette = PANTHEON_PALETTE[pantheon] ?? PANTHEON_PALETTE.greek;
  const group = new THREE.Group();

  // 陣營底座
  const baseColor = isBossUnit ? 0xf59e0b : (side === 'player' ? 0x22c55e : 0xef4444);
  const baseGeo = new THREE.CylinderGeometry(0.46, 0.52, 0.12, 8);
  const baseMat = makeMat(baseColor, { emissive: baseColor, emissiveIntensity: isBossUnit ? 0.65 : 0.25, roughness: 0.4 });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 0.06;
  base.receiveShadow = true;
  group.add(base);

  // 星級／首領光環
  if (star >= 2 || isBossUnit) {
    const auraColor = isBossUnit ? 0xff4500 : (STAR_AURA_COLOR[star] ?? 0xfacc15);
    const ringGeo = new THREE.TorusGeometry(0.56, isBossUnit || star === 3 ? 0.055 : 0.032, 8, 20);
    const ringMat = makeMat(auraColor, { emissive: auraColor, emissiveIntensity: isBossUnit || star === 3 ? 1.25 : 0.7 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.13;
    group.add(ring);
  }

  // 可獨立做待機呼吸、前衝砍擊、躍起大招與陣亡倒下動畫的身體容器
  const bodyRoot = new THREE.Group();
  bodyRoot.name = 'bodyRoot';
  group.add(bodyRoot);

  // 風格化低模身軀
  const bodyGeo = new THREE.CylinderGeometry(0.22, 0.34, 0.68, 6);
  const bodyMat = makeMat(palette.primary, { roughness: 0.48, metalness: 0.25 });
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.position.y = 0.48;
  body.castShadow = true;
  bodyRoot.add(body);

  // 神話戰袍披風（增加正背面辨識度與剪影層次）
  const capeGeo = new THREE.BoxGeometry(0.42, 0.56, 0.06);
  const capeMat = makeMat(palette.primary, { roughness: 0.7, metalness: 0.1 });
  const cape = new THREE.Mesh(capeGeo, capeMat);
  cape.position.set(0, 0.52, -0.25);
  cape.rotation.x = 0.2;
  cape.castShadow = true;
  bodyRoot.add(cape);

  // 肩甲／披肩
  const shoulderGeo = new THREE.CylinderGeometry(0.35, 0.26, 0.16, 6);
  const shoulderMat = makeMat(palette.accent, { metalness: 0.68, roughness: 0.28 });
  const shoulder = new THREE.Mesh(shoulderGeo, shoulderMat);
  shoulder.position.y = 0.78;
  shoulder.castShadow = true;
  bodyRoot.add(shoulder);

  // 頭部
  const headGeo = new THREE.DodecahedronGeometry(0.21, 0);
  const headMat = makeMat(0xf5d6ba, { roughness: 0.62 });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.y = 1.04;
  head.castShadow = true;
  bodyRoot.add(head);

  // 發光神目（強化面向與神格感）
  const eyeGeo = new THREE.BoxGeometry(0.05, 0.03, 0.04);
  const eyeMat = makeMat(palette.glow, { emissive: palette.glow, emissiveIntensity: 1.4 });
  for (const sx of [-0.07, 0.07]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx, 1.06, 0.18);
    bodyRoot.add(eye);
  }

  // 英雄專屬神兵與標誌
  addSignatureProp(bodyRoot, heroId, palette);

  // 記錄各材質初始發光狀態，供受擊閃白後精準還原
  const flashTargets = [];
  bodyRoot.traverse((child) => {
    if (child.isMesh && child.material && child.material.emissive) {
      flashTargets.push({
        mat: child.material,
        origHex: child.material.emissive.getHex(),
        origIntensity: child.material.emissiveIntensity,
      });
    }
  });

  const scale = (STAR_SCALE[star] ?? 1.0) * (isBossUnit ? 1.42 : 1.0);
  group.scale.setScalar(scale);
  group.userData = {
    bodyRoot,
    flashTargets,
    baseScale: scale,
    animPhase: Math.random() * Math.PI * 2,
  };

  // 面向對手
  group.rotation.y = side === 'player' ? Math.PI : 0;

  return group;
}

export function setHeroHitFlash(group, active) {
  const targets = group?.userData?.flashTargets;
  if (!targets) return;
  for (const t of targets) {
    if (active) {
      t.mat.emissive.setHex(0xffffff);
      t.mat.emissiveIntensity = 0.95;
    } else {
      t.mat.emissive.setHex(t.origHex);
      t.mat.emissiveIntensity = t.origIntensity;
    }
  }
}

export function disposeHeroMesh(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
}
