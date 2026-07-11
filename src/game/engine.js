import { freshState } from './state.js'
import { DEFAULT_SETTINGS } from './constants.js'
import { MODE_MAP } from './modes.js'
import { initRenderer, handleResize } from './renderer.js'
import { buildArena } from './arena.js'
import { resetView } from './camera.js'
import { setupInput, teardownInput } from './input.js'
import { spawnTarget, updateTargets, clearTargets, setTargetHighlight, setTrackingFeedback, disposeAllTargetPools } from './targets.js'
import { shoot as doShoot, notifyStats, computeFinalStats, recordTimeline } from './scoring.js'
import { updateParticles, clearParticles, disposeAllParticlePools } from './particles.js'
import { sound } from './audio.js'

/**
 * 游戏引擎：管理 Three.js 场景生命周期、游戏循环、模式逻辑。
 *
 * 回调接口：
 * - onStatsUpdate(stats)         每帧调用
 * - onCountdown(value)           倒计时：3/2/1/'GO'/null
 * - onGameStart()                游戏循环开始
 * - onGameEnd(finalStats)        游戏结束
 * - onHit()                      命中目标
 * - onPointerLockChange(locked)  指针锁定状态变化
 * - onPause()                    游戏暂停
 * - onResume()                   游戏恢复
 * - onExitToMenu()               退出到菜单
 * - onError(msg)                 初始化失败
 * - onSettingsChange(settings)   设置变更（FPS 开关等）
 */
export class GameEngine {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas
    this.callbacks = callbacks
    this.ctx = {}
    this.state = freshState()
    this.settings = { ...DEFAULT_SETTINGS }
    this._loopBound = this._loop.bind(this)
    this._countdownTimer = null
    this._rafId = null
    this._pauseTime = 0
    this._mode = null
    this._api = null

    // FPS 追踪
    this._fps = 0
    this._avgFrameTime = 0
  }

  /**
   * 初始化 Three.js 场景
   */
  init() {
    try {
      initRenderer(this.ctx, this.canvas)
    } catch (e) {
      this.callbacks.onError?.('WebGL 不可用：' + (e.message || e))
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

  /**
   * 更新设置（菜单中调整时调用）
   */
  updateSettings(settings) {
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

  /**
   * 切换 FPS 显示
   */
  toggleFps() {
    this.settings.showFps = !this.settings.showFps
    this.callbacks.onSettingsChange?.({ ...this.settings })
  }

  /**
   * 开始一局训练（含倒计时）
   */
  startGame(settings) {
    this.settings = { ...settings }
    this.ctx.cameraDistance = settings.cameraDistance
    sound.setSfxVolume(settings.sfxVolume)
    sound.setBgmVolume(settings.bgmVolume)
    sound.setEnabled(settings.soundEnabled)
    // 先清理旧状态的目标和粒子，再创建新状态
    clearTargets(this.ctx, this.state)
    clearParticles(this.ctx, this.state)
    this.state = freshState(settings.mode)
    resetView(this.ctx, settings.cameraDistance)

    this.canvas.requestPointerLock?.()
    sound.startBgm()
    this._countdown(3)
  }

  /**
   * 倒计时序列
   */
  _countdown(n) {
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

  /**
   * 实际开始游戏循环
   */
  _beginGame() {
    this.state = freshState(this.settings.mode)
    this.state.playing = true
    this.state.startTime = performance.now()
    this.state.timeLeft = this.settings.duration
    this.ctx.clock.getDelta()
    this.ctx.lastFrame = performance.now()
    this._avgFrameTime = 0

    this._mode = MODE_MAP[this.settings.mode]
    this._api = this._createApi()

    this.callbacks.onGameStart?.()
    notifyStats(this.state, this.callbacks, this._mode, { fps: this._fps })

    // 模式初始化（生成初始目标）
    this._mode?.init?.(this.ctx, this.state, this.settings, this._api)

    this._rafId = requestAnimationFrame(this._loopBound)
  }

  /**
   * 主游戏循环
   */
  _loop(now) {
    if (!this.state.playing || this.state.paused) return
    const dt = Math.min(0.05, (now - this.ctx.lastFrame) / 1000)
    this.ctx.lastFrame = now

    // FPS 计算（指数移动平均）
    if (this._avgFrameTime === 0) {
      this._avgFrameTime = dt
    } else {
      this._avgFrameTime = this._avgFrameTime * 0.9 + dt * 0.1
    }
    this._fps = this._avgFrameTime > 0 ? Math.round(1 / this._avgFrameTime) : 0

    // 无尽模式不基于时间结束，显示已过时间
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

    // 表现趋势：每 5 秒记录一个区间
    recordTimeline(this.state, now, this._mode)

    // 模式每帧逻辑（生成、tracking 检测等）
    this._mode?.onTick?.(this.ctx, this.state, this.settings, now, dt, this._api)

    // Tracking 视觉反馈
    if (this.settings.mode === 'tracking') {
      for (const t of this.state.targets) {
        if (!t.hit && !t.expired) setTrackingFeedback(t, this.state.trackingOnTargetFrame)
      }
    }

    updateTargets(this.ctx, this.state, this.settings, now, dt)
    updateParticles(this.ctx, this.state, dt)

    // 无尽模式：漏靶超过上限时结束
    if (this.state.endlessGameOver) {
      this._endGame()
      return
    }

    // 时间 < 5s 时心跳音效逐步加速
    if (this.state.timeLeft < 5 && this.state.timeLeft > 0 && this.settings.duration > 0) {
      sound.playHeartbeat(this.state.timeLeft)
    }

    this.ctx.renderer.render(this.ctx.scene, this.ctx.camera)
    notifyStats(this.state, this.callbacks, this._mode, { fps: this._fps })

    this._rafId = requestAnimationFrame(this._loopBound)
  }

  /**
   * 暂停游戏
   */
  pause() {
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

  /**
   * 恢复游戏
   */
  resume() {
    if (!this.state.playing || !this.state.paused) return
    this.state.paused = false
    const pauseDuration = performance.now() - this._pauseTime
    this.state.startTime += pauseDuration
    this.ctx.lastFrame = performance.now()
    this.canvas.requestPointerLock?.()
    this._rafId = requestAnimationFrame(this._loopBound)
    this.callbacks.onResume?.()
  }

  /**
   * 快速重开（R 键）
   */
  restart() {
    // 停止当前游戏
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
    // 用相同设置重新开始
    this.startGame(this.settings)
  }

  /**
   * 结束游戏
   */
  _endGame() {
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

  /**
   * 退出到菜单
   */
  exitToMenu() {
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

  /**
   * 射击（由 input 模块调用）
   */
  shoot() {
    if (!this.state.playing || this.state.paused) return
    sound.playShot()
    doShoot(this.ctx, this.state, this.settings, this.callbacks, this._mode, this._api, { fps: this._fps })
  }

  /**
   * 创建模式 API
   */
  _createApi() {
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
        return self.state.targets.filter(t => !t.hit && !t.expired).length
      },
      setActive(t, active) {
        setTargetHighlight(t, active)
      },
    }
  }

  /**
   * 渲染菜单预览（静态场景）
   */
  _renderPreview() {
    if (!this.ctx.renderer) return
    resetView(this.ctx, this.settings.cameraDistance)
    this.ctx.renderer.render(this.ctx.scene, this.ctx.camera)
  }

  /**
   * 销毁引擎
   */
  dispose() {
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
