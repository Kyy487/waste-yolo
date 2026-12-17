import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowLeftRight, CheckCircle2, Database, FileSpreadsheet, ScanLine, ShieldCheck, XCircle } from 'lucide-react'
import { ArchitectureFlowDiagram, type StepId } from './ArchitectureFlowDiagram'
import { fetchHealth } from '../../services/wasteApi'
import type { ApiStatus } from '../../services/wasteApi'

interface Props {
  apiStatus: ApiStatus
}

const STEP_INFO: Record<StepId, { title: string; body: string }> = {
  '01': {
    title: '01. Akuisisi & Preprocessing Citra',
    body: 'Kamera menangkap citra sampah di titik pemindaian, melakukan resizing otomatis ke 224\u00D7224 px, normalisasi warna, dan mengirim payload citra terkompresi ke API /v1.',
  },
  '02': {
    title: '02. Klasifikasi YOLOv8n-cls ONNX',
    body: 'Layanan FastAPI /v1 memproses citra melalui model YOLOv8n-cls ONNX, menghitung probabilitas 9 kelas dalam milidetik, serta memeriksa ambang validasi \u2265 70%.',
  },
  '03': {
    title: '03. Panduan Wadah & Audit ESG',
    body: 'Prediksi valid dipetakan ke wadah tujuan (Biru: Daur Ulang, Hijau: Organik, Kuning/Amber: B3/Residu) dan otomatis dicatat ke dalam log audit CSV untuk pelaporan ESG.',
  },
}

const STEPS: StepId[] = ['01', '02', '03']
const cardIn = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } } }

export function AboutSection({ apiStatus }: Props) {
  const [activeStep, setActiveStep] = useState<StepId>('01')
  const [latencyMs, setLatencyMs] = useState<number | null>(null)

  useEffect(() => {
    let mounted = true
    const ping = async () => {
      const t0 = performance.now()
      try {
        await fetchHealth()
        if (mounted) setLatencyMs(Math.round(performance.now() - t0))
      } catch {
        if (mounted) setLatencyMs(null)
      }
    }
    void ping()
    return () => { mounted = false }
  }, [])

  return (
    <motion.section className="flex h-full min-h-0 flex-col pt-1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
      <motion.div className="grid min-h-0 flex-1 grid-cols-1 items-stretch gap-3 lg:grid-cols-[278px_minmax(0,1fr)_248px] xl:grid-cols-[296px_minmax(0,1fr)_264px]" initial="hidden" animate="show" variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.06 } } }}>
        {/* Left */}
        <motion.div variants={cardIn} className="flex h-full min-h-0 flex-col rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05)]">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><ArrowLeftRight className="h-4 w-4" /></div>
            <h2 className="text-sm font-bold text-[#0F172A]">Manual vs. Sortix</h2>
          </div>

          <div className="mt-2.5 flex flex-1 flex-col gap-2.5">
            <motion.div whileHover={{ y: -2, scale: 1.01 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="flex flex-1 flex-col justify-center rounded-xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-rose-900">Pemilahan Manual</div>
                  <div className="mt-0.5 text-[10px] font-medium text-rose-700">Risiko Kontaminasi Tinggi</div>
                </div>
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              </div>
              <ul className="mt-2 space-y-1">
                {['Rentan salah pilah saat sortir', 'Tanpa rekam jejak data rapi', 'Kecepatan bergantung shift'].map((t) => (
                  <li key={t} className="flex gap-2 text-[11.5px] leading-snug text-rose-900/80"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-300" /><span>{t}</span></li>
                ))}
              </ul>
            </motion.div>

            <motion.div whileHover={{ y: -2, scale: 1.01 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="flex flex-1 flex-col justify-center rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3.5 py-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-emerald-950">Sortix</div>
                  <div className="mt-0.5 whitespace-nowrap text-[10px] font-semibold text-emerald-700">Akurasi 95.93% &bull; F1 94.77%</div>
                </div>
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
              </div>
              <ul className="mt-2 space-y-1">
                {['Klasifikasi 9 kelas berkecepatan milidetik', 'Validasi otomatis ambang \u2265 70%', 'Data terpusat siap rekap & audit ESG'].map((t) => (
                  <li key={t} className="flex gap-2 text-[11.5px] leading-snug text-emerald-900/80"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" /><span>{t}</span></li>
                ))}
              </ul>
            </motion.div>
          </div>
        </motion.div>

        {/* Middle */}
        <motion.div variants={cardIn} className="flex h-full min-h-0 flex-col rounded-2xl border border-slate-200/80 bg-[#F1F0EB] p-3 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05)]">
          <div className="mb-1 flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-[#0F172A]">Arsitektur Alur Kerja 3D</h2>
            <p className="hidden text-[10px] text-slate-500 md:block">Klik titik pada diagram untuk detail</p>
          </div>

          <ArchitectureFlowDiagram activeStep={activeStep} onSelect={setActiveStep} />

          <div className="mt-2 flex items-center gap-1.5">
            {STEPS.map((step) => (
              <button key={step} type="button" onClick={() => setActiveStep(step)} className={`rounded-md px-2 py-1 text-[10px] font-semibold transition ${activeStep === step ? 'bg-[#0D9488] text-white shadow-sm' : 'bg-white/80 text-slate-500 hover:bg-white hover:text-slate-700 border border-slate-200/70'}`}>
                {step === '01' ? '01. Input' : step === '02' ? '02. Inferensi' : '03. Audit'}
              </button>
            ))}
          </div>

          <motion.div key={activeStep} initial={{ opacity: 0, y: 6, scale: 0.99 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.22, ease: 'easeOut' }} className="mt-1.5 flex items-center gap-2.5 rounded-xl border border-slate-200/70 bg-white px-3 py-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0D9488] text-[10px] font-bold text-white">{activeStep}</span>
            <div className="min-w-0">
              <div className="text-[11px] font-bold leading-tight text-[#0F172A]">{STEP_INFO[activeStep].title}</div>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-600">{STEP_INFO[activeStep].body}</p>
            </div>
          </motion.div>
        </motion.div>

        {/* Right */}
        <motion.div variants={cardIn} className="flex h-full min-h-0 flex-col gap-2.5">
          <div className="shrink-0 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05)]">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#0D9488]" />
              <h2 className="text-sm font-bold text-[#0F172A]">Spesifikasi &amp; Validasi</h2>
            </div>

            <div className="mt-2 space-y-1.5">
              {[
                { icon: ScanLine, label: 'Model', value: 'YOLOv8n-cls ONNX' },
                { icon: CheckCircle2, label: 'Mode', value: '1 Label per Frame' },
                { icon: ShieldCheck, label: 'Validasi', value: 'Ambang Batas \u2265 70%' },
                { icon: Database, label: 'Dataset', value: 'MWCD V1 (CC BY 4.0)' },
              ].map((row) => (
                <motion.div key={row.label} whileHover={{ x: 3, backgroundColor: '#F0FDFA' }} transition={{ duration: 0.18 }} className="flex items-center gap-2 rounded-lg border border-slate-200/60 bg-[#F8FAFC] px-2.5 py-1.5">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#E6F4F1] text-[#0D9488]"><row.icon className="h-3.5 w-3.5" /></div>
                  <div className="min-w-0">
                    <div className="text-[9.5px] font-medium uppercase leading-none tracking-wide text-slate-400">{row.label}</div>
                    <div className="mt-0.5 text-[11px] font-semibold leading-tight text-[#0F172A]">{row.value}</div>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className={`mt-2 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[10.5px] font-medium ${apiStatus === 'online' ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
              <span className="relative flex h-2 w-2 shrink-0">
                {apiStatus === 'online' && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
                <span className={`relative inline-flex h-2 w-2 rounded-full ${apiStatus === 'online' ? 'bg-emerald-500' : apiStatus === 'checking' ? 'bg-slate-300' : 'bg-amber-400'}`} />
              </span>
              <span className="whitespace-nowrap">{apiStatus === 'online' ? `API /v1 aktif${latencyMs !== null ? ` (~${latencyMs} ms)` : ''}` : apiStatus === 'checking' ? 'Mengecek API /v1...' : 'API /v1 offline (-)'}</span>
            </div>
          </div>

          <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05)]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[clamp(12px,0.85vw,14px)] font-bold text-[#0F172A]">Endpoint API /v1</h2>
              <span className="font-mono text-[clamp(9px,0.65vw,11px)] text-slate-500">:8000</span>
            </div>
            <div className="mt-2 flex min-h-0 flex-1 flex-col justify-evenly gap-1.5">
              {[
                { method: 'GET', path: '/v1/health', desc: 'status', tone: 'get' as const },
                { method: 'GET', path: '/v1/model', desc: 'metadata', tone: 'get' as const },
                { method: 'GET', path: '/v1/classes', desc: '9 kelas', tone: 'get' as const },
                { method: 'POST', path: '/v1/predict', desc: 'inferensi', tone: 'post' as const },
              ].map((ep) => (
                <motion.div key={ep.path} whileHover={{ x: 3 }} transition={{ duration: 0.16 }} className="flex min-w-0 items-center gap-2 rounded-lg bg-[#F8FAFC] px-2 py-[clamp(4px,0.55vh,8px)] text-[clamp(10px,0.72vw,12px)] hover:bg-[#F1F5F9]">
                  <span className={`inline-flex w-[clamp(34px,2.5vw,44px)] shrink-0 justify-center rounded px-1 py-0.5 font-mono text-[clamp(9px,0.62vw,10px)] font-semibold ${ep.tone === 'post' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'}`}>{ep.method}</span>
                  <span className="min-w-0 flex-1 truncate font-mono text-slate-700">{ep.path}</span>
                  <span className="shrink-0 whitespace-nowrap text-[clamp(9px,0.62vw,10px)] text-slate-500">{ep.desc}</span>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      </motion.div>

      <motion.div className="mt-2 grid shrink-0 gap-2 lg:grid-cols-3" initial="hidden" animate="show" variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.07, delayChildren: 0.24 } } }}>
        {[
          { no: '01', icon: ScanLine, title: 'Akuisisi Multi-Sumber', body: 'Mendukung input sampel uji, unggahan citra digital, dan integrasi titik sortir fasilitas.' },
          { no: '02', icon: ShieldCheck, title: 'Guardrail Confidence 70%', body: 'Menyaring hasil prediksi di bawah ambang batas agar operator dapat meninjau ulang secara aman.' },
          { no: '03', icon: FileSpreadsheet, title: 'Pencatatan Audit ESG', body: 'Menyimpan riwayat klasifikasi dan panduan wadah secara konsisten untuk pelaporan keberlanjutan.' },
        ].map((card) => (
          <motion.div key={card.no} variants={cardIn} whileHover={{ y: -3, boxShadow: '0 10px 24px -10px rgba(15,23,42,0.14)' }} transition={{ type: 'spring', stiffness: 320, damping: 24 }} className="flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05)]">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6F4F1] text-[#0D9488]"><card.icon className="h-3.5 w-3.5" /></div>
            <div className="min-w-0">
              <h3 className="text-xs font-bold text-[#0F172A]">{card.no}. {card.title}</h3>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-600">{card.body}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.section>
  )
}
