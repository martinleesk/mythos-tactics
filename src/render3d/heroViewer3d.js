/**
 * 真 3D 360° 可旋轉英雄圖鑑賞析舞台（HeroViewer3D）
 * 支援手指／滑鼠左右拖曳 360° 旋轉、實時載入 16 隻真 3D 骨骼 .glb 模型＋試播待機／跑步／普攻／大招動作
 * 強制遵守 AGENTS.md：renderer.setPixelRatio <= 2，關閉彈窗即暫停渲染零耗電
 */

import * as THREE from 'three';
import { createHeroMesh, disposeHeroMesh } from './heroFactory.js';
import { heroModelLoader } from './modelLoader.js';
import { createStudioEnvTexture } from './textures.js';

export class HeroViewer3D {
  constructor(container) {
    this.container = container;
    this.running = false;
    this.rafId = null;
    this.clock = new THREE.Clock();
    this.currentMesh = null;
    this.currentHeroId = null;
    this.yaw = 0.35;
    this.dragging = false;
    this.lastX = 0;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1.4, 0.1, 30);
    // 拉近 2× 電影近景鏡頭，讓 3D 英雄清楚飽滿填滿賞析舞台
    this.camera.position.set(0, 1.25, 2.48);
    this.camera.lookAt(0, 0.88, 0);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = createStudioEnvTexture(0x2563eb, 0x60a5fa, 0xfde68a);
    this._envRT = pmrem.fromEquirectangular(envTex);
    this.scene.environment = this._envRT.texture;
    envTex.dispose();
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xf0f9ff, 0x3b334f, 1.4));
    const key = new THREE.DirectionalLight(0xfff8e7, 2.0);
    key.position.set(3, 6, 4);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x7dd3fc, 1.1);
    rim.position.set(-4, 3, -4);
    this.scene.add(rim);

    // 鎏金大理石轉盤底座
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.18, 0.18, 24),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.45, roughness: 0.35 })
    );
    ped.position.y = -0.09;
    this.scene.add(ped);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.06, 0.032, 8, 32),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
        metalness: 0.85,
        roughness: 0.2,
      })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.01;
    this.scene.add(ring);

    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.style.cursor = 'grab';
    container.appendChild(this.renderer.domElement);

    this._bindDrag();
  }

  _bindDrag() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      dom.style.cursor = 'grabbing';
      try { dom.setPointerCapture(e.pointerId); } catch {}
    });
    dom.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      this.lastX = e.clientX;
      this.yaw += dx * 0.014;
    });
    const end = (e) => {
      this.dragging = false;
      dom.style.cursor = 'grab';
      try { dom.releasePointerCapture(e.pointerId); } catch {}
    };
    dom.addEventListener('pointerup', end);
    dom.addEventListener('pointercancel', end);
  }

  resize() {
    const w = this.container.clientWidth || 320;
    const h = this.container.clientHeight || 220;
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  showHero(hero) {
    if (!hero) return;
    this.currentHeroId = hero.id;
    if (this.currentMesh) {
      this.scene.remove(this.currentMesh);
      disposeHeroMesh(this.currentMesh);
      this.currentMesh = null;
    }

    const mesh = createHeroMesh({
      heroId: hero.id,
      pantheon: hero.pantheon,
      star: 1,
      side: 'player',
    });
    mesh.position.set(0, 0, 0);
    this.currentMesh = mesh;
    this.scene.add(mesh);

    if (heroModelLoader.hasGlbFor(hero.id)) {
      if (!heroModelLoader.attachCachedModelIfReady(mesh, hero.id)) {
        heroModelLoader.preloadHero(hero.id).then((loaded) => {
          if (loaded && this.currentHeroId === hero.id && this.currentMesh === mesh) {
            heroModelLoader.attachCachedModelIfReady(mesh, hero.id);
          }
        });
      }
    }
  }

  playAnim(stateName) {
    const ctrl = this.currentMesh?.userData?.animCtrl;
    if (ctrl?.hasRiggedClips) {
      ctrl.play(stateName, { forceRestart: true });
    }
  }

  start() {
    this.resize();
    if (this.running) return;
    this.running = true;
    this.clock.getDelta();
    const loop = () => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(loop);
      const dt = Math.min(this.clock.getDelta(), 0.05);
      if (!this.dragging) this.yaw += dt * 0.45;
      if (this.currentMesh) {
        this.currentMesh.rotation.y = this.yaw;
        const ctrl = this.currentMesh.userData?.animCtrl;
        if (ctrl?.hasRiggedClips) {
          ctrl.update(dt, { isMoving: ctrl.currentState === 'run' });
        }
      }
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
