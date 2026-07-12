import { freshState } from './state'
import { DEFAULT_SETTINGS, STATS_NOTIFY_INTERVAL } from './constants'
import { MODE_MAP } from './modes'
import { initRenderer, handleResize } from './renderer'
import { buildArena } from './arena'
import { resetView } from './camera'
import { setupInput, teardownInput } from './input'
import { spawnTarget, updateTargets, clearTargets, setTargetHighlight, setTrackingFeedback, disposeAllTargetPools } from './targets'
import { shoot as doShoot, notifyStats, computeFinalStats, recordTimeline } from './scoring'
import { updateParticles, clearParticles, disposeAllParticlePools } from './particles'
import { sound } from './audio'
import type { Ctx, Settings, EngineCallbacks, Mode, ModeApi } from '../types'

export class GameEngine {
  canvas: HTMLCanvasElement
  callbacks: EngineCallbacks
  ctx: Ctx
  state: ReturnType<typeof freshState>
  settings: Settings
  _loopBound: (now: number) => void
  _countdownTimer: ReturnType<typeof setTimeout> | null
  _rafId: number | null
  _pauseTime: number
  _mode: Mode | undefined
  _api: ModeApi | undefined

  _fps: number
  _avgFrameTime: number
  _statsAccumulator: number

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks = {}) {
    this.canvas = canvas
    this.callbacks = callbacks
    this.ctx = {} as Ctx // init() 前为占位对象，init() 后填充全部 Three.js 资源
    this.state = freshState()
    this.settings = { ...DEFAULT_SETTINGS }
    this._loopBound = this._loop.bind(this)
    this._countdownTimer = null
    this._rafId = null
    this._pauseTime = 0
    this._mode = undefined
    this._api = undefined

    this._fps = 0
    this._avgFrameTime = 0
    this._statsAccumulator = 0
  }

  init(): boolean {
    try {
      initRenderer(this.ctx, this.canvas)
    } catch (e) {
      this.callbacks.onError?.('WebGL 不可用：' + ((e as Error).message || e))
      return false
    }
    buildArena(this.ctx)
    this.ctx.cameraDistance = this.settings.cameraDistance
    resetView(this.ctx, this.settings.cameraDistance)
    setupInput(this.ctx, this)
    sound.init()
    this._renderPreview()
    return true
  }

  updateSettings(settings: Settings): void {
    this.settings = { ...settings }
    this.ctx.cameraDistance = settings.cameraDistance
    sound.setSfxVolume(settings.sfxVolume)
    sound.setBgmVolume(settings.bgmVolume)
    sound.setEnabled(settings.soundEnabled)
    if (!this.state.playing) {
      resetView(this.ctx, settings.cameraDistance)
      this._renderPreview()
    }
  }

  toggleFps(): void {
    this.settings.showFps = !this.settings.showFps
    this.callbacks.onSettingsChange?.({ ...this.settings })
  }

  startGame(settings: Settings): void {
    this.settings = { ...settings }
    this.ctx.cameraDistance = settings.cameraDistance
    sound.setSfxVolume(settings.sfxVolume)
    sound.setBgmVolume(settings.bgmVolume)
    sound.setEnabled(settings.soundEnabled)
    clearTargets(this.ctx, this.state)
    clearParticles(this.ctx, this.state)
    this.state = freshState(settings.mode)
    resetView(this.ctx, settings.cameraDistance)
    handleResize(this.ctx)

    this.canvas.requestPointerLock?.()
    sound.startBgm()
    this._countdown(3)
  }

  _countdown(n: number): void {
    sound.playCountdown(n)
    if (n > 0) {
      this.callbacks.onCountdown?.(n)
      this._countdownTimer = setTimeout(() => this._countdown(n - 1), 700)
    } else if (n === 0) {
      this.callbacks.onCountdown?.('GO')
      this._countdownTimer = setTimeout(() => this._countdown(-1), 600)
    } else {
      this._countdownTimer = null
      this.callbacks.onCountdown?.(null)
      this._beginGame()
    }
  }

  _beginGame(): void {
    this.state = freshState(this.settings.mode)
    this.state.playing = true
    this.state.startTime = performance.now()
    this.state.timeLeft = this.settings.duration
    this.ctx.clock.getDelta()
    this.ctx.lastFrame = performance.now()
    this._avgFrameTime = 0
    this._statsAccumulator = 0

    this._mode = MODE_MAP[this.settings.mode]
    this._api = this._createApi()

    this.callbacks.onGameStart?.()
    notifyStats(this.state, this.callbacks, this._mode, { fps: this._fps })

    this._mode?.init?.(this.ctx, this.state, this.settings, this._api)

    this._rafId = requestAnimationFrame(this._loopBound)
  }

  _loop(now: number): void {
    if (!this.state.playing || this.state.paused) return
    const dt = Math.min(0.05, (now - this.ctx.lastFrame) / 1000)
    this.ctx.lastFrame = now

    if (this._avgFrameTime === 0) {
      this._avgFrameTime = dt
    } else {
      this._avgFrameTime = this._avgFrameTime * 0.9 + dt * 0.1
    }
    this._fps = this._avgFrameTime > 0 ? Math.round(1 / this._avgFrameTime) : 0

    if (this.settings.duration === 0) {
      this.state.timeLeft = (now - this.state.startTime) / 1000
    } else {
      this.state.timeLeft = this.settings.duration - (now - this.state.startTime) / 1000
      if (this.state.timeLeft <= 0) {
        this.state.timeLeft = 0
        notifyStats(this.state, this.callbacks, this._mode, { fps: this._fps })
        this._endGame()
        return
      }
    }

    recordTimeline(this.state, now, this._mode)

    this._mode?.onTick?.(this.ctx, this.state, this.settings, now, dt, this._api!)

    if (this.settings.mode === 'tracking') {
      for (const t of this.state.targets) {
        if (!t.hit && !t.expired) setTrackingFeedback(t, this.state.trackingOnTargetFrame)
      }
    }

    updateTargets(this.ctx, this.state, this.settings, now, dt)
    updateParticles(this.ctx, this.state, dt)

    if (this.state.shouldEndGame) {
      this._endGame()
      return
    }

    if (this.state.timeLeft < 5 && this.state.timeLeft > 0 && this.settings.duration > 0) {
      sound.playHeartbeat(this.state.timeLeft)
    }

    this.ctx.renderer.render(this.ctx.scene, this.ctx.camera)

    this._statsAccumulator += dt
    if (this._statsAccumulator >= STATS_NOTIFY_INTERVAL) {
      notifyStats(this.state, this.callbacks, this._mode, { fps: this._fps })
      this._statsAccumulator = 0
    }

    this._rafId = requestAnimationFrame(this._loopBound)
  }

  pause(): void {
    if (!this.state.playing || this.state.paused) return
    this.state.paused = true
    this.ctx.isHolding = false
    this.state.isHolding = false
    this._pauseTime = performance.now()
    if (this._rafId) {
      cancelAnimationFrame(this._rafId)
      this._rafId = null
    }
    document.exitPointerLock?.()
    this.callbacks.onPause?.()
  }

  resume(): void {
    if (!this.state.playing || !this.state.paused) return
    this.state.paused = false
    const pauseDuration = performance.now() - this._pauseTime
    this.state.startTime += pauseDuration
    this.ctx.lastFrame = performance.now()
    this.canvas.requestPointerLock?.()
    this._rafId = requestAnimationFrame(this._loopBound)
    this.callbacks.onResume?.()
  }

  restart(): void {
    this.state.playing = false
    this.state.paused = false
    if (this._countdownTimer) {
      clearTimeout(this._countdownTimer)
      this._countdownTimer = null
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId)
      this._rafId = null
    }
    clearTargets(this.ctx, this.state)
    clearParticles(this.ctx, this.state)
    this.startGame(this.settings)
  }

  _endGame(): void {
    this.state.playing = false
    this.ctx.isHolding = false
    this.state.isHolding = false
    document.exitPointerLock?.()

    const finalStats = computeFinalStats(this.state, this.settings, this._mode)
    sound.playGrade(finalStats.grade)
    sound.stopBgm()
    clearTargets(this.ctx, this.state)
    clearParticles(this.ctx, this.state)

    this.callbacks.onGameEnd?.(finalStats)
    this._renderPreview()
  }

  exitToMenu(): void {
    this.state.playing = false
    this.state.paused = false
    this.ctx.isHolding = false
    this.state.isHolding = false
    if (this._countdownTimer) {
      clearTimeout(this._countdownTimer)
      this._countdownTimer = null
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId)
      this._rafId = null
    }
    document.exitPointerLock?.()
    clearTargets(this.ctx, this.state)
    clearParticles(this.ctx, this.state)
    this._renderPreview()
    this.callbacks.onExitToMenu?.()
  }

  shoot(): void {
    if (!this.state.playing || this.state.paused) return
    sound.playShot()
    doShoot(this.ctx, this.state, this.settings, this.callbacks, this._mode, this._api, { fps: this._fps })
  }

  _createApi(): ModeApi {
    const self = this
    return {
      spawnRandom(opts) {
        spawnTarget(self.ctx, self.state, self.settings, undefined, opts)
      },
      spawnAt(pos, opts) {
        spawnTarget(self.ctx, self.state, self.settings, pos, opts)
      },
      clearAll() {
        clearTargets(self.ctx, self.state)
      },
      aliveCount() {
        return self.state.aliveCount
      },
      setActive(t, active) {
        setTargetHighlight(t, active)
      },
    }
  }

  _renderPreview(): void {
    if (!this.ctx.renderer) return
    resetView(this.ctx, this.settings.cameraDistance)
    this.ctx.renderer.render(this.ctx.scene, this.ctx.camera)
  }

  dispose(): void {
    this.state.playing = false
    this.state.paused = false
    if (this._countdownTimer) clearTimeout(this._countdownTimer)
    if (this._rafId) cancelAnimationFrame(this._rafId)
    teardownInput(this.ctx)
    clearTargets(this.ctx, this.state)
    clearParticles(this.ctx, this.state)
    disposeAllTargetPools()
    disposeAllParticlePools()
    sound.dispose()
    if (this.ctx.renderer) {
      this.ctx.renderer.dispose()
    }
  }
}
