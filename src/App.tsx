import { useState, useRef, useEffect, useCallback, Component, ReactNode } from 'react'
import { GameEngine } from './game/engine'
import { loadSettings, saveSettings } from './game/settings'
import { loadRecords, saveRecords, addRecord, clearRecords as clearRecs } from './game/records'
import { MODE_MAP } from './game/modes'
import Menu from './ui/Menu'
import HUD from './ui/HUD'
import Results from './ui/Results'
import Crosshair from './ui/Crosshair'
import Countdown from './ui/Countdown'
import PauseMenu from './ui/PauseMenu'
import type { Settings, StatsUpdate, FinalStats, Records, RecordInfo, GameScreen } from './types'

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  state = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-overlay">
          <div className="error-icon">⚠</div>
          <div className="error-msg">游戏运行时发生错误：{this.state.message}</div>
          <button className="btn-big" style={{ marginTop: 16 }} onClick={() => location.reload()}>重新加载</button>
        </div>
      )
    }
    return this.props.children
  }
}

const INITIAL_STATS: StatsUpdate = {
  score: 0, hits: 0, shots: 0, combo: 0, accuracy: 0, timeLeft: 60, maxCombo: 0,
  modeExtra: null,
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const engineRef = useRef<GameEngine | null>(null)
  const settingsRef = useRef<Settings | null>(null)

  const [screen, setScreen] = useState<GameScreen>('menu')
  const [settings, setSettings] = useState<Settings>(() => loadSettings())
  const [stats, setStats] = useState<StatsUpdate>(INITIAL_STATS)
  const [finalStats, setFinalStats] = useState<FinalStats | null>(null)
  const [countdown, setCountdown] = useState<number | string | null>(null)
  const [hitKey, setHitKey] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const [records, setRecords] = useState<Records>(() => loadRecords())
  const [recordInfo, setRecordInfo] = useState<RecordInfo | null>(null)

  settingsRef.current = settings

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
        const { records: updated, isBest, delta, prevBest } = addRecord(loadRecords(), final)
        saveRecords(updated)
        setRecords(updated)
        setRecordInfo({ isBest, delta, prevBest })

        setFinalStats(final)
        setScreen('results')
      },
      onHit: () => setHitKey(k => k + 1),
      onPointerLockChange: () => {},
      onPause: () => setScreen('paused'),
      onResume: () => setScreen('playing'),
      onExitToMenu: () => setScreen('menu'),
      onError: setError,
      onSettingsChange: (newSettings) => setSettings(newSettings),
    })

    const ok = engine.init()
    if (!ok) {
      setError('WebGL 初始化失败，请确认浏览器支持 WebGL。')
    }
    engine.updateSettings(settingsRef.current!)
    engineRef.current = engine

    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    saveSettings(settings)
  }, [settings])

  useEffect(() => {
    if (screen === 'menu') {
      engineRef.current?.updateSettings(settings)
    }
  }, [settings, screen])

  const handleStart = useCallback(() => {
    setScreen('countdown')
    engineRef.current?.startGame(settingsRef.current!)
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
    engineRef.current?.startGame(settingsRef.current!)
  }, [])

  const handleClearRecords = useCallback(() => {
    clearRecs()
    const empty = loadRecords()
    setRecords(empty)
    setRecordInfo(null)
  }, [])

  return (
    <ErrorBoundary>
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

      {screen === 'playing' && <HUD stats={stats} showFps={settings.showFps} />}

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
    </ErrorBoundary>
  )
}
