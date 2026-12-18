import { CATEGORY_STYLES, WASTE_BY_KEY, type WasteCategory } from '../data/wasteClasses'

export type DetectionSource = 'single' | 'batch' | 'camera'

export interface HistoryEntry {
  id: string
  timestamp: string
  source: DetectionSource
  filename: string
  predictedClass: string
  confidence: number
  valid: boolean
  threshold: number
  inferenceMs: number
  category: WasteCategory
  bin: string
}

const STORAGE_KEY = 'sortix_audit_history_v1'
const MAX_HISTORY_ITEMS = 500

export function createHistoryEntry(params: {
  source: DetectionSource
  filename: string
  predictedClass: string
  confidence: number
  threshold: number
  inferenceMs: number
}): HistoryEntry {
  const meta = WASTE_BY_KEY[params.predictedClass]
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
    source: params.source,
    filename: params.filename,
    predictedClass: params.predictedClass,
    confidence: params.confidence,
    valid: params.confidence > params.threshold,
    threshold: params.threshold,
    inferenceMs: params.inferenceMs,
    category: meta?.category ?? 'residue',
    bin: meta?.bin ?? 'Wadah Residu / TPA (Abu-abu)',
  }
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as HistoryEntry[]) : []
  } catch {
    return []
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS)))
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

export function clearHistoryStorage(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore
  }
}

export function sourceLabel(source: DetectionSource): string {
  if (source === 'single') return 'Tunggal'
  if (source === 'batch') return 'Batch'
  return 'Kamera'
}

export function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function escapeCsvCell(value: string | number): string {
  const str = String(value)
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function exportHistoryToCsv(entries: HistoryEntry[]): void {
  const headers = [
    'Waktu',
    'Sumber',
    'Nama File',
    'Kelas Prediksi',
    'Label Indonesia',
    'Kategori ESG',
    'Wadah Tujuan',
    'Confidence (%)',
    'Ambang Batas (%)',
    'Status',
    'Inferensi (ms)',
  ]

  const rows = entries.map((item) => {
    const meta = WASTE_BY_KEY[item.predictedClass]
    const cat = CATEGORY_STYLES[item.category]
    return [
      item.timestamp,
      sourceLabel(item.source),
      item.filename,
      item.predictedClass,
      meta?.label ?? item.predictedClass,
      cat.label,
      item.bin,
      (item.confidence * 100).toFixed(2),
      Math.round(item.threshold * 100),
      item.valid ? 'VALID' : 'PERLU_REVIEW',
      item.inferenceMs.toFixed(1),
    ]
      .map(escapeCsvCell)
      .join(',')
  })

  const csv = [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  link.href = url
  link.download = `sortix_audit_esg_${stamp}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
