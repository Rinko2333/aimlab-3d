/* ============================================================ *\
 *  音效系统
 *  基于 Web Audio API 纯代码合成，零外部依赖
 *  导出 singleton sound 实例
 *  音效 (SFX) 和背景音乐 (BGM) 分独立音量通道
\* ============================================================ */

class SoundManager {
  constructor() {
    this.ctx = null
    this.sfxGain = null
    this.bgmGain = null
    this.enabled = true
    this.sfxVolume = 0.5
    this.bgmVolume = 0.3
    this._bgmNodes = null
    this._initialized = false
    this._lastHeartbeat = 0
  }

  /* ---- 延迟初始化 ---- */

  init() {
    if (this._initialized) return
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    this.ctx = new AC()

    // SFX 通道
    this.sfxGain = this.ctx.createGain()
    this.sfxGain.gain.value = this.sfxVolume
    this.sfxGain.connect(this.ctx.destination)

    // BGM 通道
    this.bgmGain = this.ctx.createGain()
    this.bgmGain.gain.value = this.bgmVolume
    this.bgmGain.connect(this.ctx.destination)

    this._initialized = true
  }

  _ensure() {
    if (!this._initialized) this.init()
    if (!this.ctx) return false
    if (this.ctx.state === 'suspended') this.ctx.resume()
    return this.enabled
  }

  /* ---- 音量 ---- */

  setEnabled(v) { this.enabled = v }
  setSfxVolume(v) { this.sfxVolume = v; if (this.sfxGain) this.sfxGain.gain.value = v }
  setBgmVolume(v) { this.bgmVolume = v; if (this.bgmGain) this.bgmGain.gain.value = v }

  /* ========================================================== *\
   *  辅助：播放单一音调（SFX 通道）
  \* ========================================================== */

  _tone(freq, duration, type = 'sine', vol = 0.25) {
    if (!this._ensure()) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(vol, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
    osc.connect(gain).connect(this.sfxGain)
    osc.start(t)
    osc.stop(t + duration)
  }

  _noise(duration, vol = 0.08) {
    if (!this._ensure()) return
    const t = this.ctx.currentTime
    const bufferSize = this.ctx.sampleRate * duration
    const buf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(vol, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
    src.connect(gain).connect(this.sfxGain)
    src.start(t)
  }

  _sequence(notes, baseTime) {
    if (!this._ensure()) return
    const t = this.ctx.currentTime + (baseTime || 0)
    notes.forEach(([freq, dur, delay]) => {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      const start = t + delay
      gain.gain.setValueAtTime(0.2, start)
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur)
      osc.connect(gain).connect(this.sfxGain)
      osc.start(start)
      osc.stop(start + dur + 0.01)
    })
  }

  /* ========================================================== *\
   *  游戏音效（SFX 通道）
  \* ========================================================== */

  playShot() {
    this._tone(600, 0.04, 'square', 0.06)
    this._noise(0.02, 0.04)
  }

  playHit(targetSize) {
    const freq = 400 + (1 - targetSize) * 800
    if (!this._ensure()) return
    const t = this.ctx.currentTime
    const osc1 = this.ctx.createOscillator()
    const g1 = this.ctx.createGain()
    osc1.type = 'sine'
    osc1.frequency.value = freq
    g1.gain.setValueAtTime(0.3, t)
    g1.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
    osc1.connect(g1).connect(this.sfxGain)
    osc1.start(t)
    osc1.stop(t + 0.15)
    const osc2 = this.ctx.createOscillator()
    const g2 = this.ctx.createGain()
    osc2.type = 'sine'
    osc2.frequency.value = freq * 2.5
    g2.gain.setValueAtTime(0.08, t)
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.06)
    osc2.connect(g2).connect(this.sfxGain)
    osc2.start(t)
    osc2.stop(t + 0.06)
  }

  playMiss() {
    this._tone(150, 0.08, 'sawtooth', 0.05)
  }

  playCombo(combo) {
    const milestones = [5, 10, 15, 20]
    if (!milestones.includes(combo)) return
    if (combo === 5) {
      this._sequence([[523, 0.1, 0], [659, 0.1, 0.08]], 0)
    } else if (combo === 10) {
      this._sequence([[523, 0.1, 0], [659, 0.1, 0.08], [784, 0.15, 0.16]], 0)
    } else if (combo === 15) {
      this._sequence([[523, 0.08, 0], [659, 0.08, 0.07], [784, 0.08, 0.14], [1047, 0.18, 0.21]], 0)
    } else if (combo >= 20) {
      this._sequence([[523, 0.06, 0], [659, 0.06, 0.06], [784, 0.06, 0.12], [1047, 0.1, 0.18], [1319, 0.2, 0.24]], 0)
    }
  }

  playCountdown(n) {
    if (n > 0) {
      this._tone(440, 0.1, 'sine', 0.2)
    } else if (n === 0) {
      this._tone(660, 0.18, 'sine', 0.25)
    } else {
      this._tone(880, 0.25, 'sine', 0.3)
    }
  }

  playGrade(grade) {
    if (grade === 'S') {
      this._sequence([[523, 0.12, 0], [659, 0.12, 0.1], [784, 0.12, 0.2], [1047, 0.12, 0.3], [1319, 0.3, 0.4]], 0)
    } else if (grade === 'A') {
      this._sequence([[523, 0.12, 0], [659, 0.12, 0.1], [784, 0.2, 0.2]], 0)
    } else if (grade === 'B') {
      this._tone(523, 0.2, 'sine', 0.2)
    } else {
      this._tone(400, 0.25, 'square', 0.08)
    }
  }

  playHeartbeat(timeLeft) {
    if (!this._ensure()) return
    const now = this.ctx.currentTime
    const interval = Math.max(0.35, timeLeft / 6)
    if (now - this._lastHeartbeat < interval) return
    this._lastHeartbeat = now
    const t = now
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 50
    gain.gain.setValueAtTime(0.15, t)
    gain.gain.setValueAtTime(0, t + 0.04)
    gain.gain.setValueAtTime(0.12, t + 0.08)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
    osc.connect(gain).connect(this.sfxGain)
    osc.start(t)
    osc.stop(t + 0.2)
  }

  /* ---- BGM（独立 bgmGain 通道） ---- */

  startBgm() {
    if (!this._ensure() || this._bgmNodes) return
    const t = this.ctx.currentTime
    const nodes = []
    const notes = [131, 165, 196]
    for (const f of notes) {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = f
      gain.gain.setValueAtTime(0.04, t)
      gain.gain.linearRampToValueAtTime(0.06, t + 1)
      osc.connect(gain).connect(this.bgmGain)
      osc.start(t)
      nodes.push(osc)
    }
    this._bgmNodes = nodes
  }

  stopBgm() {
    if (!this._bgmNodes) return
    const t = this.ctx.currentTime
    for (const osc of this._bgmNodes) {
      osc.frequency.linearRampToValueAtTime(0.01, t + 0.3)
    }
    setTimeout(() => {
      for (const osc of this._bgmNodes) {
        try { osc.stop() } catch (_) { /* already stopped */ }
      }
      this._bgmNodes = null
    }, 350)
  }

  /* ---- 清理 ---- */

  dispose() {
    this.stopBgm()
    if (this.ctx) {
      this.ctx.close().catch(() => {})
      this.ctx = null
    }
    this._initialized = false
  }
}

export const sound = new SoundManager()
