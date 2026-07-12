import { updateCamera } from './camera'
import { handleResize } from './renderer'
import { SENSITIVITY_BASE } from './constants'
import type { Ctx, GameState, Settings, EngineCallbacks } from '../types'

interface EngineLike {
  state: GameState
  settings: Settings
  callbacks?: EngineCallbacks
  pause(): void
  resume(): void
  restart(): void
  shoot(): void
}

export function setupInput(ctx: Ctx, engine: EngineLike): void {
  const onMouseMove = (e: MouseEvent) => {
    if (!engine.state.playing || engine.state.paused) return
    const sens = SENSITIVITY_BASE * engine.settings.sensitivity
    ctx.yaw -= e.movementX * sens
    ctx.pitch -= e.movementY * sens
    updateCamera(ctx)
  }

  const onMouseDown = (e: MouseEvent) => {
    if (e.button !== 0) return
    if (!engine.state.playing || engine.state.paused) return
    e.preventDefault()
    if (document.pointerLockElement !== ctx.canvas) {
      ctx.canvas.requestPointerLock?.()
    }
    ctx.isHolding = true
    engine.state.isHolding = true
    if (engine.settings.mode !== 'tracking') {
      engine.shoot()
    }
  }

  const onMouseUp = (e: MouseEvent) => {
    if (e.button !== 0) return
    ctx.isHolding = false
    if (engine.state) engine.state.isHolding = false
  }

  const onPointerLockChange = () => {
    const locked = document.pointerLockElement === ctx.canvas
    if (engine.callbacks?.onPointerLockChange) {
      engine.callbacks.onPointerLockChange(locked)
    }
    if (!locked && engine.state.playing && !engine.state.paused) {
      engine.pause()
    }
  }

  const onKeyDown = (e: KeyboardEvent) => {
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

  let resizeRaf = 0
  const onResize = () => {
    if (resizeRaf) cancelAnimationFrame(resizeRaf)
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0
      handleResize(ctx)
    })
  }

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
  document.addEventListener('visibilitychange', onVisibilityChange)

  ctx._handlers = {
    onMouseMove: onMouseMove as EventListener,
    onMouseDown: onMouseDown as EventListener,
    onMouseUp: onMouseUp as EventListener,
    onPointerLockChange: onPointerLockChange as EventListener,
    onKeyDown: onKeyDown as EventListener,
    onResize: onResize as EventListener,
    onVisibilityChange: onVisibilityChange as EventListener,
  }
}

export function teardownInput(ctx: Ctx): void {
  if (!ctx._handlers) return
  const h = ctx._handlers
  document.removeEventListener('mousemove', h.onMouseMove)
  document.removeEventListener('mousedown', h.onMouseDown, true)
  document.removeEventListener('mouseup', h.onMouseUp)
  document.removeEventListener('pointerlockchange', h.onPointerLockChange)
  document.removeEventListener('keydown', h.onKeyDown)
  window.removeEventListener('resize', h.onResize)
  document.removeEventListener('visibilitychange', h.onVisibilityChange)
  ctx._handlers = undefined
}
