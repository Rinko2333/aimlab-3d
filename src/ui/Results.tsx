import type { FinalStats, Records, RecordInfo, RecordEntry, TimelineEntry, ModeStat } from '../types'

const GRADE_COLORS: Record<string, string> = {
  S: '#ffd700',
  A: '#22c55e',
  B: '#f59e0b',
  C: '#ef4444',
}

const GRADE_LABELS: Record<string, string> = {
  S: '完美',
  A: '优秀',
  B: '良好',
  C: '继续努力',
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return '刚刚'
  if (min < 60) return `${min} 分钟前`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr} 小时前`
  const day = Math.floor(hr / 24)
  return `${day} 天前`
}

interface TrendChartProps {
  timeline: TimelineEntry[]
  isTracking: boolean
}

function TrendChart({ timeline, isTracking }: TrendChartProps) {
  if (!timeline || timeline.length === 0) return null

  const M = 64
  const B = 34
  const W = 520
  const H = 160
  const cw = W - M * 2
  const ch = H - M - B

  const maxVal = Math.max(1, ...timeline.map(e => isTracking ? (e.trackingCoverage || 0) : e.hits))

  const points = timeline.map((e, i) => {
    const x = M + (i / Math.max(1, timeline.length - 1)) * cw
    const barVal = isTracking ? (e.trackingCoverage || 0) : e.hits
    const barH = (barVal / maxVal) * ch
    const lineVal = isTracking ? (e.trackingCoverage || 0) : e.accuracy
    const lineY = M + ch - (lineVal / 100) * ch
    return { x, barH, lineY, barVal, lineVal, label: i * 5 }
  })

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.lineY}`).join('')
  const areaPath = linePath + ` L${points[points.length - 1].x},${M + ch} L${points[0].x},${M + ch} Z`

  return (
    <div className="trend-chart">
      <div className="trend-title">表现趋势 · 每 5 秒</div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} style={{ display: 'block', marginTop: 4 }}>
        <line x1={M} y1={M} x2={M + cw} y2={M} stroke="rgba(255,255,255,.06)" strokeWidth="1" />
        <line x1={M} y1={M + ch * 0.5} x2={M + cw} y2={M + ch * 0.5} stroke="rgba(255,255,255,.04)" strokeWidth="1" strokeDasharray="4 4" />
        <line x1={M} y1={M + ch} x2={M + cw} y2={M + ch} stroke="rgba(255,255,255,.06)" strokeWidth="1" />

        {points.map((p, i) => (
          <rect key={i} x={p.x - cw / timeline.length * 0.25} y={M + ch - p.barH}
            width={cw / timeline.length * 0.5} height={p.barH}
            fill="rgba(0,217,255,.25)" rx="2" />
        ))}

        <path d={areaPath} fill="rgba(34,197,94,.08)" />

        <path d={linePath} fill="none" stroke="#22c55e" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.lineY} r="3" fill="#22c55e" stroke="#0a1a0d" strokeWidth="1" />
        ))}

        {points.filter((_, i) => i % Math.max(1, Math.floor(points.length / 8)) === 0 || i === points.length - 1).map((p, i) => (
          <text key={i} x={p.x} y={H - 6} textAnchor="middle" fill="var(--muted)" fontSize="9">{p.label}s</text>
        ))}

        <text x={M - 6} y={M + 4} textAnchor="end" fill="var(--muted)" fontSize="9">{maxVal}</text>
        <text x={M - 6} y={M + ch + 4} textAnchor="end" fill="var(--muted)" fontSize="9">0</text>
        <text x={M + cw + 8} y={M + 4} fill="#22c55e" fontSize="9">{isTracking ? '100%' : '100%'}</text>
      </svg>
      <div className="trend-legend">
        <span className="legend-item"><span className="legend-dot" style={{ background: 'var(--accent)', opacity: 0.5 }}></span>{isTracking ? '覆盖率' : '命中数'}</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: '#22c55e' }}></span>{isTracking ? '覆盖率趋势' : '命中率趋势'}</span>
      </div>
    </div>
  )
}

interface RecentRecordsProps {
  recent: RecordEntry[]
  currentMode: string
}

function RecentRecords({ recent, currentMode }: RecentRecordsProps) {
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

interface ResultsProps {
  stats: FinalStats
  modeTitle: string | undefined
  records: Records | undefined
  recordInfo: RecordInfo | null
  onBack: () => void
  onRetry: () => void
  onClearRecords: () => void
}

export default function Results({ stats, modeTitle, records, recordInfo, onBack, onRetry, onClearRecords }: ResultsProps) {
  const grade = stats.grade || 'C'
  const gradeColor = GRADE_COLORS[grade] || 'var(--muted)'
  const modeStats = stats.modeStats || []
  const isTracking = stats.mode === 'tracking'
  const recent = records?.recent || []

  return (
    <div className="results">
      <div className="results-title">训练完成</div>
      {modeTitle && <div className="results-mode">{modeTitle}</div>}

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

      {recordInfo?.isBest && (
        <div className="new-best-badge">★ 新纪录！</div>
      )}
      {recordInfo && !recordInfo.isBest && recordInfo.delta !== 0 && (
        <div className={`delta-info ${recordInfo.delta > 0 ? 'positive' : 'negative'}`}>
          比上次最佳 {recordInfo.delta > 0 ? '+' : ''}{recordInfo.delta} 分
        </div>
      )}

      {modeStats.length > 0 && (
        <div className="results-grid">
          {modeStats.map((s: ModeStat, i) => (
            <div className="result-card" key={i}>
              <div className="result-label">{s.label}</div>
              <div className="result-value" style={s.color ? { color: s.color } : {}}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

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

      <TrendChart timeline={stats.timeline} isTracking={isTracking} />

      <RecentRecords recent={recent} currentMode={stats.mode} />

      <div className="results-actions">
        <button className="btn-back primary" onClick={onRetry}>再来一局</button>
        <button className="btn-back" onClick={onBack}>返回菜单</button>
      </div>

      {recent.length > 0 && onClearRecords && (
        <button className="btn-clear-records" onClick={onClearRecords}>清空所有记录</button>
      )}
    </div>
  )
}
