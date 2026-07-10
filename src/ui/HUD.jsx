export default function HUD({ stats, onToggleFullscreen }) {
  return (
    <div className="hud">
      <div className="hud-left">
        <div className="hud-stat">
          <span className="hud-label">得分</span>
          <span className="hud-value accent">{stats.score}</span>
        </div>
        <div className="hud-stat">
          <span className="hud-label">命中</span>
          <span className="hud-value green">{stats.hits}</span>
        </div>
        <div className="hud-stat">
          <span className="hud-label">命中率</span>
          <span className="hud-value">{stats.accuracy}%</span>
        </div>
        {stats.modeExtra && (
          <div className="hud-stat">
            <span className="hud-label">{stats.modeExtra.label}</span>
            <span className="hud-value yellow">{stats.modeExtra.value}</span>
          </div>
        )}
      </div>
      <div className="hud-right">
        <div className="hud-stat">
          <span className="hud-label">连击</span>
          <span className="hud-value yellow">{stats.combo}</span>
        </div>
        <div className="hud-stat">
          <span className="hud-label">时间</span>
          <span className="hud-value">{stats.timeLeft}</span>
        </div>
        <button className="btn-fs-hud" onClick={onToggleFullscreen} title="全屏">⛶</button>
      </div>
    </div>
  )
}
