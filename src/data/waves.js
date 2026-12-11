/**
 * Phase 1 試煉關卡波次設定（基礎 5 關，Phase 2 將擴充至 10 關）
 */

export const WAVES = Object.freeze([
  {
    stage: 1,
    name: '初入弈界',
    units: [
      { heroId: 'nezha', star: 1, row: 2, col: 2 },
      { heroId: 'anubis', star: 1, row: 2, col: 3 },
    ],
  },
  {
    stage: 2,
    name: '神殿守衛',
    units: [
      { heroId: 'valkyrie', star: 1, row: 2, col: 1 },
      { heroId: 'athena', star: 1, row: 2, col: 4 },
      { heroId: 'loki', star: 1, row: 0, col: 3 },
    ],
  },
  {
    stage: 3,
    name: '天庭奇兵',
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
    units: [
      { heroId: 'athena', star: 2, row: 2, col: 2 },
      { heroId: 'poseidon', star: 2, row: 2, col: 3 },
      { heroId: 'zeus', star: 1, row: 0, col: 2 },
      { heroId: 'loki', star: 2, row: 0, col: 4 },
    ],
  },
  {
    stage: 5,
    name: '諸神試煉首領',
    isBoss: true,
    units: [
      { heroId: 'thor', star: 2, row: 2, col: 2 },
      { heroId: 'poseidon', star: 2, row: 2, col: 3 },
      { heroId: 'sun_wukong', star: 2, row: 1, col: 1 },
      { heroId: 'zeus', star: 2, row: 0, col: 2 },
      { heroId: 'ra', star: 2, row: 0, col: 4 },
    ],
  },
]);
