import * as THREE from 'three'
import { randomDepthPosition } from './utils.js'
import { ENDLESS_MISS_LIMIT, ENDLESS_MAX_TARGETS } from './constants.js'
import { sound } from './audio.js'

/* ============================================================ *\
 *  模式系统
 *  每个模式定义以下钩子（均为可选）：
 *
 *  init(ctx, state, settings, api)               游戏开始时调用
 *  onTick(ctx, state, settings, now, dt, api)    每帧调用
 *  onShoot(ctx, state, settings)                 射击前调用（统计用）
 *  validateHit(ctx, state, settings, t) → { score, remove }  命中前校验
 *  onHit(ctx, state, settings, t, api)           命中并移除目标后调用
 *  hudExtra(state) → { label, value } | null     HUD 额外显示
 *  resultStats(state) → [{ label, value, color? }]  结算页统计
 *
 *  api 方法：
 *  spawnRandom(opts)   随机位置生成
 *  spawnAt(pos, opts)  指定位置生成
 *  clearAll()          清除所有目标
 *  aliveCount()        存活目标数
\* ============================================================ */

// -- 辅助：生成移动速度向量 --
function makeVelocity(speed) {
  return new THREE.Vector3(
    (Math.random() - 0.5) * speed * 2,
    (Math.random() - 0.5) * speed * 0.85,
    (Math.random() - 0.5) * speed * 0.75,
  )
}

// 预分配的射线检测数组，避免每帧创建
const _trackingMeshes = []

// -- 辅助：深度区间 --
function depthZone(z) {
  if (z > -6) return 'near'
  if (z > -10) return 'mid'
  return 'far'
}

const DEPTH_LABELS = { near: '近', mid: '中', far: '远' }

// ============================================================
//  1. Static Flick — 单目标随机出现，命中后立刻刷新
// ============================================================
const flickMode = {
  id: 'flick',
  icon: '⚡',
  title: 'Static Flick',
  desc: '单个目标随机出现，命中后立刻刷新，考验甩枪速度',

  init(ctx, state, settings, api) {
    api.spawnRandom()
  },

  onHit(ctx, state, settings, t, api) {
    api.spawnRandom()
  },

  resultStats(state) {
    const rts = state.reactionTimes
    const avg = rts.length ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0
    const fast = rts.length ? Math.round(Math.min(...rts)) : 0
    const elapsed = state.elapsedTime || 1
    const hpm = Math.round(state.hits / elapsed * 60)
    return [
      { label: '平均反应', value: `${avg}ms`, color: 'var(--yellow)' },
      { label: '最快反应', value: `${fast}ms`, color: 'var(--accent)' },
      { label: '每分钟命中', value: hpm },
    ]
  },
}

// ============================================================
//  2. Gridshot 3D — 固定 3D 网格，全部命中后刷新
// ============================================================
const GRID_POSITIONS = [
  [-4.7, 3.8, -9.8], [0, 3.95, -11.2], [4.7, 3.8, -9.8],
  [-4.3, 1.8, -7.2], [0, 1.65, -8.8], [4.3, 1.8, -7.2],
]

const gridMode = {
  id: 'grid',
  icon: '◎',
  title: 'Gridshot 3D',
  desc: '6 个 3D 靶球同时出现，全部命中后刷新一批',

  init(ctx, state, settings, api) {
    GRID_POSITIONS.forEach(p => api.spawnAt(new THREE.Vector3(p[0], p[1], p[2])))
  },

  onHit(ctx, state, settings, t, api) {
    if (api.aliveCount() === 0) {
      GRID_POSITIONS.forEach(p => api.spawnAt(new THREE.Vector3(p[0], p[1], p[2])))
    }
  },

  resultStats(state) {
    const elapsed = state.elapsedTime || 1
    const hpm = Math.round(state.hits / elapsed * 60)
    return [
      { label: '命中率', value: `${state.accuracy}%`, color: 'var(--green)' },
      { label: '每分钟命中', value: hpm },
      { label: '最高连击', value: state.maxCombo, color: 'var(--yellow)' },
    ]
  },
}

// ============================================================
//  3. Threeshot — 场上始终 3 个目标，命中一个刷新一个
// ============================================================
const threeshotMode = {
  id: 'threeshot',
  icon: '◈',
  title: 'Threeshot',
  desc: '场上始终 3 个目标，命中一个立刻刷新一个',

  init(ctx, state, settings, api) {
    for (let i = 0; i < 3; i++) api.spawnRandom()
  },

  onHit(ctx, state, settings, t, api) {
    api.spawnRandom()
  },

  resultStats(state) {
    const elapsed = state.elapsedTime || 1
    const hpm = Math.round(state.hits / elapsed * 60)
    return [
      { label: '命中率', value: `${state.accuracy}%`, color: 'var(--green)' },
      { label: '每分钟命中', value: hpm },
      { label: '最高连击', value: state.maxCombo, color: 'var(--yellow)' },
    ]
  },
}

// ============================================================
//  4. Tracking — 目标持续移动，左键按住检测覆盖率
// ============================================================
const trackingMode = {
  id: 'tracking',
  icon: '〜',
  title: 'Tracking',
  desc: '移动靶球，左键按住追踪，按覆盖率计分',

  init(ctx, state, settings, api) {
    api.spawnRandom({
      velocity: makeVelocity(settings.targetSpeed),
      type: 'tracking',
    })
  },

  onTick(ctx, state, settings, now, dt, api) {
    // 持续检测准星是否覆盖目标
    if (ctx.isHolding) {
      state.trackingTotalTime += dt

      ctx.camera.updateMatrixWorld(true)
      ctx.targetGroup.updateMatrixWorld(true)
      ctx.raycaster.setFromCamera(ctx.center, ctx.camera)

      _trackingMeshes.length = 0
      for (let i = 0; i < state.targets.length; i++) {
        const t = state.targets[i]
        if (!t.hit && !t.expired) _trackingMeshes.push(t.body)
      }

      const hits = ctx.raycaster.intersectObjects(_trackingMeshes, false)
      if (hits.length) {
        state.trackingOnTarget += dt
        state.trackingCurrentStreak += dt
        state.trackingLongestStreak = Math.max(state.trackingLongestStreak, state.trackingCurrentStreak)
        state.score += Math.round(80 * dt)
        state.trackingOnTargetFrame = true
      } else {
        state.trackingCurrentStreak = 0
        state.trackingOnTargetFrame = false
      }
    } else {
      state.trackingCurrentStreak = 0
      state.trackingOnTargetFrame = false
    }

    // 始终保持 1 个移动目标
    if (api.aliveCount() === 0) {
      api.spawnRandom({
        velocity: makeVelocity(settings.targetSpeed),
        type: 'tracking',
      })
    }
  },

  resultStats(state) {
    const coverage = state.trackingTotalTime > 0
      ? Math.round(state.trackingOnTarget / state.trackingTotalTime * 100)
      : 0
    const longest = state.trackingLongestStreak.toFixed(1)
    const onTarget = state.trackingOnTarget.toFixed(1)
    return [
      { label: '跟枪覆盖率', value: `${coverage}%`, color: 'var(--accent)' },
      { label: '最长连续覆盖', value: `${longest}s`, color: 'var(--yellow)' },
      { label: '目标覆盖时间', value: `${onTarget}s`, color: 'var(--green)' },
    ]
  },

  hudExtra(state) {
    const coverage = state.trackingTotalTime > 0
      ? Math.round(state.trackingOnTarget / state.trackingTotalTime * 100)
      : 0
    return { label: '覆盖率', value: `${coverage}%` }
  },
}

// ============================================================
//  5. Target Switching — 多目标，当前高亮，命中后切换
// ============================================================
const SWITCH_COUNT = 5

const switchingMode = {
  id: 'switching',
  icon: '◇',
  title: 'Target Switching',
  desc: '多个目标同时存在，只有高亮目标计分',

  init(ctx, state, settings, api) {
    for (let i = 0; i < SWITCH_COUNT; i++) api.spawnRandom()
    // 标记第一个为 active
    const alive = state.targets.filter(t => !t.hit && !t.expired)
    if (alive.length > 0) {
      alive[0].active = true
      api.setActive(alive[0], true)
    }
  },

  validateHit(ctx, state, settings, t) {
    if (t.active) return { score: true, remove: true }
    // 命中非高亮目标：不计分，不移除，断连击
    return { score: false, remove: false }
  },

  onHit(ctx, state, settings, t, api) {
    // 选一个新的目标高亮
    const alive = state.targets.filter(x => !x.hit && !x.expired)
    if (alive.length > 0) {
      const next = alive[Math.floor(Math.random() * alive.length)]
      next.active = true
      api.setActive(next, true)
    }
  },

  onTick(ctx, state, settings, now, dt, api) {
    // 如果目标数量不足，补充并确保有高亮
    const alive = state.targets.filter(t => !t.hit && !t.expired)
    while (alive.length < SWITCH_COUNT) {
      api.spawnRandom()
      alive.push(state.targets[state.targets.length - 1])
    }
    if (!alive.some(t => t.active) && alive.length > 0) {
      alive[0].active = true
      api.setActive(alive[0], true)
    }
  },

  resultStats(state) {
    const elapsed = state.elapsedTime || 1
    const hpm = Math.round(state.hits / elapsed * 60)
    return [
      { label: '命中率', value: `${state.accuracy}%`, color: 'var(--green)' },
      { label: '每分钟命中', value: hpm },
      { label: '最高连击', value: state.maxCombo, color: 'var(--yellow)' },
    ]
  },
}

// ============================================================
//  6. Depth Flick — 目标随机出现在不同深度
// ============================================================
const depthMode = {
  id: 'depth',
  icon: '▼',
  title: 'Depth Flick',
  desc: '目标随机出现在不同深度，训练远近切换',

  init(ctx, state, settings, api) {
    api.spawnAt(randomDepthPosition(settings.targetSize))
  },

  onShoot(ctx, state, settings) {
    // 记录射击时的深度区间
    const alive = state.targets.filter(t => !t.hit && !t.expired)
    if (alive.length > 0) {
      const zone = depthZone(alive[0].group.position.z)
      state.depthShots[zone]++
    }
  },

  onHit(ctx, state, settings, t, api) {
    const zone = depthZone(t.group.position.z)
    state.depthHits[zone]++
    api.spawnAt(randomDepthPosition(settings.targetSize))
  },

  hudExtra(state) {
    const alive = state.targets.filter(t => !t.hit && !t.expired)
    if (alive.length > 0) {
      const zone = depthZone(alive[0].group.position.z)
      return { label: '距离', value: DEPTH_LABELS[zone] }
    }
    return null
  },

  resultStats(state) {
    const zones = ['near', 'mid', 'far']
    const stats = zones.map(z => {
      const shots = state.depthShots[z]
      const hits = state.depthHits[z]
      const acc = shots > 0 ? Math.round(hits / shots * 100) : 0
      return { label: `${DEPTH_LABELS[z]}距离命中`, value: `${acc}%`, color: 'var(--accent)' }
    })
    const elapsed = state.elapsedTime || 1
    const hpm = Math.round(state.hits / elapsed * 60)
    return [
      ...stats,
      { label: '每分钟命中', value: hpm },
    ]
  },
}

// ============================================================
//  7. 收缩挑战 — 靶球会缩小消失，手要快（保留原模式）
// ============================================================
const SPIDER_LIFE = 2500
const SPIDER_MAX = 5

const spidersMode = {
  id: 'spiders',
  icon: '◇',
  title: '收缩挑战',
  desc: '靶球会持续缩小消失，手要够快',

  init(ctx, state, settings, api) {
    const now = performance.now()
    for (let i = 0; i < 3; i++) {
      api.spawnRandom({ shrinkStart: now, life: SPIDER_LIFE })
    }
    state.lastSpawn = now
  },

  onTick(ctx, state, settings, now, dt, api) {
    const spawnRate = 800 / Math.max(0.5, settings.targetSpeed)
    if (api.aliveCount() < SPIDER_MAX && now - state.lastSpawn > spawnRate) {
      api.spawnRandom({ shrinkStart: now, life: SPIDER_LIFE })
      state.lastSpawn = now
    }
  },

  resultStats(state) {
    const elapsed = state.elapsedTime || 1
    const hpm = Math.round(state.hits / elapsed * 60)
    return [
      { label: '命中率', value: `${state.accuracy}%`, color: 'var(--green)' },
      { label: '每分钟命中', value: hpm },
      { label: '最高连击', value: state.maxCombo, color: 'var(--yellow)' },
    ]
  },
}

// ============================================================
//  8. 无尽挑战 — 持续生成目标，漏靶上限即结束
// ============================================================
const endlessMode = {
  id: 'endless',
  icon: '∞',
  title: '无尽挑战',
  desc: '持续生成目标，超时消失累积遗漏上限即结束，难度随时间递增',

  init(ctx, state, settings, api) {
    state.endlessMisses = 0
    state.endlessLevel = 1
    state.endlessGameOver = false
    state.endlessStartTime = performance.now()
    const now = state.endlessStartTime
    for (let i = 0; i < 3; i++) {
      api.spawnRandom({ shrinkStart: now, life: 3000 })
    }
    state.lastSpawn = now
  },

  onTick(ctx, state, settings, now, dt, api) {
    const elapsed = (now - state.endlessStartTime) / 1000
    state.endlessLevel = 1 + Math.floor(elapsed / 12)
    const spawnRate = Math.max(350, 1100 - state.endlessLevel * 70)
    const shrinkLife = Math.max(900, 3000 - state.endlessLevel * 120)

    // 检测超时消失
    let expiredThisFrame = 0
    for (const t of state.targets) {
      if (t.hit || t.expired) continue
      if (t.shrinkStart && now - t.shrinkStart > t.life) {
        if (!t._missCounted) {
          t._missCounted = true
          expiredThisFrame++
        }
        t.expired = true
      }
    }
    if (expiredThisFrame > 0) {
      state.endlessMisses += expiredThisFrame
      sound.playMiss()
    }

    // 生成新目标
    if (api.aliveCount() < ENDLESS_MAX_TARGETS && now - state.lastSpawn > spawnRate) {
      api.spawnRandom({ shrinkStart: now, life: shrinkLife })
      state.lastSpawn = now
    }

    // 判定结束
    if (state.endlessMisses >= ENDLESS_MISS_LIMIT) {
      state.endlessGameOver = true
    }
  },

  hudExtra(state) {
    const elapsedTime = state.playing ? Math.ceil((performance.now() - (state.endlessStartTime || 0)) / 1000) : 0
    return { label: '漏靶', value: `${state.endlessMisses}/${ENDLESS_MISS_LIMIT}` }
  },

  validateHit(ctx, state, settings, t) {
    return { score: true, remove: true }
  },

  onHit(ctx, state, settings, t, api) {
    // 命中后立刻在当前位置生成新目标（快速补充）
    api.spawnRandom({ shrinkStart: performance.now(), life: 3000 - (state.endlessLevel || 0) * 120 })
  },

  resultStats(state) {
    const elapsed = state.elapsedTime || 1
    const hpm = Math.round(state.hits / elapsed * 60)
    return [
      { label: '存活时间', value: `${Math.round(elapsed)}s`, color: 'var(--accent)' },
      { label: '最高等级', value: `Lv.${state.endlessLevel || 1}`, color: 'var(--yellow)' },
      { label: '漏靶数', value: state.endlessMisses || 0, color: state.endlessMisses >= ENDLESS_MISS_LIMIT ? 'var(--red)' : 'var(--muted)' },
      { label: '每分钟命中', value: hpm, color: 'var(--green)' },
    ]
  },
}

// ============================================================
//  模式注册表
// ============================================================
export const MODES = [
  flickMode,
  gridMode,
  threeshotMode,
  trackingMode,
  switchingMode,
  depthMode,
  spidersMode,
  endlessMode,
]

export const MODE_MAP = Object.fromEntries(MODES.map(m => [m.id, m]))
