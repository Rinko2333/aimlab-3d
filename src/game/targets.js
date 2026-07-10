import * as THREE from 'three'
import { DIFFICULTIES } from './constants.js'
import { randomTargetPosition, disposeObject } from './utils.js'

/**
 * 生成单个目标靶球
 */
export function spawnTarget(ctx, state, settings, pos, sizeOverride) {
  const diff = DIFFICULTIES[settings.difficulty]
  const radius = sizeOverride || diff.targetSize
  const position = pos || randomTargetPosition(radius)

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xef4444, emissive: 0x55070d, roughness: 0.32, metalness: 0.08,
  })
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, emissive: 0x222222, roughness: 0.18, metalness: 0.02,
  })
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x00d9ff, transparent: true, opacity: 0.32 })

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
    group, body, core, ring, radius, maxRadius: radius, born: performance.now(),
    life: diff.life, hit: false, expired: false, shrinkStart: null,
    velocity: new THREE.Vector3(), type: 'normal',
  }
  group.userData.targetRef = t
  body.userData.targetRef = t
  core.userData.targetRef = t
  ring.userData.targetRef = t

  if (settings.mode === 'tracking') {
    t.type = 'tracking'
    t.life = 999999
    t.velocity.set(
      (Math.random() - 0.5) * diff.targetSpeed * 2,
      (Math.random() - 0.5) * diff.targetSpeed * 0.85,
      (Math.random() - 0.5) * diff.targetSpeed * 0.75,
    )
  }
  if (settings.mode === 'spiders') {
    t.shrinkStart = performance.now()
  }

  state.targets.push(t)
}

/**
 * 网格模式：生成 6 个固定位置的目标
 */
export function spawnGrid(ctx, state, settings) {
  clearTargets(ctx, state)
  const diff = DIFFICULTIES[settings.difficulty]
  const positions = [
    [-4.7, 3.8, -9.8], [0, 3.95, -11.2], [4.7, 3.8, -9.8],
    [-4.3, 1.8, -7.2], [0, 1.65, -8.8], [4.3, 1.8, -7.2],
  ]
  positions.forEach(p => spawnTarget(ctx, state, settings, new THREE.Vector3(p[0], p[1], p[2]), diff.targetSize))
}

/**
 * 根据当前模式和状态决定是否生成新目标
 */
export function maybeSpawn(ctx, state, settings, now) {
  const diff = DIFFICULTIES[settings.difficulty]
  const alive = state.targets.filter(t => !t.hit && !t.expired).length

  if (settings.mode === 'flick' || settings.mode === 'precise') {
    if (alive === 0 && now - state.lastSpawn > diff.spawnRate) {
      spawnTarget(ctx, state, settings, undefined, settings.mode === 'precise' ? diff.targetSize * 0.72 : diff.targetSize)
      state.lastSpawn = now
    }
  } else if (settings.mode === 'speed') {
    if (alive < 4 && now - state.lastSpawn > diff.spawnRate) {
      spawnTarget(ctx, state, settings)
      state.lastSpawn = now
    }
  } else if (settings.mode === 'spiders') {
    if (alive < 5 && now - state.lastSpawn > diff.spawnRate) {
      spawnTarget(ctx, state, settings)
      state.lastSpawn = now
    }
  } else if (settings.mode === 'tracking') {
    while (state.targets.filter(t => !t.hit && !t.expired).length < 2) {
      spawnTarget(ctx, state, settings)
    }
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

    if (t.type === 'tracking') {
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

    if (t.shrinkStart) {
      const p = (now - t.shrinkStart) / t.life
      const scale = Math.max(0, 1 - p)
      t.group.scale.setScalar(scale)
      t.radius = t.maxRadius * scale
      if (scale <= 0.05) t.expired = true
    } else if (t.type !== 'tracking' && now - t.born > t.life) {
      t.expired = true
    }
  }

  removeExpiredTargets(ctx, state)

  // 网格模式：全部命中后立即刷新
  if (settings.mode === 'grid' && state.targets.length === 0) {
    spawnGrid(ctx, state, settings)
  }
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
