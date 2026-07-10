import * as THREE from 'three'
import { disposeObject } from './utils.js'

/**
 * 命中爆炸粒子效果
 */
export function spawnHitBurst(ctx, state, position, scoreText) {
  const colors = [0xef4444, 0xf59e0b, 0x00d9ff, 0xffffff]
  for (let i = 0; i < 18; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 1 })
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.045 + Math.random() * 0.04, 8, 8), mat)
    mesh.position.copy(position)
    ctx.particleGroup.add(mesh)
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.15, Math.random() - 0.5).normalize()
    state.particles.push({
      mesh,
      velocity: dir.multiplyScalar(2 + Math.random() * 4),
      life: 0.55 + Math.random() * 0.35,
      maxLife: 0.9,
    })
  }
  createScoreSprite(ctx, state, position, `+${scoreText}`)
}

/**
 * 分数浮字 sprite
 */
export function createScoreSprite(ctx, state, position, text) {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 64
  const ctx2d = c.getContext('2d')
  ctx2d.font = 'bold 34px Segoe UI, sans-serif'
  ctx2d.textAlign = 'center'
  ctx2d.textBaseline = 'middle'
  ctx2d.fillStyle = '#00d9ff'
  ctx2d.shadowColor = 'rgba(0,217,255,.7)'
  ctx2d.shadowBlur = 12
  ctx2d.fillText(text, 64, 32)

  const texture = new THREE.CanvasTexture(c)
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })
  const sprite = new THREE.Sprite(mat)
  sprite.position.copy(position).add(new THREE.Vector3(0, 0.62, 0))
  sprite.scale.set(1.2, 0.6, 1)
  ctx.particleGroup.add(sprite)
  state.particles.push({
    mesh: sprite,
    velocity: new THREE.Vector3(0, 1.2, 0),
    life: 0.8,
    maxLife: 0.8,
    isSprite: true,
  })
}

/**
 * 枪口射线（命中/未命中不同颜色）
 */
export function spawnMuzzleRay(ctx, state, hit) {
  const material = new THREE.LineBasicMaterial({
    color: hit ? 0x00d9ff : 0x64748b,
    transparent: true,
    opacity: hit ? 0.82 : 0.42,
  })
  const from = ctx.camera.position.clone()
  const dir = new THREE.Vector3()
  ctx.camera.getWorldDirection(dir)
  const to = from.clone().add(dir.multiplyScalar(15))
  const geometry = new THREE.BufferGeometry().setFromPoints([from, to])
  const line = new THREE.Line(geometry, material)
  ctx.particleGroup.add(line)
  state.particles.push({
    mesh: line,
    velocity: new THREE.Vector3(),
    life: 0.08,
    maxLife: 0.08,
  })
}

/**
 * 每帧更新粒子：移动、重力、淡出、清理
 */
export function updateParticles(ctx, state, dt) {
  for (const p of state.particles) {
    p.life -= dt
    p.mesh.position.addScaledVector(p.velocity, dt)
    if (!p.isSprite && p.velocity.y !== 0) p.velocity.y -= 3.2 * dt
    const alpha = Math.max(0, p.life / p.maxLife)
    if (p.mesh.material) p.mesh.material.opacity = alpha
  }
  state.particles = state.particles.filter(p => {
    if (p.life > 0) return true
    ctx.particleGroup.remove(p.mesh)
    disposeObject(p.mesh)
    return false
  })
}

/**
 * 清除所有粒子
 */
export function clearParticles(ctx, state) {
  if (!ctx.particleGroup) return
  state.particles.forEach(p => {
    ctx.particleGroup.remove(p.mesh)
    disposeObject(p.mesh)
  })
  state.particles = []
}
