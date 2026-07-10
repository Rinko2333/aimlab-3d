import { disposeObject } from './utils.js'
import { spawnHitBurst, spawnMuzzleRay } from './particles.js'

/**
 * 执行射击：射线检测、命中判定、计分
 * @param {Object} mode  当前模式对象（来自 modes.js）
 * @param {Object} api   模式 API（spawnRandom / spawnAt / aliveCount / setActive）
 */
export function shoot(ctx, state, settings, callbacks, mode, api) {
  if (!state.playing) return

  // 射击前通知模式（用于深度统计等）
  mode?.onShoot?.(ctx, state, settings)

  state.shots++
  ctx.camera.updateMatrixWorld(true)
  ctx.targetGroup.updateMatrixWorld(true)
  ctx.raycaster.setFromCamera(ctx.center, ctx.camera)

  const meshes = []
  state.targets.forEach(t => {
    if (!t.hit && !t.expired) meshes.push(t.body, t.core)
  })

  const hits = ctx.raycaster.intersectObjects(meshes, false)
  if (hits.length) {
    const ref = hits[0].object.userData.targetRef || hits[0].object.parent?.userData.targetRef
    processHit(ctx, state, settings, callbacks, mode, api, ref)
  } else {
    state.combo = 0
    spawnMuzzleRay(ctx, state, false)
  }

  notifyStats(state, callbacks, mode)
}

/**
 * 处理命中目标
 */
function processHit(ctx, state, settings, callbacks, mode, api, t) {
  if (!t || t.hit) return

  // 询问模式是否计分/移除
  const validation = mode?.validateHit?.(ctx, state, settings, t)
    ?? { score: true, remove: true }

  if (validation.score) {
    state.hits++
    state.combo++
    state.maxCombo = Math.max(state.maxCombo, state.combo)
    state.reactionTimes.push(performance.now() - t.born)

    // 计分：基础分 + 目标大小奖励 + 连击奖励 + 缩小奖励
    const base = 10
    const sizeBonus = Math.round((0.8 - settings.targetSize) * 20)
    const comboBonus = Math.min(state.combo * 2, 50)
    const shrinkBonus = Math.max(0, Math.round((1 - t.radius / settings.targetSize) * 22))
    const gained = base + sizeBonus + comboBonus + shrinkBonus
    state.score += gained

    spawnHitBurst(ctx, state, t.group.position, gained)
    spawnMuzzleRay(ctx, state, true)
    callbacks?.onHit?.()
  } else {
    // 命中错误目标（如 Target Switching 的非高亮目标）
    state.combo = 0
    spawnMuzzleRay(ctx, state, false)
    return
  }

  if (validation.remove) {
    // 标记为已命中，然后通知模式（模式可读取目标位置、选新高亮目标），再移除
    t.hit = true
    mode?.onHit?.(ctx, state, settings, t, api)
    ctx.targetGroup.remove(t.group)
    disposeObject(t.group)
    state.targets = state.targets.filter(item => item !== t)
  }
}

/**
 * 通知 UI 层当前统计数据
 */
export function notifyStats(state, callbacks, mode) {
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
  })
}

/**
 * 结算统计：计算最终数据
 */
export function computeFinalStats(state, settings, mode) {
  const elapsed = (performance.now() - state.startTime) / 1000
  state.elapsedTime = Math.max(elapsed, 0.1)
  state.accuracy = state.shots > 0 ? Math.round(state.hits / state.shots * 100) : 0

  return {
    score: Math.round(state.score),
    accuracy: state.accuracy,
    hits: state.hits,
    shots: state.shots,
    maxCombo: state.maxCombo,
    avgReaction: state.reactionTimes.length
      ? Math.round(state.reactionTimes.reduce((a, b) => a + b, 0) / state.reactionTimes.length)
      : 0,
    modeStats: mode?.resultStats?.(state) || [],
  }
}
