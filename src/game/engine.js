import { freshState } from './state.js'
import { DEFAULT_SETTINGS } from './constants.js'
import { initRenderer, handleResize } from './renderer.js'
import { buildArena } from './arena.js'
import { resetView } from './camera.js'
import { setupInput, teardownInput } from './input.js'
import { spawnGrid, maybeSpawn, updateTargets, clearTargets } from './targets.js'
import { shoot, notifyStats } from './scoring.js'
import { updateParticles, clearParticles } from './particles.js'

/**
 * 游戏引擎：管理 Three.js 场景生命周期、游戏循环、模式逻辑。
 *
 * 回调接口：
 * - onStatsUpdate(stats)     每帧调用，传递当前统计数据
 * - onCountdown(value)       倒计时：3/2/1/'GO'/null
 * - onGameStart()            游戏循环开始
 * - onGameEnd(finalStats)    游戏结束
 * - onHit()                  命中目标（用于触发 hit marker）
 * - onPointerLockChange(locked)  指针锁定状态变化
 * - onExitToMenu()           用户按 Esc 退出到菜单
 * - onError(msg)             初始化失败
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
  }

  /**
   * 初始化 Three.js 场景，返回是否成功
   */
  init() {
    try {
      initRenderer(this.ctx, this.canvas)
    } catch (e) {
      this.callbacks.onError?.('WebGL 不可用：' + (e.message || e))
      return false
    }
    buildArena(this.ctx)
    resetView(this.ctx)
    setupInput(this.ctx, this)
    this._renderPreview()
    return true
  }

  /**
   * 开始一局训练（含倒计时）
   */
  startGame(settings) {
    this.settings = { ...settings }
    clearTargets(this.ctx, this.state)
    clearParticles(this.ctx, this.state)
    resetView(this.ctx)

    // 尝试锁定鼠标（由用户点击触发，通常成功）
    this.canvas.requestPointerLock?.()

    this._countdown(3)
  }

  /**
   * 倒计时序列
   */
  _countdown(n) {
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
    this.state = freshState()
    this.state.playing = true
    this.state.startTime = performance.now()
    this.state.timeLeft = this.settings.duration
    this.ctx.clock.getDelta()
    this.ctx.lastFrame = performance.now()

    this.callbacks.onGameStart?.()
    notifyStats(this.state, this.callbacks)

    if (this.settings.mode === 'grid') {
      spawnGrid(this.ctx, this.state, this.settings)
    }

    this._rafId = requestAnimationFrame(this._loopBound)
  }

  /**
   * 主游戏循环
   */
  _loop(now) {
    if (!this.state.playing) return
    const dt = Math.min(0.05, (now - this.ctx.lastFrame) / 1000 || this.ctx.clock.getDelta())
    this.ctx.lastFrame = now

    this.state.timeLeft = this.settings.duration - (now - this.state.startTime) / 1000
    if (this.state.timeLeft <= 0) {
      this.state.timeLeft = 0
      notifyStats(this.state, this.callbacks)
      this._endGame()
      return
    }

    notifyStats(this.state, this.callbacks)
    maybeSpawn(this.ctx, this.state, this.settings, now)
    updateTargets(this.ctx, this.state, this.settings, now, dt)
    updateParticles(this.ctx, this.state, dt)
    this.ctx.renderer.render(this.ctx.scene, this.ctx.camera)
    this._rafId = requestAnimationFrame(this._loopBound)
  }

  /**
   * 结束游戏
   */
  _endGame() {
    this.state.playing = false
    document.exitPointerLock?.()
    clearTargets(this.ctx, this.state)
    clearParticles(this.ctx, this.state)

    const acc = this.state.shots > 0 ? Math.round(this.state.hits / this.state.shots * 100) : 0
    const avgReact = this.state.reactionTimes.length
      ? Math.round(this.state.reactionTimes.reduce((a, b) => a + b, 0) / this.state.reactionTimes.length)
      : 0

    this.callbacks.onGameEnd?.({
      score: this.state.score,
      accuracy: acc,
      avgReaction: avgReact,
      hits: this.state.hits,
      shots: this.state.shots,
      maxCombo: this.state.maxCombo,
    })

    this._renderPreview()
  }

  /**
   * 退出到菜单（Esc 或结算页返回按钮）
   */
  exitToMenu() {
    this.state.playing = false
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
    shoot(this.ctx, this.state, this.settings, this.callbacks)
  }

  /**
   * 渲染菜单预览（静态场景）
   */
  _renderPreview() {
    if (!this.ctx.renderer) return
    resetView(this.ctx)
    this.ctx.renderer.render(this.ctx.scene, this.ctx.camera)
  }

  /**
   * 销毁引擎，释放所有资源
   */
  dispose() {
    this.state.playing = false
    if (this._countdownTimer) clearTimeout(this._countdownTimer)
    if (this._rafId) cancelAnimationFrame(this._rafId)
    teardownInput(this.ctx)
    clearTargets(this.ctx, this.state)
    clearParticles(this.ctx, this.state)
    if (this.ctx.renderer) {
      this.ctx.renderer.dispose()
    }
  }
}
