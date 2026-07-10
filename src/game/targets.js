import * as THREE from 'three'
import { randomTargetPosition, disposeObject } from './utils.js'

// 高亮颜色
const COLOR_ACTIVE = 0x22c55e
const COLOR_ACTIVE_EMISSIVE = 0x0a3d1a
const COLOR_NORMAL = 0xef4444
const COLOR_NORMAL_EMISSIVE = 0x55070d
const COLOR_RING_NORMAL = 0x00d9ff
const COLOR_RING_ACTIVE = 0x22c55e

/**
 * 生成单个目标靶球
 * @param {Object} ctx       Three.js 共享上下文
 * @param {Object} state     游戏状态
 * @param {Object} settings  设置
 * @param {THREE.Vector3} [pos]  指定位置（可选）
 * @param {Object} [opts]    额外选项：{ size, velocity, type, life, shrinkStart }
 */
export function spawnTarget(ctx, state, settings, pos, opts = {}) {
  const radius = opts.size || settings.targetSize
  const position = pos || randomTargetPosition(radius)

  const bodyMat = new THREE.MeshStandardMaterial({
    color: COLOR_NORMAL, emissive: COLOR_NORMAL_EMISSIVE, roughness: 0.32, metalness: 0.08,
  })
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0x222222, roughness: 0.18, metalness: 0.02,
  })
  const ringMat = new THREE.MeshBasicMaterial({ color: COLOR_RING_NORMAL, transparent: true, opacity: 0.32 })

  const group = new THREE.Group()
  group.position.copy(position)
  group.userData.isTarget = true

  const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 32, 24), bodyMat)
  body.userData.targetGroup = group
  const core = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.34, 24, 16), coreMat)
  core.position.z = radius * 0.72
  core.userData.targetGroup = group
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.12, radius * 0.045, 12, 72), ringMat)
  ring.userData.targetGroup = group

  group.add(body, core, ring)
  ctx.targetGroup.add(group)

  const t = {
    group, body, core, ring, radius, maxRadius: radius,
    born: performance.now(),
    life: opts.life || Infinity,
    hit: false,
    expired: false,
    shrinkStart: opts.shrinkStart || null,
    velocity: opts.velocity ? opts.velocity.clone() : new THREE.Vector3(),
    type: opts.type || 'normal',
    active: false,
  }
  group.userData.targetRef = t
  body.userData.targetRef = t
  core.userData.targetRef = t
  ring.userData.targetRef = t

  state.targets.push(t)
}

/**
 * 设置/取消目标高亮（Target Switching 模式专用）
 */
export function setTargetHighlight(t, active) {
  if (!t) return
  t.active = active
  if (active) {
    t.body.material.color.setHex(COLOR_ACTIVE)
    t.body.material.emissive.setHex(COLOR_ACTIVE_EMISSIVE)
    t.ring.material.color.setHex(COLOR_RING_ACTIVE)
    t.ring.material.opacity = 0.6
  } else {
    t.body.material.color.setHex(COLOR_NORMAL)
    t.body.material.emissive.setHex(COLOR_NORMAL_EMISSIVE)
    t.ring.material.color.setHex(COLOR_RING_NORMAL)
    t.ring.material.opacity = 0.32
  }
}

/**
 * 设置 tracking 目标的视觉反馈（被准星覆盖时高亮）
 */
export function setTrackingFeedback(t, onTarget) {
  if (!t || t.type !== 'tracking') return
  if (onTarget) {
    t.body.material.emissive.setHex(0x0a4d1a)
    t.body.material.color.setHex(0x22c55e)
  } else {
    t.body.material.emissive.setHex(COLOR_NORMAL_EMISSIVE)
    t.body.material.color.setHex(COLOR_NORMAL)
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
 * 移除过期目标
 */
export function removeExpiredTargets(ctx, state) {
  state.targets = state.targets.filter(t => {
    if (!t.expired) return true
    ctx.targetGroup.remove(t.group)
    disposeObject(t.group)
    state.combo = 0
    return false
  })
}

/**
 * 清除所有目标
 */
export function clearTargets(ctx, state) {
  if (!ctx.targetGroup) return
  state.targets.forEach(t => {
    ctx.targetGroup.remove(t.group)
    disposeObject(t.group)
  })
  state.targets = []
}
