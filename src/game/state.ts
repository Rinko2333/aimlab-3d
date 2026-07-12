import type { GameState } from '../types'

export function freshState(_mode = ''): GameState {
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

    isHolding: false,
    trackingOnTarget: 0,
    trackingTotalTime: 0,
    trackingCurrentStreak: 0,
    trackingLongestStreak: 0,
    trackingOnTargetFrame: false,

    timeline: [],
    _timelineInterval: 0,
    _timelineLastHits: 0,
    _timelineLastShots: 0,
    _timelineLastTrackingOn: 0,
    _timelineLastTrackingTotal: 0,

    aliveCount: 0,
    shouldEndGame: false,
    modeState: {},
  }
}
