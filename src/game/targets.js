import * as THREE from 'three'
import { randomTargetPosition } from './utils.js'

// 高亮颜色
const COLOR_ACTIVE = 0x22c55e
const COLOR_ACTIVE_EMISSIVE = 0x0a3d1a
const COLOR_NORMAL = 0xef4444
const COLOR_NORMAL_EMISSIVE = 0x55070d
const COLOR_RING_NORMAL = 0x00d9ff
const COLOR_RING_ACTIVE = 0x22c55e

/* ============================================================ *\
 *  几何体缓存：按 radius 缓存，同尺寸不重复创建
\* ============================================================ */
const _geoCache = new Map()

function getSphereGeo(radius, ws, hs) {
  const key = `s_${radius.toFixed(3)}_${ws}_${hs}`
  let geo = _geoCache.get(key)
  if (!geo) {
    geo = new THREE.SphereGeometry(radius, ws, hs)
    _geoCache.set(key, geo)
  }
  return geo
}

function getTorusGeo(outerR, tubeR, rs, ts) {
  const key = `t_${outerR.toFixed(3)}_${tubeR.toFixed(3)}_${rs}_${ts}`
  let geo = _geoCache.get(key)
  if (!geo) {
    geo = new THREE.TorusGeometry(outerR, tubeR, rs, ts)
    _geoCache.set(key, geo)
  }
  return geo
}

/* ============================================================ *\
 *  目标对象池：回收 group/mesh/material，避免频繁 new/dispose
\* ============================================================ */
const _pool = []

function acquireTarget(ctx, radius) {
  let t
  if (_pool.length > 0) {
    t = _pool.pop()
    // 更新几何体引用（尺寸可能变化）
    t.body.geometry = getSphereGeo(radius, 32, 24)
    t.core.geometry = getSphereGeo(radius * 0.34, 24, 16)
    t.ring.geometry = getTorusGeo(radius * 1.12, radius * 0.045, 12, 72)
    t.core.position.z = radius * 0.72
    t.group.visible = true
    t.group.scale.setScalar(1)
  } else {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: COLOR_NORMAL, emissive: COLOR_NORMAL_EMISSIVE, roughness: 0.32, metalness: 0.08,
    })
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0xffffff, emissive: 0x222222, roughness: 0.18, metalness: 0.02,
    })
    const ringMat = new THREE.MeshBasicMaterial({ color: COLOR_RING_NORMAL, transparent: true, opacity: 0.32 })

    const group = new THREE.Group()
    const body = new THREE.Mesh(getSphereGeo(radius, 32, 24), bodyMat)
    body.userData.targetGroup = group
    const core = new THREE.Mesh(getSphereGeo(radius * 0.34, 24, 16), coreMat)
    core.position.z = radius * 0.72
    core.userData.targetGroup = group
    const ring = new THREE.Mesh(getTorusGeo(radius * 1.12, radius * 0.045, 12, 72), ringMat)
    ring.userData.targetGroup = group

    group.add(body, core, ring)

    t = {
      group, body, core, ring, bodyMat, coreMat, ringMat,
      radius, maxRadius: radius,
      born: 0, life: Infinity, hit: false, expired: false,
      shrinkStart: null, velocity: new THREE.Vector3(),
      type: 'normal', active: false,
    }
    group.userData.targetRef = t
    body.userData.targetRef = t
    core.userData.targetRef = t
    ring.userData.targetRef = t
  }

  // 重置状态
  t.radius = radius
  t.maxRadius = radius
  t.born = performance.now()
  t.life = Infinity
  t.hit = false
  t.expired = false
  t.shrinkStart = null
  t.velocity.set(0, 0, 0)
  t.type = 'normal'
  t.active = false

  // 重置材质到默认
  t.bodyMat.color.setHex(COLOR_NORMAL)
  t.bodyMat.emissive.setHex(COLOR_NORMAL_EMISSIVE)
  t.ringMat.color.setHex(COLOR_RING_NORMAL)
  t.ringMat.opacity = 0.32

  return t
}

function releaseTarget(ctx, t) {
  t.group.visible = false
  ctx.targetGroup.remove(t.group)
  _pool.push(t)
}

/**
 * 生成单个目标靶球
 */
export function spawnTarget(ctx, state, settings, pos, opts = {}) {
  const radius = opts.size || settings.targetSize
  const position = pos || randomTargetPosition(radius)

  const t = acquireTarget(ctx, radius)
  t.group.position.copy(position)
  t.group.userData.isTarget = true

  if (opts.life && opts.life !== Infinity) t.life = opts.life
  if (opts.shrinkStart) t.shrinkStart = opts.shrinkStart
  if (opts.type) t.type = opts.type
  if (opts.velocity) t.velocity.copy(opts.velocity)

  ctx.targetGroup.add(t.group)
  state.targets.push(t)
}

/**
 * 设置/取消目标高亮（Target Switching 模式专用）
 */
export function setTargetHighlight(t, active) {
  if (!t) return
  t.active = active
  if (active) {
    t.bodyMat.color.setHex(COLOR_ACTIVE)
    t.bodyMat.emissive.setHex(COLOR_ACTIVE_EMISSIVE)
    t.ringMat.color.setHex(COLOR_RING_ACTIVE)
    t.ringMat.opacity = 0.6
  } else {
    t.bodyMat.color.setHex(COLOR_NORMAL)
    t.bodyMat.emissive.setHex(COLOR_NORMAL_EMISSIVE)
    t.ringMat.color.setHex(COLOR_RING_NORMAL)
    t.ringMat.opacity = 0.32
  }
}

/**
 * 设置 tracking 目标的视觉反馈（被准星覆盖时高亮）
 */
export function setTrackingFeedback(t, onTarget) {
  if (!t || t.type !== 'tracking') return
  if (onTarget) {
    t.bodyMat.emissive.setHex(0x0a4d1a)
    t.bodyMat.color.setHex(0x22c55e)
  } else {
    t.bodyMat.emissive.setHex(COLOR_NORMAL_EMISSIVE)
    t.bodyMat.color.setHex(COLOR_NORMAL)
  }
}

/**
 * 每帧更新目标状态：朝向相机、移动、缩放、过期判定
 */
export function updateTargets(ctx, state, settings, now, dt) {
  const bounds = { x: 7.4, yMin: 0.9, yMax: 5.3, zMin: -13, zMax: -2.3 }

  for (const t of state.targets) {
    if (t.hit || t.expired) continue
    t.group.lookAt(ctx.camera.position)
    t.group.rotation.z += now * 0.0008

    // 移动（如果有速度向量）
    if (t.velocity.lengthSq() > 0) {
      t.group.position.addScaledVector(t.velocity, dt)
      if (Math.abs(t.group.position.x) > bounds.x) {
        t.velocity.x *= -1
        t.group.position.x = THREE.MathUtils.clamp(t.group.position.x, -bounds.x, bounds.x)
      }
      if (t.group.position.y < bounds.yMin || t.group.position.y > bounds.yMax) {
        t.velocity.y *= -1
        t.group.position.y = THREE.MathUtils.clamp(t.group.position.y, bounds.yMin, bounds.yMax)
      }
      if (t.group.position.z < bounds.zMin || t.group.position.z > bounds.zMax) {
        t.velocity.z *= -1
        t.group.position.z = THREE.MathUtils.clamp(t.group.position.z, bounds.zMin, bounds.zMax)
      }
    }

    // 缩小消失
    if (t.shrinkStart) {
      const p = (now - t.shrinkStart) / t.life
      const scale = Math.max(0, 1 - p)
      t.group.scale.setScalar(scale)
      t.radius = t.maxRadius * scale
      if (scale <= 0.05) t.expired = true
    } else if (t.life !== Infinity && now - t.born > t.life) {
      t.expired = true
    }
  }

  removeExpiredTargets(ctx, state)
}

/**
 * 移除过期目标（回收到池）
 */
export function removeExpiredTargets(ctx, state) {
  state.targets = state.targets.filter(t => {
    if (!t.expired) return true
    releaseTarget(ctx, t)
    state.combo = 0
    return false
  })
}

/**
 * 清除所有目标（回收到池）
 */
export function clearTargets(ctx, state) {
  if (!ctx.targetGroup) return
  state.targets.forEach(t => releaseTarget(ctx, t))
  state.targets = []
}

/**
 * 释放命中目标（供 scoring.js 调用，回收到池）
 */
export function releaseHitTarget(ctx, state, t) {
  t.hit = true
  ctx.targetGroup.remove(t.group)
  t.group.visible = false
  _pool.push(t)
  state.targets = state.targets.filter(item => item !== t)
}

/**
 * 销毁所有缓存（引擎销毁时调用）
 */
export function disposeAllTargetPools() {
  // 清空池中的对象
  _pool.length = 0
  // 释放缓存的几何体
  for (const geo of _geoCache.values()) geo.dispose()
  _geoCache.clear()
}
