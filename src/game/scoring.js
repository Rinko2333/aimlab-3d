import { spawnHitBurst, spawnMuzzleRay } from './particles.js'
import { releaseHitTarget } from './targets.js'
import { sound } from './audio.js'

/* ============================================================ *\
 *  射击 / 命中 / 计分
\* ============================================================ */

// 预分配的射线检测网格数组，避免每次射击都创建新数组
const _raycastMeshes = []

/**
 * 执行射击：射线检测、命中判定、计分
 */
export function shoot(ctx, state, settings, callbacks, mode, api, extra = {}) {
  if (!state.playing) return

  // 射击前通知模式（用于深度统计等）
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
    const ref = hits[0].object.userData.targetRef || hits[0].object.parent?.userData.targetRef
    processHit(ctx, state, settings, callbacks, mode, api, ref)
  } else {
    state.combo = 0
    sound.playMiss()
    spawnMuzzleRay(ctx, state, false)
  }

  notifyStats(state, callbacks, mode, extra)
}

/**
 * 处理命中目标
 */
function processHit(ctx, state, settings, callbacks, mode, api, t) {
  if (!t || t.hit) return

  const validation = mode?.validateHit?.(ctx, state, settings, t)
    ?? { score: true, remove: true }

  if (validation.score) {
    state.hits++
    state.combo++
    state.maxCombo = Math.max(state.maxCombo, state.combo)
    state.reactionTimes.push(performance.now() - t.born)

    const base = 10
    const sizeBonus = Math.round((0.8 - settings.targetSize) * 20)
    const comboBonus = Math.min(state.combo * 2, 50)
    const shrinkBonus = Math.max(0, Math.round((1 - t.radius / settings.targetSize) * 22))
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
    mode?.onHit?.(ctx, state, settings, t, api)
    releaseHitTarget(ctx, state, t)
  }
}

/* ============================================================ *\
 *  统计通知
\* ============================================================ */

/**
 * 通知 UI 层当前统计数据
 */
export function notifyStats(state, callbacks, mode, extra = {}) {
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

/* ============================================================ *\
 *  表现趋势：每 5 秒记录一个区间
\* ============================================================ */

/**
 * 在游戏循环中调用，检测是否跨越了 5 秒边界，记录上一个区间
 */
export function recordTimeline(state, now, mode) {
  const elapsed = (now - state.startTime) / 1000
  const currentInterval = Math.floor(elapsed / 5)

  if (currentInterval > state._timelineInterval) {
    _pushTimelineEntry(state, mode)
    state._timelineInterval = currentInterval
  }
}

/**
 * 记录一个 timeline 区间（内部）
 */
function _pushTimelineEntry(state, mode) {
  const hits = state.hits - state._timelineLastHits
  const shots = state.shots - state._timelineLastShots
  const entry = {
    interval: state._timelineInterval,
    hits,
    shots,
    accuracy: shots > 0 ? Math.round(hits / shots * 100) : 0,
  }

  // Tracking 模式额外记录覆盖率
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

/* ============================================================ *\
 *  评分等级
\* ============================================================ */

/**
 * 计算评分等级 S/A/B/C
 * - Tracking 模式：基于跟枪覆盖率
 * - 其他模式：基于命中率和连击
 */
export function computeGrade(state, mode) {
  if (mode?.id === 'tracking') {
    const coverage = state.trackingTotalTime > 0
      ? Math.round(state.trackingOnTarget / state.trackingTotalTime * 100)
      : 0
    if (coverage >= 80) return 'S'
    if (coverage >= 60) return 'A'
    if (coverage >= 40) return 'B'
    return 'C'
  }

  // 点击类模式
  const acc = state.accuracy
  const combo = state.maxCombo

  if (acc >= 85 && combo >= 15) return 'S'
  if (acc >= 70) return 'A'
  if (acc >= 45) return 'B'
  return 'C'
}

/* ============================================================ *\
 *  最终结算统计
\* ============================================================ */

/**
 * 结算统计：计算最终数据
 * 必须在 clearTargets 之前调用，确保 state 数据完整
 */
export function computeFinalStats(state, settings, mode) {
  const elapsed = (performance.now() - state.startTime) / 1000
  state.elapsedTime = Math.max(elapsed, 0.1)
  state.accuracy = state.shots > 0 ? Math.round(state.hits / state.shots * 100) : 0

  // 记录最后一个不完整的 timeline 区间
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

  // Tracking 覆盖率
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
    // 记录用元数据
    mode: settings.mode,
    duration: settings.duration,
  }
}
