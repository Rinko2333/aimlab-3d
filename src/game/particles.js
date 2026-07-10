import * as THREE from 'three'

/* ============================================================ *\
 *  共享几何体
\* ============================================================ */
const _particleGeo = new THREE.SphereGeometry(1, 8, 8)

/* ============================================================ *\
 *  粒子对象池：球体粒子
\* ============================================================ */
const _spherePool = []

function acquireSphere(ctx) {
  let p
  if (_spherePool.length > 0) {
    p = _spherePool.pop()
    p.mesh.visible = true
  } else {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1 })
    const mesh = new THREE.Mesh(_particleGeo, mat)
    p = { mesh, mat, velocity: new THREE.Vector3(), life: 0, maxLife: 0, isSprite: false }
  }
  ctx.particleGroup.add(p.mesh)
  return p
}

function releaseParticle(ctx, p) {
  ctx.particleGroup.remove(p.mesh)
  p.mesh.visible = false
  _spherePool.push(p)
}

/* ============================================================ *\
 *  射线对象池
\* ============================================================ */
const _linePool = []

function acquireLine(ctx, from, to, color, opacity) {
  let item
  if (_linePool.length > 0) {
    item = _linePool.pop()
    item.mat.color.setHex(color)
    item.mat.opacity = opacity
    // 更新几何体顶点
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

/* ============================================================ *\
 *  分数浮字对象池
\* ============================================================ */
const _spritePool = []
const SPRITE_CANVAS_SIZE = 128

function acquireSprite(ctx, text) {
  let item
  if (_spritePool.length > 0) {
    item = _spritePool.pop()
    item.sprite.visible = true
  } else {
    const canvas = document.createElement('canvas')
    canvas.width = SPRITE_CANVAS_SIZE
    canvas.height = SPRITE_CANVAS_SIZE / 2
    const ctx2d = canvas.getContext('2d')
    const texture = new THREE.CanvasTexture(canvas)
    const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false })
    const sprite = new THREE.Sprite(mat)
    item = { sprite, canvas, ctx2d, texture, mat }
  }

  // 重绘文字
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

/* ============================================================ *\
 *  公共接口
\* ============================================================ */

/**
 * 命中爆炸粒子效果
 */
export function spawnHitBurst(ctx, state, position, scoreText) {
  const colors = [0xef4444, 0xf59e0b, 0x00d9ff, 0xffffff]
  for (let i = 0; i < 18; i++) {
    const p = acquireSphere(ctx)
    const size = 0.045 + Math.random() * 0.04
    p.mesh.position.copy(position)
    p.mesh.scale.setScalar(size)
    p.mat.color.setHex(colors[i % colors.length])
    p.mat.opacity = 1

    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.15, Math.random() - 0.5).normalize()
    p.velocity.copy(dir).multiplyScalar(2 + Math.random() * 4)
    p.life = 0.55 + Math.random() * 0.35
    p.maxLife = 0.9
    p.isSprite = false
    state.particles.push(p)
  }

  // 分数浮字
  const sprite = acquireSprite(ctx, `+${scoreText}`)
  sprite.sprite.position.copy(position).add(_tmpUp)
  sprite.sprite.scale.set(1.2, 0.6, 1)
  state.particles.push({
    mesh: sprite.sprite,
    _item: sprite,
    velocity: _tmpVel,
    life: 0.8,
    maxLife: 0.8,
    isSprite: true,
  })
}

// 预分配的临时向量
const _tmpUp = new THREE.Vector3(0, 0.62, 0)
const _tmpVel = new THREE.Vector3(0, 1.2, 0)
const _tmpDir = new THREE.Vector3()
const _tmpTo = new THREE.Vector3()

/**
 * 枪口射线（命中/未命中不同颜色）
 */
export function spawnMuzzleRay(ctx, state, hit) {
  const color = hit ? 0x00d9ff : 0x64748b
  const opacity = hit ? 0.82 : 0.42

  const from = ctx.camera.position
  ctx.camera.getWorldDirection(_tmpDir)
  _tmpTo.copy(from).addScaledVector(_tmpDir, 15)

  const item = acquireLine(ctx, from, _tmpTo, color, opacity)
  state.particles.push({
    mesh: item.line,
    _item: item,
    velocity: _zeroVec,
    life: 0.08,
    maxLife: 0.08,
  })
}

const _zeroVec = new THREE.Vector3()

/**
 * 每帧更新粒子：移动、重力、淡出、清理
 */
export function updateParticles(ctx, state, dt) {
  for (const p of state.particles) {
    p.life -= dt
    p.mesh.position.addScaledVector(p.velocity, dt)
    if (!p.isSprite && p.velocity.y !== 0) p.velocity.y -= 3.2 * dt
    const alpha = Math.max(0, p.life / p.maxLife)
    // 三种粒子类型：sprite (isSprite)、line (_item)、sphere (mat)
    if (p._item) {
      p._item.mat.opacity = alpha
    } else {
      p.mat.opacity = alpha
    }
  }
  state.particles = state.particles.filter(p => {
    if (p.life > 0) return true
    if (p.isSprite) {
      // 回收 sprite
      ctx.particleGroup.remove(p.mesh)
      p.mesh.visible = false
      _spritePool.push(p._item)
    } else if (p._item) {
      // 回收 line
      ctx.particleGroup.remove(p.mesh)
      p.mesh.visible = false
      _linePool.push(p._item)
    } else {
      // 回收 sphere
      releaseParticle(ctx, p)
    }
    return false
  })
}

/**
 * 清除所有粒子（回收到池）
 */
export function clearParticles(ctx, state) {
  if (!ctx.particleGroup) return
  state.particles.forEach(p => {
    ctx.particleGroup.remove(p.mesh)
    p.mesh.visible = false
    if (p.isSprite) {
      _spritePool.push(p._item)
    } else if (p._item) {
      _linePool.push(p._item)
    } else {
      _spherePool.push(p)
    }
  })
  state.particles = []
}

/**
 * 销毁所有缓存（引擎销毁时调用）
 */
export function disposeAllParticlePools() {
  // 清空池
  _spherePool.length = 0
  _linePool.length = 0

  // 释放 sprite 池中的纹理和画布
  for (const item of _spritePool) {
    item.texture.dispose()
    item.mat.dispose()
  }
  _spritePool.length = 0

  // 释放共享几何体
  _particleGeo.dispose()
}
