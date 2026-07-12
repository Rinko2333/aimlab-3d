import { spawnHitBurst, spawnMuzzleRay } from './particles'
import { releaseHitTarget } from './targets'
import { sound } from './audio'
import { SCORING, REACTION_TIMES_MAX } from './constants'
import type * as THREE from 'three'
import type { Ctx, GameState, Settings, Mode, ModeApi, EngineCallbacks, TimelineEntry, FinalStats, Target } from '../types'

const _raycastMeshes: THREE.Object3D[] = []

export function shoot(ctx: Ctx, state: GameState, settings: Settings, callbacks: EngineCallbacks, mode: Mode | undefined, api: ModeApi | undefined, extra: { fps?: number } = {}): void {
  if (!state.playing) return

  mode?.onShoot?.(ctx, state, settings)

  state.shots++
  ctx.camera.updateMatrixWorld(true)
  ctx.targetGroup.updateMatrixWorld(true)
  ctx.raycaster.setFromCamera(ctx.center, ctx.camera)

  _raycastMeshes.length = 0
  for (let i = 0; i < state.targets.length; i++) {
    const t = state.targets[i]
    if (!t.hit && !t.expired) {
      _raycastMeshes.push(t.body, t.core)
    }
  }

  const hits = ctx.raycaster.intersectObjects(_raycastMeshes, false)
  if (hits.length) {
    const ref = hits[0].object.userData.targetRef as Target | undefined
      || hits[0].object.parent?.userData.targetRef as Target | undefined
    processHit(ctx, state, settings, callbacks, mode, api, ref)
  } else {
    state.combo = 0
    sound.playMiss()
    spawnMuzzleRay(ctx, state, false)
  }

  notifyStats(state, callbacks, mode, extra)
}

function processHit(ctx: Ctx, state: GameState, settings: Settings, callbacks: EngineCallbacks, mode: Mode | undefined, api: ModeApi | undefined, t: Target | undefined): void {
  if (!t || t.hit) return

  const validation = mode?.validateHit?.(ctx, state, settings, t)
    ?? { score: true, remove: true }

  if (validation.score) {
    state.hits++
    state.combo++
    state.maxCombo = Math.max(state.maxCombo, state.combo)

    if (state.reactionTimes.length >= REACTION_TIMES_MAX) {
      state.reactionTimes.shift()
    }
    state.reactionTimes.push(performance.now() - t.born)

    const base = SCORING.BASE_SCORE
    const sizeBonus = Math.round((SCORING.SIZE_BONUS_REF - settings.targetSize) * SCORING.SIZE_BONUS_MULT)
    const comboBonus = Math.min(state.combo * SCORING.COMBO_BONUS_PER, SCORING.COMBO_BONUS_MAX)
    const shrinkBonus = Math.max(0, Math.round((1 - t.radius / settings.targetSize) * SCORING.SHRINK_BONUS_MULT))
    const gained = base + sizeBonus + comboBonus + shrinkBonus
    state.score += gained

    sound.playHit(settings.targetSize)
    sound.playCombo(state.combo)

    spawnHitBurst(ctx, state, t.group.position, gained)
    spawnMuzzleRay(ctx, state, true)
    callbacks?.onHit?.()
  } else {
    state.combo = 0
    sound.playMiss()
    spawnMuzzleRay(ctx, state, false)
    return
  }

  if (validation.remove) {
    mode?.onHit?.(ctx, state, settings, t, api!)
    releaseHitTarget(ctx, state, t)
  }
}

export function notifyStats(state: GameState, callbacks: EngineCallbacks, mode: Mode | undefined, extra: { fps?: number } = {}): void {
  if (!callbacks?.onStatsUpdate) return
  const acc = state.shots > 0 ? Math.round(state.hits / state.shots * 100) : 0
  state.accuracy = acc

  callbacks.onStatsUpdate({
    score: Math.round(state.score),
    hits: state.hits,
    shots: state.shots,
    combo: state.combo,
    accuracy: acc,
    timeLeft: Math.ceil(state.timeLeft),
    maxCombo: state.maxCombo,
    modeExtra: mode?.hudExtra?.(state) || null,
    ...extra,
  })
}

export function recordTimeline(state: GameState, now: number, mode: Mode | undefined): void {
  const elapsed = (now - state.startTime) / 1000
  const currentInterval = Math.floor(elapsed / 5)

  if (currentInterval > state._timelineInterval) {
    _pushTimelineEntry(state, mode)
    state._timelineInterval = currentInterval
  }
}

function _pushTimelineEntry(state: GameState, mode: Mode | undefined): void {
  const hits = state.hits - state._timelineLastHits
  const shots = state.shots - state._timelineLastShots
  const entry: TimelineEntry = {
    interval: state._timelineInterval,
    hits,
    shots,
    accuracy: shots > 0 ? Math.round(hits / shots * 100) : 0,
  }

  if (mode?.id === 'tracking') {
    const onTarget = state.trackingOnTarget - state._timelineLastTrackingOn
    const totalTime = state.trackingTotalTime - state._timelineLastTrackingTotal
    entry.trackingCoverage = totalTime > 0 ? Math.round(onTarget / totalTime * 100) : 0
    state._timelineLastTrackingOn = state.trackingOnTarget
    state._timelineLastTrackingTotal = state.trackingTotalTime
  }

  state.timeline.push(entry)
  state._timelineLastHits = state.hits
  state._timelineLastShots = state.shots
}

export function computeGrade(state: GameState, mode: Mode | undefined): string {
  if (mode?.id === 'tracking') {
    const coverage = state.trackingTotalTime > 0
      ? Math.round(state.trackingOnTarget / state.trackingTotalTime * 100)
      : 0
    if (coverage >= 80) return 'S'
    if (coverage >= 60) return 'A'
    if (coverage >= 40) return 'B'
    return 'C'
  }

  const acc = state.accuracy || 0
  const combo = state.maxCombo

  if (acc >= 85 && combo >= 15) return 'S'
  if (acc >= 70) return 'A'
  if (acc >= 45) return 'B'
  return 'C'
}

export function computeFinalStats(state: GameState, settings: Settings, mode: Mode | undefined): FinalStats {
  const elapsed = (performance.now() - state.startTime) / 1000
  state.elapsedTime = Math.max(elapsed, 0.1)
  state.accuracy = state.shots > 0 ? Math.round(state.hits / state.shots * 100) : 0

  _pushTimelineEntry(state, mode)

  const rts = state.reactionTimes
  const avgReaction = rts.length
    ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length)
    : 0
  const fastestReaction = rts.length
    ? Math.round(Math.min(...rts))
    : 0
  const hpm = Math.round(state.hits / state.elapsedTime * 60)
  const grade = computeGrade(state, mode)

  const trackingCoverage = state.trackingTotalTime > 0
    ? Math.round(state.trackingOnTarget / state.trackingTotalTime * 100)
    : 0

  return {
    score: Math.round(state.score),
    accuracy: state.accuracy,
    hits: state.hits,
    shots: state.shots,
    maxCombo: state.maxCombo,
    avgReaction,
    fastestReaction,
    hitsPerMinute: hpm,
    grade,
    trackingCoverage,
    timeline: [...state.timeline],
    modeStats: mode?.resultStats?.(state) || [],
    mode: settings.mode,
    duration: settings.duration,
  }
}
