import { useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Download, Trash2 } from 'lucide-react'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import {
  CATEGORY_STYLES,
  WASTE_BY_KEY,
  WASTE_CLASSES,
  type WasteCategory,
} from '../../data/wasteClasses'
import {
  formatTimestamp,
  sourceLabel,
  type HistoryEntry,
} from '../../types/dashboard'

interface Props {
  history: HistoryEntry[]
  onClearHistory: () => void
}

const ESG_CATEGORIES: { key: WasteCategory; short: string; dot: string }[] = [
  { key: 'recycle', short: 'Daur Ulang • Biru', dot: 'bg-blue-500' },
  { key: 'organic', short: 'Organik • Hijau', dot: 'bg-emerald-500' },
  { key: 'hazardous', short: 'Khusus / B3', dot: 'bg-amber-500' },
  { key: 'residue', short: 'Residu • Abu-abu', dot: 'bg-slate-500' },
]

export function MonitoringTab({ history, onClearHistory }: Props) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | WasteCategory>('all')
  const [onlyValid, setOnlyValid] = useState(false)

  const kpis = useMemo(() => {
    const total = history.length
    if (total === 0) {
      return { total: 0, validCount: 0, validRatio: 0, avgConfidence: 0, avgLatency: 0 }
    }
    let validCount = 0
    let sumConf = 0
    let sumMs = 0
    for (const item of history) {
      if (item.valid) validCount += 1
      sumConf += item.confidence
      sumMs += item.inferenceMs
    }
    return {
      total,
      validCount,
      validRatio: (validCount / total) * 100,
      avgConfidence: (sumConf / total) * 100,
      avgLatency: sumMs / total,
    }
  }, [history])

  const categoryCounts = useMemo(() => {
    const counts: Record<WasteCategory, number> = {
      recycle: 0,
      organic: 0,
      hazardous: 0,
      residue: 0,
    }
    for (const item of history) counts[item.category] += 1
    return counts
  }, [history])

  const classCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const item of history) {
      map[item.predictedClass] = (map[item.predictedClass] ?? 0) + 1
    }
    return WASTE_CLASSES.map((cls) => ({
      cls,
      count: map[cls.key] ?? 0,
    })).sort((a, b) => b.count - a.count)
  }, [history])

  const filtered = useMemo(() => {
    return history.filter((item) => {
      if (onlyValid && !item.valid) return false
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
      return true
    })
  }, [categoryFilter, history, onlyValid])

  const handleDownloadPdf = (items: HistoryEntry[]) => {
    const doc = new jsPDF()

    // Header Laporan
    doc.setFontSize(16)
    doc.setTextColor(15, 23, 42)
    doc.text('Laporan Pemilahan Sampah - Sortix', 14, 18)

    doc.setFontSize(10)
    doc.setTextColor(100, 116, 139)
    doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID')}`, 14, 25)

    // Ringkasan KPI
    doc.setFontSize(10)
    doc.setTextColor(15, 23, 42)
    doc.text(
      `Total Dipilah: ${kpis.total}  |  Tervalidasi: ${kpis.validCount} (${kpis.validRatio.toFixed(0)}%)  |  Rata-rata Keyakinan: ${kpis.avgConfidence.toFixed(1)}%  |  Kecepatan: ${kpis.avgLatency.toFixed(0)} ms`,
      14,
      33,
    )

    // Tabel Riwayat
    autoTable(doc, {
      startY: 40,
      head: [['No', 'Jenis Sampah', 'Wadah ESG', 'Sumber', 'File', 'Keyakinan', 'Status', 'Waktu']],
      body: items.map((item, idx) => {
        const meta = WASTE_BY_KEY[item.predictedClass]
        const cat = CATEGORY_STYLES[item.category]
        return [
          String(idx + 1),
          meta?.label ?? item.predictedClass,
          cat.label.split(' (')[0],
          sourceLabel(item.source),
          item.filename,
          `${(item.confidence * 100).toFixed(1)}%`,
          item.valid ? 'Valid' : 'Perlu Cek',
          formatTimestamp(item.timestamp),
        ]
      }),
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [13, 148, 136] },
    })

    doc.save('laporan-sortix.pdf')
  }

  return (
    <div className="space-y-6">
      {/* Editorial Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.05)]">
          <div className="text-xs font-semibold text-[#64748B]">Total Dipilah</div>
          <div className="mono mt-2 text-3xl font-extrabold tracking-tight text-[#0F172A]">
            {kpis.total}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">{kpis.validCount} terverifikasi otomatis</div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.05)]">
          <div className="text-xs font-semibold text-[#64748B]">Tingkat Validasi</div>
          <div className="mono mt-2 text-3xl font-extrabold tracking-tight text-[#0D9488]">
            {kpis.validRatio.toFixed(0)}%
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Melampaui batas keyakinan</div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.05)]">
          <div className="text-xs font-semibold text-[#64748B]">Rata-rata Keyakinan</div>
          <div className="mono mt-2 text-3xl font-extrabold tracking-tight text-[#0F172A]">
            {kpis.avgConfidence.toFixed(1)}%
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Akurasi prediksi sesi ini</div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.05)]">
          <div className="text-xs font-semibold text-[#64748B]">Kecepatan Rata-rata</div>
          <div className="mono mt-2 text-3xl font-extrabold tracking-tight text-[#0F172A]">
            {kpis.avgLatency.toFixed(0)} <span className="text-base font-bold text-[#64748B]">ms</span>
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Waktu analisis per gambar</div>
        </div>
      </div>

      {/* 4 ESG Bin Cards + 9 Classes Breakdown */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.05)] lg:col-span-5">
          <h3 className="text-base font-bold text-[#0F172A]">Komposisi Wadah ESG</h3>
          <p className="text-xs text-[#64748B]">Sebaran sampah ke 4 kategori wadah tujuan</p>
          <div className="mt-5 space-y-4">
            {ESG_CATEGORIES.map(({ key, short }) => {
              const style = CATEGORY_STYLES[key]
              const count = categoryCounts[key]
              const pct = kpis.total > 0 ? (count / kpis.total) * 100 : 0
              return (
                <div key={key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0F172A]">{short}</span>
                    <span className="mono font-semibold text-[#475569]">
                      {count} · {pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ECEBE6]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: style.solid }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.05)] lg:col-span-7">
          <h3 className="text-base font-bold text-[#0F172A]">Rincian 9 Jenis Sampah</h3>
          <p className="text-xs text-[#64748B]">Jumlah masing-masing kategori yang terdeteksi</p>
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {classCounts.map(({ cls, count }) => {
              const pct = kpis.total > 0 ? (count / kpis.total) * 100 : 0
              return (
                <div
                  key={cls.key}
                  className="rounded-2xl border border-slate-200/70 bg-[#F6F5F1]/70 px-3.5 py-3"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#0F172A]">{cls.label}</span>
                    <span className="mono font-extrabold text-[#0D9488]">{count}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                    <div className="h-full rounded-full bg-[#0D9488]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Activity Feed & Pill Filters */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#0F172A]">Riwayat Pemilahan</h3>
            <p className="text-xs text-[#64748B]">Catatan aktivitas sesi untuk laporan keberlanjutan</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={history.length === 0}
              onClick={() => handleDownloadPdf(filtered.length > 0 ? filtered : history)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(13,148,136,0.7)] transition hover:bg-[#0F766E] disabled:opacity-50"
            >
              <Download size={13} /> Unduh Laporan PDF
            </button>
            <button
              type="button"
              disabled={history.length === 0}
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
            >
              <Trash2 size={13} /> Bersihkan
            </button>
          </div>
        </div>

        {/* Sortix Pill Filter Bar */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              categoryFilter === 'all'
                ? 'border-[#0F172A] bg-[#0F172A] text-white'
                : 'border-slate-200 bg-white text-[#475569] hover:bg-[#F6F5F1]'
            }`}
          >
            Semua ({history.length})
          </button>
          {ESG_CATEGORIES.map(({ key, short, dot }) => (
            <button
              key={key}
              type="button"
              onClick={() => setCategoryFilter(key)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                categoryFilter === key
                  ? 'border-[#0D9488] bg-[#0D9488] text-white'
                  : 'border-slate-200 bg-white text-[#475569] hover:bg-[#F6F5F1]'
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${categoryFilter === key ? 'bg-white' : dot}`} />
              {short} ({categoryCounts[key]})
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOnlyValid((prev) => !prev)}
            className={`ml-auto inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
              onlyValid
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-[#F6F5F1] text-[#64748B]'
            }`}
          >
            <CheckCircle2 size={13} /> Hanya Valid
          </button>
        </div>

        {/* Clean Feed List */}
        {filtered.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-[#F6F5F1]/60 py-12 text-center text-xs text-[#64748B]">
            {history.length === 0
              ? 'Belum ada riwayat pemilahan. Mulai pindai foto atau gunakan kamera langsung.'
              : 'Tidak ada riwayat yang cocok dengan filter ini.'}
          </div>
        ) : (
          <div className="mt-5 divide-y divide-slate-100">
            {filtered.map((item) => {
              const meta = WASTE_BY_KEY[item.predictedClass]
              const cat = CATEGORY_STYLES[item.category]
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 transition hover:bg-[#F6F5F1]/40"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        item.valid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {item.valid ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-[#0F172A]">
                          {meta?.label ?? item.predictedClass}
                        </span>
                        <span
                          className="inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold"
                          style={{
                            background: cat.badgeBg,
                            color: cat.badgeText,
                            borderColor: cat.badgeBorder,
                          }}
                        >
                          {cat.label.split(' (')[0]}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-[#64748B]">
                        {sourceLabel(item.source)} · {item.filename} · {formatTimestamp(item.timestamp)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="mono text-sm font-extrabold text-[#0D9488]">
                      {(item.confidence * 100).toFixed(1)}%
                    </span>
                    <span className="mono rounded-full bg-[#F6F5F1] px-2.5 py-1 text-[11px] font-semibold text-[#64748B]">
                      {item.inferenceMs.toFixed(0)} ms
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}