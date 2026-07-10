export default function Results({ stats, modeTitle, onBack, onRetry }) {
  const modeStats = stats.modeStats || []

  return (
    <div className="results">
      <div className="results-title">训练完成</div>
      {modeTitle && <div className="results-mode">{modeTitle}</div>}

      {/* 核心数据 */}
      <div className="results-grid">
        <div className="result-card primary">
          <div className="result-label">最终得分</div>
          <div className="result-value" style={{ color: 'var(--accent)' }}>{stats.score}</div>
        </div>
        <div className="result-card primary">
          <div className="result-label">命中率</div>
          <div className="result-value" style={{ color: 'var(--green)' }}>{stats.accuracy}%</div>
        </div>
        <div className="result-card primary">
          <div className="result-label">平均反应</div>
          <div className="result-value" style={{ color: 'var(--yellow)' }}>{stats.avgReaction}ms</div>
        </div>
      </div>

      {/* 模式专属统计 */}
      {modeStats.length > 0 && (
        <div className="results-grid">
          {modeStats.map((s, i) => (
            <div className="result-card" key={i}>
              <div className="result-label">{s.label}</div>
              <div className="result-value" style={s.color ? { color: s.color } : {}}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* 基础数据 */}
      <div className="results-grid">
        <div className="result-card">
          <div className="result-label">总命中</div>
          <div className="result-value">{stats.hits}</div>
        </div>
        <div className="result-card">
          <div className="result-label">总射击</div>
          <div className="result-value">{stats.shots}</div>
        </div>
        <div className="result-card">
          <div className="result-label">最高连击</div>
          <div className="result-value">{stats.maxCombo}</div>
        </div>
      </div>

      <div className="results-actions">
        <button className="btn-back" onClick={onRetry}>再来一局</button>
        <button className="btn-back" onClick={onBack}>返回菜单</button>
      </div>
    </div>
  )
}
