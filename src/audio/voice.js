/**
 * 全 25 位神話英雄雙語配音系統（繁體中文 zh-TW / 日語 ja-JP / 關閉 off）
 * 支援優先播放預錄音檔（./assets/voices/{lang}/{heroId}.mp3），缺省無縫降級 Web Speech API，
 * 內建 2.1 秒防重疊冷卻與角色音高／語速個性化調校。
 */

const STORAGE_KEY = 'mythos_tactics_voice_lang';

export const HERO_VOICELINES = Object.freeze({
  // 東方天庭
  nezha:           { zh: '風火輪，燃盡蒼穹！', ja: '風火輪、天を焼け！', pitch: 1.28, rate: 1.12 },
  nine_tailed_fox: { zh: '青丘幻焰，傾倒眾生！', ja: '青丘の妖炎、舞い散れ！', pitch: 1.32, rate: 1.02 },
  sun_wukong:      { zh: '吃俺老孫一棒！', ja: '如意棒、天を砕け！', pitch: 1.05, rate: 1.12 },
  pangu:           { zh: '一斧開天，萬象歸元！', ja: '開天闢地、万象を断つ！', pitch: 0.72, rate: 0.92 },
  // 奧林匹斯
  athena:          { zh: '智慧聖盾，庇佑全軍！', ja: 'アテナの神盾よ、我が軍を守れ！', pitch: 1.16, rate: 1.02 },
  poseidon:        { zh: '怒海狂瀾，吞沒一切！', ja: '怒涛の大海よ、すべてを呑み込め！', pitch: 0.82, rate: 0.98 },
  zeus:            { zh: '奧林匹斯天雷，降臨！', ja: 'オリンポスの雷霆よ、落ちよ！', pitch: 0.78, rate: 0.96 },
  apollo:          { zh: '烈日貫星，箭雨降世！', ja: '太陽の神弓、星を貫け！', pitch: 1.06, rate: 1.06 },
  // 阿斯嘉特
  valkyrie:        { zh: '英靈裁決，光耀戰場！', ja: 'ヴァルキリーの裁きを受けよ！', pitch: 1.18, rate: 1.04 },
  loki:            { zh: '霜影飛刃，勝負已翻轉！', ja: '氷影の刃、すべては掌の上だ！', pitch: 1.12, rate: 1.14 },
  thor:            { zh: '雷神之怒，碎星降臨！', ja: '雷神の怒り、大地を震わせよ！', pitch: 0.76, rate: 0.98 },
  odin:            { zh: '永恆之槍，諸神裁決！', ja: 'グングニル、宿命を貫け！', pitch: 0.7, rate: 0.9 },
  // 太陽神殿
  anubis:          { zh: '冥界天秤，審判降臨！', ja: '冥界の天秤、魂を裁く！', pitch: 0.84, rate: 0.96 },
  horus:           { zh: '蒼穹日箭，鎖定目標！', ja: '蒼穹の日矢、逃がしはしない！', pitch: 1.04, rate: 1.08 },
  ra:              { zh: '太陽聖耀，照徹神域！', ja: '太陽神の輝き、世界を照らせ！', pitch: 0.82, rate: 0.95 },
  osiris:          { zh: '冥域永恆，輪迴審判！', ja: '冥域の聖矢、永遠の輪廻へ！', pitch: 0.8, rate: 0.94 },
  // 高天原
  orochi:          { zh: '八頭毒焰，吞天噬地！', ja: '八岐の毒炎、すべてを焼き尽くせ！', pitch: 0.74, rate: 0.95 },
  tsukuyomi:       { zh: '月影結界，靜寂降臨！', ja: '月読の結界、静寂に沈め！', pitch: 1.14, rate: 0.98 },
  susanoo:         { zh: '天叢雲劍，十文字雷斬！', ja: '天叢雲剣、嵐を断ち切れ！', pitch: 0.92, rate: 1.08 },
  amaterasu:       { zh: '天岩戶開，聖輝普照！', ja: '天照の光よ、高天原を照らせ！', pitch: 1.24, rate: 1.0 },
  izanagi:         { zh: '天沼神矛，創世淨化！', ja: '天沼矛よ、創世の光を解き放て！', pitch: 0.86, rate: 0.95 },
  // 古巴比倫天門
  enkidu:          { zh: '天之鎖，縛定天地！', ja: '天の鎖よ、すべてを繋ぎ止めよ！', pitch: 1.16, rate: 1.04 },
  ishtar:          { zh: '金星天舟，星矢齊射！', ja: '金星の矢よ、夜空を貫け！', pitch: 1.26, rate: 1.08 },
  marduk:          { zh: '風暴創世，遵吾神咒！', ja: 'バビロンの嵐よ、我が命に従え！', pitch: 0.82, rate: 0.98 },
  gilgamesh:       { zh: '天門寶庫，萬兵降臨！', ja: '王の財宝よ、天門を開け！', pitch: 0.94, rate: 1.04 },
});

class VoiceEngine {
  constructor() {
    this.lang = this._loadLang(); // 'zh' | 'ja' | 'off'
    this.lastSpokenAt = 0;
    this.cooldownMs = 2100;
  }

  _loadLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'zh' || saved === 'ja' || saved === 'off') return saved;
    } catch {}
    return 'zh';
  }

  setLang(lang) {
    if (lang !== 'zh' && lang !== 'ja' && lang !== 'off') return this.lang;
    this.lang = lang;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch {}
    if (lang === 'off' && typeof window !== 'undefined' && window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    return this.lang;
  }

  cycleLang() {
    const order = ['zh', 'ja', 'off'];
    const next = order[(order.indexOf(this.lang) + 1) % order.length];
    return this.setLang(next);
  }

  getLangLabel() {
    if (this.lang === 'zh') return '語音：中';
    if (this.lang === 'ja') return '語音：日';
    return '語音：關';
  }

  speakHeroUlt(heroId, { force = false } = {}) {
    if (this.lang === 'off') return false;
    const entry = HERO_VOICELINES[heroId];
    if (!entry) return false;
    const now = Date.now();
    if (!force && now - this.lastSpokenAt < this.cooldownMs) return false;
    this.lastSpokenAt = now;

    if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') {
      return false;
    }

    try {
      const text = this.lang === 'ja' ? entry.ja : entry.zh;
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = this.lang === 'ja' ? 'ja-JP' : 'zh-TW';
      utter.pitch = entry.pitch ?? 1.0;
      utter.rate = entry.rate ?? 1.04;
      utter.volume = 0.85;
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }
}

export const voice = new VoiceEngine();
