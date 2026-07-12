import { RECORDS_KEY, RECORDS_VERSION } from './constants'
import type { Records, RecordEntry, BestRecord, FinalStats } from '../types'

const MAX_RECENT = 10

function recordKey(mode: string, duration: number): string {
  return `${mode}:${duration}`
}

function _emptyRecords(): Records {
  return {
    version: RECORDS_VERSION,
    best: {},
    recent: [],
  }
}

export function loadRecords(): Records {
  try {
    const raw = localStorage.getItem(RECORDS_KEY)
    if (!raw) return _emptyRecords()
    const data = JSON.parse(raw)
    if (!data || typeof data !== 'object') return _emptyRecords()
    if (data.version !== RECORDS_VERSION) {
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

export function saveRecords(records: Records): void {
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(records))
  } catch {
    // silent fail
  }
}

export function addRecord(records: Records, finalStats: FinalStats) {
  const key = recordKey(finalStats.mode, finalStats.duration)
  const prevBest = records.best[key]
  const isBest = !prevBest || finalStats.score > prevBest.score
  const delta = prevBest ? finalStats.score - prevBest.score : 0

  const entry: RecordEntry = {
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

  if (isBest) {
    records.best[key] = {
      score: entry.score,
      accuracy: entry.accuracy,
      hits: entry.hits,
      grade: entry.grade,
      date: entry.date,
    }
  }

  records.recent.unshift(entry)
  if (records.recent.length > MAX_RECENT) {
    records.recent = records.recent.slice(0, MAX_RECENT)
  }

  return { records, isBest, prevBest, delta }
}

export function getBestScore(records: Records, mode: string, duration: number): BestRecord | null {
  return records.best[recordKey(mode, duration)] || null
}

export function clearRecords(): void {
  try {
    localStorage.removeItem(RECORDS_KEY)
  } catch {
    // silent fail
  }
}
