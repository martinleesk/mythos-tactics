/**
 * 3D 特效管理器（揮擊刀光軌跡、元素箭矢／法球、16 英雄專屬神話大招 VFX、升階光柱、陣亡消散）
 * 強制遵守 AGENTS.md 紅線：每個特效生命週期結束時必須呼叫 .dispose() 釋放 Geometry 與 Material
 */

import * as THREE from 'three';

const PANTHEON_VFX_COLOR = Object.freeze({
  eastern:  0xff6b57,
  greek:    0x60a5fa,
  norse:    0x38bdf8,
  egyptian: 0xffb703,
  japanese: 0xf472b6,
  babylon:  0xfacc15,
  celtic:   0x34d399,
  maya:     0x22d3ee,
  avalon:   0x60a5fa,
  slavic:   0x67e8f9,
});

const HERO_ATTACK_COLOR = Object.freeze({
  sun_wukong: 0xfacc15,
  nezha: 0xff4500,
  nine_tailed_fox: 0xf472b6,
  zeus: 0x7dd3fc,
  athena: 0xfde047,
  poseidon: 0x38bdf8,
  thor: 0x67e8f9,
  loki: 0x34d399,
  valkyrie: 0x93c5fd,
  anubis: 0x22d3ee,
  horus: 0xfbbf24,
  ra: 0xf97316,
  amaterasu: 0xfef08a,
  susanoo: 0x38bdf8,
  tsukuyomi: 0xc084fc,
  orochi: 0xa855f7,
  pangu: 0x34d399,
  apollo: 0xfbbf24,
  odin: 0x60a5fa,
  osiris: 0x2dd4bf,
  izanagi: 0x2dd4bf,
  enkidu: 0x34d399,
  ishtar: 0xfde047,
  marduk: 0x38bdf8,
  gilgamesh: 0xfacc15,
  nuwa: 0x34d399,
  fuxi: 0x60a5fa,
  houyi: 0xff6b35,
  yangjian: 0x38bdf8,
  hera: 0xc084fc,
  hades: 0xa855f7,
  artemis: 0x5eead4,
  ares: 0xff4500,
  freya: 0x6ee7b7,
  heimdall: 0x38bdf8,
  tyr: 0x93c5fd,
  fenrir: 0x38bdf8,
  isis: 0x2dd4bf,
  set: 0xf97316,
  bastet: 0xfde047,
  thoth: 0x818cf8,
  izanami: 0xc084fc,
  kaguya: 0xfde047,
  shuten: 0xef4444,
  tiamat: 0x22d3ee,
  shamash: 0xfde047,
  nabu: 0x60a5fa,
  ereshkigal: 0xfb7185,
  dagda: 0x34d399,
  nuada: 0x6ee7b7,
  cu_chulainn: 0xef4444,
  scathach: 0xf43f5e,
  morrigan: 0xa855f7,
  danu: 0x6ee7b7,
  brigid: 0xff6b35,
  lugh: 0xfef08a,
  chaac: 0x22d3ee,
  ah_puch: 0x2dd4bf,
  camazotz: 0xf43f5e,
  kukulkan: 0x34d399,
  ixchel: 0x67e8f9,
  quetzalcoatl: 0x2dd4bf,
  hunahpu: 0x34d399,
  kinich: 0xfde047,
  gawain: 0xfef08a,
  lady_lake: 0x67e8f9,
  lancelot: 0x93c5fd,
  king_arthur: 0xfacc15,
  morgan_le_fay: 0xc084fc,
  merlin: 0x818cf8,
  tristan: 0x6ee7b7,
  mordred: 0xf43f5e,
  veles: 0x34d399,
  belobog: 0xfef08a,
  svarog: 0xff6b35,
  perun: 0x38bdf8,
  morana: 0x67e8f9,
  chernobog: 0xa855f7,
  baba_yaga: 0x4ade80,
  firebird_zhar: 0xff6b35,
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

function makeAddMat(color, opacity = 0.92, extra = {}) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    ...extra,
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
      const mat = makeAddMat(color, 0.95);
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

  /**
   * 揮擊弧形刀光軌跡（3D 新月斬擊光弧，依攻擊方向自動旋轉）
   */
  _spawnSlashArc(from, to, color, { scale = 1.0, tiltZ = 0.35, duration = 0.24 } = {}) {
    const group = new THREE.Group();
    const mid = from.clone().lerp(to, 0.58);
    group.position.set(mid.x, 0.88, mid.z);
    group.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);

    const arcGeo = new THREE.RingGeometry(0.42 * scale, 0.88 * scale, 18, 1, -Math.PI * 0.45, Math.PI * 0.9);
    const arcMat = makeAddMat(color, 0.92, { side: THREE.DoubleSide });
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.rotation.x = -Math.PI / 2 + tiltZ;
    group.add(arc);

    const coreGeo = new THREE.RingGeometry(0.64 * scale, 0.84 * scale, 18, 1, -Math.PI * 0.35, Math.PI * 0.7);
    const coreMat = makeAddMat(0xffffff, 0.95, { side: THREE.DoubleSide });
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.rotation.x = arc.rotation.x;
    group.add(core);

    this._register(group, duration, (p) => {
      arc.rotation.z = -1.1 + p * 2.4;
      core.rotation.z = arc.rotation.z;
      const s = 0.72 + p * 0.55;
      group.scale.setScalar(s);
      arcMat.opacity = (1 - p) * 0.92;
      coreMat.opacity = (1 - p) * 0.95;
    });
  }

  spawnAttack({ from, to, ranged = false, crit = false, pantheon = null, heroId = null }) {
    const baseColor = HERO_ATTACK_COLOR[heroId] ?? PANTHEON_VFX_COLOR[pantheon] ?? 0xe2e8f0;
    const color = crit ? 0xfacc15 : baseColor;

    if (ranged) {
      // 流光元素箭矢／法球（含尾跡拖光）
      const proj = new THREE.Group();
      const head = new THREE.Mesh(new THREE.ConeGeometry(crit ? 0.13 : 0.09, crit ? 0.46 : 0.34, 6), makeAddMat(0xffffff, 0.95));
      head.rotation.x = Math.PI / 2;
      proj.add(head);

      const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.02, crit ? 0.11 : 0.075, crit ? 0.72 : 0.52, 6), makeAddMat(color, 0.78));
      trail.rotation.x = Math.PI / 2;
      trail.position.z = -0.34;
      proj.add(trail);

      const start = from.clone().add(new THREE.Vector3(0, 0.95, 0));
      const end = to.clone().add(new THREE.Vector3(0, 0.78, 0));
      proj.position.copy(start);
      proj.lookAt(end);

      this._register(proj, 0.22, (p) => {
        proj.position.lerpVectors(start, end, p);
        const s = 1 + Math.sin(p * Math.PI) * 0.35;
        proj.scale.setScalar(s);
        trail.material.opacity = (1 - p * 0.35) * 0.78;
      });
    } else {
      // 近戰 3D 弧形刀光軌跡＋衝擊光環
      this._spawnSlashArc(from, to, color, {
        scale: crit ? 1.35 : 1.0,
        tiltZ: (Math.random() - 0.5) * 0.65,
        duration: crit ? 0.28 : 0.22,
      });
      if (crit) {
        this._spawnSlashArc(from, to, 0xfef08a, { scale: 1.45, tiltZ: -0.45, duration: 0.3 });
      }
    }

    this.spawnSparks(to, {
      color,
      count: crit ? 12 : 6,
      speed: crit ? 3.4 : 2.2,
      duration: crit ? 0.44 : 0.28,
      size: crit ? 0.105 : 0.068,
    });
  }

  _spawnJaggedLightning(pos, color = 0xbae6fd) {
    const group = new THREE.Group();
    const points = [];
    const segments = 7;
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments;
      const jitter = i === 0 || i === segments ? 0 : 0.36;
      points.push(new THREE.Vector3(
        pos.x + (Math.random() - 0.5) * jitter * 2,
        6.5 * (1 - t) + 0.1,
        pos.z + (Math.random() - 0.5) * jitter * 2
      ));
    }

    const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1.0 });
    group.add(new THREE.Line(lineGeo, lineMat));

    const coreGeo = new THREE.CylinderGeometry(0.08, 0.26, 6.5, 6);
    const coreMat = makeAddMat(color, 0.78);
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.set(pos.x, 3.25, pos.z);
    group.add(core);

    const scorchGeo = new THREE.RingGeometry(0.18, 1.15, 16);
    const scorchMat = makeAddMat(0x38bdf8, 0.92, { side: THREE.DoubleSide });
    const scorch = new THREE.Mesh(scorchGeo, scorchMat);
    scorch.position.set(pos.x, 0.12, pos.z);
    scorch.rotation.x = -Math.PI / 2;
    group.add(scorch);

    this._register(group, 0.5, (p) => {
      core.scale.set(1 - p * 0.75, 1, 1 - p * 0.75);
      coreMat.opacity = (1 - p) * 0.78;
      lineMat.opacity = 1 - p;
      scorch.scale.setScalar(0.6 + p * 1.6);
      scorchMat.opacity = (1 - p) * 0.92;
    });
  }

  _spawnFallingBlade(pos, color, { length = 2.4, radius = 0.22 } = {}) {
    const group = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.ConeGeometry(radius, length, 6), makeAddMat(color, 0.92));
    blade.rotation.x = Math.PI;
    group.add(blade);
    const shock = new THREE.Mesh(new THREE.RingGeometry(0.2, 1.25, 18), makeAddMat(color, 0.9, { side: THREE.DoubleSide }));
    shock.rotation.x = -Math.PI / 2;
    shock.position.y = -length * 0.45;
    group.add(shock);

    group.position.set(pos.x, 5.2, pos.z);
    this._register(group, 0.56, (p) => {
      const drop = Math.min(1, p * 2.4);
      group.position.y = 5.2 * (1 - drop) + 1.15;
      const expand = Math.max(0, (p - 0.35) / 0.65);
      shock.scale.setScalar(0.4 + expand * 2.2);
      blade.material.opacity = (1 - p) * 0.92;
      shock.material.opacity = (1 - expand) * 0.9;
    });
  }

  _spawnArrowVolley(pos, color) {
    const group = new THREE.Group();
    const arrows = [];
    for (let i = 0; i < 6; i += 1) {
      const a = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 1.15, 6), makeAddMat(color, 0.95));
      const ox = (Math.random() - 0.5) * 1.4;
      const oz = (Math.random() - 0.5) * 1.4;
      const delay = i * 0.05;
      a.position.set(pos.x + ox, 5.5, pos.z + oz);
      group.add(a);
      arrows.push({ mesh: a, delay, startY: 5.5 + Math.random() * 1.2 });
    }
    this._register(group, 0.62, (p) => {
      for (const item of arrows) {
        const lp = Math.max(0, Math.min(1, (p - item.delay) / (1 - item.delay)));
        item.mesh.position.y = item.startY * (1 - lp) + 0.4;
        item.mesh.material.opacity = lp > 0.8 ? (1 - lp) * 5 : 0.95;
      }
    });
  }

  /**
   * Wave B 三段式大招起手：施法者腳底展開神系符文聚能陣＋聚光核心
   */
  _spawnCastTelegraph(casterPos, color) {
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(0.52, 0.72, 24),
      makeAddMat(color, 0.9, { side: THREE.DoubleSide })
    );
    outer.rotation.x = -Math.PI / 2;
    outer.position.set(casterPos.x, 0.1, casterPos.z);
    this._register(outer, 0.52, (p) => {
      outer.rotation.z += 0.14;
      outer.scale.setScalar(0.65 + p * 1.15);
      outer.material.opacity = (1 - p) * 0.9;
    });

    const core = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.32, 6),
      makeAddMat(0xffffff, 0.92, { side: THREE.DoubleSide })
    );
    core.rotation.x = -Math.PI / 2;
    core.position.set(casterPos.x, 0.12, casterPos.z);
    this._register(core, 0.42, (p) => {
      core.rotation.z -= 0.18;
      core.scale.setScalar(0.8 + p * 1.3);
      core.material.opacity = (1 - p) * 0.92;
    });
  }

  /**
   * Wave B 三段式大招落點：地面神紋衝擊波擴散環
   */
  _spawnImpactShockwave(pos, color, { maxScale = 2.1, duration = 0.52 } = {}) {
    const wave = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.56, 24),
      makeAddMat(color, 0.92, { side: THREE.DoubleSide })
    );
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(pos.x, 0.11, pos.z);
    this._register(wave, duration, (p) => {
      wave.scale.setScalar(0.55 + p * maxScale);
      wave.material.opacity = (1 - p) * 0.92;
    });
  }

  spawnUltimate({ casterPos, targetPositions = [], heroId, pantheon }) {
    const color = HERO_ATTACK_COLOR[heroId] ?? PANTHEON_VFX_COLOR[pantheon] ?? 0xfacc15;
    const targets = targetPositions.length > 0 ? targetPositions : [casterPos];
    this._spawnCastTelegraph(casterPos, color);

    // 1. 施法者腳下超大型雙層旋轉神話法陣＋通天神光柱（從俯角清晰震撼可見！）
    const sigilGroup = new THREE.Group();
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.55, 2.25, 28),
      makeAddMat(color, 0.92, { side: THREE.DoubleSide })
    );
    outerRing.rotation.x = -Math.PI / 2;
    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.05, 6),
      makeAddMat(0xffffff, 0.9, { side: THREE.DoubleSide })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.03;
    const castBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 1.05, 6.2, 14, 1, true),
      makeAddMat(color, 0.52, { side: THREE.DoubleSide })
    );
    castBeam.position.y = 3.1;
    sigilGroup.add(outerRing, innerRing, castBeam);
    sigilGroup.position.set(casterPos.x, 0.12, casterPos.z);

    this._register(sigilGroup, 1.05, (p) => {
      outerRing.rotation.z += 0.08;
      innerRing.rotation.z -= 0.14;
      const expand = 0.65 + Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5) * 0.85;
      outerRing.scale.setScalar(expand);
      innerRing.scale.setScalar(0.75 + p * 0.65);
      outerRing.material.opacity = (1 - p) * 0.92;
      innerRing.material.opacity = (1 - p) * 0.9;
      castBeam.scale.set(1 + p * 0.45, 1, 1 + p * 0.45);
      castBeam.material.opacity = Math.max(0, (1 - p * 1.25) * 0.52);
    });

    // 2. 每個受擊目標爆出強烈範圍衝擊波＋元素能量柱＋20 顆高亮度火花（令每次開大都有極強視覺衝擊）
    for (const pos of targets) {
      const impactRing = new THREE.Mesh(
        new THREE.RingGeometry(0.35, 1.95, 24),
        makeAddMat(color, 0.95, { side: THREE.DoubleSide })
      );
      impactRing.rotation.x = -Math.PI / 2;
      impactRing.position.set(pos.x, 0.16, pos.z);
      this._register(impactRing, 0.88, (p) => {
        impactRing.scale.setScalar(0.45 + p * 1.75);
        impactRing.material.opacity = (1 - p) * 0.95;
      });

      const burstSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.95, 14, 12),
        makeAddMat(color, 0.72)
      );
      burstSphere.position.set(pos.x, 0.95, pos.z);
      this._register(burstSphere, 0.65, (p) => {
        burstSphere.scale.setScalar(0.4 + p * 1.9);
        burstSphere.material.opacity = (1 - p) * 0.72;
      });

      this.spawnSparks(pos, { color, count: 22, speed: 4.8, duration: 0.75, size: 0.14 });
    }

    // 3. 20 英雄專屬大招視覺演出（含 4 位 5 費傳說主神全場 3D 史詩特效）
    if (heroId === 'gilgamesh') {
      // 吉爾伽美什【天門寶庫 · 萬兵降臨】：高空黃金天門法陣＋密集黃金神兵暴雨貫穿＋裂地金波
      const gate = new THREE.Mesh(
        new THREE.RingGeometry(1.35, 2.35, 28),
        makeAddMat(0xfacc15, 0.94, { side: THREE.DoubleSide })
      );
      gate.rotation.x = -Math.PI / 2;
      gate.position.set(casterPos.x, 4.4, casterPos.z);
      this._register(gate, 0.95, (p) => {
        gate.rotation.z += 0.14;
        gate.scale.setScalar(0.75 + p * 0.7);
        gate.material.opacity = (1 - p) * 0.94;
      });
      for (const pos of targets) {
        for (let b = 0; b < 4; b += 1) {
          const sword = new THREE.Mesh(new THREE.ConeGeometry(0.11, 2.1, 4), makeAddMat(0xfef08a, 0.96));
          sword.rotation.x = Math.PI;
          const ox = (b - 1.5) * 0.42;
          const oz = ((b % 2) - 0.5) * 0.4;
          sword.position.set(pos.x + ox, 5.8 + b * 0.55, pos.z + oz);
          this._register(sword, 0.58 + b * 0.05, (p) => {
            const drop = Math.min(1, p * 2.3);
            sword.position.y = (5.8 + b * 0.55) * (1 - drop) + 0.7;
            sword.material.opacity = (1 - p) * 0.96;
          });
        }
        this._spawnImpactShockwave(pos, 0xfacc15, { maxScale: 2.5, duration: 0.58 });
        this.spawnSparks(pos, { color: 0xfacc15, count: 22, speed: 5.2, duration: 0.72, size: 0.14 });
      }
      return;
    }

    if (heroId === 'izanagi') {
      // 伊邪那岐【天沼矛 · 創世淨化】：碧玉創世光柱＋雙層淨化聖環＋全場柔和波紋
      for (const pos of targets) {
        const spearBeam = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.52, 5.2, 12, 1, true),
          makeAddMat(0x2dd4bf, 0.9, { side: THREE.DoubleSide })
        );
        spearBeam.position.set(pos.x, 2.6, pos.z);
        this._register(spearBeam, 0.78, (p) => {
          spearBeam.rotation.y += 0.12;
          spearBeam.scale.set(0.8 + p * 1.1, 1, 0.8 + p * 1.1);
          spearBeam.material.opacity = (1 - p) * 0.9;
        });
        this._spawnImpactShockwave(pos, 0x2dd4bf, { maxScale: 2.6, duration: 0.65 });
        this.spawnSparks(pos, { color: 0x99f6e4, count: 20, speed: 4.5, duration: 0.68, size: 0.13 });
      }
      return;
    }

    if (heroId === 'enkidu') {
      // 恩奇都【天之鎖結界】：黃金鎖鏈雙環束縛＋翠金衝擊波
      for (const pos of targets) {
        for (const h of [0.55, 1.35]) {
          const chain = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.075, 8, 20), makeAddMat(0x34d399, 0.92));
          chain.rotation.x = Math.PI / 2;
          chain.position.set(pos.x, h, pos.z);
          this._register(chain, 0.64, (p) => {
            chain.rotation.z += 0.2;
            chain.scale.setScalar(1.25 - p * 0.45);
            chain.material.opacity = (1 - p) * 0.92;
          });
        }
        this._spawnImpactShockwave(pos, 0x34d399, { maxScale: 2.1, duration: 0.52 });
        this.spawnSparks(pos, { color: 0xfacc15, count: 14, speed: 3.4, duration: 0.52 });
      }
      return;
    }

    if (heroId === 'ishtar') {
      // 伊什塔爾【金星天舟連射】：星輝金箭齊射＋八芒金星衝擊波
      for (const pos of targets) {
        this._spawnArrowVolley(pos, 0xfde047);
        this._spawnImpactShockwave(pos, 0xfbbf24, { maxScale: 2.2, duration: 0.54 });
        this.spawnSparks(pos, { color: 0xfde047, count: 16, speed: 3.6, duration: 0.52 });
      }
      return;
    }

    if (heroId === 'marduk') {
      // 馬爾杜克【風暴創世神咒】：蔚藍風暴龍捲＋分叉天雷＋地面電環
      for (const pos of targets) {
        this._spawnJaggedLightning(pos, 0x38bdf8);
        const vortex = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.12, 8, 22), makeAddMat(0xfacc15, 0.88));
        vortex.rotation.x = Math.PI / 2;
        vortex.position.set(pos.x, 0.5, pos.z);
        this._register(vortex, 0.66, (p) => {
          vortex.rotation.z -= 0.26;
          vortex.position.y = 0.4 + p * 1.9;
          vortex.scale.setScalar(0.65 + p * 1.35);
          vortex.material.opacity = (1 - p) * 0.88;
        });
        this._spawnImpactShockwave(pos, 0x38bdf8, { maxScale: 2.4, duration: 0.56 });
        this.spawnSparks(pos, { color: 0x38bdf8, count: 18, speed: 4.0, duration: 0.56 });
      }
      return;
    }

    if (heroId === 'pangu') {
      // 盤古【開天闢地神斧】：巨型翡翠金斧劈落＋裂地十字光溝＋翠金衝擊環
      for (const pos of targets) {
        const axeArc = new THREE.Mesh(
          new THREE.TorusGeometry(2.1, 0.24, 10, 26, Math.PI * 0.85),
          makeAddMat(0x34d399, 0.96)
        );
        axeArc.position.set(pos.x, 2.8, pos.z);
        axeArc.rotation.y = Math.atan2(pos.x - casterPos.x, pos.z - casterPos.z);
        this._register(axeArc, 0.72, (p) => {
          axeArc.rotation.x = -0.8 + p * 2.2;
          axeArc.position.y = 2.8 * (1 - Math.min(1, p * 1.9)) + 0.5;
          axeArc.scale.setScalar(0.85 + p * 0.55);
          axeArc.material.opacity = (1 - p) * 0.96;
        });

        for (const rotY of [0, Math.PI / 2]) {
          const fissure = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, 0.08, 4.4),
            makeAddMat(0xfacc15, 0.92)
          );
          fissure.position.set(pos.x, 0.12, pos.z);
          fissure.rotation.y = rotY;
          this._register(fissure, 0.95, (p) => {
            fissure.scale.set(1 + p * 0.6, 1, 0.4 + Math.min(1, p * 2.2) * 0.9);
            fissure.material.opacity = (1 - p) * 0.92;
          });
        }
        this.spawnSparks(pos, { color: 0x34d399, count: 28, speed: 5.8, duration: 0.82, size: 0.16 });
      }
      return;
    }

    if (heroId === 'apollo') {
      // 阿波羅【烈日貫星箭雨】：高空黃金日輪陣＋斜射貫星金箭雨
      const sunDisk = new THREE.Mesh(
        new THREE.RingGeometry(1.4, 2.4, 32),
        makeAddMat(0xfbbf24, 0.92, { side: THREE.DoubleSide })
      );
      sunDisk.rotation.x = -Math.PI / 2;
      sunDisk.position.set(casterPos.x, 4.6, casterPos.z);
      this._register(sunDisk, 0.95, (p) => {
        sunDisk.rotation.z += 0.12;
        sunDisk.scale.setScalar(0.7 + p * 0.8);
        sunDisk.material.opacity = (1 - p) * 0.92;
      });

      for (const pos of targets) {
        for (let a = 0; a < 3; a += 1) {
          const arrow = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.14, 2.4, 8),
            makeAddMat(0xfef08a, 0.96)
          );
          const ox = (a - 1) * 0.55;
          const oz = ((a % 2) - 0.5) * 0.45;
          arrow.position.set(pos.x + ox, 6.2 + a * 0.8, pos.z + oz);
          arrow.rotation.z = 0.18;
          this._register(arrow, 0.62, (p) => {
            const drop = Math.min(1, p * 2.1);
            arrow.position.y = (6.2 + a * 0.8) * (1 - drop) + 0.6;
            arrow.material.opacity = (1 - p) * 0.96;
          });
        }
        this.spawnSparks(pos, { color: 0xfbbf24, count: 24, speed: 5.4, duration: 0.78, size: 0.15 });
      }
      return;
    }

    if (heroId === 'odin') {
      // 奧丁【永恆之槍 · 諸神裁決】：高空巨型湛藍雷槍貫穿＋雙層北歐雷環＋全場落雷
      for (const pos of targets) {
        const spear = new THREE.Mesh(
          new THREE.ConeGeometry(0.32, 4.6, 6),
          makeAddMat(0x60a5fa, 0.96)
        );
        spear.rotation.x = Math.PI;
        spear.position.set(pos.x, 6.6, pos.z);
        this._register(spear, 0.78, (p) => {
          const slam = Math.min(1, p * 2.4);
          spear.position.y = 6.6 * (1 - slam) + 2.0;
          spear.material.opacity = (1 - p) * 0.96;
        });

        const runeRing = new THREE.Mesh(
          new THREE.TorusGeometry(1.55, 0.1, 8, 24),
          makeAddMat(0x93c5fd, 0.9)
        );
        runeRing.rotation.x = Math.PI / 2;
        runeRing.position.set(pos.x, 0.35, pos.z);
        this._register(runeRing, 0.88, (p) => {
          runeRing.rotation.z -= 0.16;
          runeRing.scale.setScalar(0.5 + p * 1.45);
          runeRing.material.opacity = (1 - p) * 0.9;
        });
        this.spawnSparks(pos, { color: 0x60a5fa, count: 26, speed: 5.6, duration: 0.8, size: 0.15 });
      }
      return;
    }

    if (heroId === 'osiris') {
      // 歐西里斯【冥域永恆聖箭】：法老翡翠金字塔結界＋浮空魂刃齊射
      for (const pos of targets) {
        const pyramid = new THREE.Mesh(
          new THREE.ConeGeometry(1.45, 2.8, 4),
          makeAddMat(0x2dd4bf, 0.58, { side: THREE.DoubleSide })
        );
        pyramid.position.set(pos.x, 1.4, pos.z);
        this._register(pyramid, 0.9, (p) => {
          pyramid.rotation.y += 0.1;
          pyramid.scale.setScalar(0.55 + Math.sin(p * Math.PI) * 0.9);
          pyramid.material.opacity = (1 - p) * 0.65;
        });
        this.spawnSparks(pos, { color: 0x2dd4bf, count: 24, speed: 5.0, duration: 0.78, size: 0.14 });
      }
      return;
    }

    if (heroId === 'sun_wukong') {
      // 齊天巨型金箍棒天降重擊＋雙十字刀光＋裂地金波
      for (const pos of targets) {
        const cudgel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.1, 12), makeAddMat(0xfacc15, 0.94));
        cudgel.position.set(pos.x, 5.0, pos.z);
        this._register(cudgel, 0.62, (p) => {
          const slam = Math.min(1, p * 2.5);
          cudgel.position.y = 5.0 * (1 - slam) + 1.35;
          cudgel.rotation.z = slam * 1.18;
          cudgel.material.opacity = (1 - p) * 0.94;
        });
        this._spawnSlashArc(casterPos, pos, 0xfacc15, { scale: 2.0, tiltZ: 0.18, duration: 0.44 });
        this._spawnSlashArc(casterPos, pos, 0xfef08a, { scale: 1.65, tiltZ: -0.25, duration: 0.38 });
        this._spawnImpactShockwave(pos, 0xfacc15, { maxScale: 2.6, duration: 0.58 });
        this.spawnSparks(pos, { color: 0xfacc15, count: 20, speed: 4.4, duration: 0.58, size: 0.13 });
      }
      return;
    }

    if (heroId === 'nezha') {
      // 三昧真火：雙層反向旋風火輪＋螺旋火焰柱＋地面火環
      for (const pos of targets) {
        for (const dir of [-1, 1]) {
          const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.82 + (dir > 0 ? 0.25 : 0), 0.12, 8, 24), makeAddMat(dir > 0 ? 0xff4500 : 0xfacc15, 0.92));
          wheel.position.set(pos.x, 0.4, pos.z);
          wheel.rotation.x = Math.PI / 2;
          this._register(wheel, 0.68, (p) => {
            wheel.rotation.z += dir * 0.28;
            wheel.position.y = 0.32 + p * (1.7 + (dir > 0 ? 0.45 : 0));
            wheel.scale.setScalar(0.65 + p * 1.45);
            wheel.material.opacity = (1 - p) * 0.92;
          });
        }
        const flameCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.58, 2.8, 12, 1, true), makeAddMat(0xff6b00, 0.72, { side: THREE.DoubleSide }));
        flameCol.position.set(pos.x, 1.35, pos.z);
        this._register(flameCol, 0.58, (p) => {
          flameCol.rotation.y += 0.22;
          flameCol.scale.set(0.75 + p * 0.9, 0.5 + Math.sin(p * Math.PI) * 0.8, 0.75 + p * 0.9);
          flameCol.material.opacity = (1 - p) * 0.75;
        });
        this._spawnImpactShockwave(pos, 0xff4500, { maxScale: 2.3, duration: 0.54 });
        this.spawnSparks(pos, { color: 0xff6b00, count: 18, speed: 4.0, duration: 0.55, size: 0.12 });
      }
      return;
    }

    if (heroId === 'nine_tailed_fox') {
      // 九尾粉紫妖火彈幕弧線齊射＋魅惑粉紫衝擊環
      for (const pos of targets) {
        for (let i = 0; i < 4; i += 1) {
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), makeAddMat(0xf472b6, 0.95));
          const sideOff = (i - 1.5) * 0.85;
          const start = casterPos.clone().add(new THREE.Vector3(0, 1.0, 0));
          const end = pos.clone().add(new THREE.Vector3(0, 0.8, 0));
          this._register(orb, 0.48 + i * 0.05, (p) => {
            orb.position.lerpVectors(start, end, p);
            orb.position.y += Math.sin(p * Math.PI) * (1.2 + i * 0.22);
            orb.position.x += Math.sin(p * Math.PI) * sideOff;
            orb.material.opacity = (1 - p * 0.4) * 0.95;
          });
        }
        this._spawnImpactShockwave(pos, 0xf472b6, { maxScale: 2.1, duration: 0.52 });
        this.spawnSparks(pos, { color: 0xf472b6, count: 15, speed: 3.3, duration: 0.52 });
      }
      return;
    }

    if (heroId === 'zeus' || heroId === 'thor') {
      // 主神分叉天雷（主雷柱＋2 道副電弧＋地面焦灼電網環）
      const boltCol = heroId === 'thor' ? 0x67e8f9 : 0xfef08a;
      for (const pos of targets) {
        this._spawnJaggedLightning(pos, boltCol);
        this._spawnJaggedLightning(pos.clone().add(new THREE.Vector3(0.32, 0, -0.24)), 0xbae6fd);
        this._spawnImpactShockwave(pos, boltCol, { maxScale: 2.4, duration: 0.55 });
        this.spawnSparks(pos, { color: 0xbae6fd, count: 18, speed: 4.2, duration: 0.55 });
      }
      return;
    }

    if (heroId === 'athena') {
      // 雅典娜【聖盾庇護】：雙層六角蜂巢黃金聖光穹頂＋旋轉神紋環＋地面庇護波
      const dome = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.12, 1),
        makeAddMat(0xfacc15, 0.34, { side: THREE.DoubleSide })
      );
      dome.position.copy(casterPos).add(new THREE.Vector3(0, 0.85, 0));
      this._register(dome, 0.92, (p) => {
        dome.scale.setScalar(0.75 + Math.sin(p * Math.PI) * 0.55);
        dome.rotation.y += 0.08;
        dome.material.opacity = (1 - p) * 0.42;
      });
      const shieldRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.18, 0.07, 8, 6),
        makeAddMat(0xfef08a, 0.92)
      );
      shieldRing.rotation.x = Math.PI / 2;
      shieldRing.position.copy(casterPos).add(new THREE.Vector3(0, 0.72, 0));
      this._register(shieldRing, 0.86, (p) => {
        shieldRing.rotation.z += 0.14;
        shieldRing.scale.setScalar(0.8 + p * 0.85);
        shieldRing.material.opacity = (1 - p) * 0.92;
      });
      this._spawnImpactShockwave(casterPos, 0xfacc15, { maxScale: 2.5, duration: 0.65 });
      this.spawnSparks(casterPos, { color: 0xfacc15, count: 18, speed: 3.0, duration: 0.65 });
      return;
    }

    if (heroId === 'poseidon') {
      for (let w = 0; w < 2; w += 1) {
        const wave = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.24, 10, 24), makeAddMat(0x38bdf8, 0.88));
        wave.position.copy(casterPos).add(new THREE.Vector3(0, 0.32 + w * 0.25, 0));
        wave.rotation.x = Math.PI / 2;
        this._register(wave, 0.74 + w * 0.14, (p) => {
          wave.scale.setScalar(0.7 + p * (3.6 + w * 0.8));
          wave.material.opacity = (1 - p) * 0.88;
        });
      }
      for (const pos of targets) {
        const geyser = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.18, 2.8, 10), makeAddMat(0x7dd3fc, 0.85));
        geyser.position.set(pos.x, 1.4, pos.z);
        this._register(geyser, 0.54, (p) => {
          geyser.scale.set(1 + p * 0.5, Math.sin(p * Math.PI), 1 + p * 0.5);
          geyser.material.opacity = (1 - p) * 0.85;
        });
        this._spawnImpactShockwave(pos, 0x38bdf8, { maxScale: 2.2, duration: 0.52 });
      }
      return;
    }

    if (heroId === 'valkyrie') {
      for (const pos of targets) {
        this._spawnFallingBlade(pos, 0x7dd3fc, { length: 2.8, radius: 0.24 });
        this._spawnImpactShockwave(pos, 0x93c5fd, { maxScale: 2.2, duration: 0.54 });
        this.spawnSparks(pos, { color: 0x93c5fd, count: 16, speed: 3.6, duration: 0.52 });
      }
      return;
    }

    if (heroId === 'horus' || heroId === 'tsukuyomi') {
      const col = heroId === 'horus' ? 0xfbbf24 : 0xc084fc;
      for (const pos of targets) {
        this._spawnArrowVolley(pos, col);
        this._spawnImpactShockwave(pos, col, { maxScale: 2.1, duration: 0.52 });
        this.spawnSparks(pos, { color: col, count: 15, speed: 3.4, duration: 0.52 });
      }
      return;
    }

    if (heroId === 'susanoo') {
      // 天叢雲十文字雷斬（雙交錯巨型刀光＋地面十字電波）
      for (const pos of targets) {
        this._spawnSlashArc(casterPos, pos, 0x38bdf8, { scale: 2.1, tiltZ: 0.65, duration: 0.42 });
        this._spawnSlashArc(casterPos, pos, 0xfef08a, { scale: 2.1, tiltZ: -0.65, duration: 0.46 });
        this._spawnImpactShockwave(pos, 0x38bdf8, { maxScale: 2.3, duration: 0.54 });
        this.spawnSparks(pos, { color: 0x7dd3fc, count: 18, speed: 4.0, duration: 0.55 });
      }
      return;
    }

    if (heroId === 'ra' || heroId === 'amaterasu') {
      // 烈日焚天／天照日輪降臨：貫穿天際雙層太陽神柱＋灼熱日輪墜落＋耀斑衝擊環
      const mainCol = heroId === 'ra' ? 0xf59e0b : 0xfef08a;
      for (const pos of targets) {
        const coreBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 5.4, 12, 1, true), makeAddMat(0xffffff, 0.9, { side: THREE.DoubleSide }));
        coreBeam.position.set(pos.x, 2.7, pos.z);
        this._register(coreBeam, 0.64, (p) => {
          coreBeam.scale.set(0.7 + p * 0.9, 1, 0.7 + p * 0.9);
          coreBeam.material.opacity = (1 - p) * 0.9;
        });

        const sun = new THREE.Mesh(new THREE.SphereGeometry(0.62, 14, 12), makeAddMat(mainCol, 0.92));
        sun.position.set(pos.x, 3.8, pos.z);
        this._register(sun, 0.7, (p) => {
          sun.position.y = 3.8 * (1 - p) + 0.7;
          sun.scale.setScalar(0.8 + p * 1.5);
          sun.material.opacity = (1 - p) * 0.92;
        });
        this._spawnImpactShockwave(pos, mainCol, { maxScale: 2.6, duration: 0.6 });
        this.spawnSparks(pos, { color: mainCol, count: 18, speed: 3.6, duration: 0.58 });
      }
      return;
    }

    if (heroId === 'orochi') {
      // 八岐大蛇多道紫炎毒焰吐息＋毒爆環
      for (const pos of targets) {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.48, casterPos.distanceTo(pos) + 0.8, 10), makeAddMat(0xa855f7, 0.88));
        const mid = casterPos.clone().lerp(pos, 0.5);
        beam.position.set(mid.x, 0.95, mid.z);
        beam.lookAt(pos.x, 0.95, pos.z);
        beam.rotateX(Math.PI / 2);
        this._register(beam, 0.58, (p) => {
          beam.scale.set(1 + p * 0.8, 1, 1 + p * 0.8);
          beam.material.opacity = (1 - p) * 0.88;
        });
        this._spawnImpactShockwave(pos, 0xc026d3, { maxScale: 2.4, duration: 0.56 });
        this.spawnSparks(pos, { color: 0xc084fc, count: 18, speed: 3.8, duration: 0.58, size: 0.12 });
      }
      return;
    }

    if (heroId === 'loki') {
      // 洛基【詭計幻影刃】：5 道翡翠影刃環繞合擊＋翡翠符文衝擊波
      for (const pos of targets) {
        for (let b = 0; b < 5; b += 1) {
          const angle = (Math.PI * 2 * b) / 5;
          const blade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.95, 4), makeAddMat(0x34d399, 0.94));
          blade.position.set(pos.x + Math.cos(angle) * 1.8, 1.0, pos.z + Math.sin(angle) * 1.8);
          blade.lookAt(pos.x, 0.9, pos.z);
          blade.rotateX(Math.PI / 2);
          this._register(blade, 0.52, (p) => {
            const r = 1.8 * (1 - p);
            blade.position.set(pos.x + Math.cos(angle + p * 1.2) * r, 1.0 - p * 0.15, pos.z + Math.sin(angle + p * 1.2) * r);
            blade.material.opacity = (1 - p * 0.65) * 0.94;
          });
        }
        this._spawnImpactShockwave(pos, 0x34d399, { maxScale: 2.2, duration: 0.54 });
        this.spawnSparks(pos, { color: 0x34d399, count: 16, speed: 3.8, duration: 0.52, size: 0.11 });
      }
      return;
    }

    if (heroId === 'anubis') {
      // 阿努比斯【冥界天秤審判】：雙層青魂旋環＋冥域審判光柱＋地面符文爆裂
      for (const pos of targets) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 3.8, 10, 1, true), makeAddMat(0x22d3ee, 0.88, { side: THREE.DoubleSide }));
        pillar.position.set(pos.x, 1.9, pos.z);
        this._register(pillar, 0.62, (p) => {
          pillar.rotation.y += 0.16;
          pillar.scale.set(0.75 + p * 1.15, 1, 0.75 + p * 1.15);
          pillar.material.opacity = (1 - p) * 0.88;
        });
        for (const h of [0.6, 1.8]) {
          const soulRing = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 22), makeAddMat(0xf59e0b, 0.88));
          soulRing.rotation.x = Math.PI / 2;
          soulRing.position.set(pos.x, h, pos.z);
          this._register(soulRing, 0.6, (p) => {
            soulRing.rotation.z -= 0.18;
            soulRing.position.y = h + p * 0.9;
            soulRing.scale.setScalar(0.8 + p * 0.9);
            soulRing.material.opacity = (1 - p) * 0.88;
          });
        }
        this._spawnImpactShockwave(pos, 0x22d3ee, { maxScale: 2.3, duration: 0.56 });
        this.spawnSparks(pos, { color: 0x22d3ee, count: 16, speed: 3.5, duration: 0.54 });
      }
      return;
    }

    // 兜底神話爆發
    for (const pos of targets) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.68, 3.4, 10, 1, true), makeAddMat(color, 0.86, { side: THREE.DoubleSide }));
      pillar.position.set(pos.x, 1.7, pos.z);
      this._register(pillar, 0.58, (p) => {
        pillar.rotation.y += 0.14;
        pillar.scale.set(0.8 + p * 1.2, 1, 0.8 + p * 1.2);
        pillar.material.opacity = (1 - p) * 0.86;
      });
      this._spawnImpactShockwave(pos, color, { maxScale: 2.1, duration: 0.52 });
      this.spawnSparks(pos, { color, count: 14, speed: 3.4, duration: 0.52 });
    }
  }

  /**
   * 原創「飛升神恩光鏈」3D 能量連線：開戰瞬間從飛升主神射出鎏金光鏈連結相鄰隊友
   */
  spawnAscensionLinks(pairs = []) {
    for (const { from, to } of pairs) {
      const dist = from.distanceTo(to);
      if (dist < 0.05) continue;
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, dist, 8),
        makeAddMat(0xfacc15, 0.92)
      );
      const mid = from.clone().lerp(to, 0.5);
      beam.position.set(mid.x, 0.72, mid.z);
      beam.lookAt(to.x, 0.72, to.z);
      beam.rotateX(Math.PI / 2);
      this._register(beam, 1.25, (p) => {
        const pulse = 0.8 + Math.sin(p * Math.PI * 4) * 0.25;
        beam.scale.set(pulse, 1, pulse);
        beam.material.opacity = (1 - p) * 0.92;
      });
      this._spawnImpactShockwave(to, 0xfef08a, { maxScale: 1.5, duration: 0.7 });
    }
  }

  spawnDeathBurst(worldPos, pantheon) {
    const color = PANTHEON_VFX_COLOR[pantheon] ?? 0xe2e8f0;
    this.spawnSparks(worldPos, { color, count: 14, speed: 2.4, duration: 0.58, size: 0.095 });
  }

  spawnStarUpPillar(worldPos, star = 2) {
    const color = star >= 3 ? 0xfacc15 : 0x60a5fa;
    const geo = new THREE.CylinderGeometry(0.55, 0.72, 5.2, 12, 1, true);
    const mat = makeAddMat(color, 0.88, { side: THREE.DoubleSide });
    const pillar = new THREE.Mesh(geo, mat);
    pillar.position.set(worldPos.x, 2.6, worldPos.z);

    this._register(pillar, 0.95, (p) => {
      pillar.rotation.y += 0.1;
      pillar.scale.set(1 + p * 0.4, 1, 1 + p * 0.4);
      mat.opacity = (1 - p) * 0.88;
    });
    this.spawnSparks(worldPos, { color, count: 16, speed: 2.8, duration: 0.7, size: 0.1 });
  }

  /**
   * 三合一 3D 飛躍匯聚爆炸升星演出：
   * 兩股發光星魂從被融合棋子位置騰空飛向主體，匯聚瞬間爆出金色星環與光柱！
   */
  spawnStarUpConverge({ anchorPos, sourcePositions = [], star = 2, onImpact = null }) {
    const color = star >= 3 ? 0xfacc15 : 0x60a5fa;
    const sources = sourcePositions.length > 0
      ? sourcePositions
      : [
          anchorPos.clone().add(new THREE.Vector3(-1.8, 0, 1.4)),
          anchorPos.clone().add(new THREE.Vector3(1.8, 0, 1.4)),
        ];

    const duration = 0.42;
    let impacted = false;

    for (let i = 0; i < sources.length; i += 1) {
      const start = sources[i].clone().add(new THREE.Vector3(0, 0.8, 0));
      const end = anchorPos.clone().add(new THREE.Vector3(0, 0.9, 0));
      const orbGroup = new THREE.Group();
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), makeAddMat(0xffffff, 0.96));
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), makeAddMat(color, 0.65));
      orbGroup.add(core, halo);
      orbGroup.position.copy(start);

      this._register(orbGroup, duration, (p) => {
        const ease = p * p;
        orbGroup.position.lerpVectors(start, end, ease);
        orbGroup.position.y += Math.sin(p * Math.PI) * 1.65;
        orbGroup.rotation.y += 0.25;
        const s = 1.15 - p * 0.45;
        orbGroup.scale.setScalar(s);
        if (p >= 0.98 && !impacted) {
          impacted = true;
          this.spawnStarUpPillar(anchorPos, star);
          const ring = new THREE.Mesh(
            new THREE.RingGeometry(0.3, 1.9, 24),
            makeAddMat(color, 0.95, { side: THREE.DoubleSide })
          );
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(anchorPos.x, 0.14, anchorPos.z);
          this._register(ring, 0.55, (rp) => {
            ring.scale.setScalar(0.5 + rp * 2.2);
            ring.material.opacity = (1 - rp) * 0.95;
          });
          onImpact?.();
        }
      });
    }
  }

  /**
   * 勝者史詩慶典煙火光柱（Winner Moment 期間喺 3D 戰場四處綻放）
   */
  spawnVictoryFireworks(accentHex = 0xfacc15) {
    const spots = [
      new THREE.Vector3(-4.2, 0, -2.5),
      new THREE.Vector3(4.2, 0, -2.5),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-3.2, 0, 2.6),
      new THREE.Vector3(3.2, 0, 2.6),
    ];
    for (const pos of spots) {
      this.spawnStarUpPillar(pos, 3);
      this.spawnSparks(pos.clone().add(new THREE.Vector3(0, 1.4, 0)), {
        color: accentHex,
        count: 26,
        speed: 5.5,
        duration: 1.15,
        size: 0.15,
      });
    }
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
