/**
 * 本機通關紀錄與神話圖鑑（localStorage）
 */

const STORAGE_KEY = 'mythos_tactics_codex_v1';

function defaultCodex() {
  return {
    bestStage: 0,
    totalRuns: 0,
    totalClears: 0,
    heroes: [],
    relics: [],
    blessings: [],
  };
}

export function loadCodex() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultCodex();
    return { ...defaultCodex(), ...JSON.parse(raw) };
  } catch {
    return defaultCodex();
  }
}

function saveCodex(codex) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(codex));
  } catch {}
}

export function recordHeroUnlocked(heroId) {
  const codex = loadCodex();
  if (!codex.heroes.includes(heroId)) {
    codex.heroes.push(heroId);
    saveCodex(codex);
  }
  return codex;
}

export function recordRelicForged(relicId) {
  const codex = loadCodex();
  if (!codex.relics.includes(relicId)) {
    codex.relics.push(relicId);
    saveCodex(codex);
  }
  return codex;
}

export function recordBlessingChosen(blessingId) {
  const codex = loadCodex();
  if (!codex.blessings.includes(blessingId)) {
    codex.blessings.push(blessingId);
    saveCodex(codex);
  }
  return codex;
}

export function recordRunResult({ stage, cleared }) {
  const codex = loadCodex();
  codex.totalRuns += 1;
  if (stage > codex.bestStage) codex.bestStage = stage;
  if (cleared) codex.totalClears += 1;
  saveCodex(codex);
  return codex;
}
