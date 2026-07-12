import { CROSSHAIR_STYLES, CROSSHAIR_COLORS, DURATIONS } from '../game/constants'
import { MODES } from '../game/modes'
import { getBestScore } from '../game/records'
import Crosshair from './Crosshair'
import type { Settings, Records, Mode } from '../types'

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  fmt?: (value: number) => string
}

function Slider({ label, value, min, max, step, onChange, fmt }: SliderProps) {
  return (
    <div className="slider-group">
      <div className="slider-header">
        <span className="slider-label">{label}</span>
        <span className="slider-value">{fmt ? fmt(value) : value}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="slider"
      />
    </div>
  )
}

interface MenuProps {
  settings: Settings
  onSettingsChange: (settings: Settings) => void
  onStart: () => void
  records: Records | undefined
}

export default function Menu({ settings, onSettingsChange, onStart, records }: MenuProps) {
  const update = (key: keyof Settings, value: Settings[keyof Settings]) => onSettingsChange({ ...settings, [key]: value })

  return (
    <div className="menu">
      <div className="logo">AIMLAB 3D</div>
      <div className="subtitle">三维射击训练场</div>

      <div className="mode-grid">
        {MODES.map((m: Mode) => {
          const best = records ? getBestScore(records, m.id, settings.duration) : null
          return (
            <div
              key={m.id}
              className={`mode-card ${m.id === settings.mode ? 'active' : ''}`}
              onClick={() => update('mode', m.id)}
            >
              <div className="mode-icon">{m.icon}</div>
              <div className="mode-title">{m.title}</div>
              <div className="mode-desc">{m.desc}</div>
              {best && (
                <div className="mode-best">
                  <span className="mode-best-label">最佳</span>
                  <span className="mode-best-score">{best.score}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="settings-panel">
        <div className="panel-title">训练设置</div>
        <div className="slider-row">
          <Slider label="灵敏度" value={settings.sensitivity} min={0.1} max={5.0} step={0.1}
            onChange={v => update('sensitivity', v)} fmt={v => v.toFixed(1)} />
          <Slider label="目标大小" value={settings.targetSize} min={0.20} max={0.90} step={0.02}
            onChange={v => update('targetSize', v)} fmt={v => v.toFixed(2)} />
          <Slider label="移动速度" value={settings.targetSpeed} min={0} max={4.0} step={0.1}
            onChange={v => update('targetSpeed', v)} fmt={v => v.toFixed(1)} />
          <Slider label="视角位置" value={settings.cameraDistance} min={5.0} max={10.0} step={0.2}
            onChange={v => update('cameraDistance', v)} fmt={v => v.toFixed(1)} />
        </div>
        <div className="setting-compact-row">
          <div className="setting-group">
            <span className="setting-label">时长</span>
            <div className="setting-row">
              {DURATIONS.map(d => (
                <button key={d} className={`btn ${d === settings.duration ? 'active' : ''}`}
                  onClick={() => update('duration', d)}>{d === 0 ? '∞' : `${d}s`}</button>
              ))}
            </div>
          </div>
          <div className="setting-group">
            <span className="setting-label">FPS 显示</span>
            <div className="setting-row">
              <button className={`btn ${!settings.showFps ? 'active' : ''}`}
                onClick={() => update('showFps', false)}>关闭</button>
              <button className={`btn ${settings.showFps ? 'active' : ''}`}
                onClick={() => update('showFps', true)}>开启</button>
            </div>
          </div>
          <div className="setting-group" style={{ minWidth: 100 }}>
            <span className="setting-label">音效</span>
            <div className="setting-row">
              <button className={`btn ${!settings.soundEnabled ? 'active' : ''}`}
                onClick={() => update('soundEnabled', false)}>关闭</button>
              <button className={`btn ${settings.soundEnabled ? 'active' : ''}`}
                onClick={() => update('soundEnabled', true)}>开启</button>
            </div>
          </div>
        </div>
        {settings.soundEnabled && (
          <div className="slider-row" style={{ marginTop: 10 }}>
            <Slider label="音效音量" value={settings.sfxVolume} min={0} max={1} step={0.05}
              onChange={v => update('sfxVolume', v)} fmt={v => `${Math.round(v * 100)}%`} />
            <Slider label="背景音乐" value={settings.bgmVolume} min={0} max={1} step={0.05}
              onChange={v => update('bgmVolume', v)} fmt={v => `${Math.round(v * 100)}%`} />
          </div>
        )}
      </div>

      <div className="settings-panel">
        <div className="panel-title">准星设置</div>
        <div className="crosshair-config">
          <div className="crosshair-preview">
            <Crosshair settings={settings} visible={true} hitKey={0} />
          </div>
          <div className="crosshair-controls">
            <div className="setting-group">
              <span className="setting-label">样式</span>
              <div className="setting-row">
                {CROSSHAIR_STYLES.map(st => (
                  <button key={st.id} className={`btn ${st.id === settings.crosshairStyle ? 'active' : ''}`}
                    onClick={() => update('crosshairStyle', st.id)}>{st.label}</button>
                ))}
              </div>
            </div>
            <div className="setting-group">
              <span className="setting-label">颜色</span>
              <div className="setting-row">
                {CROSSHAIR_COLORS.map(c => (
                  <button key={c} className={`btn color-btn ${c === settings.crosshairColor ? 'active' : ''}`}
                    style={{ color: c }}
                    onClick={() => update('crosshairColor', c)}>●</button>
                ))}
              </div>
            </div>
            <Slider label="大小" value={settings.crosshairSize} min={4} max={30} step={1}
              onChange={v => update('crosshairSize', v)} />
            <Slider label="厚度" value={settings.crosshairThickness} min={1} max={6} step={0.5}
              onChange={v => update('crosshairThickness', v)} fmt={v => v.toFixed(1)} />
            <Slider label="间距" value={settings.crosshairGap} min={0} max={15} step={1}
              onChange={v => update('crosshairGap', v)} />
            <Slider label="透明度" value={settings.crosshairOpacity} min={20} max={100} step={5}
              onChange={v => update('crosshairOpacity', v)} fmt={v => `${v}%`} />
          </div>
        </div>
      </div>

      <div className="menu-actions">
        <button className="btn-big" onClick={onStart}>开始训练</button>
      </div>

      <div className="menu-hint">
        <kbd>Esc</kbd> 暂停 &nbsp; <kbd>R</kbd> 重开 &nbsp; <kbd>鼠标移动</kbd> 瞄准 &nbsp; <kbd>左键</kbd> 射击
      </div>
    </div>
  )
}
