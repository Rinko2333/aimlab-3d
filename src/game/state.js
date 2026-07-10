/**
 * 创建一局全新的游戏状态
 */
export function freshState() {
  return {
    playing: false,
    targets: [],
    particles: [],
    score: 0,
    hits: 0,
    shots: 0,
    combo: 0,
    maxCombo: 0,
    reactionTimes: [],
    startTime: 0,
    timeLeft: 60,
    lastSpawn: 0,
  }
}
