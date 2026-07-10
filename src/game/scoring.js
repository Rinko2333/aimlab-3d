import { DIFFICULTIES, DIFFICULTY_MULTIPLIERS } from './constants.js'
import { disposeObject } from './utils.js'
import { spawnHitBurst, spawnMuzzleRay } from './particles.js'

/**
 * 执行射击：射线检测、命中判定、计分
 */
export function shoot(ctx, state, settings, callbacks) {
  if (!state.playing) return

  // 如果未锁定鼠标，尝试锁定（同时继续射击，与原版行为一致）
  if (document.pointerLockElement !== ctx.canvas) {
    ctx.canvas.requestPointerLock?.()
  }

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
    hitTarget(ctx, state, settings, ref, callbacks)
  } else {
    state.combo = 0
    spawnMuzzleRay(ctx, state, false)
  }

  notifyStats(state, callbacks)
}

/**
 * 命中目标后的处理：计分、特效、清理
 */
export function hitTarget(ctx, state, settings, t, callbacks) {
  if (!t || t.hit) return
  t.hit = true
  state.hits++
  state.combo++
  state.maxCombo = Math.max(state.maxCombo, state.combo)
  state.reactionTimes.push(performance.now() - t.born)

  const diffMul = DIFFICULTY_MULTIPLIERS[settings.difficulty]
  const precisionBonus = Math.max(0, Math.round((1 - t.radius / DIFFICULTIES[settings.difficulty].targetSize) * 22))
  const comboBonus = Math.min(state.combo * 2, 50)
  const gained = Math.round((10 + precisionBonus + comboBonus) * diffMul)
  state.score += gained

  spawnHitBurst(ctx, state, t.group.position, gained)
  spawnMuzzleRay(ctx, state, true)

  if (callbacks?.onHit) callbacks.onHit()

  ctx.targetGroup.remove(t.group)
  disposeObject(t.group)
  state.targets = state.targets.filter(item => item !== t)
}

/**
 * 通知 UI 层当前统计数据
 */
export function notifyStats(state, callbacks) {
  if (!callbacks?.onStatsUpdate) return
  const acc = state.shots > 0 ? Math.round(state.hits / state.shots * 100) : 0
  callbacks.onStatsUpdate({
    score: state.score,
    hits: state.hits,
    shots: state.shots,
    combo: state.combo,
    accuracy: acc,
    timeLeft: Math.ceil(state.timeLeft),
    maxCombo: state.maxCombo,
  })
}
