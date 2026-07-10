import { RECORDS_KEY, RECORDS_VERSION } from './constants.js'

/* ============================================================ *\
 *  本地历史记录 & 最佳成绩
 *  数据结构:
 *  {
 *    version: 1,
 *    best: {
 *      "grid:60": { score, accuracy, hits, grade, date }
 *    },
 *    recent: [
 *      { mode, duration, score, accuracy, hits, shots, avgReaction, fastestReaction, hitsPerMinute, maxCombo, grade, date }
 *    ]  // 最多 10 条，新的在前
 *  }
\* ============================================================ */

const MAX_RECENT = 10

/**
 * 生成记录 key（mode:duration）
 */
function recordKey(mode, duration) {
  return `${mode}:${duration}`
}

/**
 * 从 localStorage 读取记录，失败/损坏时返回默认空结构
 */
export function loadRecords() {
  try {
    const raw = localStorage.getItem(RECORDS_KEY)
    if (!raw) return _emptyRecords()
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return _emptyRecords()
    if (data.version !== RECORDS_VERSION) {
      // 版本不匹配，重置（后续可加迁移逻辑）
      return _emptyRecords()
    }
    return {
      version: RECORDS_VERSION,
      best: data.best || {},
      recent: Array.isArray(data.recent) ? data.recent : [],
    }
  } catch {
    return _emptyRecords()
  }
}

/**
 * 保存记录到 localStorage
 */
export function saveRecords(records) {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records))
  } catch {
    // 静默失败（隐私模式等）
  }
}

/**
 * 添加一条新记录，更新最佳成绩，返回 { records, isBest, prevBest, delta }
 */
export function addRecord(records, finalStats) {
  const key = recordKey(finalStats.mode, finalStats.duration)
  const prevBest = records.best[key]
  const isBest = !prevBest || finalStats.score > prevBest.score
  const delta = prevBest ? finalStats.score - prevBest.score : 0

  const entry = {
    mode: finalStats.mode,
    duration: finalStats.duration,
    score: finalStats.score,
    accuracy: finalStats.accuracy,
    hits: finalStats.hits,
    shots: finalStats.shots,
    avgReaction: finalStats.avgReaction,
    fastestReaction: finalStats.fastestReaction,
    hitsPerMinute: finalStats.hitsPerMinute,
    maxCombo: finalStats.maxCombo,
    grade: finalStats.grade,
    date: new Date().toISOString(),
  }

  // 更新最佳
  if (isBest) {
    records.best[key] = {
      score: entry.score,
      accuracy: entry.accuracy,
      hits: entry.hits,
      grade: entry.grade,
      date: entry.date,
    }
  }

  // 添加到最近记录（新的在前，最多 10 条）
  records.recent.unshift(entry)
  if (records.recent.length > MAX_RECENT) {
    records.recent = records.recent.slice(0, MAX_RECENT)
  }

  return { records, isBest, prevBest, delta }
}

/**
 * 获取指定模式+时长的最佳成绩
 */
export function getBestScore(records, mode, duration) {
  return records.best[recordKey(mode, duration)] || null
}

/**
 * 清空所有记录
 */
export function clearRecords() {
  try {
    localStorage.removeItem(RECORDS_KEY)
  } catch {
    // 静默失败
  }
}

/**
 * 生成空记录结构
 */
function _emptyRecords() {
  return {
    version: RECORDS_VERSION,
    best: {},
    recent: [],
  }
}
