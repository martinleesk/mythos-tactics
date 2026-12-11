/**
 * 完整 10 關諸神試煉波次設定（含第 5 關、第 10 關史詩巨型首領戰）
 */

export const WAVES = Object.freeze([
  {
    stage: 1,
    name: '初入弈界',
    dropMaterial: true,
    units: [
      { heroId: 'nezha', star: 1, row: 2, col: 2 },
      { heroId: 'anubis', star: 1, row: 2, col: 3 },
    ],
  },
  {
    stage: 2,
    name: '神殿守衛',
    dropMaterial: false,
    units: [
      { heroId: 'valkyrie', star: 1, row: 2, col: 1 },
      { heroId: 'athena', star: 1, row: 2, col: 4 },
      { heroId: 'loki', star: 1, row: 0, col: 3 },
    ],
  },
  {
    stage: 3,
    name: '天庭奇兵',
    dropMaterial: true,
    units: [
      { heroId: 'nezha', star: 2, row: 2, col: 2 },
      { heroId: 'sun_wukong', star: 1, row: 2, col: 3 },
      { heroId: 'nine_tailed_fox', star: 1, row: 0, col: 2 },
      { heroId: 'horus', star: 1, row: 0, col: 4 },
    ],
  },
  {
    stage: 4,
    name: '奧林匹斯雷霆',
    dropMaterial: false,
    units: [
      { heroId: 'athena', star: 2, row: 2, col: 2 },
      { heroId: 'poseidon', star: 2, row: 2, col: 3 },
      { heroId: 'zeus', star: 1, row: 0, col: 2 },
      { heroId: 'loki', star: 2, row: 0, col: 4 },
    ],
  },
  {
    stage: 5,
    name: '【首領戰】阿斯嘉特雷神降臨',
    isBoss: true,
    dropMaterial: true,
    units: [
      { heroId: 'thor', star: 2, row: 1, col: 2, isBossUnit: true, bossHpMult: 1.7, bossAtkMult: 1.2 },
      { heroId: 'valkyrie', star: 2, row: 2, col: 1 },
      { heroId: 'valkyrie', star: 2, row: 2, col: 4 },
      { heroId: 'loki', star: 2, row: 0, col: 3 },
    ],
  },
  {
    stage: 6,
    name: '太陽神殿遠征',
    dropMaterial: true,
    units: [
      { heroId: 'anubis', star: 2, row: 2, col: 1 },
      { heroId: 'poseidon', star: 2, row: 2, col: 3 },
      { heroId: 'horus', star: 2, row: 0, col: 1 },
      { heroId: 'ra', star: 2, row: 0, col: 4 },
      { heroId: 'nine_tailed_fox', star: 2, row: 1, col: 2 },
    ],
  },
  {
    stage: 7,
    name: '齊天戰陣',
    dropMaterial: false,
    units: [
      { heroId: 'sun_wukong', star: 2, row: 2, col: 2 },
      { heroId: 'nezha', star: 2, row: 2, col: 3 },
      { heroId: 'athena', star: 2, row: 2, col: 4 },
      { heroId: 'nine_tailed_fox', star: 2, row: 0, col: 1 },
      { heroId: 'zeus', star: 2, row: 0, col: 4 },
    ],
  },
  {
    stage: 8,
    name: '霜雷雙神殿',
    dropMaterial: true,
    units: [
      { heroId: 'thor', star: 2, row: 2, col: 2 },
      { heroId: 'poseidon', star: 2, row: 2, col: 3 },
      { heroId: 'valkyrie', star: 3, row: 2, col: 1 },
      { heroId: 'loki', star: 2, row: 0, col: 2 },
      { heroId: 'zeus', star: 2, row: 0, col: 4 },
      { heroId: 'horus', star: 2, row: 0, col: 0 },
    ],
  },
  {
    stage: 9,
    name: '萬神殿親衛隊',
    dropMaterial: true,
    units: [
      { heroId: 'sun_wukong', star: 2, row: 2, col: 1 },
      { heroId: 'thor', star: 2, row: 2, col: 3 },
      { heroId: 'athena', star: 3, row: 2, col: 4 },
      { heroId: 'poseidon', star: 2, row: 1, col: 2 },
      { heroId: 'zeus', star: 2, row: 0, col: 2 },
      { heroId: 'ra', star: 2, row: 0, col: 4 },
    ],
  },
  {
    stage: 10,
    name: '【終極首領戰】創世太陽神·拉',
    isBoss: true,
    dropMaterial: false,
    units: [
      { heroId: 'ra', star: 3, row: 0, col: 2, isBossUnit: true, bossHpMult: 2.1, bossAtkMult: 1.3 },
      { heroId: 'anubis', star: 3, row: 2, col: 1 },
      { heroId: 'athena', star: 3, row: 2, col: 4 },
      { heroId: 'sun_wukong', star: 2, row: 2, col: 2 },
      { heroId: 'thor', star: 2, row: 2, col: 3 },
      { heroId: 'horus', star: 2, row: 0, col: 4 },
    ],
  },
]);
