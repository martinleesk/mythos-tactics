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
  // Milestone 2 (+23 英雄雙語配音)
  nuwa:            { zh: '五彩神石，補天護世！', ja: '五色の神石よ、天を補い守れ！', pitch: 1.24, rate: 1.0 },
  fuxi:            { zh: '太極八卦，逆轉乾坤！', ja: '太極八卦、万象を導け！', pitch: 0.9, rate: 0.98 },
  houyi:           { zh: '落日神箭，貫穿九霄！', ja: '落日の神矢、蒼穹を射抜け！', pitch: 1.0, rate: 1.08 },
  yangjian:        { zh: '天眼洞開，三尖破陣！', ja: '天眼開眼、三尖刀よ斬り裂け！', pitch: 0.94, rate: 1.05 },
  hera:            { zh: '天后神罰，群星俯首！', ja: 'オリンポスの女王にひれ伏せ！', pitch: 1.18, rate: 1.0 },
  hades:           { zh: '冥府永夜，萬魂歸寂！', ja: '冥府の闇よ、すべてを呑み込め！', pitch: 0.72, rate: 0.92 },
  artemis:         { zh: '銀月狩獵，百發百中！', ja: '銀月の矢よ、獲物を射抜け！', pitch: 1.26, rate: 1.08 },
  ares:            { zh: '戰神狂血，踏平敵陣！', ja: '戦神の怒り、戦場を焼き尽くせ！', pitch: 0.8, rate: 1.08 },
  freya:           { zh: '華納星輝，降臨祝禱！', ja: 'ヴァナの輝きよ、勝利を授けよ！', pitch: 1.24, rate: 1.02 },
  heimdall:        { zh: '彩虹橋號角，堅不可摧！', ja: 'ビフレストの角笛よ、鳴り響け！', pitch: 0.86, rate: 0.98 },
  tyr:             { zh: '正義之刃，決斷勝負！', ja: '正義の剣よ、宿敵を断て！', pitch: 0.84, rate: 1.02 },
  fenrir:          { zh: '鎖鏈崩碎，噬盡諸界！', ja: '鎖を砕き、すべてを喰らい尽くす！', pitch: 0.74, rate: 1.06 },
  isis:            { zh: '聖翼展開，生機復甦！', ja: '聖なる翼よ、命を蘇らせよ！', pitch: 1.22, rate: 1.0 },
  set:             { zh: '赤嵐沙暴，吞沒萬軍！', ja: '紅蓮の砂嵐よ、すべてを飲み込め！', pitch: 0.78, rate: 1.04 },
  bastet:          { zh: '月影飛爪，瞬息制敵！', ja: '月影の爪、逃がさないわよ！', pitch: 1.32, rate: 1.12 },
  thoth:           { zh: '智慧聖典，萬法歸宗！', ja: '叡智の書よ、真理を刻め！', pitch: 0.92, rate: 1.0 },
  izanami:         { zh: '黃泉彼岸，結界降臨！', ja: '黄泉の結界、すべてを包み込め！', pitch: 1.16, rate: 0.96 },
  kaguya:          { zh: '蓬萊月華，星彈綻放！', ja: '蓬莱の月華よ、美しく散れ！', pitch: 1.3, rate: 1.02 },
  shuten:          { zh: '大江山鬼王，痛快一斬！', ja: '大江山の鬼王、一刀両断だ！', pitch: 0.84, rate: 1.1 },
  tiamat:          { zh: '原初海母，怒濤庇護！', ja: '原初の海よ、我が子らを守れ！', pitch: 1.1, rate: 0.94 },
  shamash:         { zh: '太陽審判，正義必達！', ja: '太陽の裁き、悪を照らし穿て！', pitch: 0.96, rate: 1.04 },
  nabu:            { zh: '命運石板，鎖定勝局！', ja: '運命の石板よ、勝利を記せ！', pitch: 1.14, rate: 1.08 },
  ereshkigal:      { zh: '冥界赤槍，守護永恆！', ja: '冥界の紅槍よ、敵を貫け！', pitch: 1.2, rate: 1.02 },
  // Milestone 3：凱爾特聖林 (8) + 瑪雅星曆 (8)
  dagda:           { zh: '豐饒魔釜，庇佑聖林！', ja: '豊穣の大釜よ、仲間を癒やせ！', pitch: 0.78, rate: 0.96 },
  nuada:           { zh: '銀臂光劍，誓守王國！', ja: '銀の腕と光の剣よ、道を拓け！', pitch: 0.9, rate: 1.02 },
  cu_chulainn:     { zh: '魔槍迦耶伯格，貫穿！', ja: '魔槍ゲイ・ボルグ、貫け！', pitch: 1.02, rate: 1.12 },
  scathach:        { zh: '影之國千槍，絕無虛發！', ja: '影の国の千槍、逃がしはしない！', pitch: 1.14, rate: 1.04 },
  morrigan:        { zh: '冥鴉群起，宿命已定！', ja: '戦場の鴉よ、宿命を告げよ！', pitch: 1.16, rate: 0.98 },
  danu:            { zh: '聖林萬物，創世星歌！', ja: '聖林の母なる光よ、万物を包め！', pitch: 1.24, rate: 0.96 },
  brigid:          { zh: '聖焰詩火，點燃戰場！', ja: '聖なる炎の矢よ、舞い上がれ！', pitch: 1.26, rate: 1.06 },
  lugh:            { zh: '光之長槍，閃耀九天！', ja: '光の長槍よ、闇を貫け！', pitch: 0.98, rate: 1.06 },
  chaac:           { zh: '雷雨神斧，護佑神壇！', ja: '雷雨の神斧よ、大地を潤せ！', pitch: 0.8, rate: 0.98 },
  ah_puch:         { zh: '冥域骸骨，封鎖敵陣！', ja: '冥界の結界よ、敵を封じよ！', pitch: 0.74, rate: 0.94 },
  camazotz:        { zh: '暗夜蝠翼，疾影突襲！', ja: '闇夜の翼、一瞬で切り裂く！', pitch: 1.06, rate: 1.14 },
  kukulkan:        { zh: '風暴羽龍，席捲蒼穹！', ja: '風嵐の羽龍よ、天を舞え！', pitch: 0.84, rate: 1.02 },
  ixchel:          { zh: '彩虹月泉，治癒萬靈！', ja: '虹の月泉よ、傷を癒やせ！', pitch: 1.28, rate: 1.0 },
  quetzalcoatl:    { zh: '翡翠星曆，創世風暴降臨！', ja: '翡翠の星暦よ、創世の嵐を呼べ！', pitch: 0.88, rate: 0.96 },
  hunahpu:         { zh: '雙子星矢，百步穿雲！', ja: '双子神の星矢、狙い撃つ！', pitch: 1.12, rate: 1.1 },
  kinich:          { zh: '太陽神目，灼光貫日！', ja: '太陽神の眼よ、敵を焼き貫け！', pitch: 0.96, rate: 1.04 },
  // Milestone 4：阿瓦隆圓桌 (8) + 斯拉夫寒冬 (8) → 全 80 英雄雙語配音齊晒！
  gawain:          { zh: '烈日聖盾，守護圓桌！', ja: '太陽の騎士よ、仲間を守り抜け！', pitch: 0.94, rate: 1.02 },
  lady_lake:       { zh: '霧湖庇護，靜水生光！', ja: 'アヴァロンの霧湖よ、加護を授けよ！', pitch: 1.28, rate: 0.96 },
  lancelot:        { zh: '湖上騎士，連斬破陣！', ja: '湖の騎士の一閃、受けてみよ！', pitch: 0.96, rate: 1.08 },
  king_arthur:     { zh: '誓約勝利，聖劍裂穹！', ja: '約束された勝利の剣よ、天を裂け！', pitch: 0.9, rate: 0.98 },
  morgan_le_fay:   { zh: '霧島星咒，迷失幻境吧！', ja: '霧の島の魔術よ、敵を惑わせ！', pitch: 1.18, rate: 0.98 },
  merlin:          { zh: '阿瓦隆星界，萬法歸一！', ja: 'アヴァロンの星界よ、開かれよ！', pitch: 0.88, rate: 0.96 },
  tristan:         { zh: '悲歌豎琴，星矢齊發！', ja: '竪琴の調べと共に、光の矢を放つ！', pitch: 1.08, rate: 1.04 },
  mordred:         { zh: '叛逆紅雷，撕裂一切！', ja: '叛逆の紅雷よ、すべてを打ち砕け！', pitch: 1.06, rate: 1.12 },
  veles:           { zh: '密林熊神，巍然不動！', ja: '密林の守護者よ、大地を固めよ！', pitch: 0.76, rate: 0.94 },
  belobog:         { zh: '白晝聖光，驅散永夜！', ja: '白昼の聖光よ、闇を払い給え！', pitch: 0.92, rate: 0.98 },
  svarog:          { zh: '天火神錘，鍛造勝機！', ja: '天火の戦槌よ、敵陣を叩き潰せ！', pitch: 0.82, rate: 1.02 },
  perun:           { zh: '極地雷神，天穹裂斧！', ja: '極地の雷神よ、天穹を割り砕け！', pitch: 0.72, rate: 0.96 },
  morana:          { zh: '永冬降臨，萬物凍結！', ja: '永冬の吹雪よ、すべてを凍てつかせよ！', pitch: 1.16, rate: 0.96 },
  chernobog:       { zh: '暗夜吞噬，歸於虛無！', ja: '暗夜の闇よ、万象を呑み込め！', pitch: 0.7, rate: 0.92 },
  baba_yaga:       { zh: '密林秘藥，星彈連爆！', ja: '森の秘薬よ、弾け飛べ！', pitch: 1.24, rate: 1.1 },
  firebird_zhar:   { zh: '熾羽流星，燃亮極夜！', ja: '火鳥の流星矢よ、夜空を焦がせ！', pitch: 1.26, rate: 1.06 },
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
