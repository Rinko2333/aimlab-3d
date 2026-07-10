import { updateCamera } from './camera.js'
import { handleResize } from './renderer.js'
import { SENSITIVITY_BASE } from './constants.js'

/**
 * 注册所有输入事件监听器
 * @param {Object} ctx - Three.js 共享上下文
 * @param {Object} engine - GameEngine 实例
 */
export function setupInput(ctx, engine) {
  const onMouseMove = (e) => {
    if (!engine.state.playing || engine.state.paused) return
    const sens = SENSITIVITY_BASE * engine.settings.sensitivity
    ctx.yaw -= e.movementX * sens
    ctx.pitch -= e.movementY * sens
    updateCamera(ctx)
  }

  const onMouseDown = (e) => {
    if (e.button !== 0) return
    if (!engine.state.playing || engine.state.paused) return
    e.preventDefault()
    // 如果未锁定鼠标，尝试重新锁定（同时继续射击）
    if (!engine._isLocked()) {
      engine._lockPointer()
    }
    ctx.isHolding = true
    engine.state.isHolding = true
    // Tracking 模式不执行点击射击，由 onTick 持续检测
    if (engine.settings.mode !== 'tracking') {
      engine.shoot()
    }
  }

  const onMouseUp = (e) => {
    if (e.button !== 0) return
    ctx.isHolding = false
    if (engine.state) engine.state.isHolding = false
  }

  const onPointerLockChange = () => {
    const locked = engine._isLocked()
    if (engine.callbacks?.onPointerLockChange) {
      engine.callbacks.onPointerLockChange(locked)
    }
    // 失去锁定时自动暂停（仅在游戏中且未已暂停）
    if (!locked && engine.state.playing && !engine.state.paused) {
      engine.pause()
    }
  }

  const onKeyDown = (e) => {
    if (!engine.state.playing) return

    if (e.key === 'Escape') {
      e.preventDefault()
      if (engine.state.paused) {
        engine.resume()
      } else {
        engine.pause()
      }
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault()
      engine.restart()
    }
  }

  const onResize = () => handleResize(ctx)

  const onFullscreenChange = () => handleResize(ctx)

  const onVisibilityChange = () => {
    if (document.hidden && engine.state.playing && !engine.state.paused) {
      engine.pause()
    }
  }

  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mousedown', onMouseDown, true)
  document.addEventListener('mouseup', onMouseUp)
  document.addEventListener('pointerlockchange', onPointerLockChange)
  document.addEventListener('keydown', onKeyDown)
  window.addEventListener('resize', onResize)
  document.addEventListener('fullscreenchange', onFullscreenChange)
  document.addEventListener('visibilitychange', onVisibilityChange)

  ctx._handlers = {
    onMouseMove, onMouseDown, onMouseUp, onPointerLockChange,
    onKeyDown, onResize, onFullscreenChange, onVisibilityChange,
  }
}

/**
 * 移除所有输入事件监听器
 */
export function teardownInput(ctx) {
  if (!ctx._handlers) return
  const h = ctx._handlers
  document.removeEventListener('mousemove', h.onMouseMove)
  document.removeEventListener('mousedown', h.onMouseDown, true)
  document.removeEventListener('mouseup', h.onMouseUp)
  document.removeEventListener('pointerlockchange', h.onPointerLockChange)
  document.removeEventListener('keydown', h.onKeyDown)
  window.removeEventListener('resize', h.onResize)
  document.removeEventListener('fullscreenchange', h.onFullscreenChange)
  document.removeEventListener('visibilitychange', h.onVisibilityChange)
  ctx._handlers = null
}
