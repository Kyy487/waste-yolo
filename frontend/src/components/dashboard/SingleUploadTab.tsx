import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  Loader2,
  RotateCcw,
  Sparkles,
  UploadCloud,
} from 'lucide-react'
import { CATEGORY_STYLES, SAMPLES, WASTE_BY_KEY } from '../../data/wasteClasses'
import { fetchImageAsFile, predictImage, type PredictResponse } from '../../services/wasteApi'
import { createHistoryEntry, type HistoryEntry } from '../../types/dashboard'

interface Props {
  threshold: number
  topK: number
  apiOnline: boolean
  onRecordHistory: (entries: HistoryEntry[]) => void
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024

const CATEGORY_PHOTO: Record<string, string> = {
  battery: '/samples/kategori/kategori-baterai.jpeg',
  cardboard: '/samples/kategori/kategori-kardus.jpeg',
  glass: '/samples/kategori/kategori-kaca.jpeg',
  metal: '/samples/kategori/kategori-logam.jpeg',
  organic: '/samples/kategori/kategori-organik.jpeg',
  paper: '/samples/kategori/kategori-kertas.jpeg',
  plastic: '/samples/kategori/kategori-plastik.jpeg',
  textile: '/samples/kategori/kategori-tekstil.jpeg',
  trash: '/samples/kategori/kategori-residu.jpeg',
}

function ConfidenceRing({ value, valid }: { value: number; valid: boolean }) {
  const pct = Math.min(100, Math.max(0, value * 100))
  const radius = 34
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference - (pct / 100) * circumference
  const stroke = valid ? '#0D9488' : '#F59E0B'

  return (
    <div className="relative flex h-22 w-22 shrink-0 items-center justify-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 84 84">
        <circle cx="42" cy="42" r={radius} fill="none" stroke="#E5E7EB" strokeWidth="7" />
        <motion.circle
          cx="42"
          cy="42"
          r={radius}
          fill="none"
          stroke={stroke}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="mono text-sm font-extrabold text-[#0F172A]">{pct.toFixed(0)}%</span>
        <span className="text-[9px] font-semibold uppercase tracking-wider text-[#64748B]">Yakin</span>
      </div>
    </div>
  )
}

export function SingleUploadTab({ threshold, topK, apiOnline, onRecordHistory }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PredictResponse | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  const selectFile = (selected: File) => {
    setError(null)
    setResult(null)
    if (selected.size > MAX_SIZE_BYTES) {
      setError(`Ukuran foto terlalu besar (${(selected.size / (1024 * 1024)).toFixed(1)} MB). Maksimal 5 MB.`)
      return
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0]
    if (selected) selectFile(selected)
    event.target.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const selected = event.dataTransfer.files?.[0]
    if (selected) selectFile(selected)
  }

  const runPrediction = async (targetFile: File) => {
    setLoading(true)
    setError(null)
    try {
      const response = await predictImage(targetFile, targetFile.name, topK)
      setResult(response)
      onRecordHistory([
        createHistoryEntry({
          source: 'single',
          filename: targetFile.name,
          predictedClass: response.predicted_class,
          confidence: response.confidence,
          threshold,
          inferenceMs: response.inference_ms,
        }),
      ])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Foto gagal dianalisis. Coba ulangi.')
    } finally {
      setLoading(false)
    }
  }

  const handleSampleClick = async (sampleUrl: string, sampleId: string) => {
    setError(null)
    setLoading(true)
    try {
      const sampleFile = await fetchImageAsFile(sampleUrl, `${sampleId}.png`)
      selectFile(sampleFile)
      await runPrediction(sampleFile)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat foto contoh.')
      setLoading(false)
    }
  }

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl)
    setFile(null)
    setPreviewUrl(null)
    setResult(null)
    setError(null)
  }

  const meta = result ? WASTE_BY_KEY[result.predicted_class] : undefined
  const categoryStyle = meta ? CATEGORY_STYLES[meta.category] : undefined
  const isValid = result ? result.confidence > threshold : false
  const refPhoto = result ? CATEGORY_PHOTO[result.predicted_class] : undefined

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left: Editorial Upload Stage */}
      <div className="flex flex-col gap-4 lg:col-span-5">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold tracking-[-0.01em] text-[#0F172A]">Foto Sampah</h2>
              <p className="text-xs text-[#64748B]">Pilih atau tarik foto (JPG/PNG, maks. 5 MB)</p>
            </div>
            {file && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-[#64748B] transition hover:bg-[#F6F5F1] hover:text-[#0F172A]"
              >
                <RotateCcw size={12} /> Ganti
              </button>
            )}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            onChange={handleInputChange}
            className="hidden"
          />

          <div
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={`group flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-5 text-center transition-all ${
              dragging
                ? 'border-[#0D9488] bg-[#ECFEFF]/60'
                : 'border-slate-200 bg-[#F6F5F1]/70 hover:border-[#0D9488]/70 hover:bg-[#F6F5F1]'
            }`}
          >
            {previewUrl ? (
              <div className="w-full space-y-3">
                <img
                  src={previewUrl}
                  alt={file?.name ?? 'Pratinjau'}
                  className="mx-auto max-h-[220px] rounded-2xl object-contain shadow-sm"
                />
                <p className="truncate text-xs font-medium text-[#64748B]">{file?.name}</p>
              </div>
            ) : (
              <>
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#0D9488] shadow-sm transition duration-200 group-hover:-translate-y-0.5">
                  <UploadCloud size={26} />
                </div>
                <p className="mt-4 text-sm font-bold text-[#0F172A]">
                  Tarik foto ke sini atau klik untuk memilih
                </p>
                <p className="mt-1 max-w-[240px] text-xs leading-5 text-[#64748B]">
                  Sistem akan otomatis mengenali jenis sampah dan merekomendasikan wadah pilahnya
                </p>
              </>
            )}
          </div>

          {error && (
            <div className="mt-3.5 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            disabled={!file || loading || !apiOnline}
            onClick={() => file && void runPrediction(file)}
            className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0D9488] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(13,148,136,0.8)] transition hover:bg-[#0F766E] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" /> Sedang Menganalisis...
              </>
            ) : (
              <>
                <Sparkles size={16} /> Analisis Jenis Sampah
              </>
            )}
          </button>
        </div>

        {/* Sample quick-picks matching Hero style */}
        <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.05)]">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#0F172A]">
            <ImagePlus size={14} className="text-[#0D9488]" /> Atau coba foto contoh
          </div>
          <div className="grid grid-cols-2 gap-2">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                type="button"
                disabled={loading || !apiOnline}
                onClick={() => void handleSampleClick(sample.image, sample.id)}
                className="flex items-center gap-2.5 rounded-2xl border border-slate-200/80 bg-[#F6F5F1]/70 px-3 py-2 text-left text-xs font-semibold text-[#0F172A] transition hover:border-[#0D9488] hover:bg-white disabled:opacity-50"
              >
                <img src={sample.image} alt={sample.label} className="h-8 w-8 rounded-lg object-contain" />
                <span className="truncate">{sample.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Clean Editorial Result Showcase */}
      <div className="lg:col-span-7">
        <div className="flex h-full flex-col rounded-3xl border border-slate-200/80 bg-white p-7 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
          {!result ? (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-[#F6F5F1] text-[#0D9488]">
                <Sparkles size={28} />
              </div>
              <h3 className="mt-5 text-lg font-extrabold tracking-[-0.01em] text-[#0F172A]">
                Hasil Pemilahan Akan Tampil di Sini
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[#64748B]">
                Unggah foto sampah atau pilih salah satu contoh di sebelah kiri untuk melihat kategori wadah dan panduan penanganannya.
              </p>
            </div>
          ) : (
            <motion.div
              key={`${result.predicted_class}-${result.confidence}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-1 flex-col justify-between gap-6"
            >
              {/* Status Pill & Speed */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${
                    isValid
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-amber-200 bg-amber-50 text-amber-800'
                  }`}
                >
                  {isValid ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
                  {isValid ? 'Terverifikasi Otomatis' : 'Perlu Pengecekan Manual'}
                </span>
                <span className="mono rounded-full bg-[#F6F5F1] px-3 py-1 text-xs font-semibold text-[#64748B]">
                  {result.inference_ms.toFixed(0)} ms
                </span>
              </div>

              {/* Hero Result Row */}
              <div className="flex flex-wrap items-center justify-between gap-5 rounded-3xl border border-slate-200/70 bg-[#F6F5F1]/60 p-5">
                <div className="flex items-center gap-4">
                  {refPhoto && (
                    <img
                      src={refPhoto}
                      alt={meta?.label ?? result.predicted_class}
                      className="h-20 w-20 rounded-2xl border border-white object-cover shadow-sm"
                    />
                  )}
                  <div>
                    <div className="text-xs font-semibold text-[#64748B]">Jenis Sampah Terdeteksi</div>
                    <h3 className="mt-0.5 text-3xl font-extrabold tracking-[-0.02em] text-[#0F172A]">
                      {meta?.label ?? result.predicted_class}
                    </h3>
                    {categoryStyle && (
                      <span
                        className="mt-2 inline-flex rounded-full border px-3 py-1 text-xs font-bold"
                        style={{
                          background: categoryStyle.badgeBg,
                          color: categoryStyle.badgeText,
                          borderColor: categoryStyle.badgeBorder,
                        }}
                      >
                        {categoryStyle.label}
                      </span>
                    )}
                  </div>
                </div>

                <ConfidenceRing value={result.confidence} valid={isValid} />
              </div>

              {/* Actionable Guidance Card */}
              {meta && categoryStyle && (
                <div
                  className="rounded-2xl border p-5"
                  style={{
                    background: categoryStyle.softBg,
                    borderColor: categoryStyle.badgeBorder,
                  }}
                >
                  <div className="text-xs font-extrabold uppercase tracking-wider" style={{ color: categoryStyle.badgeText }}>
                    Langkah Pemilahan · {meta.bin}
                  </div>
                  <p className="mt-1.5 text-sm font-medium leading-6 text-[#0F172A]">{meta.guidance}</p>
                  <p className="mt-1.5 text-xs text-[#475569]">Contoh sejenis: {meta.examples}</p>
                </div>
              )}

              {/* Other Possibilities */}
              <div>
                <div className="mb-3 text-xs font-bold text-[#475569]">
                  Perbandingan Tingkat Keyakinan ({result.top_k.length} teratas)
                </div>
                <div className="space-y-3">
                  {result.top_k.map((item, idx) => {
                    const itemMeta = WASTE_BY_KEY[item.class]
                    const pct = Math.min(100, Math.max(0, item.confidence * 100))
                    return (
                      <div key={item.class} className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#0F172A]">
                            {itemMeta?.label ?? item.class}
                          </span>
                          <span className="mono font-semibold text-[#475569]">{pct.toFixed(1)}%</span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ECEBE6]">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            transition={{ duration: 0.45, ease: 'easeOut' }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: idx === 0 ? '#0D9488' : '#94A3B8' }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
