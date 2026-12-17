/**
 * 3D 立體浮空神殿競技場舞台（6×6 大理石符文六角陣＋北側神殿拱門階梯＋浮空雲海＋左側 5 顆 3D 利息晶球柱＋開戰棋格淡出）
 * 效能紅線：renderer.setPixelRatio 上限鎖定為 2
 */

import * as THREE from 'three';
import {
  createSkyGradientTexture,
  createStudioEnvTexture,
  getMarbleTileTexture,
  getPainterlyCloudTexture,
  getSanctuaryDeckTexture,
} from './textures.js';

export const HEX_RADIUS = 0.88;
export const HEX_GAP = 0.08;
export const BOARD_ROWS = 6;
export const BOARD_COLS = 6;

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
  return new THREE.Vector3(x, 0.02, 5.45);
}

export class Arena3D {
  constructor(container) {
    this.container = container;
    this.themeId = 'greek';

    const theme = PANTHEON_THEMES.greek;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(theme.fog, 0.011);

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
    this.renderer.toneMappingExposure = 1.24;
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
    const skyGeo = new THREE.SphereGeometry(75, 24, 16);
    this.skyMat = new THREE.MeshBasicMaterial({
      map: createSkyGradientTexture(theme.skyTop, theme.skyMid, theme.skyBot),
      side: THREE.BackSide,
      fog: false,
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyDome);
  }

  _buildLights() {
    const theme = PANTHEON_THEMES[this.themeId];
    this.hemiLight = new THREE.HemisphereLight(theme.ambient, 0x6e6259, 1.45);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(theme.key, 2.15);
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

    this.rimLight = new THREE.DirectionalLight(theme.rim, 1.05);
    this.rimLight.position.set(-10, 9, -11);
    this.scene.add(this.rimLight);
  }

  _buildSanctuaryDiorama() {
    const theme = PANTHEON_THEMES[this.themeId];
    const group = new THREE.Group();

    this.stoneMat = new THREE.MeshStandardMaterial({
      color: theme.stone,
      roughness: 0.52,
      metalness: 0.16,
    });
    this.darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x162136,
      roughness: 0.58,
      metalness: 0.28,
    });
    this.platformMat = new THREE.MeshStandardMaterial({
      map: getSanctuaryDeckTexture(theme.deck, theme.trim),
      roughness: 0.44,
      metalness: 0.16,
    });
    this.trimMat = new THREE.MeshStandardMaterial({
      color: theme.trim,
      emissive: theme.trim,
      emissiveIntensity: 0.34,
      metalness: 0.86,
      roughness: 0.22,
    });

    // 多層立體浮空神殿底座（星盤大理石主甲板＋2K AI 手繪神殿頂面＋雕花石沿＋浮空底岩）
    const topDeck = new THREE.Mesh(new THREE.CylinderGeometry(9.05, 8.5, 0.72, 8), this.platformMat);
    topDeck.position.y = -0.52;
    topDeck.receiveShadow = true;
    group.add(topDeck);

    // 貼上 AI 2K 手繪神殿大理石星盤頂面（八角精準對齊，各向異性過濾保持斜角清晰銳利）
    this.deckInlayMat = new THREE.MeshStandardMaterial({
      color: theme.deckTint ?? 0xffffff,
      map: getSanctuaryDeckTexture(theme.deck, theme.trim),
      roughness: 0.42,
      metalness: 0.14,
    });
    const deckInlay = new THREE.Mesh(new THREE.CircleGeometry(8.98, 8), this.deckInlayMat);
    deckInlay.rotation.x = -Math.PI / 2;
    deckInlay.rotation.z = Math.PI / 8;
    deckInlay.position.y = -0.152;
    deckInlay.receiveShadow = true;
    group.add(deckInlay);

    const texLoader = new THREE.TextureLoader();
    texLoader.load('./assets/arena/sanctuary_board.webp?v=1', (boardTex) => {
      boardTex.colorSpace = THREE.SRGBColorSpace;
      boardTex.anisotropy = Math.min(4, this.renderer.capabilities.getMaxAnisotropy());
      this.deckInlayMat.map = boardTex;
      this.deckInlayMat.needsUpdate = true;
    });

    const outerStep = new THREE.Mesh(new THREE.CylinderGeometry(9.45, 9.1, 0.28, 8), this.darkStoneMat);
    outerStep.position.y = -0.78;
    outerStep.receiveShadow = true;
    group.add(outerStep);

    const lowerRock = new THREE.Mesh(new THREE.ConeGeometry(8.1, 3.8, 8), new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.88,
      metalness: 0.12,
      flatShading: true,
    }));
    lowerRock.position.y = -2.8;
    lowerRock.rotation.x = Math.PI;
    group.add(lowerRock);

    // 雙層圍繞舞台的精緻細鎏金邊框（徹底移除所有低模白柱、黃梯、四角大柱與兵卒圓錐，還原高級手繪大理石質感）
    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(9.02, 0.085, 10, 8), this.trimMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.rotation.z = Math.PI / 8;
    trimRing.position.y = -0.14;
    group.add(trimRing);

    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(8.84, 0.032, 8, 8), this.trimMat);
    innerRim.rotation.x = Math.PI / 2;
    innerRim.rotation.z = Math.PI / 8;
    innerRim.position.y = -0.135;
    group.add(innerRim);

    // 備戰期極細黃金中線（開戰自動完全隱形）
    this.battleDividerMat = new THREE.MeshBasicMaterial({
      color: theme.trim,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    });
    const battleDivider = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.012, 0.03), this.battleDividerMat);
    battleDivider.position.set(0, -0.13, 0);
    group.add(battleDivider);

    this.pillarFlames = [];
    this.pillarHalos = [];
    this.pillarFlameMat = null;
    this.templePortalMat = null;
    this.templeEmblem = null;

    this.scene.add(group);
  }

  /**
   * 保留介面相容性（移除左側低模兵卒圓錐柱，利息已於頂部聖幣欄清晰顯示）
   */
  _buildInterestPedestals() {
    this.interestOrbs = [];
  }

  setInterestCount() {
    // 利息視覺已整合至頂部 HUD，不再於場邊擺放低模幾何柱
  }

  /**
   * 南側 8 座 3D 鎏金黑石備戰席（斜角石台＋金邊框，取代白方塊）
   */
  _buildBenchPedestals() {
    const padGeo = new THREE.BoxGeometry(0.96, 0.16, 0.84);
    const frameGeo = new THREE.BoxGeometry(1.02, 0.05, 0.9);
    const inlayGeo = new THREE.PlaneGeometry(0.76, 0.64);
    const inlayMat = new THREE.MeshStandardMaterial({
      color: 0x223354,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.25,
      roughness: 0.4,
      metalness: 0.35,
    });

    for (let i = 0; i < 8; i += 1) {
      const x = (i - 3.5) * 1.15;
      const g = new THREE.Group();
      g.position.set(x, -0.08, 5.45);

      const frame = new THREE.Mesh(frameGeo, this.trimMat);
      frame.position.y = -0.05;
      g.add(frame);

      const pad = new THREE.Mesh(padGeo, this.darkStoneMat);
      pad.receiveShadow = true;
      pad.userData = { benchIndex: i };
      g.add(pad);
      this.benchMeshes.push(pad);

      const inlay = new THREE.Mesh(inlayGeo, inlayMat.clone());
      inlay.rotation.x = -Math.PI / 2;
      inlay.position.y = 0.085;
      inlay.userData = { benchIndex: i };
      g.add(inlay);

      this.scene.add(g);
    }
  }

  _buildHexGrid() {
    // 徹底隱藏實心六角磚，100% 露出手繪大理石星盤底圖；僅保留隱形點擊熱區＋極細淡金線框（同《金鏟鏟之戰》）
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
    const theme = PANTHEON_THEMES[this.themeId];
    const cloudTex = getPainterlyCloudTexture();
    this.cloudMat = new THREE.SpriteMaterial({
      map: cloudTex,
      color: theme.cloud,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });

    for (let i = 0; i < 16; i += 1) {
      const g = new THREE.Group();
      const angle = (Math.PI * 2 * i) / 16;
      const radius = 13.5 + (i % 3) * 4.2;
      const y = -1.6 - (i % 3) * 1.25;
      g.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);

      const sp = new THREE.Sprite(this.cloudMat);
      const scaleW = 7.5 + (i % 3) * 2.4;
      sp.scale.set(scaleW, scaleW * 0.46, 1);
      g.add(sp);

      this.scene.add(g);
      this.clouds.push({ group: g, angle, radius, y, speed: 0.016 + (i % 3) * 0.006 });
    }

    // 浮空神域金塵光點粒子（營造仙境景深氛圍）
    const moteCount = 56;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = 5.5 + Math.random() * 8.5;
      motePos[i * 3] = Math.cos(a) * r;
      motePos[i * 3 + 1] = 0.3 + Math.random() * 5.2;
      motePos[i * 3 + 2] = Math.sin(a) * r;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    this.moteMat = new THREE.PointsMaterial({
      color: theme.trim,
      size: 0.16,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.motes = new THREE.Points(moteGeo, this.moteMat);
    this.scene.add(this.motes);
  }

  /**
   * 手術 3：遠景浮空神殿層次景深（5 座霧氣透視浮空島剪影＋天穹星環＋柔光神聖光束）
   * 全部位於遠距半徑 r=22..35，自動融入大氣霧效、絕不干擾或遮擋棋盤視野
   */
  _buildDistantSanctuaryVista() {
    const theme = PANTHEON_THEMES[this.themeId];
    this.vistaGroup = new THREE.Group();

    this.vistaRockMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.9,
      metalness: 0.08,
      flatShading: true,
    });
    this.vistaStoneMat = new THREE.MeshStandardMaterial({
      color: theme.stone,
      roughness: 0.65,
      metalness: 0.12,
    });
    this.vistaGlowMat = new THREE.MeshBasicMaterial({
      color: theme.trim,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // 5 座分佈於北側與左右遠景天際線的浮空神殿島嶼（高矮錯落營造史詩縱深）
    const islandSpecs = [
      { x: -18.5, y: -1.4, z: -18.5, scale: 1.15, phase: 0.0, hasDome: true },
      { x: -8.2,  y: 0.6,  z: -25.5, scale: 1.45, phase: 1.3, hasDome: true },
      { x: 9.8,   y: 0.2,  z: -24.5, scale: 1.32, phase: 2.5, hasDome: false },
      { x: 20.5,  y: -1.6, z: -16.8, scale: 1.08, phase: 3.7, hasDome: true },
      { x: -25.0, y: -2.4, z: -4.5,  scale: 0.95, phase: 4.8, hasDome: false },
    ];

    for (const spec of islandSpecs) {
      const g = new THREE.Group();
      g.position.set(spec.x, spec.y, spec.z);
      g.scale.setScalar(spec.scale);

      // 浮空島尖錐底岩
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.5, 5.2, 7), this.vistaRockMat);
      spire.rotation.x = Math.PI;
      spire.position.y = -2.6;
      g.add(spire);

      // 大理石神殿平台
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.4, 0.55, 8), this.vistaStoneMat);
      deck.position.y = 0.2;
      g.add(deck);

      // 遠景精簡圓頂神殿／拱門剪影（受霧效柔和淡化，高級剪影感）
      if (spec.hasDome) {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 1.35, 8), this.vistaStoneMat);
        base.position.y = 1.1;
        g.add(base);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(1.42, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
          this.vistaStoneMat
        );
        dome.position.y = 1.75;
        g.add(dome);
        const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), this.vistaGlowMat);
        finial.position.y = 3.45;
        g.add(finial);
      } else {
        const arch = new THREE.Mesh(
          new THREE.TorusGeometry(1.25, 0.22, 8, 16, Math.PI),
          this.vistaStoneMat
        );
        arch.position.y = 1.55;
        g.add(arch);
        const portal = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.96, 16), this.vistaGlowMat);
        portal.position.y = 1.55;
        g.add(portal);
      }

      // 環繞島嶼的細金光環
      const auraRing = new THREE.Mesh(new THREE.RingGeometry(2.95, 3.12, 24), this.vistaGlowMat);
      auraRing.rotation.x = -Math.PI / 2;
      auraRing.position.y = 0.28;
      g.add(auraRing);

      this.vistaGroup.add(g);
      this.distantIslands.push({ group: g, baseY: spec.y, phase: spec.phase });
    }

    // 2 道天穹巨型星盤光環（遠掛北側高空，緩慢自轉）
    const ringConfigs = [
      { rIn: 14.2, rOut: 14.48, y: 5.8, z: -26, tiltX: 0.35, tiltZ: 0.14, speed: 0.045 },
      { rIn: 19.6, rOut: 19.84, y: 7.4, z: -31, tiltX: 0.28, tiltZ: -0.18, speed: -0.032 },
    ];
    for (const rc of ringConfigs) {
      const mat = new THREE.MeshBasicMaterial({
        color: theme.trim,
        transparent: true,
        opacity: 0.26,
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

    // 3 道斜射柔和神聖天光束（營造陽光雲宮透光氛圍）
    const beamConfigs = [
      { x: -10, y: 8.5, z: -18, w: 3.4, h: 22, rotZ: -0.34, opacity: 0.065 },
      { x: 2.5, y: 9.2, z: -21, w: 4.2, h: 24, rotZ: -0.32, opacity: 0.08 },
      { x: 13.5, y: 8.0, z: -17, w: 3.0, h: 21, rotZ: -0.36, opacity: 0.055 },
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

  setTheme(themeId) {
    const theme = PANTHEON_THEMES[themeId];
    if (!theme) return;
    this.themeId = themeId;

    if (this.skyMat.map) this.skyMat.map.dispose();
    this.skyMat.map = createSkyGradientTexture(theme.skyTop, theme.skyMid, theme.skyBot);
    this.skyMat.needsUpdate = true;
    this._updateEnvironment(theme);

    this.scene.fog.color.setHex(theme.fog);
    this.hemiLight.color.setHex(theme.ambient);
    this.keyLight.color.setHex(theme.key);
    this.rimLight.color.setHex(theme.rim);
    this.trimMat.color.setHex(theme.trim);
    this.trimMat.emissive.setHex(theme.trim);
    this.stoneMat.color.setHex(theme.stone);
    if (this.platformMat) {
      this.platformMat.map = getSanctuaryDeckTexture(theme.deck, theme.trim);
      this.platformMat.needsUpdate = true;
    }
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
      // 手機直向：自動拉高拉遠，確保 6 列六角棋盤完整入鏡、不裁切
      const distScale = Math.min(1.9, Math.max(1.15, 0.92 / Math.max(0.42, aspect)));
      this._baseCamPos.set(0, 12.8 * distScale, 9.6 * distScale);
      this._baseTarget.set(0, -0.3, 1.05);
    } else if (h <= 520) {
      // 手機橫向矮螢幕：拉遠並略微上移棋盤焦點，避免被底部備戰席遮擋
      this._baseCamPos.set(0, 14.2, 11.4);
      this._baseTarget.set(0, -0.2, 1.35);
    } else {
      // 桌面／寬螢幕：經典自走棋黃金固定俯角
      this._baseCamPos.set(0, 12.6, 10.6);
      this._baseTarget.set(0, -0.2, 0.55);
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

    if (this.cinematic) {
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

    // 利息晶球漂浮與旋轉
    for (let i = 0; i < this.interestOrbs.length; i += 1) {
      const o = this.interestOrbs[i];
      o.mesh.rotation.y += dt * (o.lit ? 2.4 : 0.4);
      o.mesh.position.y = 0.78 + (o.lit ? Math.sin(time * 3.5 + i) * 0.08 : 0);
      if (o.halo && o.lit) o.halo.rotation.z += dt * 1.4;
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
