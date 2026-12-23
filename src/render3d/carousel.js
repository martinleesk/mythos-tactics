/**
 * 3D 諸神祭壇選秀轉盤（Pantheon Draft Carousel 3D Stage — v72 商業級星象法陣）
 * 徹底告別舊版啡色厚餅與膠方塊：改用半透明黃金星象光陣＋神聖腳環＋雕金圓形裝備圖示懸浮牌
 */

import * as THREE from 'three';
import { disposeHeroMesh } from './heroFactory.js';

function createRuneCircleTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // 柔和中央聖光底暈
  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 245);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
  grad.addColorStop(0.55, 'rgba(250, 204, 21, 0.14)');
  grad.addColorStop(0.86, 'rgba(217, 119, 6, 0.18)');
  grad.addColorStop(1, 'rgba(217, 119, 6, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 245, 0, Math.PI * 2);
  ctx.fill();

  // 多層雕金星象圓環
  const rings = [
    { r: 236, w: 3.5, a: 0.92 },
    { r: 222, w: 1.5, a: 0.65 },
    { r: 196, w: 2.2, a: 0.78 },
    { r: 128, w: 1.8, a: 0.62 },
    { r: 74, w: 2.2, a: 0.8 },
  ];
  for (const rg of rings) {
    ctx.strokeStyle = `rgba(253, 224, 71, ${rg.a})`;
    ctx.lineWidth = rg.w;
    ctx.beginPath();
    ctx.arc(cx, cy, rg.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 12 宮星曆刻度與符文點
  for (let i = 0; i < 12; i += 1) {
    const a = (Math.PI * 2 * i) / 12;
    ctx.strokeStyle = 'rgba(254, 243, 199, 0.72)';
    ctx.lineWidth = i % 3 === 0 ? 2.5 : 1.3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 196, cy + Math.sin(a) * 196);
    ctx.lineTo(cx + Math.cos(a) * 236, cy + Math.sin(a) * 236);
    ctx.stroke();

    const midA = a + Math.PI / 12;
    ctx.fillStyle = 'rgba(254, 249, 195, 0.85)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(midA) * 210, cy + Math.sin(midA) * 210, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // 八芒星羅盤主軸
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.58)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (Math.PI * 2 * i) / 8;
    ctx.moveTo(cx + Math.cos(a) * 74, cy + Math.sin(a) * 74);
    ctx.lineTo(cx + Math.cos(a) * 196, cy + Math.sin(a) * 196);
  }
  ctx.stroke();

  // 四方大星芒尖角
  ctx.fillStyle = 'rgba(254, 240, 138, 0.88)';
  for (let i = 0; i < 4; i += 1) {
    const a = (Math.PI * 2 * i) / 4;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(236, -7);
    ctx.lineTo(254, 0);
    ctx.lineTo(236, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const MAT_BADGE_COLORS = {
  blade: '#f59e0b',
  bow: '#38bdf8',
  orb: '#a855f7',
  plate: '#94a3b8',
  heart: '#ef4444',
  mythic_seal: '#fde047',
};

function drawMaterialGlyph(ctx, materialId, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = '#fef9c3';
  ctx.fillStyle = MAT_BADGE_COLORS[materialId] || '#facc15';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (materialId === 'blade') {
    // 聖劍
    ctx.beginPath();
    ctx.moveTo(-22, 22);
    ctx.lineTo(22, -22);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(10, -24);
    ctx.lineTo(24, -24);
    ctx.lineTo(24, -10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.lineTo(-4, 16);
    ctx.stroke();
  } else if (materialId === 'bow') {
    // 神弓
    ctx.beginPath();
    ctx.arc(-4, 0, 22, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(24, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, -7);
    ctx.lineTo(25, 0);
    ctx.lineTo(16, 7);
    ctx.fill();
  } else if (materialId === 'orb') {
    // 魔力法球
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-6, -6, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (materialId === 'plate') {
    // 神盾護甲
    ctx.beginPath();
    ctx.moveTo(0, -23);
    ctx.lineTo(20, -14);
    ctx.lineTo(16, 10);
    ctx.lineTo(0, 24);
    ctx.lineTo(-16, 10);
    ctx.lineTo(-20, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (materialId === 'heart') {
    // 生命之心
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.bezierCurveTo(-28, 4, -24, -22, 0, -8);
    ctx.bezierCurveTo(24, -22, 28, 4, 0, 20);
    ctx.fill();
    ctx.stroke();
  } else {
    // 神印星芒
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI * 2 * i) / 8 - Math.PI / 2;
      const r = i % 2 === 0 ? 22 : 9;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function createMaterialBadgeTexture(materialId) {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  // 外暈
  const glow = ctx.createRadialGradient(cx, cy, 34, cx, cy, 62);
  glow.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
  glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();

  // 深黑金底盤
  const bg = ctx.createRadialGradient(cx, cy - 8, 6, cx, cy, 46);
  bg.addColorStop(0, '#332618');
  bg.addColorStop(1, '#121520');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(cx, cy, 45, 0, Math.PI * 2);
  ctx.fill();

  // 雕金雙邊框
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 45, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 39, 0, Math.PI * 2);
  ctx.stroke();

  drawMaterialGlyph(ctx, materialId, cx, cy);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class Carousel3D {
  constructor(scene) {
    this.scene = scene;
    this.group = null;
    this.entries = [];
    this.hitMeshes = [];
    this._textures = [];
    this.active = false;
    this.angle = 0;
  }

  open(offers, buildHeroFn) {
    this.close();
    this.active = true;
    this.angle = 0;

    const group = new THREE.Group();
    group.position.set(0, -0.09, 0.2);

    // 貼地半透明黃金星象法陣（零厚重啡色泥餅）
    const runeTex = createRuneCircleTexture();
    this._textures.push(runeTex);
    const runeMat = new THREE.MeshBasicMaterial({
      map: runeTex,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const runePlane = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 7.6), runeMat);
    runePlane.rotation.x = -Math.PI / 2;
    group.add(runePlane);

    const radius = 3.25;
    const footAuraGeo = new THREE.RingGeometry(0.46, 0.62, 28);
    const footInnerGeo = new THREE.CircleGeometry(0.46, 24);

    for (let i = 0; i < offers.length; i += 1) {
      const offer = offers[i];
      const baseAngle = (Math.PI * 2 * i) / offers.length;
      const slotGroup = new THREE.Group();
      slotGroup.position.set(Math.cos(baseAngle) * radius, 0, Math.sin(baseAngle) * radius);

      // 英雄腳底神聖光環（無啡色厚餅！）
      const auraMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const footAura = new THREE.Mesh(footAuraGeo, auraMat);
      footAura.rotation.x = -Math.PI / 2;
      footAura.position.y = 0.02;
      slotGroup.add(footAura);

      const footFill = new THREE.Mesh(
        footInnerGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      footFill.rotation.x = -Math.PI / 2;
      footFill.position.y = 0.015;
      slotGroup.add(footFill);

      // 真 3D 英雄模型（放大 1.22× 展現正面氣勢，面向外圍繞圈漫步）
      const heroMesh = buildHeroFn({
        heroId: offer.heroId,
        pantheon: offer.pantheon,
        star: 1,
        side: 'player',
      });
      heroMesh.scale.multiplyScalar(1.22);
      heroMesh.position.y = 0.03;
      heroMesh.rotation.y = -baseAngle + Math.PI / 2;
      slotGroup.add(heroMesh);

      // 英雄頭頂雕金圓形裝備圖示牌（Sprite 永遠面向鏡頭，徹底取代黃／粉紅膠方塊）
      const badgeTex = createMaterialBadgeTexture(offer.materialId);
      this._textures.push(badgeTex);
      const badgeMat = new THREE.SpriteMaterial({
        map: badgeTex,
        transparent: true,
        depthWrite: false,
      });
      const badge = new THREE.Sprite(badgeMat);
      badge.scale.set(0.88, 0.88, 1);
      badge.position.set(0, 2.38, 0);
      slotGroup.add(badge);

      // 透明大點擊熱區，確保桌面／手機一撳即搶
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 2.8, 10),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitMesh.position.y = 1.3;
      hitMesh.userData = { carouselOffer: offer, slotGroup };
      slotGroup.add(hitMesh);

      group.add(slotGroup);
      this.entries.push({ offer, slotGroup, heroMesh, orb: badge, baseAngle });
      this.hitMeshes.push(hitMesh);
    }

    this.group = group;
    this.scene.add(group);
  }

  getSlotWorldPos(slotIndex) {
    const entry = this.entries[slotIndex];
    if (!entry) return new THREE.Vector3();
    const out = new THREE.Vector3();
    entry.slotGroup.getWorldPosition(out);
    return out;
  }

  pickOffer(raycaster) {
    if (!this.active || this.hitMeshes.length === 0) return null;
    const hits = raycaster.intersectObjects(this.hitMeshes, false);
    if (hits.length === 0) return null;
    return hits[0].object.userData?.carouselOffer ?? null;
  }

  update(dt, time) {
    if (!this.active || !this.group) return;
    this.angle += dt * 0.34;
    this.group.rotation.y = this.angle;
    for (let i = 0; i < this.entries.length; i += 1) {
      const e = this.entries[i];
      e.orb.position.y = 2.38 + Math.sin(time * 3.0 + i) * 0.1;
    }
  }

  close() {
    this.active = false;
    if (this.group) {
      for (const e of this.entries) disposeHeroMesh(e.heroMesh);
      this.scene.remove(this.group);
      this.group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      this.group = null;
    }
    for (const tex of this._textures) {
      tex.dispose();
    }
    this._textures = [];
    this.entries = [];
    this.hitMeshes = [];
  }
}
