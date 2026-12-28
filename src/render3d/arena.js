/**
 * 3D 立體浮空神殿競技場舞台（8×7 標準大理石符文六角陣＋浮空雲海＋左側 5 顆 3D 利息聖幣缽＋開戰棋格淡出）
 * 效能紅線：renderer.setPixelRatio 上限鎖定為 2
 */

import * as THREE from 'three';
import { BOARD_COLS, BOARD_ROWS } from '../engine/hex.js';
import {
  createSkyGradientTexture,
  createStudioEnvTexture,
  getMarbleTileTexture,
  getPainterlyCloudTexture,
  getSanctuaryDeckTexture,
} from './textures.js';

export { BOARD_ROWS, BOARD_COLS };
export const HEX_RADIUS = 0.72;
export const HEX_GAP = 0.06;

export const PANTHEON_THEMES = Object.freeze({
  greek: {
    name: '奧林匹斯聖殿',
    skyTop: 0x2563eb,
    skyMid: 0x60a5fa,
    skyBot: 0xfde68a,
    fog: 0x7cb3e8,
    ambient: 0xf0f9ff,
    key: 0xfff8e7,
    rim: 0x7dd3fc,
    deck: 0xd8d0be,
    deckTint: 0xffffff,
    playerTile: 0x3b82f6,
    enemyTile: 0x9333ea,
    trim: 0xf59e0b,
    stone: 0xf1ece1,
    cloud: 0xffffff,
    skyTint: 0xffffff,
  },
  eastern: {
    name: '東方天庭雲宮',
    skyTop: 0x0f766e,
    skyMid: 0x2dd4bf,
    skyBot: 0xfdba74,
    fog: 0x5ea8a7,
    ambient: 0xecfeff,
    key: 0xfff1d6,
    rim: 0xff8a65,
    deck: 0xd6d3c4,
    deckTint: 0xf7f3e3,
    playerTile: 0x14b8a6,
    enemyTile: 0xe11d48,
    trim: 0xfacc15,
    stone: 0xf5efe2,
    cloud: 0xfff7e6,
    skyTint: 0xdffbf4,
  },
  norse: {
    name: '阿斯嘉特極光',
    skyTop: 0x1d4ed8,
    skyMid: 0x38bdf8,
    skyBot: 0x6ee7b7,
    fog: 0x5c9ec4,
    ambient: 0xe0f2fe,
    key: 0xf0f9ff,
    rim: 0x5ef2c0,
    deck: 0xcbd5e1,
    deckTint: 0xe6f0ff,
    playerTile: 0x0284c7,
    enemyTile: 0x7c3aed,
    trim: 0x7dd3fc,
    stone: 0xe2e8f0,
    cloud: 0xeaf8ff,
    skyTint: 0xcbeeff,
  },
  egyptian: {
    name: '太陽神殿金砂',
    skyTop: 0x9a3412,
    skyMid: 0xea580c,
    skyBot: 0xfde047,
    fog: 0xd98a4a,
    ambient: 0xffedd5,
    key: 0xfff3d1,
    rim: 0xfb923c,
    deck: 0xe5cca0,
    deckTint: 0xffe8c2,
    playerTile: 0xd97706,
    enemyTile: 0xb91c1c,
    trim: 0xfbbf24,
    stone: 0xf3dfba,
    cloud: 0xfff0d4,
    skyTint: 0xffe2b3,
  },
  japanese: {
    name: '高天原櫻月',
    skyTop: 0x4c1d95,
    skyMid: 0xa855f7,
    skyBot: 0xfbcfe8,
    fog: 0x9b6db8,
    ambient: 0xfdf2f8,
    key: 0xffeef7,
    rim: 0xf472b6,
    deck: 0xe5d6e6,
    deckTint: 0xffebf6,
    playerTile: 0xc026d3,
    enemyTile: 0x6d28d9,
    trim: 0xf472b6,
    stone: 0xf7ebf5,
    cloud: 0xffe8f3,
    skyTint: 0xf4d6ff,
  },
  babylon: {
    name: '巴比倫天門',
    skyTop: 0x172554,
    skyMid: 0x1d4ed8,
    skyBot: 0xfacc15,
    fog: 0x2c4b8f,
    ambient: 0xfef9c3,
    key: 0xfff3c4,
    rim: 0xfacc15,
    deck: 0xd9c698,
    deckTint: 0xfff3d4,
    playerTile: 0x1d4ed8,
    enemyTile: 0xb45309,
    trim: 0xfacc15,
    stone: 0xe7dcc3,
    cloud: 0xfff4d6,
    skyTint: 0xdce8ff,
  },
  celtic: {
    name: '凱爾特聖林',
    skyTop: 0x064e3b,
    skyMid: 0x10b981,
    skyBot: 0xfde68a,
    fog: 0x1e6b52,
    ambient: 0xecfdf5,
    key: 0xfef9c3,
    rim: 0x34d399,
    deck: 0xc2d8c4,
    deckTint: 0xe6f9ea,
    playerTile: 0x059669,
    enemyTile: 0x7c3aed,
    trim: 0xfbbf24,
    stone: 0xdfe8df,
    cloud: 0xecfdf5,
    skyTint: 0xd1fae5,
  },
  maya: {
    name: '瑪雅星曆壇',
    skyTop: 0x0f172a,
    skyMid: 0x0e7490,
    skyBot: 0xf59e0b,
    fog: 0x155e75,
    ambient: 0xecfeff,
    key: 0xfffbeb,
    rim: 0x22d3ee,
    deck: 0xc9d6c8,
    deckTint: 0xe8f7f5,
    playerTile: 0x0891b2,
    enemyTile: 0xd97706,
    trim: 0xf59e0b,
    stone: 0xdce5e0,
    cloud: 0xe0f7fa,
    skyTint: 0xcffafe,
  },
  avalon: {
    name: '阿瓦隆霧湖',
    skyTop: 0x1e3a8a,
    skyMid: 0x3b82f6,
    skyBot: 0xe2e8f0,
    fog: 0x475569,
    ambient: 0xf1f5f9,
    key: 0xfffbeb,
    rim: 0x93c5fd,
    deck: 0xcbd5e1,
    deckTint: 0xebf2ff,
    playerTile: 0x2563eb,
    enemyTile: 0x7c3aed,
    trim: 0xfacc15,
    stone: 0xe2e8f0,
    cloud: 0xf8fafc,
    skyTint: 0xdbeafe,
  },
  slavic: {
    name: '斯拉夫極冬',
    skyTop: 0x0c4a6e,
    skyMid: 0x0284c7,
    skyBot: 0xbae6fd,
    fog: 0x38bdf8,
    ambient: 0xf0f9ff,
    key: 0xf8fafc,
    rim: 0x67e8f9,
    deck: 0xdce8f2,
    deckTint: 0xedf7ff,
    playerTile: 0x0284c7,
    enemyTile: 0x4f46e5,
    trim: 0x38bdf8,
    stone: 0xe2e8f0,
    cloud: 0xf0f9ff,
    skyTint: 0xe0f2fe,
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

export function benchIndexToWorld(index) {
  const x = (index - 3.5) * 1.15;
  return new THREE.Vector3(x, 0.02, 5.85);
}

export class Arena3D {
  constructor(container) {
    this.container = container;
    this.themeId = 'greek';

    const theme = PANTHEON_THEMES.greek;
    this.scene = new THREE.Scene();
    // 徹底關閉覆蓋棋盤嘅霧氣，防止 3D 英雄同地板發白似半透明鬼影
    this.scene.fog = null;
    this.scene.background = new THREE.Color(0x1d271c);

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 160);
    this._baseCamPos = new THREE.Vector3();
    this._baseTarget = new THREE.Vector3(0, -0.2, 0.65);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    // AGENTS.md 強制效能上限：setPixelRatio 鎖定 <= 2
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    container.appendChild(this.renderer.domElement);

    // 建立棚拍級 PBR 環境反射貼圖，令真 3D 英雄金甲、武器與棋盤浮雕呈現立體高光
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmrem.compileEquirectangularShader();
    this._envRT = null;
    this._updateEnvironment(theme);

    // 固定自走棋俯角鏡頭（不旋轉地圖，桌面與手機直向自動適配完整 6×6 棋盤）
    this._applyFixedCamera(w, h);

    this.tileMeshes = [];
    this.tileRings = [];
    this.tileByKey = new Map();
    this.benchMeshes = [];
    this.altarVisuals = [];
    this.interestOrbs = [];
    this.clouds = [];
    this.distantIslands = [];
    this.celestialRings = [];
    this.sunbeamMats = [];
    this.selectedHexKey = null;
    this.highlightPlayerHalf = false;
    this.inCombatVisual = false;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this._pointerDownPos = null;
    this.shakeTime = 0;
    this.shakeDuration = 0;
    this.shakeIntensity = 0;
    this._shakeOffset = new THREE.Vector3();

    this.cinematicEnabled = true;
    this.cinematic = null;
    this.lobbyCameraMode = false;
    this.skyPanoramaTex = null;

    this._buildSkyDome();
    this._buildLights();
    this._buildSanctuaryDiorama();
    this._buildInterestPedestals();
    this._buildBenchPedestals();
    this._buildHexGrid();
    this._buildFloatingClouds();
    this._buildDistantSanctuaryVista();

    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
  }

  setLobbyCameraMode(enabled) {
    this.lobbyCameraMode = Boolean(enabled);
    if (!this.lobbyCameraMode) {
      this.camera.position.copy(this._baseCamPos);
      this.camera.lookAt(this._baseTarget);
    }
  }

  _updateEnvironment(theme) {
    if (this._envRT) {
      this._envRT.dispose();
      this._envRT = null;
    }
    const envTex = createStudioEnvTexture(theme.skyTop, theme.skyMid, theme.skyBot);
    this._envRT = this.pmrem.fromEquirectangular(envTex);
    this.scene.environment = this._envRT.texture;
    envTex.dispose();
  }

  _buildSkyDome() {
    const theme = PANTHEON_THEMES[this.themeId];
    const skyGeo = new THREE.SphereGeometry(76, 36, 22);
    this.skyMat = new THREE.MeshBasicMaterial({
      color: theme.skyTint ?? 0xffffff,
      map: createSkyGradientTexture(theme.skyTop, theme.skyMid, theme.skyBot),
      side: THREE.BackSide,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyDome);

    // 載入 2K 手繪神話雲海全景天幕（徹底取代低模幾何浮空島，打造 AAA 雲宮地平線）
    const loader = new THREE.TextureLoader();
    loader.load('./assets/arena/sky_panorama.jpg?v=1', (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      this.skyPanoramaTex = tex;
      this.skyMat.map = tex;
      this.skyMat.needsUpdate = true;
    });
  }

  _buildLights() {
    const theme = PANTHEON_THEMES[this.themeId];
    this.hemiLight = new THREE.HemisphereLight(theme.ambient, 0x3b352a, 0.98);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(theme.key, 1.85);
    this.keyLight.position.set(8, 17, 10);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 44;
    const d = 11.5;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(theme.rim, 0.72);
    this.rimLight.position.set(-10, 9, -11);
    this.scene.add(this.rimLight);
  }

  _buildSanctuaryDiorama() {
    const theme = PANTHEON_THEMES[this.themeId];
    const group = new THREE.Group();

    this.stoneMat = new THREE.MeshStandardMaterial({
      color: theme.stone,
      roughness: 0.62,
      metalness: 0.12,
    });
    this.darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x262925,
      roughness: 0.78,
      metalness: 0.14,
    });
    this.platformMat = new THREE.MeshStandardMaterial({
      color: 0x2c3627,
      roughness: 0.88,
      metalness: 0.06,
    });
    this.trimMat = new THREE.MeshStandardMaterial({
      color: theme.trim,
      emissive: theme.trim,
      emissiveIntensity: 0.16,
      metalness: 0.75,
      roughness: 0.3,
    });

    // 外圍無縫深苔石庭院底層（徹底消除白色虛空邊角，鋪滿全個鏡頭畫面）
    const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(76, 56), this.platformMat);
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.set(0, -0.19, 0.5);
    outerGround.receiveShadow = true;
    group.add(outerGround);

    // 主戰場：16:9 高對比度手繪神殿石磚草地庭院（24.2 × 13.6，完美貼合 8×7 棋盤與南側石沿備戰位）
    this.deckInlayMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: getSanctuaryDeckTexture(theme.deck, theme.trim),
      roughness: 0.82,
      metalness: 0.05,
    });
    const courtyardPlane = new THREE.Mesh(new THREE.PlaneGeometry(24.2, 13.6), this.deckInlayMat);
    courtyardPlane.rotation.x = -Math.PI / 2;
    courtyardPlane.position.set(0, -0.15, 0.55);
    courtyardPlane.receiveShadow = true;
    group.add(courtyardPlane);

    const texLoader = new THREE.TextureLoader();
    texLoader.load('./assets/arena/courtyard_arena.jpg?v=1', (boardTex) => {
      boardTex.colorSpace = THREE.SRGBColorSpace;
      boardTex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
      this.deckInlayMat.map = boardTex;
      this.deckInlayMat.needsUpdate = true;
    });

    // 備戰期極細古金中線（開戰自動完全隱形）
    this.battleDividerMat = new THREE.MeshBasicMaterial({
      color: theme.trim,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const battleDivider = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.012, 0.03), this.battleDividerMat);
    battleDivider.position.set(0, -0.13, 0);
    group.add(battleDivider);

    this.pillarFlames = [];
    this.pillarHalos = [];
    this.pillarFlameMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf97316,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.15,
    });
    this.templePortalMat = null;
    this.templeEmblem = null;

    // 4 座四角大理石雕花神殿巨柱＋頂部燃燒金焰火盆（完全位於棋盤外圍，絕不遮擋任何棋格）
    const pillarMarble = new THREE.MeshStandardMaterial({ color: 0xeae3d3, roughness: 0.62, metalness: 0.08 });
    const pillarBaseMat = new THREE.MeshStandardMaterial({ color: 0xd0c6b2, roughness: 0.72, metalness: 0.08 });
    const brazierMat = new THREE.MeshStandardMaterial({ color: 0x3b2f21, roughness: 0.4, metalness: 0.78 });
    const pillarCoords = [
      [-10.6, -5.5],
      [10.6, -5.5],
      [-11.0, 6.0],
      [11.0, 6.0],
    ];
    for (const [px, pz] of pillarCoords) {
      const pg = new THREE.Group();
      pg.position.set(px, -0.15, pz);

      const pBase = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.42, 1.36), pillarBaseMat);
      pBase.position.y = 0.21;
      pBase.castShadow = true;
      pBase.receiveShadow = true;
      pg.add(pBase);

      const pTrim = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.18), this.trimMat);
      pTrim.position.y = 0.45;
      pg.add(pTrim);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 2.75, 12), pillarMarble);
      shaft.position.y = 1.86;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pg.add(shaft);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 1.12), pillarMarble);
      cap.position.y = 3.32;
      cap.castShadow = true;
      pg.add(cap);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.28, 0.22, 12), brazierMat);
      bowl.position.y = 3.52;
      pg.add(bowl);

      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), this.pillarFlameMat);
      flame.scale.set(0.85, 1.45, 0.85);
      flame.position.y = 3.72;
      pg.add(flame);
      this.pillarFlames.push(flame);

      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.36, 0.56, 20),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 3.68;
      pg.add(halo);
      this.pillarHalos.push(halo);

      group.add(pg);
    }

    // 北側庭院入口雙火盆石台（呼應設計圖北階雙火炬）
    for (const bx of [-5.2, 5.2]) {
      const bg = new THREE.Group();
      bg.position.set(bx, -0.15, -5.6);
      const bPed = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.95), pillarBaseMat);
      bPed.position.y = 0.36;
      bPed.castShadow = true;
      bg.add(bPed);
      const bBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.26, 0.2, 12), brazierMat);
      bBowl.position.y = 0.82;
      bg.add(bBowl);
      const bFlame = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), this.pillarFlameMat);
      bFlame.scale.set(0.9, 1.35, 0.9);
      bFlame.position.y = 1.05;
      bg.add(bFlame);
      group.add(bg);
    }

    // 三側低矮大理石雕欄矮牆（勾勒立體庭院空間邊界，保持 48° 鏡頭無阻擋）
    const railSegments = [
      { x: -7.9, z: -5.6, w: 4.2, d: 0.36 },
      { x: 7.9, z: -5.6, w: 4.2, d: 0.36 },
      { x: -10.8, z: 0.2, w: 0.36, d: 10.6 },
      { x: 10.8, z: 0.2, w: 0.36, d: 10.6 },
    ];
    for (const seg of railSegments) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(seg.w, 0.42, seg.d), pillarBaseMat);
      rail.position.set(seg.x, 0.06, seg.z);
      rail.castShadow = true;
      rail.receiveShadow = true;
      group.add(rail);
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(seg.w + 0.08, 0.08, seg.d + 0.08), pillarMarble);
      railTop.position.set(seg.x, 0.3, seg.z);
      group.add(railTop);
    }

    // 拖曳布陣即時落點光圈（Hover Hex Reticle）
    this.hoverReticle = new THREE.Group();
    const retOuter = new THREE.Mesh(
      new THREE.RingGeometry(HEX_RADIUS * 0.78, HEX_RADIUS * 0.94, 6),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    retOuter.rotation.x = -Math.PI / 2;
    retOuter.rotation.z = Math.PI / 6;
    this.hoverReticle.add(retOuter);
    const retInner = new THREE.Mesh(
      new THREE.CircleGeometry(HEX_RADIUS * 0.72, 6),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    retInner.rotation.x = -Math.PI / 2;
    retInner.rotation.z = Math.PI / 6;
    this.hoverReticle.add(retInner);
    this.hoverReticle.position.y = -0.1;
    this.hoverReticle.visible = false;
    this.scene.add(this.hoverReticle);

    // 大招施放環境聚光燈柱（4/5 費或 3★ 開大時短暫壓暗全場並打下神聖聚光）
    this._ultSpotlight = null;
    this._ultBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._ultBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.35, 11, 20, 1, true), this._ultBeamMat);
    this._ultBeam.visible = false;
    this.scene.add(this._ultBeam);

    this.scene.add(group);
  }

  /**
   * Photo 4 重做：左側石沿 5 座精緻石雕鑲金「利息聖幣缽」（滿 10 金亮起疊疊鎏金聖幣）
   * ＋ 左下角「神域小靈獸專屬圓形石雕聖壇底座」
   */
  _buildInterestPedestals() {
    this.interestOrbs = [];
    const plinthBaseGeo = new THREE.BoxGeometry(0.76, 0.14, 0.76);
    const columnGeo = new THREE.BoxGeometry(0.58, 0.28, 0.58);
    const capGeo = new THREE.BoxGeometry(0.72, 0.1, 0.72);
    const goldBandGeo = new THREE.BoxGeometry(0.62, 0.04, 0.62);
    const coinGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.055, 16);
    const haloGeo = new THREE.RingGeometry(0.32, 0.44, 24);

    const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd0, roughness: 0.68, metalness: 0.08 });
    const marbleShadeMat = new THREE.MeshStandardMaterial({ color: 0xcbc2ae, roughness: 0.76, metalness: 0.06 });

    for (let i = 0; i < 5; i += 1) {
      const z = -2.2 + i * 1.15;
      const g = new THREE.Group();
      g.position.set(-7.85, -0.14, z);

      const base = new THREE.Mesh(plinthBaseGeo, marbleShadeMat);
      base.position.y = 0.07;
      base.receiveShadow = true;
      base.castShadow = true;
      g.add(base);

      const col = new THREE.Mesh(columnGeo, marbleMat);
      col.position.y = 0.26;
      col.receiveShadow = true;
      col.castShadow = true;
      g.add(col);

      const band = new THREE.Mesh(goldBandGeo, this.trimMat);
      band.position.y = 0.39;
      g.add(band);

      const cap = new THREE.Mesh(capGeo, marbleMat);
      cap.position.y = 0.45;
      cap.receiveShadow = true;
      g.add(cap);

      // 石柱頂部三疊實體鎏金聖幣（有利息時亮起發光）
      const coinStack = new THREE.Group();
      const coinMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.55,
        roughness: 0.22,
        metalness: 0.88,
      });
      const offsets = [
        [-0.11, 0.05],
        [0.12, 0.06],
        [0.0, -0.1],
      ];
      for (let s = 0; s < offsets.length; s += 1) {
        const [ox, oz] = offsets[s];
        const stackHeight = s === 2 ? 4 : 3;
        for (let c = 0; c < stackHeight; c += 1) {
          const coin = new THREE.Mesh(coinGeo, coinMat);
          coin.position.set(ox, 0.525 + c * 0.056, oz);
          coin.castShadow = true;
          coinStack.add(coin);
        }
      }
      coinStack.visible = false;
      g.add(coinStack);

      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 0.51;
      g.add(halo);

      this.scene.add(g);
      this.interestOrbs.push({ mesh: coinStack, mat: coinMat, halo, haloMat, lit: false });
    }

    // 神域守護靈專屬象牙白石雕金圓台（位於 (-6.4, -0.12, 4.7)，呼應神殿大理石美學）
    const stand = new THREE.Group();
    stand.position.set(-6.4, -0.14, 4.7);
    const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.04, 0.14, 28), marbleShadeMat);
    standBase.position.y = 0.07;
    standBase.receiveShadow = true;
    stand.add(standBase);
    const standTop = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.88, 0.08, 28), marbleMat);
    standTop.position.y = 0.16;
    standTop.receiveShadow = true;
    stand.add(standTop);
    const standRimOuter = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.03, 8, 32), this.trimMat);
    standRimOuter.rotation.x = Math.PI / 2;
    standRimOuter.position.y = 0.2;
    stand.add(standRimOuter);
    const standRimInner = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.52, 28),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    standRimInner.rotation.x = -Math.PI / 2;
    standRimInner.position.y = 0.205;
    stand.add(standRimInner);
    this.scene.add(stand);
  }

  setInterestCount(count = 0) {
    const litCount = Math.max(0, Math.min(5, Math.floor(count)));
    for (let i = 0; i < this.interestOrbs.length; i += 1) {
      const o = this.interestOrbs[i];
      const isLit = i < litCount;
      o.lit = isLit;
      o.mesh.visible = isLit;
      o.haloMat.opacity = isLit ? 0.65 : 0;
    }
  }

  /**
   * 南側 8 座低調嵌石雕金方格備戰席（徹底告別黑底大圓餅，自然融入神殿大理石地板）
   */
  _buildBenchPedestals() {
    const hitGeo = new THREE.PlaneGeometry(1.04, 1.04);
    const hitMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.001,
      depthWrite: false,
    });
    const slabGeo = new THREE.BoxGeometry(0.94, 0.04, 0.94);
    const slabMat = new THREE.MeshStandardMaterial({
      color: 0xe3dccb,
      roughness: 0.74,
      metalness: 0.08,
      transparent: true,
      opacity: 0.78,
    });
    const borderGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(0.96, 0.045, 0.96));
    const borderMat = new THREE.LineBasicMaterial({
      color: 0xd4af37,
      transparent: true,
      opacity: 0.75,
    });

    for (let i = 0; i < 8; i += 1) {
      const x = (i - 3.5) * 1.15;
      const g = new THREE.Group();
      g.position.set(x, -0.145, 5.85);

      const slab = new THREE.Mesh(slabGeo, slabMat);
      slab.position.y = 0.02;
      slab.receiveShadow = true;
      g.add(slab);

      const frame = new THREE.LineSegments(borderGeo, borderMat);
      frame.position.y = 0.024;
      g.add(frame);

      const hit = new THREE.Mesh(hitGeo, hitMat);
      hit.rotation.x = -Math.PI / 2;
      hit.position.y = 0.045;
      hit.userData = { benchIndex: i };
      g.add(hit);
      this.benchMeshes.push(hit);

      this.scene.add(g);
    }
  }

  _buildHexGrid() {
    // 徹底隱藏實心六角磚，100% 露出手繪大理石星盤底圖；僅保留隱形點擊熱區＋極細淡金線框
    const hexGeo = new THREE.CircleGeometry(HEX_RADIUS * 0.94, 6);
    const borderGeo = new THREE.RingGeometry(HEX_RADIUS * 0.91, HEX_RADIUS * 0.96, 6);
    const theme = PANTHEON_THEMES[this.themeId];

    for (let row = 0; row < BOARD_ROWS; row += 1) {
      for (let col = 0; col < BOARD_COLS; col += 1) {
        const isPlayerSide = row >= BOARD_ROWS / 2;
        const mat = new THREE.MeshBasicMaterial({
          color: theme.trim,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const tile = new THREE.Mesh(hexGeo, mat);
        const pos = hexToWorld(row, col);
        tile.rotation.x = -Math.PI / 2;
        tile.rotation.z = Math.PI / 6;
        tile.position.set(pos.x, -0.125, pos.z);
        tile.userData = { row, col, isPlayerSide, key: `${row},${col}` };

        this.scene.add(tile);
        this.tileMeshes.push(tile);
        this.tileByKey.set(tile.userData.key, tile);

        const ringMat = new THREE.MeshBasicMaterial({
          color: theme.trim,
          transparent: true,
          opacity: isPlayerSide ? 0.22 : 0,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(borderGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.rotation.z = Math.PI / 6;
        ring.position.set(pos.x, -0.12, pos.z);
        this.scene.add(ring);
        this.tileRings.push({ ring, mat: ringMat, isPlayerSide });
      }
    }
  }

  _buildFloatingClouds() {
    // 徹底移除漂浮白霧雲貼圖（防止遮白畫面），僅保留極微暖金日光微塵
    const theme = PANTHEON_THEMES[this.themeId];
    this.clouds = [];
    this.cloudMat = null;

    const moteCount = 32;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = 4.5 + Math.random() * 8.0;
      motePos[i * 3] = Math.cos(a) * r;
      motePos[i * 3 + 1] = 0.5 + Math.random() * 3.8;
      motePos[i * 3 + 2] = Math.sin(a) * r;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    this.moteMat = new THREE.PointsMaterial({
      color: theme.trim,
      size: 0.09,
      transparent: true,
      opacity: 0.38,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.motes = new THREE.Points(moteGeo, this.moteMat);
    this.scene.add(this.motes);
  }

  /**
   * 階段 B：天穹星環與柔光神聖天光束（已徹底移除幾何圓錐浮空島，完整呈現手繪神話雲海全景天幕）
   */
  _buildDistantSanctuaryVista() {
    const theme = PANTHEON_THEMES[this.themeId];
    this.vistaGroup = new THREE.Group();
    this.distantIslands = [];

    // 2 道天穹巨型星盤光環（遠掛北側高空，緩慢自轉，配合 HDR Bloom 呈現柔和金輝）
    const ringConfigs = [
      { rIn: 14.2, rOut: 14.44, y: 5.8, z: -26, tiltX: 0.35, tiltZ: 0.14, speed: 0.04 },
      { rIn: 19.6, rOut: 19.8, y: 7.4, z: -31, tiltX: 0.28, tiltZ: -0.18, speed: -0.028 },
    ];
    for (const rc of ringConfigs) {
      const mat = new THREE.MeshBasicMaterial({
        color: theme.trim,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(rc.rIn, rc.rOut, 48), mat);
      ring.position.set(0, rc.y, rc.z);
      ring.rotation.set(rc.tiltX, 0, rc.tiltZ);
      this.vistaGroup.add(ring);
      this.celestialRings.push({ mesh: ring, mat, speed: rc.speed });
    }

    // 3 道斜射柔和神聖天光束
    const beamConfigs = [
      { x: -10, y: 8.5, z: -18, w: 3.4, h: 22, rotZ: -0.34, opacity: 0.055 },
      { x: 2.5, y: 9.2, z: -21, w: 4.2, h: 24, rotZ: -0.32, opacity: 0.07 },
      { x: 13.5, y: 8.0, z: -17, w: 3.0, h: 21, rotZ: -0.36, opacity: 0.05 },
    ];
    for (const bc of beamConfigs) {
      const bMat = new THREE.MeshBasicMaterial({
        color: theme.key,
        transparent: true,
        opacity: bc.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(bc.w, bc.h), bMat);
      beam.position.set(bc.x, bc.y, bc.z);
      beam.rotation.z = bc.rotZ;
      this.vistaGroup.add(beam);
      this.sunbeamMats.push({ mat: bMat, baseOp: bc.opacity });
    }

    this.scene.add(this.vistaGroup);
  }

  setCombatVisualMode(inCombat) {
    this.inCombatVisual = Boolean(inCombat);
  }

  /**
   * 選秀舞台模式：隱藏戰鬥用神壇六角框與棋格線，令中央黃金星象選秀法陣純淨零重疊
   */
  setCarouselStageMode(active) {
    this.carouselStageMode = Boolean(active);
    for (const v of this.altarVisuals) {
      v.group.visible = !this.carouselStageMode;
    }
    for (const r of this.tileRings) {
      r.ring.visible = !this.carouselStageMode;
    }
  }

  setHoverHex(row, col) {
    if (!this.hoverReticle) return;
    if (row === null || row === undefined || col === null || col === undefined) {
      this.hoverReticle.visible = false;
      return;
    }
    const pos = hexToWorld(row, col);
    this.hoverReticle.position.set(pos.x, -0.09, pos.z);
    this.hoverReticle.visible = true;
  }

  triggerUltSpotlight(worldPos, colorHex = 0xfde047, duration = 0.58) {
    if (!worldPos || !this._ultBeam) return;
    this._ultBeamMat.color.setHex(colorHex);
    this._ultBeam.position.set(worldPos.x, 5.4, worldPos.z);
    this._ultBeam.visible = true;
    this._ultSpotlight = { elapsed: 0, duration };
  }

  setTheme(themeId) {
    const theme = PANTHEON_THEMES[themeId];
    if (!theme) return;
    this.themeId = themeId;

    if (!this.skyPanoramaTex) {
      if (this.skyMat.map) this.skyMat.map.dispose();
      this.skyMat.map = createSkyGradientTexture(theme.skyTop, theme.skyMid, theme.skyBot);
    }
    this.skyMat.color.setHex(theme.skyTint ?? 0xffffff);
    this.skyMat.needsUpdate = true;
    this._updateEnvironment(theme);

    if (this.scene.fog) this.scene.fog.color.setHex(theme.fog);
    this.hemiLight.color.setHex(theme.ambient);
    this.keyLight.color.setHex(theme.key);
    this.rimLight.color.setHex(theme.rim);
    this.trimMat.color.setHex(theme.trim);
    this.trimMat.emissive.setHex(theme.trim);
    this.stoneMat.color.setHex(theme.stone);
    if (this.deckInlayMat) {
      this.deckInlayMat.color.setHex(theme.deckTint ?? 0xffffff);
    }
    if (this.battleDividerMat) this.battleDividerMat.color.setHex(theme.trim);
    if (this.templePortalMat) {
      this.templePortalMat.color.setHex(theme.rim);
      this.templePortalMat.emissive.setHex(theme.rim);
    }
    if (this.cloudMat) {
      this.cloudMat.color.setHex(theme.cloud);
    }
    if (this.moteMat) this.moteMat.color.setHex(theme.trim);
    if (this.vistaStoneMat) this.vistaStoneMat.color.setHex(theme.stone);
    if (this.vistaGlowMat) this.vistaGlowMat.color.setHex(theme.trim);
    for (const cr of this.celestialRings) cr.mat.color.setHex(theme.trim);
    for (const sb of this.sunbeamMats) sb.mat.color.setHex(theme.key);
    if (this.pillarFlameMat) {
      this.pillarFlameMat.color.setHex(theme.trim);
      this.pillarFlameMat.emissive.setHex(theme.trim);
    }

    for (const r of this.tileRings) {
      r.mat.color.setHex(theme.trim);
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

      const ringGeo = new THREE.RingGeometry(HEX_RADIUS * 0.56, HEX_RADIUS * 0.8, 6);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.rotation.z = Math.PI / 6;
      group.add(ring);

      const orbGeo = new THREE.OctahedronGeometry(0.15, 0);
      const orbMat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 1.05,
        roughness: 0.2,
      });
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.y = 0.26;
      group.add(orb);

      this.scene.add(group);
      this.altarVisuals.push({ group, ring, orb, altar });
    }
  }

  setSelectionState({ selectedHexKey = null, hoveredHexKey = null, highlightPlayerHalf = false, rangeHexKeys = null } = {}) {
    this.selectedHexKey = selectedHexKey;
    this.highlightPlayerHalf = highlightPlayerHalf;

    for (const tile of this.tileMeshes) {
      const { key, isPlayerSide } = tile.userData;
      if (key === hoveredHexKey && isPlayerSide) {
        tile.material.color.setHex(0x4ade80);
        tile.material.opacity = 0.36;
      } else if (key === selectedHexKey) {
        tile.material.color.setHex(0xfacc15);
        tile.material.opacity = 0.3;
      } else if (rangeHexKeys && rangeHexKeys.has(key)) {
        // 選取場上英雄時，青藍光暈標示實際攻擊射程六角格
        tile.material.color.setHex(0x38bdf8);
        tile.material.opacity = 0.16;
      } else if (highlightPlayerHalf && isPlayerSide) {
        tile.material.color.setHex(0x60a5fa);
        tile.material.opacity = 0.14;
      } else {
        tile.material.opacity = 0;
      }
    }
  }

  _raycastBoardOrBench(clientX, clientY) {
    const dom = this.renderer.domElement;
    const rect = dom.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hexHits = this.raycaster.intersectObjects(this.tileMeshes, false);
    if (hexHits.length > 0) {
      const { row, col, isPlayerSide } = hexHits[0].object.userData;
      return { type: 'hex', row, col, isPlayerSide };
    }
    const benchHits = this.raycaster.intersectObjects(this.benchMeshes, false);
    if (benchHits.length > 0) {
      return { type: 'bench', benchIndex: benchHits[0].object.userData.benchIndex };
    }
    return null;
  }

  screenToDragPlane(clientX, clientY, planeY = 0.7) {
    const dom = this.renderer.domElement;
    const rect = dom.getBoundingClientRect();
    this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
    const target = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(plane, target) ? target : null;
  }

  bindDragAndTap({ onTapHex, onTapBench, onTapGround, onDragStart, onDragMove, onDragEnd }) {
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';

    let pointerId = null;
    let startPos = null;
    let startHit = null;
    let dragging = false;

    const reset = () => {
      pointerId = null;
      startPos = null;
      startHit = null;
      dragging = false;
    };

    dom.addEventListener('pointerdown', (e) => {
      if (pointerId !== null) return;
      pointerId = e.pointerId;
      startPos = { x: e.clientX, y: e.clientY };
      startHit = this._raycastBoardOrBench(e.clientX, e.clientY);
      dragging = false;
      try { dom.setPointerCapture(e.pointerId); } catch {}
    });

    dom.addEventListener('pointermove', (e) => {
      if (e.pointerId !== pointerId || !startPos) return;
      const dist = Math.hypot(e.clientX - startPos.x, e.clientY - startPos.y);
      if (!dragging && dist >= 10 && startHit) {
        const started = onDragStart?.(startHit, e);
        if (started) dragging = true;
      }
      if (dragging) {
        const worldPos = this.screenToDragPlane(e.clientX, e.clientY, 0.72);
        const overHit = this._raycastBoardOrBench(e.clientX, e.clientY);
        onDragMove?.({ worldPos, overHit, clientX: e.clientX, clientY: e.clientY });
      }
    });

    const finish = (e, cancelled = false) => {
      if (e.pointerId !== pointerId) return;
      try { dom.releasePointerCapture(e.pointerId); } catch {}
      if (dragging) {
        const overHit = cancelled ? null : this._raycastBoardOrBench(e.clientX, e.clientY);
        onDragEnd?.({ overHit, clientX: e.clientX, clientY: e.clientY, cancelled });
      } else if (!cancelled && startPos) {
        const dist = Math.hypot(e.clientX - startPos.x, e.clientY - startPos.y);
        if (dist <= 12) {
          const groundPos = this.screenToDragPlane(e.clientX, e.clientY, 0);
          const handledGround = onTapGround?.({ raycaster: this.raycaster, groundPos, clientX: e.clientX, clientY: e.clientY });
          if (!handledGround) {
            const hit = this._raycastBoardOrBench(e.clientX, e.clientY);
            if (hit?.type === 'hex') onTapHex?.(hit);
            else if (hit?.type === 'bench') onTapBench?.(hit.benchIndex);
          }
        }
      }
      reset();
    };

    dom.addEventListener('pointerup', (e) => finish(e, false));
    dom.addEventListener('pointercancel', (e) => finish(e, true));
  }

  bindHexTap(onHexTap) {
    this.bindDragAndTap({ onTapHex: onHexTap });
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

  _applyFixedCamera(w, h) {
    const aspect = w / Math.max(1, h);
    if (aspect < 1.0) {
      // 手機直向：46°–48° 黃金斜角兼顧全棋盤與 3D 英雄正面氣勢
      const distScale = Math.min(2.05, Math.max(1.28, 1.02 / Math.max(0.42, aspect)));
      this._baseCamPos.set(0, 12.6 * distScale, 13.4 * distScale);
      this._baseTarget.set(0, 0.0, 1.9);
    } else if (h <= 520) {
      // 手機橫向矮螢幕：46° 黃金斜角＋底部商店淨空
      this._baseCamPos.set(0, 12.8, 14.8);
      this._baseTarget.set(0, 0.0, 2.05);
    } else {
      // 桌面／寬螢幕：46°–48° 商業自走棋黃金等距斜視角，80 隻真 3D 英雄正面盔甲與武器一覽無遺
      this._baseCamPos.set(0, 10.9, 13.6);
      this._baseTarget.set(0, 0.08, 1.55);
    }
    this.camera.position.copy(this._baseCamPos);
    this.camera.lookAt(this._baseTarget);
  }

  triggerCinematicFocus(worldPos, duration = 1.4) {
    if (!this.cinematicEnabled) return;
    this.cinematic = {
      elapsed: 0,
      duration,
      startCamPos: this._baseCamPos.clone(),
      startTarget: this._baseTarget.clone(),
      focusTarget: worldPos.clone().add(new THREE.Vector3(0, 0.9, 0)),
      focusCamPos: worldPos.clone().add(new THREE.Vector3(0, 4.4, 5.2)),
    };
  }

  update(dt, time) {
    if (this._shakeOffset.lengthSq() > 0) {
      this.camera.position.sub(this._shakeOffset);
      this._shakeOffset.set(0, 0, 0);
    }

    if (this.lobbyCameraMode) {
      // 主大廳 3D 實景英雄舞台：慢速優雅環繞運鏡
      const orbitAngle = Math.sin(time * 0.16) * 0.62;
      const r = 12.8;
      this.camera.position.set(Math.sin(orbitAngle) * r, 6.4 + Math.sin(time * 0.3) * 0.4, Math.cos(orbitAngle) * r);
      this.camera.lookAt(0, 0.6, -0.4);
    } else if (this.cinematic) {
      this.cinematic.elapsed += dt;
      const p = Math.min(1, this.cinematic.elapsed / this.cinematic.duration);
      const weight = p < 0.35
        ? p / 0.35
        : p < 0.65
          ? 1
          : 1 - (p - 0.65) / 0.35;
      const smooth = weight * weight * (3 - 2 * weight);
      this.camera.position.lerpVectors(this.cinematic.startCamPos, this.cinematic.focusCamPos, smooth);
      const curTarget = new THREE.Vector3().lerpVectors(this.cinematic.startTarget, this.cinematic.focusTarget, smooth);
      this.camera.lookAt(curTarget);
      if (p >= 1) {
        this.camera.position.copy(this._baseCamPos);
        this.camera.lookAt(this._baseTarget);
        this.cinematic = null;
      }
    } else {
      this.camera.position.copy(this._baseCamPos);
      this.camera.lookAt(this._baseTarget);
    }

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

    // 浮空雲海慢速環繞飄動
    for (const c of this.clouds) {
      c.angle += dt * c.speed;
      c.group.position.x = Math.cos(c.angle) * c.radius;
      c.group.position.z = Math.sin(c.angle) * c.radius;
    }

    // 利息聖幣缽內鎏金幣微光自轉
    for (let i = 0; i < this.interestOrbs.length; i += 1) {
      const o = this.interestOrbs[i];
      if (o.lit) {
        o.mesh.rotation.y += dt * 1.6;
        o.mesh.position.y = 0.02 + Math.sin(time * 2.8 + i) * 0.025;
        if (o.halo) o.halo.rotation.z += dt * 1.1;
      }
    }

    // 開戰時 100% 隱藏六角細線與中線，完整呈現手繪大理石星盤舞台；布陣選取時輕微浮現己方細框
    for (let i = 0; i < this.tileRings.length; i += 1) {
      const r = this.tileRings[i];
      let targetOp = 0;
      if (!this.inCombatVisual && r.isPlayerSide) {
        targetOp = this.highlightPlayerHalf ? 0.5 : 0.2;
      }
      r.mat.opacity += (targetOp - r.mat.opacity) * Math.min(1, dt * 8);
    }
    if (this.battleDividerMat) {
      const divTarget = this.inCombatVisual ? 0 : 0.18;
      this.battleDividerMat.opacity += (divTarget - this.battleDividerMat.opacity) * Math.min(1, dt * 8);
    }

    if (this.templeEmblem) {
      this.templeEmblem.rotation.y += dt * 1.1;
      this.templeEmblem.position.y = 2.35 + Math.sin(time * 2.1) * 0.12;
    }
    if (this.templePortalMat) {
      this.templePortalMat.opacity = 0.34 + Math.sin(time * 2.4) * 0.1;
    }
    if (this.motes) {
      this.motes.rotation.y += dt * 0.04;
      this.motes.position.y = Math.sin(time * 0.9) * 0.18;
    }

    // 遠景浮空神殿島嶼緩慢上下漂浮、星盤緩慢自轉、神聖光束柔和呼吸
    for (const isl of this.distantIslands) {
      isl.group.position.y = isl.baseY + Math.sin(time * 0.65 + isl.phase) * 0.35;
    }
    for (const cr of this.celestialRings) {
      cr.mesh.rotation.z += dt * cr.speed;
    }
    for (let i = 0; i < this.sunbeamMats.length; i += 1) {
      const sb = this.sunbeamMats[i];
      sb.mat.opacity = sb.baseOp * (0.82 + Math.sin(time * 0.9 + i * 1.4) * 0.18);
    }

    if (this.pillarFlames) {
      for (let i = 0; i < this.pillarFlames.length; i += 1) {
        const f = this.pillarFlames[i];
        f.rotation.y += dt * 2.0;
        f.position.y = 3.72 + Math.sin(time * 3.2 + i * 1.3) * 0.1;
        if (this.pillarHalos?.[i]) {
          this.pillarHalos[i].rotation.z += dt * 1.5;
        }
      }
    }

    if (this.hoverReticle?.visible) {
      const pulse = 1 + Math.sin(time * 7) * 0.055;
      this.hoverReticle.scale.set(pulse, 1, pulse);
    }

    // 大招聚光壓暗演出（絲滑壓暗環境光並於英雄頭頂打下聖光柱，再自動回亮）
    if (this._ultSpotlight) {
      this._ultSpotlight.elapsed += dt;
      const p = Math.min(1, this._ultSpotlight.elapsed / this._ultSpotlight.duration);
      const env = p < 0.2 ? p / 0.2 : p < 0.72 ? 1 : (1 - p) / 0.28;
      this.hemiLight.intensity = 0.98 - env * 0.48;
      this.keyLight.intensity = 1.85 - env * 0.72;
      this._ultBeamMat.opacity = env * 0.34;
      this._ultBeam.rotation.y += dt * 1.8;
      if (p >= 1) {
        this.hemiLight.intensity = 0.98;
        this.keyLight.intensity = 1.85;
        this._ultBeamMat.opacity = 0;
        this._ultBeam.visible = false;
        this._ultSpotlight = null;
      }
    }

    if (this.skyDome) {
      this.skyDome.rotation.y += dt * 0.006;
    }

    for (let i = 0; i < this.altarVisuals.length; i += 1) {
      const v = this.altarVisuals[i];
      v.orb.rotation.y += dt * 1.6;
      v.orb.position.y = 0.26 + Math.sin(time * 2.5 + i) * 0.06;
      v.ring.material.opacity = 0.68 + Math.sin(time * 3 + i) * 0.22;
    }

    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this._applyFixedCamera(w, h);
  }
}
