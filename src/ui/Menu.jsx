import { MODES, DIFFICULTIES } from '../game/constants.js'

const CROSSHAIR_STYLES = ['cross', 'dot', 'circle', 't']
const CROSSHAIR_COLORS = ['#00d9ff', '#22c55e', '#ef4444', '#f59e0b', '#e8eef7', '#ff3d81']
const DURATIONS = [30, 60, 120]
const SENSITIVITIES = [
  ['low', '低', 0.00155],
  ['mid', '中', 0.0022],
  ['high', '高', 0.0031],
]

export default function Menu({ settings, onSettingsChange, onStart }) {
  const update = (key, value) => onSettingsChange({ ...settings, [key]: value })

  return (
    <div className="menu">
      <div className="logo">AIMLAB 3D</div>
      <div className="subtitle">三维射击训练场</div>

      <div className="mode-grid">
        {MODES.map(m => (
          <div
            key={m.id}
            className={`mode-card ${m.id === settings.mode ? 'active' : ''}`}
            onClick={() => update('mode', m.id)}
          >
            <div className="mode-icon">{m.icon}</div>
            <div className="mode-title">{m.title}</div>
            <div className="mode-desc">{m.desc}</div>
          </div>
        ))}
      </div>

      <div className="settings">
        <div className="setting-group">
          <span className="setting-label">难度</span>
          <div className="setting-row">
            {Object.entries(DIFFICULTIES).map(([k, v]) => (
              <button
                key={k}
                className={`btn ${k === settings.difficulty ? 'active' : ''}`}
                onClick={() => update('difficulty', k)}
              >{v.label}</button>
            ))}
          </div>
        </div>

        <div className="setting-group">
          <span className="setting-label">准星样式</span>
          <div className="setting-row">
            {CROSSHAIR_STYLES.map(st => (
              <button
                key={st}
                className={`btn ${st === settings.crosshairStyle ? 'active' : ''}`}
                onClick={() => update('crosshairStyle', st)}
              >{st}</button>
            ))}
          </div>
        </div>

        <div className="setting-group">
          <span className="setting-label">准星颜色</span>
          <div className="setting-row">
            {CROSSHAIR_COLORS.map(c => (
              <button
                key={c}
                className={`btn ${c === settings.crosshairColor ? 'active' : ''}`}
                style={{ color: c }}
                onClick={() => update('crosshairColor', c)}
              >●</button>
            ))}
          </div>
        </div>

        <div className="setting-group">
          <span className="setting-label">时长</span>
          <div className="setting-row">
            {DURATIONS.map(d => (
              <button
                key={d}
                className={`btn ${d === settings.duration ? 'active' : ''}`}
                onClick={() => update('duration', d)}
              >{d}s</button>
            ))}
          </div>
        </div>

        <div className="setting-group">
          <span className="setting-label">灵敏度</span>
          <div className="setting-row">
            {SENSITIVITIES.map(([, label, val]) => (
              <button
                key={label}
                className={`btn ${val === settings.sensitivity ? 'active' : ''}`}
                onClick={() => update('sensitivity', val)}
              >{label}</button>
            ))}
          </div>
        </div>
      </div>

      <button className="btn-big" onClick={onStart}>开始训练</button>
    </div>
  )
}
