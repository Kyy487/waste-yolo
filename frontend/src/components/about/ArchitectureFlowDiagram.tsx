import { useState } from 'react'
import { motion } from 'framer-motion'

export type StepId = '01' | '02' | '03'

interface Props {
  activeStep: StepId
  onSelect: (step: StepId) => void
}

const HOTSPOTS: { id: StepId; left: string; top: string }[] = [
  { id: '01', left: '14%', top: '50%' },
  { id: '02', left: '50%', top: '28%' },
  { id: '03', left: '80%', top: '50%' },
]

export function ArchitectureFlowDiagram({ activeStep, onSelect }: Props) {
  const [src, setSrc] = useState('/images/architecture-flow-3d.jpg')
  const [hovered, setHovered] = useState<StepId | null>(null)

  return (
    <motion.div className="relative min-h-0 w-full flex-1 overflow-hidden" initial={{ opacity: 0, scale: 0.985 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.45, ease: 'easeOut', delay: 0.1 }}>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative aspect-[16/9] h-auto max-h-full w-full max-w-full">
          {src ? (
            <motion.img
              key={src}
              src={src}
              alt="Diagram arsitektur alur kerja 3D Sortix"
              className="absolute inset-0 h-full w-full object-contain"
              loading="lazy"
              decoding="async"
              draggable={false}
              initial={{ opacity: 0.6 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.35 }}
              onError={() => {
                if (src.endsWith('.jpg')) setSrc('/images/architecture-flow-3d.jpeg')
                else if (src.endsWith('.jpeg')) setSrc('/images/architecture-flow-3d.png')
                else setSrc('')
              }}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
              <div>
                <div className="text-xs font-semibold text-slate-500">Visual 3D arsitektur</div>
                <div className="mt-1 text-[10px] text-slate-400">Simpan aset ke <span className="font-mono">frontend/public/images/architecture-flow-3d.png</span></div>
              </div>
            </div>
          )}

          <div className="absolute inset-0">
            {HOTSPOTS.map((spot) => {
              const active = activeStep === spot.id
              const isHover = hovered === spot.id
              return (
                <button
                  key={spot.id}
                  type="button"
                  aria-label={`Pilih tahap ${spot.id}`}
                  aria-pressed={active}
                  onMouseEnter={() => { setHovered(spot.id); onSelect(spot.id) }}
                  onMouseLeave={() => setHovered(null)}
                  onFocus={() => { setHovered(spot.id); onSelect(spot.id) }}
                  onBlur={() => setHovered(null)}
                  onClick={() => onSelect(spot.id)}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: spot.left, top: spot.top }}
                >
                  <span className="relative flex h-6 w-6 items-center justify-center">
                    <span className={`absolute inline-flex h-full w-full rounded-full transition-opacity ${active ? 'animate-ping bg-[#0D9488]/35 opacity-100' : 'animate-ping bg-emerald-500/15 opacity-70'}`} />
                    <motion.span
                      animate={{ scale: active ? 1.2 : isHover ? 1.1 : 1 }}
                      transition={{ type: 'spring', stiffness: 360, damping: 22 }}
                      className={`relative inline-flex h-4 w-4 items-center justify-center rounded-full border-2 transition-colors ${
                        active
                          ? 'border-[#0D9488] bg-[#0D9488] text-white shadow-[0_0_12px_rgba(13,148,136,0.45)]'
                          : 'border-[#0D9488]/70 bg-white/85 text-[#0D9488] hover:bg-[#ECFDF9]'
                      }`}
                    >
                      <span className="text-[7px] font-bold leading-none">{spot.id === '01' ? '1' : spot.id === '02' ? '2' : '3'}</span>
                    </motion.span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
