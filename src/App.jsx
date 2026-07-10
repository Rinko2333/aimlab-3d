import { useState, useRef, useEffect, useCallback } from 'react'
import { GameEngine } from './game/engine.js'
import { DEFAULT_SETTINGS } from './game/constants.js'
import Menu from './ui/Menu.jsx'
import HUD from './ui/HUD.jsx'
import Results from './ui/Results.jsx'
import Crosshair from './ui/Crosshair.jsx'
import Countdown from './ui/Countdown.jsx'

const INITIAL_STATS = {
  score: 0, hits: 0, shots: 0, combo: 0, accuracy: 0, timeLeft: 60, maxCombo: 0,
}

export default function App() {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)

  const [screen, setScreen] = useState('menu')       // menu | countdown | playing | results
  const [settings, setSettings] = useState({ ...DEFAULT_SETTINGS })
  const [stats, setStats] = useState(INITIAL_STATS)
  const [finalStats, setFinalStats] = useState(null)
  const [countdown, setCountdown] = useState(null)
  const [pointerLocked, setPointerLocked] = useState(false)
  const [hitKey, setHitKey] = useState(0)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!canvasRef.current) return

    const engine = new GameEngine(canvasRef.current, {
      onStatsUpdate: setStats,
      onCountdown: setCountdown,
      onGameStart: () => {
        setScreen('playing')
        setCountdown(null)
      },
      onGameEnd: (final) => {
        setFinalStats(final)
        setScreen('results')
      },
      onHit: () => setHitKey(k => k + 1),
      onPointerLockChange: setPointerLocked,
      onExitToMenu: () => setScreen('menu'),
      onError: setError,
    })

    const ok = engine.init()
    if (!ok) {
      setError('WebGL 初始化失败，请确认浏览器支持 WebGL。')
    }
    engineRef.current = engine

    return () => {
      engine.dispose()
      engineRef.current = null
    }
  }, [])

  const handleStart = useCallback(() => {
    setScreen('countdown')
    engineRef.current?.startGame(settings)
  }, [settings])

  const handleBackToMenu = useCallback(() => {
    engineRef.current?.exitToMenu()
    setScreen('menu')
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
        visible={screen === 'playing'}
        hitKey={hitKey}
      />

      {screen === 'playing' && <HUD stats={stats} />}

      {screen === 'playing' && (
        <div className="hint">
          {pointerLocked ? (
            <><kbd>鼠标移动</kbd> 瞄准 &nbsp; <kbd>左键</kbd> 射击 &nbsp; <kbd>Esc</kbd> 返回菜单</>
          ) : (
            <><kbd>左键</kbd> 重新锁定鼠标并继续射击 &nbsp; <kbd>Esc</kbd> 返回菜单</>
          )}
        </div>
      )}

      {screen === 'countdown' && countdown !== null && (
        <Countdown value={countdown} />
      )}

      {screen === 'menu' && (
        <Menu settings={settings} onSettingsChange={setSettings} onStart={handleStart} />
      )}

      {screen === 'results' && finalStats && (
        <Results stats={finalStats} onBack={handleBackToMenu} />
      )}
    </div>
  )
}
