/**
 * 创建一局全新的游戏状态
 * @param {string} mode - 模式 ID，用于初始化模式专用字段
 */
export function freshState(mode = '') {
  return {
    playing: false,
    paused: false,
    targets: [],
    particles: [],
    score: 0,
    hits: 0,
    shots: 0,
    combo: 0,
    maxCombo: 0,
    reactionTimes: [],
    startTime: 0,
    pauseTime: 0,
    timeLeft: 60,
    elapsedTime: 0,
    lastSpawn: 0,

    // Tracking 模式专用
    isHolding: false,
    trackingOnTarget: 0,
    trackingTotalTime: 0,
    trackingCurrentStreak: 0,
    trackingLongestStreak: 0,
    trackingOnTargetFrame: false,

    // Depth Flick 模式专用
    depthHits: { near: 0, mid: 0, far: 0 },
    depthShots: { near: 0, mid: 0, far: 0 },

    // 表现趋势：每 5 秒一个区间
    timeline: [],
    _timelineInterval: 0,
    _timelineLastHits: 0,
    _timelineLastShots: 0,
    _timelineLastTrackingOn: 0,
    _timelineLastTrackingTotal: 0,
  }
}
