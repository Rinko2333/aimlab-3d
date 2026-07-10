/**
 * 结算页：评分等级、完整统计、趋势图、历史记录
 *
 * Props:
 * - stats: computeFinalStats 返回值
 * - modeTitle: 模式标题
 * - records: 完整记录对象 { version, best, recent }
 * - recordInfo: { isBest, delta, prevBest } | null
 * - onBack: 返回菜单
 * - onRetry: 再来一局
 * - onClearRecords: 清空记录
 */

const GRADE_COLORS = {
  S: '#ffd700',
  A: '#22c55e',
  B: '#f59e0b',
  C: '#ef4444',
}

const GRADE_LABELS = {
  S: '完美',
  A: '优秀',
  B: '良好',
  C: '继续努力',
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return '刚刚'
  if (min < 60) return `${min} 分钟前`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} 小时前`
  const day = Math.floor(hr / 24)
  return `${day} 天前`
}

/**
 * 趋势图：每 5 秒命中数 / 覆盖率
 */
function TrendChart({ timeline, isTracking }) {
  if (!timeline || timeline.length === 0) return null

  const maxVal = Math.max(1, ...timeline.map(e => isTracking ? (e.trackingCoverage || 0) : e.hits))
  const barW = 100 / timeline.length
  const chartH = 80

  return (
    <div className="trend-chart">
      <div className="trend-title">表现趋势 · 每 5 秒</div>
      <div className="trend-bars">
        {timeline.map((e, i) => {
          const val = isTracking ? (e.trackingCoverage || 0) : e.hits
          const h = (val / maxVal) * chartH
          return (
            <div className="trend-bar-col" key={i} style={{ width: `${barW}%` }}>
              <div className="trend-bar-val">{isTracking ? `${val}%` : val}</div>
              <div className="trend-bar" style={{ height: `${h}px` }} />
              {!isTracking && (
                <div className="trend-bar-acc">{e.accuracy}%</div>
              )}
              <div className="trend-bar-label">{i * 5}s</div>
            </div>
          )
        })}
      </div>
      {!isTracking && (
        <div className="trend-legend">
          <span className="legend-item"><span className="legend-dot" style={{ background: 'var(--accent)' }}></span>命中数</span>
          <span className="legend-item"><span className="legend-dot" style={{ background: 'var(--muted)' }}></span>命中率</span>
        </div>
      )}
    </div>
  )
}

/**
 * 最近记录列表
 */
function RecentRecords({ recent, currentMode }) {
  if (!recent || recent.length === 0) return null

  return (
    <div className="recent-records">
      <div className="recent-title">最近 {recent.length} 局记录</div>
      <div className="recent-list">
        {recent.map((r, i) => (
          <div key={i} className={`recent-row ${r.mode === currentMode ? 'current' : ''}`}>
            <span className="recent-grade" style={{ color: GRADE_COLORS[r.grade] || 'var(--muted)' }}>{r.grade}</span>
            <span className="recent-mode">{r.mode}</span>
            <span className="recent-dur">{r.duration}s</span>
            <span className="recent-score">{r.score}</span>
            <span className="recent-acc">{r.accuracy}%</span>
            <span className="recent-time">{timeAgo(r.date)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function Results({ stats, modeTitle, records, recordInfo, onBack, onRetry, onClearRecords }) {
  const grade = stats.grade || 'C'
  const gradeColor = GRADE_COLORS[grade] || 'var(--muted)'
  const modeStats = stats.modeStats || []
  const isTracking = stats.mode === 'tracking'
  const recent = records?.recent || []

  return (
    <div className="results">
      <div className="results-title">训练完成</div>
      {modeTitle && <div className="results-mode">{modeTitle}</div>}

      {/* 评分等级 + 核心数据 */}
      <div className="results-hero">
        <div className="grade-badge" style={{ borderColor: gradeColor }}>
          <span className="grade-letter" style={{ color: gradeColor }}>{grade}</span>
          <span className="grade-label" style={{ color: gradeColor }}>{GRADE_LABELS[grade]}</span>
        </div>
        <div className="hero-stats">
          <div className="hero-stat">
            <div className="hero-label">最终得分</div>
            <div className="hero-value" style={{ color: 'var(--accent)' }}>{stats.score}</div>
          </div>
          <div className="hero-stat">
            <div className="hero-label">{isTracking ? '覆盖率' : '命中率'}</div>
            <div className="hero-value" style={{ color: 'var(--green)' }}>
              {isTracking ? `${stats.trackingCoverage}%` : `${stats.accuracy}%`}
            </div>
          </div>
        </div>
      </div>

      {/* 新纪录 / 对比 */}
      {recordInfo?.isBest && (
        <div className="new-best-badge">★ 新纪录！</div>
      )}
      {recordInfo && !recordInfo.isBest && recordInfo.delta !== 0 && (
        <div className={`delta-info ${recordInfo.delta > 0 ? 'positive' : 'negative'}`}>
          比上次最佳 {recordInfo.delta > 0 ? '+' : ''}{recordInfo.delta} 分
        </div>
      )}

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

      {/* 扩展统计 */}
      <div className="results-grid">
        {!isTracking && (
          <div className="result-card">
            <div className="result-label">平均反应</div>
            <div className="result-value" style={{ color: 'var(--yellow)' }}>{stats.avgReaction}ms</div>
          </div>
        )}
        {!isTracking && (
          <div className="result-card">
            <div className="result-label">最快反应</div>
            <div className="result-value" style={{ color: 'var(--accent)' }}>{stats.fastestReaction}ms</div>
          </div>
        )}
        <div className="result-card">
          <div className="result-label">每分钟命中</div>
          <div className="result-value">{stats.hitsPerMinute}</div>
        </div>
        <div className="result-card">
          <div className="result-label">最高连击</div>
          <div className="result-value" style={{ color: 'var(--yellow)' }}>{stats.maxCombo}</div>
        </div>
        <div className="result-card">
          <div className="result-label">总命中</div>
          <div className="result-value">{stats.hits}</div>
        </div>
        <div className="result-card">
          <div className="result-label">总射击</div>
          <div className="result-value">{stats.shots}</div>
        </div>
      </div>

      {/* 表现趋势 */}
      <TrendChart timeline={stats.timeline} isTracking={isTracking} />

      {/* 最近记录 */}
      <RecentRecords recent={recent} currentMode={stats.mode} />

      {/* 操作按钮 */}
      <div className="results-actions">
        <button className="btn-back primary" onClick={onRetry}>再来一局</button>
        <button className="btn-back" onClick={onBack}>返回菜单</button>
      </div>

      {/* 清空记录 */}
      {recent.length > 0 && onClearRecords && (
        <button className="btn-clear-records" onClick={onClearRecords}>清空所有记录</button>
      )}
    </div>
  )
}
