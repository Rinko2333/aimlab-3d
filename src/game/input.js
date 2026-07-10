import { updateCamera } from './camera.js'
import { handleResize } from './renderer.js'

/**
 * 注册所有输入事件监听器
 * @param {Object} ctx - Three.js 共享上下文
 * @param {Object} engine - GameEngine 实例（提供 state/settings/shoot/exitToMenu/callbacks）
 */
export function setupInput(ctx, engine) {
  const onMouseMove = (e) => {
    if (!engine.state.playing) return
    ctx.yaw -= e.movementX * engine.settings.sensitivity
    ctx.pitch -= e.movementY * engine.settings.sensitivity
    updateCamera(ctx)
  }

  const onMouseDown = (e) => {
    if (e.button !== 0) return
    if (!engine.state.playing) return
    e.preventDefault()
    engine.shoot()
  }

  const onPointerLockChange = () => {
    const locked = document.pointerLockElement === ctx.canvas
    if (engine.callbacks?.onPointerLockChange) {
      engine.callbacks.onPointerLockChange(locked)
    }
  }

  const onKeyDown = (e) => {
    if (e.key === 'Escape' && engine.state.playing) {
      engine.exitToMenu()
    }
  }

  const onResize = () => handleResize(ctx)

  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mousedown', onMouseDown, true)
  document.addEventListener('pointerlockchange', onPointerLockChange)
  document.addEventListener('keydown', onKeyDown)
  window.addEventListener('resize', onResize)

  // 保存引用以便卸载
  ctx._handlers = { onMouseMove, onMouseDown, onPointerLockChange, onKeyDown, onResize }
}

/**
 * 移除所有输入事件监听器
 */
export function teardownInput(ctx) {
  if (!ctx._handlers) return
  const h = ctx._handlers
  document.removeEventListener('mousemove', h.onMouseMove)
  document.removeEventListener('mousedown', h.onMouseDown, true)
  document.removeEventListener('pointerlockchange', h.onPointerLockChange)
  document.removeEventListener('keydown', h.onKeyDown)
  window.removeEventListener('resize', h.onResize)
  ctx._handlers = null
}
