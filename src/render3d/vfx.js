/**
 * 3D 特效管理器（投射物、神話大招 VFX、三合一神格升階光柱）
 * 強制遵守 AGENTS.md 紅線：每個特效生命週期結束時必須呼叫 .dispose() 釋放 Geometry 與 Material
 */

import * as THREE from 'three';

const PANTHEON_VFX_COLOR = Object.freeze({
  eastern:  0xff6b57,
  greek:    0x60a5fa,
  norse:    0x38bdf8,
  egyptian: 0xffb703,
});

function disposeObject3D(obj) {
  obj.traverse((child) => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material.dispose();
      }
    }
  });
}

export class VfxManager {
  constructor(scene) {
    this.scene = scene;
    this.active = [];
  }

  _register(mesh, duration, onUpdate) {
    this.scene.add(mesh);
    this.active.push({ mesh, elapsed: 0, duration, onUpdate });
  }

  spawnAttack({ from, to, ranged = false, crit = false }) {
    const color = crit ? 0xfacc15 : 0xe2e8f0;
    if (ranged) {
      const geo = new THREE.SphereGeometry(crit ? 0.14 : 0.1, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      const orb = new THREE.Mesh(geo, mat);
      const start = from.clone().add(new THREE.Vector3(0, 0.85, 0));
      const end = to.clone().add(new THREE.Vector3(0, 0.75, 0));
      orb.position.copy(start);

      this._register(orb, 0.24, (p) => {
        orb.position.lerpVectors(start, end, p);
        mat.opacity = 1 - p * 0.4;
      });
    } else {
      const geo = new THREE.RingGeometry(0.18, 0.46, 12);
      const mat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.position.copy(to).add(new THREE.Vector3(0, 0.7, 0));
      ring.rotation.x = Math.PI / 2;

      this._register(ring, 0.22, (p) => {
        const s = 0.6 + p * 1.4;
        ring.scale.setScalar(s);
        mat.opacity = 1 - p;
      });
    }
  }

  spawnUltimate({ casterPos, targetPositions = [], heroId, pantheon }) {
    const color = PANTHEON_VFX_COLOR[pantheon] ?? 0xfacc15;

    // 1. 施法者腳下神格法陣爆發
    const novaGeo = new THREE.RingGeometry(0.3, 1.45, 18);
    const novaMat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const nova = new THREE.Mesh(novaGeo, novaMat);
    nova.position.copy(casterPos).add(new THREE.Vector3(0, 0.15, 0));
    nova.rotation.x = -Math.PI / 2;
    this._register(nova, 0.65, (p) => {
      nova.scale.setScalar(0.5 + p * 1.9);
      novaMat.opacity = 1 - p;
    });

    // 2. 英雄專屬目標特效（落雷／護盾球／太陽爆裂／衝擊光柱）
    const isLightning = heroId === 'zeus' || heroId === 'thor';
    const isShieldDome = heroId === 'athena';

    if (isShieldDome) {
      const domeGeo = new THREE.SphereGeometry(0.95, 14, 12);
      const domeMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        wireframe: true,
        transparent: true,
        opacity: 0.85,
      });
      const dome = new THREE.Mesh(domeGeo, domeMat);
      dome.position.copy(casterPos).add(new THREE.Vector3(0, 0.75, 0));
      this._register(dome, 0.75, (p) => {
        dome.scale.setScalar(0.85 + p * 0.5);
        dome.rotation.y += 0.08;
        domeMat.opacity = 1 - p;
      });
      return;
    }

    const targets = targetPositions.length > 0 ? targetPositions : [casterPos];
    for (const pos of targets) {
      if (isLightning) {
        const boltGeo = new THREE.CylinderGeometry(0.08, 0.24, 6.0, 6);
        const boltMat = new THREE.MeshBasicMaterial({
          color: 0xbae6fd,
          transparent: true,
          opacity: 0.95,
        });
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.position.set(pos.x, 3.0, pos.z);
        this._register(bolt, 0.42, (p) => {
          bolt.scale.set(1 - p * 0.6, 1, 1 - p * 0.6);
          boltMat.opacity = 1 - p;
        });
      } else {
        const burstGeo = new THREE.SphereGeometry(0.42, 10, 10);
        const burstMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.88,
        });
        const burst = new THREE.Mesh(burstGeo, burstMat);
        burst.position.copy(pos).add(new THREE.Vector3(0, 0.75, 0));
        this._register(burst, 0.5, (p) => {
          burst.scale.setScalar(0.7 + p * 2.1);
          burstMat.opacity = 1 - p;
        });
      }
    }
  }

  spawnStarUpPillar(worldPos, star = 2) {
    const color = star >= 3 ? 0xfacc15 : 0x60a5fa;
    const geo = new THREE.CylinderGeometry(0.55, 0.72, 5.2, 12, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const pillar = new THREE.Mesh(geo, mat);
    pillar.position.set(worldPos.x, 2.6, worldPos.z);

    this._register(pillar, 0.95, (p) => {
      pillar.rotation.y += 0.1;
      pillar.scale.set(1 + p * 0.4, 1, 1 + p * 0.4);
      mat.opacity = (1 - p) * 0.85;
    });
  }

  update(dt) {
    for (let i = this.active.length - 1; i >= 0; i -= 1) {
      const fx = this.active[i];
      fx.elapsed += dt;
      const p = Math.min(1, fx.elapsed / fx.duration);
      fx.onUpdate(p);

      if (fx.elapsed >= fx.duration) {
        this.scene.remove(fx.mesh);
        disposeObject3D(fx.mesh);
        this.active.splice(i, 1);
      }
    }
  }

  clearAll() {
    for (const fx of this.active) {
      this.scene.remove(fx.mesh);
      disposeObject3D(fx.mesh);
    }
    this.active = [];
  }
}
