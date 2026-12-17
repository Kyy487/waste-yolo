import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Camera,
  Cpu,
  GitFork,
  Leaf,
  Package,
  Recycle,
  ShieldCheck,
  Target,
  Trash2,
  TriangleAlert,
  Workflow,
} from 'lucide-react'
import { CATEGORY_STYLES, WASTE_CLASSES } from '../../data/wasteClasses'
import type { WasteCategory } from '../../data/wasteClasses'

const CATEGORY_ICONS: Record<WasteCategory, typeof Recycle> = {
  recycle: Recycle,
  organic: Leaf,
  hazardous: TriangleAlert,
  residue: Trash2,
}

const FLOW = [
  { icon: Camera, title: 'Input Kamera', desc: '224\u00D7224 px' },
  { icon: Cpu, title: 'YOLOv8n-cls', desc: 'ONNX FastAPI' },
  { icon: ShieldCheck, title: 'Validasi', desc: 'Ambang \u2265 70%' },
  { icon: GitFork, title: 'Panduan Pilah', desc: 'Wadah & Audit' },
]

export function BottomSummaryCards({ compact = false }: { compact?: boolean }) {
  const [activeKey, setActiveKey] = useState(WASTE_CLASSES[0].key)

  const card = compact
    ? 'bg-white border border-slate-200/80 rounded-2xl px-3 py-2.5 flex flex-col justify-between shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)] min-h-0'
    : 'bg-white border border-slate-200/80 rounded-2xl px-6 py-5 flex flex-col justify-between shadow-[0_2px_12px_-2px_rgba(15,23,42,0.04)]'

  return (
    <motion.section className={compact ? 'shrink-0 pt-2' : 'pb-14'} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.1 }}>
      <div className={compact ? 'grid items-stretch gap-2.5 lg:grid-cols-3' : 'grid gap-6 lg:grid-cols-3'}>
        <div className={card}>
          <div className="mb-2 flex items-center justify-center gap-2">
            <Package className="h-3.5 w-3.5 text-[#0D9488]" />
            <h3 className="text-[13px] font-bold text-[#0F172A]">Katalog 9 Kelas MWCD</h3>
          </div>
          <div className="flex flex-1 flex-wrap content-center justify-center gap-1.5">
            {WASTE_CLASSES.map((item) => {
              const s = CATEGORY_STYLES[item.category]
              const selected = item.key === activeKey
              const Icon = CATEGORY_ICONS[item.category]
              return (
                <motion.button
                  key={item.key}
                  onClick={() => setActiveKey(item.key)}
                  whileHover={{ y: -1, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${selected ? 'ring-1 ring-[#0D9488] ring-offset-1 shadow-sm' : 'hover:opacity-90'}`}
                  style={{ background: s.badgeBg, color: s.badgeText, border: `1px solid ${s.badgeBorder}` }}
                >
                  <Icon className="h-3 w-3" />
                  {item.label}
                </motion.button>
              )
            })}
          </div>
        </div>

        <div className={card}>
          <div className="mb-2 flex items-center justify-center gap-2">
            <Workflow className="h-3.5 w-3.5 text-[#0D9488]" />
            <h3 className="text-[13px] font-bold text-[#0F172A]">Alur Sistem &amp; API</h3>
          </div>
          <div className="flex flex-1 items-center justify-between gap-1">
            {FLOW.map((step, i) => (
              <div key={step.title} className="contents">
                <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-[#0D9488]">
                    <step.icon size={14} />
                  </div>
                  <div className="mt-1 text-[10px] font-semibold leading-tight text-slate-800 xl:text-[11px]">{step.title}</div>
                  <div className="mt-0.5 text-[9px] leading-tight text-slate-500 xl:text-[10px]">{step.desc}</div>
                </div>
                {i < FLOW.length - 1 && <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300" />}
              </div>
            ))}
          </div>
        </div>

        <div className={card}>
          <div className="mb-2 flex items-center justify-center gap-2">
            <Target className="h-3.5 w-3.5 text-[#0D9488]" />
            <h3 className="text-[13px] font-bold text-[#0F172A]">Validasi &amp; Audit</h3>
          </div>
          <div className="grid flex-1 grid-cols-4 items-center gap-2 text-center">
            <div>
              <div className="font-mono text-sm font-bold text-[#0F172A] xl:text-base">95.93%</div>
              <div className="text-[10px] font-medium leading-tight text-slate-600 xl:text-[11px]">Val Accuracy</div>
            </div>
            <div>
              <div className="font-mono text-sm font-bold text-[#0F172A] xl:text-base">94.77%</div>
              <div className="text-[10px] font-medium leading-tight text-slate-600 xl:text-[11px]">Macro-F1</div>
            </div>
            <div>
              <div className="font-mono text-sm font-bold text-[#0F172A] xl:text-base">&ge; 70%</div>
              <div className="text-[10px] font-medium leading-tight text-slate-600 xl:text-[11px]">Ambang</div>
            </div>
            <div>
              <div className="font-mono text-sm font-bold text-[#0D9488] xl:text-base">CSV</div>
              <div className="text-[10px] font-medium leading-tight text-slate-600 xl:text-[11px]">Log Audit</div>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  )
}
