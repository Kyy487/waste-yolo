import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useSpring, useTransform } from 'framer-motion'
import { Activity, AlertTriangle, ArrowRight, Camera, CheckCircle2, FileSpreadsheet, Layers, ScanLine, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CATEGORY_STYLES, SAMPLES, WASTE_BY_KEY } from '../../data/wasteClasses'
import { fetchImageAsFile, predictImage, type ApiStatus, type PredictResponse } from '../../services/wasteApi'
import { IsometricConveyorStage, type ActiveBin } from './IsometricConveyorStage'

interface Props {
  onTryDemo: () => void
  sandboxRef: React.RefObject<HTMLDivElement | null>
  apiStatus: ApiStatus
  compact?: boolean
}

function AnimatedPercent({ value }: { value: number }) {
  const spring = useSpring(0, { stiffness: 90, damping: 20 })
  const display = useTransform(spring, (v) => `${v.toFixed(2)}%`)
  useEffect(() => { spring.set(value) }, [spring, value])
  return <motion.span>{display}</motion.span>
}

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
}
const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
}

export function HeroSection({ onTryDemo, sandboxRef, apiStatus, compact = false }: Props) {
  const [selectedSample, setSelectedSample] = useState(SAMPLES[0])
  const [previewUrl, setPreviewUrl] = useState(SAMPLES[0].image)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<PredictResponse | null>(null)
  const [latencyMs, setLatencyMs] = useState<number>(0)

  const activeClass = useMemo(() => {
    const key = result?.predicted_class || selectedSample.classKey
    return WASTE_BY_KEY[key] || WASTE_BY_KEY.trash
  }, [result, selectedSample])

  const confidence = result ? result.confidence : null
  const isValid = confidence === null ? true : confidence >= 0.7
  const confidencePct = confidence === null ? null : confidence * 100
  const style = CATEGORY_STYLES[activeClass.category]

  const runPrediction = async (file: Blob, name: string, preview: string, sampleKey?: string) => {
    setLoading(true)
    setError(null)
    setPreviewUrl(preview)
    const t0 = performance.now()
    try {
      const prediction = await predictImage(file, name, 3)
      setResult(prediction)
      setLatencyMs(Math.round(prediction.inference_ms || (performance.now() - t0)))
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Gagal memproses gambar.'
      if (apiStatus === 'offline' || message.includes('Failed to fetch') || message.includes('NetworkError')) {
        const key = sampleKey || selectedSample.classKey
        const fallback: PredictResponse = {
          predicted_class: key,
          confidence: 0.942,
          top_k: [
            { class: key, confidence: 0.942 },
            { class: key === 'plastic' ? 'glass' : 'paper', confidence: 0.031 },
            { class: 'trash', confidence: 0.012 },
          ],
          inference_ms: 14,
          model_version: '1.0.0-sim',
        }
        setResult(fallback)
        setLatencyMs(14)
        setError('API offline - menampilkan simulasi lokal.')
      } else {
        setError(message)
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSample = async (sample: (typeof SAMPLES)[number]) => {
    setSelectedSample(sample)
    setError(null)
    try {
      const file = await fetchImageAsFile(sample.image, sample.image.split('/').pop() || 'sample.jpg')
      await runPrediction(file, file.name, sample.image, sample.classKey)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat sampel.')
      setPreviewUrl(sample.image)
    }
  }

  useEffect(() => {
    void handleSample(SAMPLES[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onTry = () => {
    onTryDemo()
    const idx = SAMPLES.findIndex((x) => x.id === selectedSample.id)
    const next = SAMPLES[(idx + 1) % SAMPLES.length]
    void handleSample(next)
  }

  const activeBin: ActiveBin =
    activeClass.category === 'organic'
      ? 'green'
      : activeClass.category === 'hazardous'
      ? 'amber'
      : 'blue'

  const statusText = loading ? 'Memindai...' : result ? 'Hasil siap' : 'Menunggu'
  const capCards = [
    { icon: Layers, title: 'Pemilahan di Sumber', desc: 'Identifikasi 9 kelas limbah sejak titik kumpul.' },
    { icon: ShieldCheck, title: 'Guardrail Akurasi', desc: 'Validasi otomatis sebelum masuk wadah tujuan.' },
    { icon: FileSpreadsheet, title: 'Jejak Data ESG', desc: 'Catatan klasifikasi rapi untuk pelaporan rutin.' },
  ]

  return (
    <section className={compact ? 'grid min-h-0 flex-1 grid-cols-12 items-stretch gap-3 overflow-hidden xl:gap-4' : 'grid gap-6 py-6 lg:grid-cols-12 lg:items-start'}>
      <div className={compact ? 'col-span-12 flex min-h-0 flex-col justify-between overflow-hidden py-0.5 lg:col-span-6' : 'lg:col-span-6'}>
        <motion.div className="flex min-h-0 flex-1 flex-col justify-center gap-[clamp(0.75rem,1.6vh,1.4rem)] py-[clamp(0.5rem,1.5vh,1.25rem)]" variants={container} initial="hidden" animate="show">
          <motion.h1 variants={item} className="max-w-[760px] text-[clamp(1.75rem,3vw,3.6rem)] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#0F172A]">
            Otomatisasi Pemilahan Limbah dengan <span className="text-[#0D9488]">Kecerdasan Buatan</span>
          </motion.h1>
          <motion.p variants={item} className="max-w-[660px] text-[clamp(12px,0.98vw,16.5px)] leading-[1.65] text-slate-600">
            Sistem klasifikasi gambar berbasis YOLOv8n-cls dan FastAPI yang mengenali 9 kategori sampah secara otomatis, menyaring hasil dengan batas keyakinan minimal agar tidak salah buang, serta membantu tim memilah ke wadah yang tepat dan mencatat datanya untuk laporan ESG.
          </motion.p>

          <motion.div variants={item}>
            <Link to="/dashboard" className="inline-flex h-10 items-center gap-2.5 rounded-xl bg-[#0D9488] px-6 text-[14px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(13,148,136,0.8)] transition hover:-translate-y-0.5 hover:bg-[#0F766E] xl:h-12 xl:px-7 xl:text-[15px]">
              Buka Dashboard Utama <ArrowRight size={17} />
            </Link>
          </motion.div>
        </motion.div>

        <motion.div className="mt-2 shrink-0" variants={container} initial="hidden" animate="show">
          <div className="grid grid-cols-3 gap-2">
            {capCards.map((c) => (
              <motion.div key={c.title} variants={item} whileHover={{ y: -3, boxShadow: '0 10px 24px -12px rgba(15,23,42,0.18)' }} className="flex flex-col gap-0.5 rounded-xl border border-slate-200/80 bg-white px-2.5 py-2 transition-colors xl:gap-1 xl:px-3 xl:py-2.5">
                <c.icon className="h-3.5 w-3.5 text-[#0D9488]" />
                <div className="text-[11px] font-bold leading-tight text-[#0F172A] xl:text-xs">{c.title}</div>
                <p className="text-[10px] leading-snug text-slate-600 xl:text-[11px]">{c.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>

      <div className={compact ? 'col-span-12 min-h-0 overflow-hidden lg:col-span-6' : 'lg:col-span-6'} ref={sandboxRef}>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className={
            compact
              ? 'relative flex h-full min-h-[340px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 shadow-[0_8px_30px_-10px_rgba(15,23,42,0.12)]'
              : 'relative flex aspect-[4/3] min-h-[420px] w-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 shadow-[0_8px_30px_-10px_rgba(15,23,42,0.12)]'
          }
        >
          <IsometricConveyorStage imageUrl={previewUrl} label={activeClass.label} scanning={loading} activeBin={activeBin} />

          <div className="relative z-10 flex h-full flex-col justify-between p-3.5">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-slate-900">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/90 bg-white/85 shadow-sm backdrop-blur-md">
                    <Camera size={14} className="text-[#0D9488]" />
                  </div>
                  <h2 className="text-xs font-semibold text-slate-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] xl:text-sm">Uji Coba Model Interaktif &mdash; Live Preview</h2>
                </div>
                <button onClick={onTry} className="rounded-xl border border-white/80 bg-white/75 px-3 py-1 text-xs font-medium text-slate-800 shadow-[0_2px_10px_rgba(15,23,42,0.06)] backdrop-blur-md transition hover:bg-white/95">
                  Coba Sampel
                </button>
              </div>

              <div className="mt-3 flex w-fit flex-col gap-1.5">
                <AnimatePresence mode="wait">
                  <motion.div key={activeClass.key + (loading ? '-l' : '-r')} initial={{ opacity: 0, y: -6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.22 }} className={`inline-flex w-fit items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold shadow-[0_2px_10px_rgba(15,23,42,0.06)] backdrop-blur-md ${isValid ? 'border-emerald-200/90 bg-emerald-50/90 text-emerald-800' : 'border-amber-200/90 bg-amber-50/90 text-amber-800'}`}>
                    <span className="font-bold tracking-wide">{activeClass.label.toUpperCase()}</span>
                    <span>&mdash;</span>
                    {confidencePct !== null ? <AnimatedPercent value={confidencePct} /> : <span>--%</span>}
                    <span>CONFIDENCE</span>
                  </motion.div>
                </AnimatePresence>
                <div className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-white/90 bg-white/85 px-3 py-1.5 text-xs text-slate-700 shadow-[0_2px_10px_rgba(15,23,42,0.06)] backdrop-blur-md">
                  {loading ? <ScanLine size={12} className="animate-pulse text-[#0D9488]" /> : isValid ? <CheckCircle2 size={12} className="text-emerald-600" /> : <AlertTriangle size={12} className="text-amber-600" />}
                  <span>Ambang Batas: 70% {loading ? 'Memindai' : isValid ? 'Valid' : 'Perlu Tinjauan'}</span>
                </div>
                <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-white/90 bg-white/85 px-3 py-1.5 text-xs text-slate-700 shadow-[0_2px_10px_rgba(15,23,42,0.06)] backdrop-blur-md">
                  <span>Kategori: {style.label}</span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-100/90 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                    <Activity size={10} className={loading ? 'animate-pulse text-[#0D9488]' : 'text-slate-500'} />
                    {statusText}{!loading && latencyMs > 0 ? ` / ${latencyMs} ms` : ''}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-auto flex flex-col gap-1.5">
              <div className="flex flex-wrap justify-center gap-1.5">
                {SAMPLES.map((s) => {
                  const active = selectedSample.id === s.id
                  return (
                    <button
                      key={s.id}
                      onClick={() => void handleSample(s)}
                      className={`flex w-[32%] items-center justify-center gap-1.5 rounded-lg border px-2 py-1.5 text-center text-[11px] font-medium text-slate-800 backdrop-blur-md transition ${active ? 'border-[#0D9488] bg-white/85 ring-1 ring-[#0D9488]/30 shadow-sm' : 'border-white/75 bg-white/55 hover:bg-white/80'}`}
                    >
                      <img src={s.image} alt={s.label} className="h-5 w-5 shrink-0 object-contain" />
                      <span className="truncate">{s.label}</span>
                    </button>
                  )
                })}
              </div>

              <AnimatePresence>
                {error && (
                  <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-lg border border-amber-200/90 bg-amber-50/92 px-2.5 py-1.5 text-[10px] text-amber-800 backdrop-blur-sm">
                    {error}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}