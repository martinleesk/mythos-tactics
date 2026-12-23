/**
 * 《諸神弈界 Mythos Tactics》PWA Service Worker
 * 策略：核心靜態資源預快取 + Network-First（確保版本即時更新，離線時自動回退快取）
 */

const CACHE_NAME = 'mythos-tactics-v71';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './assets/icons/icon.svg',
  './assets/arena/cover_heroes.jpg',
  './assets/arena/hub_terrace.jpg',
  './assets/tacticians/flame_hero.webp',
  './assets/tacticians/sword_maiden.webp',
  './assets/tacticians/astral_spirit.webp',
  './assets/tacticians/moon_fox.webp',
  './assets/tacticians/jade_kirin.webp',
  './assets/tacticians/solar_wolf.webp',
  './assets/tacticians/thunder_tiger.webp',
  './assets/tacticians/gold_pegasus.webp',
  './assets/tacticians/flame_hero.jpg',
  './assets/tacticians/sword_maiden.jpg',
  './assets/tacticians/astral_spirit.jpg',
  './assets/tacticians/moon_fox.jpg',
  './assets/tacticians/jade_kirin.jpg',
  './assets/tacticians/solar_wolf.jpg',
  './assets/tacticians/thunder_tiger.jpg',
  './assets/tacticians/gold_pegasus.jpg',
  './assets/arena/courtyard_arena.jpg',
  './assets/arena/sky_panorama.jpg',
  './assets/models/manifest.json',
  './src/main.js',
  './src/audio/sfx.js',
  './src/audio/voice.js',
  './src/ui/itemIcons.js',
  './src/data/altars.js',
  './src/data/blessings.js',
  './src/data/heroes.js',
  './src/data/relics.js',
  './src/data/synergies.js',
  './src/data/winnerMoments.js',
  './src/data/worldEvents.js',
  './src/data/charms.js',
  './src/data/waves.js',
  './src/engine/blessings.js',
  './src/engine/combat.js',
  './src/engine/economy.js',
  './src/engine/hex.js',
  './src/engine/index.js',
  './src/engine/relics.js',
  './src/engine/roomProtocol.js',
  './src/engine/synergy.js',
  './src/engine/tournament.js',
  './src/render3d/animController.js',
  './src/render3d/arena.js',
  './src/render3d/heroFactory.js',
  './src/render3d/modelLoader.js',
  './src/render3d/textures.js',
  './src/render3d/vfx.js',
  './src/ui/codex.js',
  './src/ui/hud.js',
  './src/ui/icons.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
