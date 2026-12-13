/**
 * 3D 浮空神殿六角競技場（6×6 odd-r 六角陣 + 4 大神系主題光影 + 發光神壇靈格）
 * 效能紅線：renderer.setPixelRatio 上限鎖定為 2
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export const HEX_RADIUS = 0.88;
export const HEX_GAP = 0.08;
export const BOARD_ROWS = 6;
export const BOARD_COLS = 6;

export const PANTHEON_THEMES = Object.freeze({
  greek: {
    name: '奧林匹斯聖殿',
    bg: 0x0b1224,
    fog: 0x0b1224,
    ambient: 0x89a9ff,
    key: 0xfff0cc,
    rim: 0x57b8ff,
    playerTile: 0x1d3557,
    enemyTile: 0x3b1f3b,
    trim: 0xe6b85c,
  },
  eastern: {
    name: '東方天庭雲宮',
    bg: 0x091a1c,
    fog: 0x091a1c,
    ambient: 0x7be0c3,
    key: 0xffe4a8,
    rim: 0xff6b57,
    playerTile: 0x154346,
    enemyTile: 0x451c22,
    trim: 0xf4c44e,
  },
  norse: {
    name: '阿斯嘉特極光',
    bg: 0x07111e,
    fog: 0x07111e,
    ambient: 0x7fd4ff,
    key: 0xdff5ff,
    rim: 0x53ffc8,
    playerTile: 0x18304a,
    enemyTile: 0x2d2042,
    trim: 0x8fd6ff,
  },
  egyptian: {
    name: '太陽神殿金砂',
    bg: 0x1b1008,
    fog: 0x1b1008,
    ambient: 0xffc478,
    key: 0xffe3a3,
    rim: 0xff7b29,
    playerTile: 0x4a3118,
    enemyTile: 0x451c1c,
    trim: 0xffbe3b,
  },
  japanese: {
    name: '高天原櫻月',
    bg: 0x180b1e,
    fog: 0x180b1e,
    ambient: 0xf9a8d4,
    key: 0xffe4f0,
    rim: 0xf43f5e,
    playerTile: 0x3b1838,
    enemyTile: 0x261233,
    trim: 0xf472b6,
  },
});

export const ALTAR_COLORS = Object.freeze({
  anvil_of_thunder: 0x52c7ff,
  mystic_mist: 0x5ef2c0,
  solar_altar: 0xff9d2e,
  olympus_flame: 0xff5e7e,
});

const SQRT3 = Math.sqrt(3);

export function hexToWorld(row, col) {
  const stepX = SQRT3 * (HEX_RADIUS + HEX_GAP);
  const stepZ = 1.5 * (HEX_RADIUS + HEX_GAP);
  const offsetX = (row & 1) === 1 ? stepX * 0.5 : 0;
  const x = (col - (BOARD_COLS - 1) / 2) * stepX + offsetX - stepX * 0.25;
  const z = (row - (BOARD_ROWS - 1) / 2) * stepZ;
  return new THREE.Vector3(x, 0, z);
}

export class Arena3D {
  constructor(container) {
    this.container = container;
    this.themeId = 'greek';

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(PANTHEON_THEMES.greek.bg);
    this.scene.fog = new THREE.FogExp2(PANTHEON_THEMES.greek.fog, 0.032);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 120);
    this.camera.position.set(0, 12.2, 11.4);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    // AGENTS.md 強制效能上限：setPixelRatio 鎖定 <= 2
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    container.appendChild(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minDistance = 7.5;
    this.controls.maxDistance = 19;
    this.controls.minPolarAngle = 0.38;
    this.controls.maxPolarAngle = 1.25;
    this.controls.target.set(0, 0, 0.5);

    this.tileMeshes = [];
    this.tileByKey = new Map();
    this.altarVisuals = [];
    this.selectedHexKey = null;
    this.highlightPlayerHalf = false;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._pointerDownPos = null;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this._shakeOffset = new THREE.Vector3();

    // 動態運鏡特寫狀態（3★ 神格升階／首領登場）
    this.cinematicEnabled = true;
    this.cinematic = null;
    this._defaultCamPos = new THREE.Vector3(0, 12.2, 11.4);
    this._defaultTarget = new THREE.Vector3(0, 0, 0.5);

    this._buildLights();
    this._buildSanctuaryPlatform();
    this._buildTemplePillars();
    this._buildHexGrid();
    this._buildStarfield();

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  _buildLights() {
    this.hemiLight = new THREE.HemisphereLight(0xc2e0ff, 0x1e1830, 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff2d6, 1.85);
    this.keyLight.position.set(8, 16, 10);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 40;
    const d = 10;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x6ecbff, 1.05);
    this.rimLight.position.set(-9, 8, -10);
    this.scene.add(this.rimLight);
  }

  _buildSanctuaryPlatform() {
    const group = new THREE.Group();

    const baseGeo = new THREE.CylinderGeometry(8.2, 6.8, 0.9, 6);
    this.platformMat = new THREE.MeshStandardMaterial({
      color: 0x131b2e,
      roughness: 0.7,
      metalness: 0.25,
    });
    const base = new THREE.Mesh(baseGeo, this.platformMat);
    base.position.y = -0.62;
    base.receiveShadow = true;
    group.add(base);

    const trimGeo = new THREE.TorusGeometry(8.15, 0.09, 8, 6);
    this.trimMat = new THREE.MeshStandardMaterial({
      color: PANTHEON_THEMES.greek.trim,
      emissive: PANTHEON_THEMES.greek.trim,
      emissiveIntensity: 0.25,
      metalness: 0.8,
      roughness: 0.25,
    });
    const trim = new THREE.Mesh(trimGeo, this.trimMat);
    trim.rotation.x = Math.PI / 2;
    trim.rotation.z = Math.PI / 6;
    trim.position.y = -0.18;
    group.add(trim);

    this.scene.add(group);
  }

  _buildTemplePillars() {
    this.pillarFlames = [];
    const pillarGeo = new THREE.CylinderGeometry(0.32, 0.42, 4.4, 8);
    const capGeo = new THREE.CylinderGeometry(0.55, 0.36, 0.35, 8);
    const flameGeo = new THREE.OctahedronGeometry(0.24, 0);

    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.25,
    });
    this.pillarFlameMat = new THREE.MeshStandardMaterial({
      color: PANTHEON_THEMES.greek.trim,
      emissive: PANTHEON_THEMES.greek.trim,
      emissiveIntensity: 1.1,
      roughness: 0.2,
    });

    const corners = [
      [-6.8, -5.6],
      [6.8, -5.6],
      [-6.8, 5.6],
      [6.8, 5.6],
    ];

    for (const [x, z] of corners) {
      const g = new THREE.Group();
      g.position.set(x, -0.4, z);

      const shaft = new THREE.Mesh(pillarGeo, pillarMat);
      shaft.position.y = 1.6;
      shaft.castShadow = true;
      g.add(shaft);

      const cap = new THREE.Mesh(capGeo, this.trimMat);
      cap.position.y = 3.9;
      g.add(cap);

      const flame = new THREE.Mesh(flameGeo, this.pillarFlameMat);
      flame.position.y = 4.45;
      g.add(flame);

      this.pillarFlames.push(flame);
      this.scene.add(g);
    }
  }

  _buildHexGrid() {
    const hexGeo = new THREE.CylinderGeometry(HEX_RADIUS, HEX_RADIUS * 0.96, 0.2, 6);
    const theme = PANTHEON_THEMES[this.themeId];

    for (let row = 0; row < BOARD_ROWS; row += 1) {
      for (let col = 0; col < BOARD_COLS; col += 1) {
        const isPlayerSide = row >= BOARD_ROWS / 2;
        const mat = new THREE.MeshStandardMaterial({
          color: isPlayerSide ? theme.playerTile : theme.enemyTile,
          roughness: 0.55,
          metalness: 0.2,
          emissive: 0x000000,
          emissiveIntensity: 0,
        });
        const tile = new THREE.Mesh(hexGeo, mat);
        const pos = hexToWorld(row, col);
        tile.position.set(pos.x, -0.09, pos.z);
        tile.receiveShadow = true;
        tile.userData = { row, col, isPlayerSide, key: `${row},${col}` };

        this.scene.add(tile);
        this.tileMeshes.push(tile);
        this.tileByKey.set(tile.userData.key, tile);
      }
    }
  }

  _buildStarfield() {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const r = 18 + Math.random() * 28;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.35) * 20;
      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xdbe9ff,
      size: 0.16,
      transparent: true,
      opacity: 0.72,
    });
    this.stars = new THREE.Points(geo, mat);
    this.scene.add(this.stars);
  }

  setTheme(themeId) {
    const theme = PANTHEON_THEMES[themeId];
    if (!theme) return;
    this.themeId = themeId;
    this.scene.background.setHex(theme.bg);
    this.scene.fog.color.setHex(theme.fog);
    this.hemiLight.color.setHex(theme.ambient);
    this.keyLight.color.setHex(theme.key);
    this.rimLight.color.setHex(theme.rim);
    this.trimMat.color.setHex(theme.trim);
    this.trimMat.emissive.setHex(theme.trim);
    if (this.pillarFlameMat) {
      this.pillarFlameMat.color.setHex(theme.trim);
      this.pillarFlameMat.emissive.setHex(theme.trim);
    }

    for (const tile of this.tileMeshes) {
      tile.material.color.setHex(tile.userData.isPlayerSide ? theme.playerTile : theme.enemyTile);
    }
  }

  setAltars(altars) {
    for (const v of this.altarVisuals) {
      this.scene.remove(v.group);
      v.group.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) obj.material.dispose();
      });
    }
    this.altarVisuals = [];

    for (const altar of altars) {
      const color = ALTAR_COLORS[altar.typeId] ?? 0xffd166;
      const pos = hexToWorld(altar.row, altar.col);
      const group = new THREE.Group();
      group.position.set(pos.x, 0.04, pos.z);

      const ringGeo = new THREE.RingGeometry(HEX_RADIUS * 0.56, HEX_RADIUS * 0.78, 6);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.rotation.z = Math.PI / 6;
      group.add(ring);

      const orbGeo = new THREE.OctahedronGeometry(0.14, 0);
      const orbMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.y = 0.24;
      group.add(orb);

      this.scene.add(group);
      this.altarVisuals.push({ group, ring, orb, altar });
    }
  }

  setSelectionState({ selectedHexKey = null, highlightPlayerHalf = false } = {}) {
    this.selectedHexKey = selectedHexKey;
    this.highlightPlayerHalf = highlightPlayerHalf;

    for (const tile of this.tileMeshes) {
      const { key, isPlayerSide } = tile.userData;
      if (key === selectedHexKey) {
        tile.material.emissive.setHex(0xffd166);
        tile.material.emissiveIntensity = 0.65;
      } else if (highlightPlayerHalf && isPlayerSide) {
        tile.material.emissive.setHex(0x3a86ff);
        tile.material.emissiveIntensity = 0.26;
      } else {
        tile.material.emissive.setHex(0x000000);
        tile.material.emissiveIntensity = 0;
      }
    }
  }

  bindHexTap(onHexTap) {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this._pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    dom.addEventListener('pointerup', (e) => {
      if (!this._pointerDownPos) return;
      const dx = e.clientX - this._pointerDownPos.x;
      const dy = e.clientY - this._pointerDownPos.y;
      this._pointerDownPos = null;
      // 拖曳旋轉鏡頭不觸發點格
      if (Math.hypot(dx, dy) > 9) return;

      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);

      const hits = this.raycaster.intersectObjects(this.tileMeshes, false);
      if (hits.length > 0) {
        const { row, col, isPlayerSide } = hits[0].object.userData;
        onHexTap({ row, col, isPlayerSide });
      }
    });
  }

  projectToScreen(worldPos) {
    const v = worldPos.clone().project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return {
      x: (v.x * 0.5 + 0.5) * w,
      y: (-v.y * 0.5 + 0.5) * h,
      visible: v.z < 1,
    };
  }

  triggerShake(intensity = 0.2, duration = 0.25) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeDuration = Math.max(this.shakeDuration, duration);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  setCinematicEnabled(enabled) {
    this.cinematicEnabled = Boolean(enabled);
    if (!this.cinematicEnabled) this.cinematic = null;
  }

  triggerCinematicFocus(worldPos, duration = 1.4) {
    if (!this.cinematicEnabled) return;
    this.cinematic = {
      elapsed: 0,
      duration,
      startCamPos: this.camera.position.clone(),
      startTarget: this.controls.target.clone(),
      focusTarget: worldPos.clone().add(new THREE.Vector3(0, 0.9, 0)),
      focusCamPos: worldPos.clone().add(new THREE.Vector3(0, 4.4, 5.2)),
    };
  }

  update(dt, time) {
    // 還原上一幀的鏡頭震動偏移，避免干擾 OrbitControls
    if (this._shakeOffset.lengthSq() > 0) {
      this.camera.position.sub(this._shakeOffset);
      this._shakeOffset.set(0, 0, 0);
    }

    if (this.cinematic) {
      this.cinematic.elapsed += dt;
      const p = Math.min(1, this.cinematic.elapsed / this.cinematic.duration);
      // 前 35% 推近、中段停留、後 35% 絲滑回位
      const weight = p < 0.35
        ? p / 0.35
        : p < 0.65
          ? 1
          : 1 - (p - 0.65) / 0.35;
      const smooth = weight * weight * (3 - 2 * weight);
      this.camera.position.lerpVectors(this.cinematic.startCamPos, this.cinematic.focusCamPos, smooth);
      this.controls.target.lerpVectors(this.cinematic.startTarget, this.cinematic.focusTarget, smooth);
      if (p >= 1) {
        this.camera.position.copy(this.cinematic.startCamPos);
        this.controls.target.copy(this.cinematic.startTarget);
        this.cinematic = null;
      }
    }

    this.controls.update();

    if (this.shakeTime > 0) {
      this.shakeTime = Math.max(0, this.shakeTime - dt);
      const decay = this.shakeDuration > 0 ? this.shakeTime / this.shakeDuration : 0;
      const amp = this.shakeIntensity * decay;
      this._shakeOffset.set(
        (Math.random() - 0.5) * 2 * amp,
        (Math.random() - 0.5) * 1.4 * amp,
        (Math.random() - 0.5) * 2 * amp
      );
      this.camera.position.add(this._shakeOffset);
      if (this.shakeTime === 0) {
        this.shakeIntensity = 0;
        this.shakeDuration = 0;
      }
    }

    if (this.stars) {
      this.stars.rotation.y += dt * 0.015;
    }
    if (this.pillarFlames) {
      for (let i = 0; i < this.pillarFlames.length; i += 1) {
        const f = this.pillarFlames[i];
        f.rotation.y += dt * 2.0;
        f.position.y = 4.45 + Math.sin(time * 3.2 + i * 1.3) * 0.1;
      }
    }
    for (let i = 0; i < this.altarVisuals.length; i += 1) {
      const v = this.altarVisuals[i];
      v.orb.rotation.y += dt * 1.6;
      v.orb.position.y = 0.24 + Math.sin(time * 2.5 + i) * 0.06;
      v.ring.material.opacity = 0.65 + Math.sin(time * 3 + i) * 0.22;
    }
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
}
