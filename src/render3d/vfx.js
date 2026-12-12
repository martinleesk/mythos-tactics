/**
 * 3D 特效管理器（投射物、命中火花粒子、神話大招 VFX、三合一神格升階光柱、陣亡靈魂消散）
 * 強制遵守 AGENTS.md 紅線：每個特效生命週期結束時必須呼叫 .dispose() 釋放 Geometry 與 Material
 */

import * as THREE from 'three';

const PANTHEON_VFX_COLOR = Object.freeze({
  eastern:  0xff6b57,
  greek:    0x60a5fa,
  norse:    0x38bdf8,
  egyptian: 0xffb703,
  japanese: 0xf472b6,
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

  spawnSparks(worldPos, { color = 0xfef08a, count = 8, speed = 2.6, duration = 0.36, size = 0.08 } = {}) {
    const group = new THREE.Group();
    group.position.copy(worldPos).add(new THREE.Vector3(0, 0.72, 0));

    const particles = [];
    for (let i = 0; i < count; i += 1) {
      const geo = new THREE.OctahedronGeometry(size, 0);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      const pMesh = new THREE.Mesh(geo, mat);
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const elev = 0.5 + Math.random() * 1.4;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed * (0.7 + Math.random() * 0.6),
        elev * speed * 0.65,
        Math.sin(angle) * speed * (0.7 + Math.random() * 0.6)
      );
      group.add(pMesh);
      particles.push({ mesh: pMesh, mat, vel });
    }

    this._register(group, duration, (p) => {
      const t = p * duration;
      for (const item of particles) {
        item.mesh.position.set(
          item.vel.x * t,
          item.vel.y * t - 3.6 * t * t,
          item.vel.z * t
        );
        item.mesh.rotation.x += 0.18;
        item.mesh.rotation.y += 0.15;
        const s = Math.max(0.05, 1 - p);
        item.mesh.scale.setScalar(s);
        item.mat.opacity = 1 - p;
      }
    });
  }

  spawnAttack({ from, to, ranged = false, crit = false }) {
    const color = crit ? 0xfacc15 : 0xe2e8f0;
    if (ranged) {
      const geo = new THREE.SphereGeometry(crit ? 0.15 : 0.1, 8, 8);
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
      const orb = new THREE.Mesh(geo, mat);
      const start = from.clone().add(new THREE.Vector3(0, 0.85, 0));
      const end = to.clone().add(new THREE.Vector3(0, 0.75, 0));
      orb.position.copy(start);

      this._register(orb, 0.22, (p) => {
        orb.position.lerpVectors(start, end, p);
        orb.scale.setScalar(1 + Math.sin(p * Math.PI) * 0.45);
        mat.opacity = 1 - p * 0.35;
      });
    } else {
      const geo = new THREE.RingGeometry(0.18, crit ? 0.62 : 0.46, 12);
      const mat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.position.copy(to).add(new THREE.Vector3(0, 0.72, 0));
      ring.rotation.x = Math.PI / 2;

      this._register(ring, 0.24, (p) => {
        const s = 0.55 + p * (crit ? 1.85 : 1.35);
        ring.scale.setScalar(s);
        mat.opacity = 1 - p;
      });
    }

    this.spawnSparks(to, {
      color: crit ? 0xfacc15 : 0xf1f5f9,
      count: crit ? 10 : 5,
      speed: crit ? 3.2 : 2.1,
      duration: crit ? 0.42 : 0.28,
      size: crit ? 0.1 : 0.065,
    });
  }

  _spawnJaggedLightning(pos, color = 0xbae6fd) {
    const group = new THREE.Group();
    const points = [];
    const segments = 7;
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const jitter = i === 0 || i === segments ? 0 : 0.34;
      points.push(new THREE.Vector3(
        pos.x + (Math.random() - 0.5) * jitter * 2,
        6.2 * (1 - t) + 0.1,
        pos.z + (Math.random() - 0.5) * jitter * 2
      ));
    }

    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
    const lineMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1.0 });
    group.add(new THREE.Line(lineGeo, lineMat));

    const coreGeo = new THREE.CylinderGeometry(0.06, 0.22, 6.2, 6);
    const coreMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.72 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.set(pos.x, 3.1, pos.z);
    group.add(core);

    const scorchGeo = new THREE.RingGeometry(0.15, 0.95, 16);
    const scorchMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
    });
    const scorch = new THREE.Mesh(scorchGeo, scorchMat);
    scorch.position.set(pos.x, 0.12, pos.z);
    scorch.rotation.x = -Math.PI / 2;
    group.add(scorch);

    this._register(group, 0.48, (p) => {
      core.scale.set(1 - p * 0.75, 1, 1 - p * 0.75);
      coreMat.opacity = (1 - p) * 0.72;
      lineMat.opacity = 1 - p;
      scorch.scale.setScalar(0.6 + p * 1.4);
      scorchMat.opacity = (1 - p) * 0.9;
    });
  }

  spawnUltimate({ casterPos, targetPositions = [], heroId, pantheon }) {
    const color = PANTHEON_VFX_COLOR[pantheon] ?? 0xfacc15;

    // 1. 施法者腳下神格法陣爆發
    const novaGeo = new THREE.RingGeometry(0.32, 1.55, 18);
    const novaMat = new THREE.MeshBasicMaterial({
      color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    const nova = new THREE.Mesh(novaGeo, novaMat);
    nova.position.copy(casterPos).add(new THREE.Vector3(0, 0.15, 0));
    nova.rotation.x = -Math.PI / 2;
    this._register(nova, 0.68, (p) => {
      nova.scale.setScalar(0.5 + p * 2.1);
      novaMat.opacity = 1 - p;
    });

    // 2. 英雄專屬大招演出
    const isLightning = heroId === 'zeus' || heroId === 'thor';
    const isShieldDome = heroId === 'athena';
    const isTidal = heroId === 'poseidon';
    const isTakamagaharaBarrier = pantheon === 'japanese';

    if (isTakamagaharaBarrier) {
      // 高天原專屬結界領域＋劍氣斬光環
      const domainGeo = new THREE.RingGeometry(1.1, 2.2, 8);
      const domainMat = new THREE.MeshBasicMaterial({
        color: heroId === 'amaterasu' ? 0xfde047 : 0xf472b6,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const domain = new THREE.Mesh(domainGeo, domainMat);
      domain.position.copy(casterPos).add(new THREE.Vector3(0, 0.16, 0));
      domain.rotation.x = -Math.PI / 2;
      this._register(domain, 0.82, (p) => {
        domain.rotation.z += 0.08;
        domain.scale.setScalar(0.65 + p * 1.35);
        domainMat.opacity = (1 - p) * 0.85;
      });
    }

    if (isShieldDome) {
      const domeGeo = new THREE.SphereGeometry(1.05, 14, 12);
      const domeMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        wireframe: true,
        transparent: true,
        opacity: 0.9,
      });
      const dome = new THREE.Mesh(domeGeo, domeMat);
      dome.position.copy(casterPos).add(new THREE.Vector3(0, 0.75, 0));
      this._register(dome, 0.85, (p) => {
        dome.scale.setScalar(0.85 + p * 0.6);
        dome.rotation.y += 0.09;
        domeMat.opacity = 1 - p;
      });
      this.spawnSparks(casterPos, { color: 0xfacc15, count: 12, speed: 2.4, duration: 0.6 });
      return;
    }

    if (isTidal) {
      const waveGeo = new THREE.TorusGeometry(0.75, 0.24, 10, 22);
      const waveMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
      });
      const wave = new THREE.Mesh(waveGeo, waveMat);
      wave.position.copy(casterPos).add(new THREE.Vector3(0, 0.35, 0));
      wave.rotation.x = Math.PI / 2;
      this._register(wave, 0.72, (p) => {
        wave.scale.setScalar(0.7 + p * 3.4);
        waveMat.opacity = (1 - p) * 0.85;
      });
    }

    const targets = targetPositions.length > 0 ? targetPositions : [casterPos];
    for (const pos of targets) {
      if (isLightning) {
        this._spawnJaggedLightning(pos, heroId === 'thor' ? 0x67e8f9 : 0xfef08a);
        this.spawnSparks(pos, { color: 0xbae6fd, count: 10, speed: 3.4, duration: 0.45 });
      } else {
        const burstGeo = new THREE.SphereGeometry(0.45, 10, 10);
        const burstMat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.88,
        });
        const burst = new THREE.Mesh(burstGeo, burstMat);
        burst.position.copy(pos).add(new THREE.Vector3(0, 0.75, 0));
        this._register(burst, 0.52, (p) => {
          burst.scale.setScalar(0.7 + p * 2.2);
          burstMat.opacity = 1 - p;
        });
        this.spawnSparks(pos, { color, count: 9, speed: 3.0, duration: 0.45 });
      }
    }
  }

  spawnDeathBurst(worldPos, pantheon) {
    const color = PANTHEON_VFX_COLOR[pantheon] ?? 0xe2e8f0;
    this.spawnSparks(worldPos, { color, count: 12, speed: 2.2, duration: 0.55, size: 0.09 });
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
    this.spawnSparks(worldPos, { color, count: 14, speed: 2.8, duration: 0.7, size: 0.1 });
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
