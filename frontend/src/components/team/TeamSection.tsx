import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, CheckCircle2 } from 'lucide-react'

interface TeamMember {
  id: string
  name: string
  nrp: string
  role: string
  roleBadge: string
  summary: string
  tasks: string[]
  tech: string[]
  image: string
  initials: string
}

const MEMBERS: TeamMember[] = [
  {
    id: 'riezky',
    name: 'Moch Riezky Dwi Kuswanto',
    nrp: 'NRP 152024133',
    role: 'Project Lead & Website Development',
    roleBadge: 'Project Lead & Web Dev',
    summary:
      'Memimpin perancangan awal arsitektur Sortix sekaligus membangun antarmuka web interaktif yang terhubung ke API lokal.',
    tasks: [
      'Menyusun rancangan awal sistem & alur kerja 3 tahap',
      'Membangun antarmuka website Sortix (Overview, About, Kategori, Tim)',
      'Integrasi dashboard dengan endpoint FastAPI /v1',
    ],
    tech: ['Rancangan', 'React 19', 'TypeScript', 'Tailwind CSS', 'FastAPI /v1'],
    image: '/images/Tim/Riezky.JPG',
    initials: 'MR',
  },
  {
    id: 'handhika',
    name: 'Handhika Adhitya Pranata',
    nrp: 'NRP 152024165',
    role: 'ML Engineer',
    roleBadge: 'ML Engineer',
    summary:
      'Mengevaluasi performa model klasifikasi limbah sekaligus menyiapkan alur deployment agar siap dipakai di sistem.',
    tasks: [
      'Evaluasi metrik model (akurasi, Macro-F1, & pengujian sampel)',
      'Penyiapan & verifikasi deployment model untuk inferensi',
      'Kalibrasi ambang batas validasi & keandalan hasil prediksi',
    ],
    tech: ['YOLOv8n-cls', 'ONNX', 'Evaluasi', 'Deployment', 'Python'],
    image: '/images/tim-handhika.jpg',
    initials: 'HA',
  },
  {
    id: 'aldi',
    name: 'Aldi Ahmad Fikriyadi',
    nrp: 'NRP 152024022',
    role: 'Data Trainer',
    roleBadge: 'Data Trainer',
    summary:
      'Mengelola kurasi, pelabelan, dan kualitas dataset 9 kelas agar model tangguh di kondisi nyata.',
    tasks: [
      'Kurasi & pelabelan dataset 9 kelas sampah MWCD V1',
      'Pembersihan, seleksi sampel, & pembagian data latih/validasi',
      'Pengujian variasi pencahayaan, sudut, & kualitas label',
    ],
    tech: ['MWCD V1', '9 Kelas', 'Data Curation', 'Labeling', 'QA Dataset'],
    image: '/images/tim-aldi.jpg',
    initials: 'AA',
  },
]

function Avatar({
  src,
  alt,
  initials,
  className,
  textClassName,
}: {
  src: string
  alt: string
  initials: string
  className: string
  textClassName: string
}) {
  const [broken, setBroken] = useState(false)
  return (
    <div className={`relative overflow-hidden bg-[#F4F4F2] ${className}`}>
      {!broken ? (
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover object-top"
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setBroken(true)}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#ECF9F7] to-[#E7F2EF]">
          <span className={`font-bold tracking-tight text-[#0D766E] ${textClassName}`}>{initials}</span>
        </div>
      )}
    </div>
  )
}

const cardIn = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' as const } },
}

export function TeamSection() {
  const [selectedId, setSelectedId] = useState<string>(MEMBERS[0].id)
  const selected = useMemo(() => MEMBERS.find((m) => m.id === selectedId) ?? MEMBERS[0], [selectedId])

  return (
    <motion.section
      className="flex h-full min-h-0 flex-col overflow-hidden pt-1"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      <div className="grid min-h-0 flex-1 grid-cols-1 items-stretch gap-3.5 overflow-hidden lg:grid-cols-[410px_minmax(0,1fr)] xl:grid-cols-[450px_minmax(0,1fr)]">
        <div className="flex min-h-0 flex-col overflow-hidden">
          <motion.div
            className="flex min-h-0 flex-1 flex-col gap-2.5"
            initial="hidden"
            animate="show"
            variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.04 } } }}
          >
            {MEMBERS.map((member) => {
              const active = member.id === selectedId
              return (
                <motion.button
                  key={member.id}
                  type="button"
                  variants={cardIn}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.995 }}
                  onClick={() => setSelectedId(member.id)}
                  className={`relative flex min-h-0 flex-1 items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                    active
                      ? 'border-[#0D9488] bg-[#F4FBF9]/50 shadow-sm ring-1 ring-[#0D9488]/15'
                      : 'border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)]'
                  }`}
                >
                  {active && (
                    <span className="absolute right-2.5 top-2.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#0D9488] text-white">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                  )}
                  <Avatar
                    src={member.image}
                    alt={member.name}
                    initials={member.initials}
                    className="h-[74px] w-[74px] shrink-0 rounded-xl xl:h-[82px] xl:w-[82px]"
                    textClassName="text-lg"
                  />
                  <div className="min-w-0 flex-1 pr-5">
                    <div className="text-[13px] font-bold leading-tight text-[#0F172A] xl:text-sm">{member.name}</div>
                    <div className="mt-1 font-mono text-[10.5px] leading-none text-slate-400">{member.nrp}</div>
                    <span className="mt-2 inline-flex w-fit items-center rounded-full border border-[#BFE7E1] bg-[#ECF9F7] px-2 py-0.5 text-[10px] font-semibold text-[#0D766E]">
                      {member.roleBadge}
                    </span>
                  </div>
                </motion.button>
              )
            })}
          </motion.div>
        </div>

        <motion.div
          key={selected.id}
          initial={{ opacity: 0, x: 8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="flex h-full min-h-0 flex-col overflow-hidden"
        >
          <div className="flex min-h-0 flex-1 flex-col gap-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05)] xl:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Avatar
                  src={selected.image}
                  alt={selected.name}
                  initials={selected.initials}
                  className="h-[170px] w-[150px] shrink-0 rounded-2xl border border-slate-200/60 xl:h-[210px] xl:w-[180px]"
                  textClassName="text-3xl"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-slate-400">Profil Anggota Terpilih</p>
                    <span className="inline-flex items-center rounded-full border border-[#BFE7E1] bg-[#ECF9F7] px-2.5 py-0.5 text-[10px] font-semibold text-[#0D766E]">
                      Terpilih: {selected.name}
                    </span>
                  </div>
                  <h2 className="mt-2 text-[clamp(1.3rem,1.8vw,1.85rem)] font-bold leading-tight tracking-[-0.02em] text-[#0F172A]">{selected.name}</h2>
                  <p className="mt-1.5 font-mono text-[11px] text-slate-400">{selected.nrp}</p>
                  <span className="mt-3 inline-flex w-fit items-center rounded-full border border-[#BFE7E1] bg-[#ECF9F7] px-2.5 py-1 text-[10.5px] font-semibold text-[#0D766E]">
                    {selected.role}
                  </span>
                  <p className="mt-3 max-w-[560px] text-[12px] leading-relaxed text-slate-600 xl:text-[13px]">{selected.summary}</p>
                </div>
              </div>
            </div>

            <div className="min-h-0 flex-1 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05)] xl:p-5">
              <p className="mb-3 font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-slate-400">Tugas &amp; kontribusi utama</p>
              <div className="space-y-2.5">
                {selected.tasks.map((task) => (
                  <div key={task} className="flex items-start gap-2.5 rounded-xl border border-slate-200/60 bg-[#F8FAFC] px-3 py-2.5">
                    <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#ECF9F7] text-[#0D9488]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    </span>
                    <p className="text-[11px] leading-snug text-slate-700 xl:text-[12px]">{task}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="shrink-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05)] xl:p-5">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="mb-1.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-slate-400">Fokus teknologi</p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.tech.map((item) => (
                    <span key={item} className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 pb-0.5">
                <button type="button" aria-label="GitHub" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:text-[#0F172A]">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true"><path d="M12 2C6.48 2 2 6.58 2 12.23c0 4.52 2.87 8.35 6.84 9.7.5.1.68-.22.68-.49 0-.24-.01-1.04-.01-1.89-2.78.61-3.37-1.21-3.37-1.21-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.85.09-.67.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.73 0 0 .84-.28 2.75 1.05A9.36 9.36 0 0 1 12 6.95c.85 0 1.71.12 2.51.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.42.2 2.47.1 2.73.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.37-.01 2.47-.01 2.81 0 .27.18.59.69.49A10.02 10.02 0 0 0 22 12.23C22 6.58 17.52 2 12 2Z"/></svg>
                </button>
                <button type="button" aria-label="LinkedIn" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-slate-300 hover:text-[#0D766E]">
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true"><path d="M6.94 8.5A1.56 1.56 0 1 0 6.94 5.38a1.56 1.56 0 0 0 0 3.12ZM5.6 9.75h2.68V18H5.6V9.75Zm4.36 0h2.57v1.13h.04c.36-.68 1.24-1.4 2.55-1.4 2.73 0 3.23 1.8 3.23 4.13V18h-2.68v-3.9c0-.93-.02-2.12-1.29-2.12-1.3 0-1.5 1.01-1.5 2.05V18H9.96V9.75Z"/></svg>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.section>
  )
}
