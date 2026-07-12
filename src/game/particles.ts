import * as THREE from 'three'
import { PARTICLES } from './constants'
import type { Ctx, GameState, Particle } from '../types'

const _particleGeo = new THREE.SphereGeometry(1, 8, 8)

const _spherePool: Particle[] = []

function acquireSphere(ctx: Ctx): Particle {
  let p: Particle
  if (_spherePool.length > 0) {
    p = _spherePool.pop()!
    p.mesh.visible = true
  } else {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
    const mesh = new THREE.Mesh(_particleGeo, mat)
    p = { mesh, mat, velocity: new THREE.Vector3(), life: 0, maxLife: 0, isSprite: false }
  }
  ctx.particleGroup.add(p.mesh)
  return p
}

function releaseParticle(ctx: Ctx, p: Particle): void {
  ctx.particleGroup.remove(p.mesh)
  p.mesh.visible = false
  _spherePool.push(p)
}

const _linePool: Array<{ line: THREE.Line; geo: THREE.BufferGeometry; mat: THREE.LineBasicMaterial }> = []

function acquireLine(ctx: Ctx, from: THREE.Vector3, to: THREE.Vector3, color: number, opacity: number) {
  let item: { line: THREE.Line; geo: THREE.BufferGeometry; mat: THREE.LineBasicMaterial }
  if (_linePool.length > 0) {
    item = _linePool.pop()!
    item.mat.color.setHex(color)
    item.mat.opacity = opacity
    const pos = item.geo.attributes.position
    pos.setXYZ(0, from.x, from.y, from.z)
    pos.setXYZ(1, to.x, to.y, to.z)
    pos.needsUpdate = true
    item.line.visible = true
  } else {
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity })
    const geo = new THREE.BufferGeometry().setFromPoints([from, to])
    const line = new THREE.Line(geo, mat)
    item = { line, geo, mat }
  }
  ctx.particleGroup.add(item.line)
  return item
}

const _spritePool: Array<{ sprite: THREE.Sprite; canvas: HTMLCanvasElement; ctx2d: CanvasRenderingContext2D; texture: THREE.CanvasTexture; mat: THREE.SpriteMaterial }> = []
const SPRITE_CANVAS_SIZE = 128

function acquireSprite(ctx: Ctx, text: string) {
  let item: { sprite: THREE.Sprite; canvas: HTMLCanvasElement; ctx2d: CanvasRenderingContext2D; texture: THREE.CanvasTexture; mat: THREE.SpriteMaterial }
  if (_spritePool.length > 0) {
    item = _spritePool.pop()!
    item.sprite.visible = true
  } else {
    const canvas = document.createElement('canvas')
    canvas.width = SPRITE_CANVAS_SIZE
    canvas.height = SPRITE_CANVAS_SIZE / 2
    const ctx2d = canvas.getContext('2d')!
    const texture = new THREE.CanvasTexture(canvas)
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })
    const sprite = new THREE.Sprite(mat)
    item = { sprite, canvas, ctx2d, texture, mat }
  }

  const c = item.canvas
  const ctx2d = item.ctx2d
  ctx2d.clearRect(0, 0, c.width, c.height)
  ctx2d.font = 'bold 34px Segoe UI, sans-serif'
  ctx2d.textAlign = 'center'
  ctx2d.textBaseline = 'middle'
  ctx2d.fillStyle = '#00d9ff'
  ctx2d.shadowColor = 'rgba(0,217,255,.7)'
  ctx2d.shadowBlur = 12
  ctx2d.fillText(text, c.width / 2, c.height / 2)
  item.texture.needsUpdate = true

  ctx.particleGroup.add(item.sprite)
  return item
}

const _tmpUp = new THREE.Vector3(0, 0.62, 0)
const _tmpVel = new THREE.Vector3(0, 1.2, 0)
const _tmpDir = new THREE.Vector3()
const _tmpTo = new THREE.Vector3()
const _zeroVec = new THREE.Vector3()

export function spawnHitBurst(ctx: Ctx, state: GameState, position: THREE.Vector3, scoreText: number): void {
  const colors = [0xef4444, 0xf59e0b, 0x00d9ff, 0xffffff]
  for (let i = 0; i < PARTICLES.HIT_BURST_COUNT; i++) {
    const p = acquireSphere(ctx)
    const size = PARTICLES.HIT_BURST_MIN_SIZE + Math.random() * (PARTICLES.HIT_BURST_MAX_SIZE - PARTICLES.HIT_BURST_MIN_SIZE)
    p.mesh.position.copy(position)
    p.mesh.scale.setScalar(size)
    p.mat!.color.setHex(colors[i % colors.length])
    p.mat!.opacity = 1

    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.15, Math.random() - 0.5).normalize()
    p.velocity.copy(dir).multiplyScalar(PARTICLES.HIT_BURST_MIN_SPEED + Math.random() * (PARTICLES.HIT_BURST_MAX_SPEED - PARTICLES.HIT_BURST_MIN_SPEED))
    p.life = PARTICLES.HIT_BURST_MIN_LIFE + Math.random() * PARTICLES.HIT_BURST_LIFE_RANGE
    p.maxLife = PARTICLES.HIT_BURST_MAX_LIFE
    p.isSprite = false
    state.particles.push(p)
  }

  const sprite = acquireSprite(ctx, `+${scoreText}`)
  sprite.sprite.position.copy(position).add(_tmpUp)
  sprite.sprite.scale.set(PARTICLES.SPRITE_SCALE, 0.6, 1)
  state.particles.push({
    mesh: sprite.sprite,
    _item: sprite,
    velocity: _tmpVel,
    life: PARTICLES.SPRITE_LIFE,
    maxLife: PARTICLES.SPRITE_LIFE,
    isSprite: true,
  })
}

export function spawnMuzzleRay(ctx: Ctx, state: GameState, hit: boolean): void {
  const color = hit ? 0x00d9ff : 0x64748b
  const opacity = hit ? 0.82 : 0.42

  const from = ctx.camera.position
  ctx.camera.getWorldDirection(_tmpDir)
  _tmpTo.copy(from).addScaledVector(_tmpDir, PARTICLES.MUZZLE_LENGTH)

  const item = acquireLine(ctx, from, _tmpTo, color, opacity)
  state.particles.push({
    mesh: item.line,
    _item: item,
    velocity: _zeroVec,
    life: PARTICLES.MUZZLE_LIFE,
    maxLife: PARTICLES.MUZZLE_LIFE,
  })
}

export function updateParticles(ctx: Ctx, state: GameState, dt: number): void {
  for (const p of state.particles) {
    p.life -= dt
    p.mesh.position.addScaledVector(p.velocity, dt)
    if (!p.isSprite && p.velocity.y !== 0) p.velocity.y -= PARTICLES.GRAVITY * dt
    const alpha = Math.max(0, p.life / p.maxLife)
    if (p._item) {
      ;(p._item.mat as THREE.Material).opacity = alpha
    } else if (p.mat) {
      p.mat.opacity = alpha
    }
  }
  state.particles = state.particles.filter(p => {
    if (p.life > 0) return true
    if (p.isSprite) {
      ctx.particleGroup.remove(p.mesh)
      p.mesh.visible = false
      _spritePool.push(p._item as typeof _spritePool[0])
    } else if (p._item) {
      ctx.particleGroup.remove(p.mesh)
      p.mesh.visible = false
      _linePool.push(p._item as typeof _linePool[0])
    } else {
      releaseParticle(ctx, p)
    }
    return false
  })
}

export function clearParticles(ctx: Ctx, state: GameState): void {
  if (!ctx.particleGroup) return
  state.particles.forEach(p => {
    ctx.particleGroup.remove(p.mesh)
    p.mesh.visible = false
    if (p.isSprite) {
      _spritePool.push(p._item as typeof _spritePool[0])
    } else if (p._item) {
      _linePool.push(p._item as typeof _linePool[0])
    } else {
      _spherePool.push(p)
    }
  })
  state.particles = []
}

export function disposeAllParticlePools(): void {
  _spherePool.length = 0
  _linePool.length = 0

  for (const item of _spritePool) {
    item.texture.dispose()
    item.mat.dispose()
  }
  _spritePool.length = 0

  _particleGeo.dispose()
}
