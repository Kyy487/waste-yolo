import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  Loader2,
  RotateCcw,
  UploadCloud,
  X,
  XCircle,
} from 'lucide-react'
import { CATEGORY_STYLES, WASTE_BY_KEY } from '../../data/wasteClasses'
import {
  isBatchErrorItem,
  predictBatch,
  type BatchPredictResponse,
} from '../../services/wasteApi'
import { createHistoryEntry, type HistoryEntry } from '../../types/dashboard'

interface Props {
  threshold: number
  topK: number
  apiOnline: boolean
  onRecordHistory: (entries: HistoryEntry[]) => void
}

interface QueuedFile {
  id: string
  file: File
  previewUrl: string
}

const MAX_BATCH_FILES = 16

export function BatchUploadTab({ threshold, topK, apiOnline, onRecordHistory }: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [queue, setQueue] = useState<QueuedFile[]>([])
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [response, setResponse] = useState<BatchPredictResponse | null>(null)

  const queueRef = useRef<QueuedFile[]>([])

  useEffect(() => {
    queueRef.current = queue
  }, [queue])

  useEffect(() => {
    return () => {
      for (const item of queueRef.current) {
        URL.revokeObjectURL(item.previewUrl)
      }
    }
  }, [])

  const addFiles = (incoming: FileList | File[]) => {
    setError(null)
    setResponse(null)
    const list = Array.from(incoming)
    if (list.length === 0) return

    setQueue((prev) => {
      const remaining = MAX_BATCH_FILES - prev.length
      if (remaining <= 0) {
        setError(`Maksimal ${MAX_BATCH_FILES} foto dapat dipindai sekaligus.`)
        return prev
      }
      if (list.length > remaining) {
        setError(`Hanya ${remaining} foto pertama yang dimasukkan (batas ${MAX_BATCH_FILES} foto).`)
      }
      const accepted = list.slice(0, remaining).map((file) => ({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        previewUrl: URL.createObjectURL(file),
      }))
      return [...prev, ...accepted]
    })
  }

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) addFiles(event.target.files)
    event.target.value = ''
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    if (event.dataTransfer.files) addFiles(event.dataTransfer.files)
  }

  const removeItem = (id: string) => {
    setQueue((prev) => {
      const target = prev.find((item) => item.id === id)
      if (target) URL.revokeObjectURL(target.previewUrl)
      return prev.filter((item) => item.id !== id)
    })
    setResponse(null)
  }

  const clearAll = () => {
    for (const item of queue) URL.revokeObjectURL(item.previewUrl)
    setQueue([])
    setResponse(null)
    setError(null)
  }

  const runBatch = async () => {
    if (queue.length === 0) return
    setLoading(true)
    setError(null)
    try {
      const batchResult = await predictBatch(
        queue.map((item) => item.file),
        topK
      )
      setResponse(batchResult)

      const avgMs =
        batchResult.results.length > 0
          ? batchResult.inference_ms / batchResult.results.length
          : batchResult.inference_ms

      const newHistory: HistoryEntry[] = []
      for (const item of batchResult.results) {
        if (!isBatchErrorItem(item)) {
          newHistory.push(
            createHistoryEntry({
              source: 'batch',
              filename: item.filename,
              predictedClass: item.predicted_class,
              confidence: item.confidence,
              threshold,
              inferenceMs: avgMs,
            })
          )
        }
      }
      if (newHistory.length > 0) {
        onRecordHistory(newHistory)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menganalisis kumpulan foto.')
    } finally {
      setLoading(false)
    }
  }

  const stats = response
    ? response.results.reduce(
        (acc, item) => {
          if (isBatchErrorItem(item)) acc.errors += 1
          else if (item.confidence > threshold) acc.valid += 1
          else acc.review += 1
          return acc
        },
        { valid: 0, review: 0, errors: 0 }
      )
    : null

  return (
    <div className="space-y-6">
      {/* Upload Card */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Pindai Banyak Foto Sekaligus</h2>
            <p className="text-xs text-[#64748B]">
              Unggah hingga {MAX_BATCH_FILES} foto sampah sekaligus untuk dipilah otomatis
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="mono rounded-full bg-[#F6F5F1] px-3 py-1 text-xs font-bold text-[#0F172A]">
              {queue.length} / {MAX_BATCH_FILES} foto
            </span>
            {queue.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-[#64748B] hover:bg-[#F6F5F1] hover:text-[#0F172A]"
              >
                <RotateCcw size={12} /> Kosongkan
              </button>
            )}
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          multiple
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
          className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all ${
            dragging
              ? 'border-[#0D9488] bg-[#ECFEFF]/60'
              : 'border-slate-200 bg-[#F6F5F1]/70 hover:border-[#0D9488]/70 hover:bg-[#F6F5F1]'
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-[#0D9488] shadow-sm transition group-hover:-translate-y-0.5">
            <UploadCloud size={26} />
          </div>
          <p className="mt-3 text-sm font-bold text-[#0F172A]">
            Tarik beberapa foto ke sini atau klik untuk memilih
          </p>
          <p className="mt-1 text-xs text-[#64748B]">JPG atau PNG · Maksimal 5 MB per foto</p>
        </div>

        {error && (
          <div className="mt-3.5 flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {queue.length > 0 && (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
              {queue.map((item) => (
                <div
                  key={item.id}
                  className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-[#F6F5F1]/60 p-2"
                >
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Hapus ${item.file.name}`}
                    className="absolute right-2 top-2 rounded-full bg-white/95 p-1 text-[#64748B] shadow-sm transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <X size={12} />
                  </button>
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-24 w-full rounded-xl object-cover"
                  />
                  <div className="mt-1.5 truncate px-0.5 text-[11px] font-semibold text-[#475569]">
                    {item.file.name}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                disabled={loading || !apiOnline}
                onClick={() => void runBatch()}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#0D9488] px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(13,148,136,0.8)] transition hover:bg-[#0F766E] disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Menganalisis {queue.length} Foto...
                  </>
                ) : (
                  <>
                    <Layers size={16} /> Analisis {queue.length} Foto
                  </>
                )}
              </button>
            </div>
          </>
        )}
      </div>

      {/* Visual Card Grid Results */}
      {response && stats && (
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_8px_30px_-12px_rgba(15,23,42,0.06)]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Hasil Pemilahan</h3>
              <p className="text-xs text-[#64748B]">
                Selesai memproses {response.results.length} foto dalam {response.inference_ms.toFixed(0)} ms
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800">
                Terverifikasi: {stats.valid}
              </span>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-amber-800">
                Cek Manual: {stats.review}
              </span>
              {stats.errors > 0 && (
                <span className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-rose-700">
                  Gagal: {stats.errors}
                </span>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {response.results.map((item, idx) => {
              const thumb = queue[idx]?.previewUrl
              if (isBatchErrorItem(item)) {
                return (
                  <div
                    key={`${item.filename}-${idx}`}
                    className="flex items-center gap-3.5 rounded-2xl border border-rose-200 bg-rose-50/60 p-3.5"
                  >
                    {thumb && (
                      <img src={thumb} alt={item.filename} className="h-16 w-16 shrink-0 rounded-xl object-cover opacity-70" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                        <XCircle size={14} /> Tidak dapat diproses
                      </div>
                      <p className="mt-0.5 truncate text-xs font-medium text-[#475569]">{item.filename}</p>
                      <p className="mt-1 text-[11px] text-rose-600">{item.error.message}</p>
                    </div>
                  </div>
                )
              }

              const meta = WASTE_BY_KEY[item.predicted_class]
              const cat = meta ? CATEGORY_STYLES[meta.category] : undefined
              const valid = item.confidence > threshold

              return (
                <div
                  key={`${item.filename}-${idx}`}
                  className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-[#F6F5F1]/50 p-3.5 transition hover:bg-white hover:shadow-sm"
                >
                  {thumb && (
                    <img
                      src={thumb}
                      alt={item.filename}
                      className="h-18 w-18 shrink-0 rounded-xl border border-white object-cover shadow-sm"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-extrabold text-[#0F172A]">
                        {meta?.label ?? item.predicted_class}
                      </span>
                      <span className="mono text-xs font-extrabold text-[#0D9488]">
                        {(item.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-[#64748B]">{item.filename}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {cat && (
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
                      )}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          valid ? 'bg-emerald-100/80 text-emerald-800' : 'bg-amber-100/80 text-amber-800'
                        }`}
                      >
                        {valid ? <CheckCircle2 size={10} /> : <AlertCircle size={10} />}
                        {valid ? 'Valid' : 'Cek Manual'}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
