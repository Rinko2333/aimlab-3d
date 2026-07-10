export default function Results({ stats, onBack }) {
  return (
    <div className="results">
      <div className="results-title">训练完成</div>
      <div className="results-grid">
        <div className="result-card">
          <div className="result-label">最终得分</div>
          <div className="result-value" style={{ color: 'var(--accent)' }}>{stats.score}</div>
        </div>
        <div className="result-card">
          <div className="result-label">命中率</div>
          <div className="result-value" style={{ color: 'var(--green)' }}>{stats.accuracy}%</div>
        </div>
        <div className="result-card">
          <div className="result-label">平均反应</div>
          <div className="result-value" style={{ color: 'var(--yellow)' }}>{stats.avgReaction}ms</div>
        </div>
      </div>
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
      <button className="btn-back" onClick={onBack}>返回菜单</button>
    </div>
  )
}
