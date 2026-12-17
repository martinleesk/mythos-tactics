/**
 * 3D 諸神祭壇選秀轉盤（Pantheon Draft Carousel 3D Stage）
 * 於開局及中盤喺棋盤中央升起旋轉黃金祭壇，6 名真 3D 英雄攜帶發光神材晶球環繞旋轉供搶奪
 */

import * as THREE from 'three';
import { disposeHeroMesh } from './heroFactory.js';

export class Carousel3D {
  constructor(scene) {
    this.scene = scene;
    this.group = null;
    this.entries = [];
    this.hitMeshes = [];
    this.active = false;
    this.angle = 0;
  }

  open(offers, buildHeroFn) {
    this.close();
    this.active = true;
    this.angle = 0;

    const group = new THREE.Group();
    group.position.set(0, 0.05, 0.2);

    // 中央旋轉鎏金祭壇光環
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerRing = new THREE.Mesh(new THREE.RingGeometry(3.0, 3.45, 36), ringMat);
    outerRing.rotation.x = -Math.PI / 2;
    group.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.15, 24),
      ringMat.clone()
    );
    innerRing.rotation.x = -Math.PI / 2;
    group.add(innerRing);

    const radius = 3.15;
    const pedGeo = new THREE.CylinderGeometry(0.68, 0.78, 0.14, 12);
    const pedMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      metalness: 0.65,
      roughness: 0.28,
    });

    for (let i = 0; i < offers.length; i += 1) {
      const offer = offers[i];
      const baseAngle = (Math.PI * 2 * i) / offers.length;
      const slotGroup = new THREE.Group();
      slotGroup.position.set(Math.cos(baseAngle) * radius, 0, Math.sin(baseAngle) * radius);

      const ped = new THREE.Mesh(pedGeo, pedMat);
      ped.position.y = 0.07;
      slotGroup.add(ped);

      // 實裝真 3D 英雄模型
      const heroMesh = buildHeroFn({
        heroId: offer.heroId,
        pantheon: offer.pantheon,
        star: 1,
        side: 'player',
      });
      heroMesh.position.y = 0.14;
      heroMesh.rotation.y = -baseAngle + Math.PI / 2;
      slotGroup.add(heroMesh);

      // 英雄上方漂浮神材晶球
      const orbMat = new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        metalness: 0.4,
        roughness: 0.2,
      });
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), orbMat);
      orb.position.set(0.42, 1.55, 0);
      slotGroup.add(orb);

      // 透明大點擊熱區，確保手機手指一撳即中
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.85, 2.2, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hitMesh.position.y = 1.1;
      hitMesh.userData = { carouselOffer: offer, slotGroup };
      slotGroup.add(hitMesh);

      group.add(slotGroup);
      this.entries.push({ offer, slotGroup, heroMesh, orb, baseAngle });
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
    this.angle += dt * 0.42;
    this.group.rotation.y = this.angle;
    for (let i = 0; i < this.entries.length; i += 1) {
      const e = this.entries[i];
      e.orb.rotation.y += dt * 2.2;
      e.orb.position.y = 1.55 + Math.sin(time * 3.4 + i) * 0.1;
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
    this.entries = [];
    this.hitMeshes = [];
  }
}
