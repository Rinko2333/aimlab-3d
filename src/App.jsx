import { useState, useRef, useEffect, useCallback } from 'react'
import { GameEngine } from './game/engine.js'
import { loadSettings, saveSettings } from './game/settings.js'
import { loadRecords, saveRecords, addRecord, clearRecords as clearRecs } from './game/records.js'
import { MODE_MAP } from './game/modes.js'
import Menu from './ui/Menu.jsx'
import HUD from './ui/HUD.jsx'
import Results from './ui/Results.jsx'
import Crosshair from './ui/Crosshair.jsx'
import Countdown from './ui/Countdown.jsx'
import PauseMenu from './ui/PauseMenu.jsx'

const INITIAL_STATS = {
  score: 0, hits: 0, shots: 0, combo: 0, accuracy: 0, timeLeft: 60, maxCombo: 0,
  modeExtra: null,
}

export default function App() {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const settingsRef = useRef(null)

  const [screen, setScreen] = useState('menu')       // menu | countdown | playing | paused | results
  const [settings, setSettings] = useState(() => loadSettings())
  const [stats, setStats] = useState(INITIAL_STATS)
  const [finalStats, setFinalStats] = useState(null)
  const [countdown, setCountdown] = useState(null)
  const [pointerLocked, setPointerLocked] = useState(false)
  const [hitKey, setHitKey] = useState(0)
  const [error, setError] = useState(null)

  // 本地记录
  const [records, setRecords] = useState(() => loadRecords())
  const [recordInfo, setRecordInfo] = useState(null)

  settingsRef.current = settings

  // 引擎初始化（仅一次）
  useEffect(() => {
    if (!canvasRef.current) return

    const engine = new GameEngine(canvasRef.current, {
      onStatsUpdate: setStats,
      onCountdown: (val) => {
        setCountdown(val)
        if (val !== null) setScreen('countdown')
      },
      onGameStart: () => {
        setScreen('playing')
        setCountdown(null)
      },
      onGameEnd: (final) => {
        // 保存记录
        const { records: updated, isBest, delta, prevBest } = addRecord(loadRecords(), final)
        saveRecords(updated)
        setRecords(updated)
        setRecordInfo({ isBest, delta, prevBest })

        setFinalStats(final)
        setScreen('results')
      },
      onHit: () => setHitKey(k => k + 1),
      onPointerLockChange: setPointerLocked,
      onPause: () => setScreen('paused'),
      onResume: () => setScreen('playing'),
      onExitToMenu: () => setScreen('menu'),
      onError: setError,
    })

    const ok = engine.init()
    if (!ok) {
      setError('WebGL 初始化失败，请确认浏览器支持 WebGL。')
    }
    engine.updateSettings(settingsRef.current)
    engineRef.current = engine

    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  // 设置持久化
  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  // 菜单中实时更新引擎设置（视角位置预览等）
  useEffect(() => {
    if (screen === 'menu') {
      engineRef.current?.updateSettings(settings)
    }
  }, [settings, screen])

  const handleStart = useCallback(() => {
    setScreen('countdown')
    engineRef.current?.startGame(settingsRef.current)
  }, [])

  const handleBackToMenu = useCallback(() => {
    engineRef.current?.exitToMenu()
    setScreen('menu')
  }, [])

  const handleResume = useCallback(() => {
    engineRef.current?.resume()
  }, [])

  const handleRestart = useCallback(() => {
    setScreen('countdown')
    engineRef.current?.restart()
  }, [])

  const handleRetry = useCallback(() => {
    setScreen('countdown')
    engineRef.current?.startGame(settingsRef.current)
  }, [])

  const handleToggleFullscreen = useCallback(() => {
    engineRef.current?.toggleFullscreen()
  }, [])

  const handleClearRecords = useCallback(() => {
    clearRecs()
    const empty = loadRecords()
    setRecords(empty)
    setRecordInfo(null)
  }, [])

  return (
    <div className="game-container">
      <canvas ref={canvasRef} />

      {error && (
        <div className="error-overlay">
          <div className="error-icon">⚠</div>
          <div className="error-msg">{error}</div>
        </div>
      )}

      <Crosshair
        settings={settings}
        visible={screen === 'playing' || screen === 'paused'}
        hitKey={hitKey}
      />

      {screen === 'playing' && <HUD stats={stats} onToggleFullscreen={handleToggleFullscreen} />}

      {screen === 'playing' && (
        <div className="hint">
          <><kbd>鼠标移动</kbd> 瞄准 &nbsp; <kbd>左键</kbd> 射击 &nbsp; <kbd>R</kbd> 重开 &nbsp; <kbd>Esc</kbd> 暂停</>
        </div>
      )}

      {screen === 'countdown' && countdown !== null && (
        <Countdown value={countdown} />
      )}

      {screen === 'paused' && (
        <PauseMenu
          onResume={handleResume}
          onRestart={handleRestart}
          onExit={handleBackToMenu}
        />
      )}

      {screen === 'menu' && (
        <Menu
          settings={settings}
          onSettingsChange={setSettings}
          onStart={handleStart}
          onToggleFullscreen={handleToggleFullscreen}
          records={records}
        />
      )}

      {screen === 'results' && finalStats && (
        <Results
          stats={finalStats}
          modeTitle={MODE_MAP[settings.mode]?.title}
          records={records}
          recordInfo={recordInfo}
          onBack={handleBackToMenu}
          onRetry={handleRetry}
          onClearRecords={handleClearRecords}
        />
      )}
    </div>
  )
}
