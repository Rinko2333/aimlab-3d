import * as THREE from 'three'
import { randomTargetPosition } from './utils'
import { ARENA_BOUNDS } from './constants'
import type { Ctx, GameState, Settings, Target, TargetSpawnOpts } from '../types'

const COLOR_ACTIVE = 0x22c55e
const COLOR_ACTIVE_EMISSIVE = 0x0a3d1a
const COLOR_NORMAL = 0xef4444
const COLOR_NORMAL_EMISSIVE = 0x55070d
const COLOR_RING_NORMAL = 0x00d9ff
const COLOR_RING_ACTIVE = 0x22c55e

const _geoCache = new Map<string, THREE.BufferGeometry>()

function getSphereGeo(radius: number, ws: number, hs: number): THREE.BufferGeometry {
  const key = `s_${radius.toFixed(3)}_${ws}_${hs}`
  let geo = _geoCache.get(key)
  if (!geo) {
    geo = new THREE.SphereGeometry(radius, ws, hs)
    _geoCache.set(key, geo)
  }
  return geo
}

function getTorusGeo(outerR: number, tubeR: number, rs: number, ts: number): THREE.BufferGeometry {
  const key = `t_${outerR.toFixed(3)}_${tubeR.toFixed(3)}_${rs}_${ts}`
  let geo = _geoCache.get(key)
  if (!geo) {
    geo = new THREE.TorusGeometry(outerR, tubeR, rs, ts)
    _geoCache.set(key, geo)
  }
  return geo
}

const _pool: Target[] = []

function acquireTarget(_ctx: Ctx, radius: number): Target {
  let t: Target
  if (_pool.length > 0) {
    t = _pool.pop()!
    t.body.geometry = getSphereGeo(radius, 32, 24)
    t.core.geometry = getSphereGeo(radius * 0.34, 24, 16)
    t.ring.geometry = getTorusGeo(radius * 1.0, radius * 0.035, 12, 72)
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
    const ring = new THREE.Mesh(getTorusGeo(radius * 1.0, radius * 0.035, 12, 72), ringMat)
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

  t.bodyMat.color.setHex(COLOR_NORMAL)
  t.bodyMat.emissive.setHex(COLOR_NORMAL_EMISSIVE)
  t.ringMat.color.setHex(COLOR_RING_NORMAL)
  t.ringMat.opacity = 0.32

  return t
}

function releaseTarget(ctx: Ctx, t: Target): void {
  t.group.visible = false
  ctx.targetGroup.remove(t.group)
  _pool.push(t)
}

export function spawnTarget(ctx: Ctx, state: GameState, settings: Settings, pos?: THREE.Vector3, opts: TargetSpawnOpts = {}): void {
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
  state.aliveCount++
}

export function setTargetHighlight(t: Target | undefined, active: boolean): void {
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

export function setTrackingFeedback(t: Target | undefined, onTarget: boolean): void {
  if (!t || t.type !== 'tracking') return
  if (onTarget) {
    t.bodyMat.emissive.setHex(0x0a4d1a)
    t.bodyMat.color.setHex(0x22c55e)
  } else {
    t.bodyMat.emissive.setHex(COLOR_NORMAL_EMISSIVE)
    t.bodyMat.color.setHex(COLOR_NORMAL)
  }
}

export function updateTargets(ctx: Ctx, state: GameState, _settings: Settings, now: number, dt: number): void {
  const bounds = ARENA_BOUNDS

  for (const t of state.targets) {
    if (t.hit || t.expired) continue
    t.group.lookAt(ctx.camera.position)
    t.group.rotation.z += now * 0.0008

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

function removeExpiredTargets(ctx: Ctx, state: GameState): void {
  state.targets = state.targets.filter(t => {
    if (!t.expired) return true
    releaseTarget(ctx, t)
    state.aliveCount--
    state.combo = 0
    return false
  })
}

export function clearTargets(ctx: Ctx, state: GameState): void {
  if (!ctx.targetGroup) return
  state.targets.forEach(t => releaseTarget(ctx, t))
  state.targets = []
  state.aliveCount = 0
}

export function releaseHitTarget(ctx: Ctx, state: GameState, t: Target): void {
  t.hit = true
  ctx.targetGroup.remove(t.group)
  t.group.visible = false
  _pool.push(t)
  state.targets = state.targets.filter(item => item !== t)
  state.aliveCount--
}

export function disposeAllTargetPools(): void {
  _pool.length = 0
  for (const geo of _geoCache.values()) geo.dispose()
  _geoCache.clear()
}
