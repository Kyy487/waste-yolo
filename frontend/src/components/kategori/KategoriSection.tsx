import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { WASTE_CLASSES } from '../../data/wasteClasses'
import type { WasteCategory, WasteClass } from '../../data/wasteClasses'

type FilterKey = 'all' | WasteCategory

const IMAGE_BY_KEY: Record<string, string> = {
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

const BG_BY_KEY: Record<string, string> = {
  battery: '#EFF0EB',
  cardboard: '#E7E6E2',
  glass: '#EBEAE6',
  metal: '#E8E9E4',
  organic: '#F2F2EF',
  paper: '#F1F2ED',
  plastic: '#E9E8E4',
  textile: '#E9E9E4',
  trash: '#EEEFEA',
}

const BIN_TONE: Record<WasteCategory, { pill: string; soft: string; border: string; text: string; dot: string; label: string; value: string }> = {
  recycle: { pill: 'bg-blue-50 text-blue-700 border-blue-200', soft: 'bg-blue-50/70', border: 'border-blue-200', text: 'text-blue-800', dot: 'bg-blue-500', label: 'Daur Ulang', value: 'Daur Ulang \u2022 Wadah Biru' },
  organic: { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200', soft: 'bg-emerald-50/70', border: 'border-emerald-200', text: 'text-emerald-800', dot: 'bg-emerald-500', label: 'Organik', value: 'Organik \u2022 Wadah Hijau' },
  hazardous: { pill: 'bg-amber-50 text-amber-800 border-amber-200', soft: 'bg-amber-50/70', border: 'border-amber-200', text: 'text-amber-900', dot: 'bg-amber-500', label: 'Khusus / B3', value: 'Khusus / B3 \u2022 Wadah Kuning/Oranye' },
  residue: { pill: 'bg-slate-100 text-slate-700 border-slate-200', soft: 'bg-slate-50', border: 'border-slate-200', text: 'text-slate-800', dot: 'bg-slate-500', label: 'Residu', value: 'Residu \u2022 Wadah Abu-abu' },
}

const FILTERS: { key: FilterKey; label: (counts: Record<FilterKey, number>) => string; dot?: string; active: string; idle: string }[] = [
  { key: 'all', label: (c) => `Semua (${c.all})`, active: 'bg-[#0F172A] text-white border-[#0F172A]', idle: 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50' },
  { key: 'recycle', label: (c) => `Daur Ulang \u2022 Biru (${c.recycle})`, dot: 'bg-blue-500', active: 'bg-blue-600 text-white border-blue-600', idle: 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50' },
  { key: 'organic', label: (c) => `Organik \u2022 Hijau (${c.organic})`, dot: 'bg-emerald-500', active: 'bg-emerald-600 text-white border-emerald-600', idle: 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50' },
  { key: 'hazardous', label: (c) => `Khusus / B3 (${c.hazardous})`, dot: 'bg-amber-500', active: 'bg-amber-500 text-white border-amber-500', idle: 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50' },
  { key: 'residue', label: (c) => `Residu \u2022 Abu-abu (${c.residue})`, dot: 'bg-slate-500', active: 'bg-slate-700 text-white border-slate-700', idle: 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50' },
]

function examplesFor(item: WasteClass): string[] {
  return item.examples.split(',').map((s) => s.replace(/\.$/, '').trim()).filter(Boolean).slice(0, 4)
}

function noteFor(item: WasteClass): string {
  const notes: Record<string, string> = {
    battery: 'Jangan campur dengan wadah umum; serahkan ke drop box B3 terdekat.',
    cardboard: 'Pastikan kering dan bersih dari minyak atau sisa makanan.',
    glass: 'Kosongkan dan bilas ringan; tangani pecahan dengan hati-hati.',
    metal: 'Kosongkan isi lalu bilas ringan sebelum dimasukkan.',
    organic: 'Pisahkan dari anorganik dan tiriskan cairan berlebih.',
    paper: 'Hindari kertas basah, berminyak, atau terlapisi plastik.',
    plastic: 'Kosongkan dan bilas ringan sebelum dibuang.',
    textile: 'Donasikan jika layak pakai; yang rusak berat masuk residu.',
    trash: 'Masukkan hanya jika tidak bisa didaur ulang atau dikompos.',
  }
  return notes[item.key] || item.guidance
}

function reasonFor(item: WasteClass): string {
  const reasons: Record<string, string> = {
    battery: 'Mengandung bahan berbahaya sehingga perlu penanganan B3 terpisah.',
    cardboard: 'Serat karton masih dapat diproses ulang bila kering dan bersih.',
    glass: 'Kaca dapat dilebur ulang tanpa menurunkan kualitas material.',
    metal: 'Logam bernilai daur ulang tinggi dan mudah diproses kembali.',
    organic: 'Sisa hayati dapat diolah menjadi kompos, bukan ke TPA.',
    paper: 'Serat kertas dapat didaur ulang jika tidak terkontaminasi.',
    plastic: 'Plastik bersih dapat dipilah untuk proses daur ulang.',
    textile: 'Kain umumnya tidak masuk alur daur ulang rumah tangga standar.',
    trash: 'Material campur/kotor ini tidak cocok untuk kompos atau daur ulang.',
  }
  return reasons[item.key] || item.guidance
}

const cardIn = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.28, ease: 'easeOut' as const } } }

export function KategoriSection() {
  const [filter, setFilter] = useState<FilterKey>('all')
  const [selectedKey, setSelectedKey] = useState<string>('plastic')

  const counts = useMemo(() => {
    const c: Record<FilterKey, number> = { all: WASTE_CLASSES.length, recycle: 0, organic: 0, hazardous: 0, residue: 0 }
    for (const item of WASTE_CLASSES) c[item.category] += 1
    return c
  }, [])

  const visible = useMemo(() => (filter === 'all' ? WASTE_CLASSES : WASTE_CLASSES.filter((i) => i.category === filter)), [filter])
  const selected = WASTE_CLASSES.find((i) => i.key === selectedKey) ?? WASTE_CLASSES[0]
  const tone = BIN_TONE[selected.category]

  const handleFilter = (key: FilterKey) => {
    setFilter(key)
    const nextVisible = key === 'all' ? WASTE_CLASSES : WASTE_CLASSES.filter((i) => i.category === key)
    if (!nextVisible.some((i) => i.key === selectedKey) && nextVisible.length > 0) {
      setSelectedKey(nextVisible[0].key)
    }
  }

  return (
    <motion.section className="flex h-full min-h-0 flex-col overflow-hidden pt-1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
      <motion.div className="shrink-0" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease: 'easeOut' }}>
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.key
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => handleFilter(f.key)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-[12px] font-semibold leading-none transition ${active ? f.active + ' shadow-sm' : f.idle}`}
              >
                {f.dot && <span className={`h-2 w-2 rounded-full ${active ? 'bg-white/80' : f.dot}`} />}
                {f.label(counts)}
              </button>
            )
          })}
        </div>
      </motion.div>

      <div className="mt-2.5 grid min-h-0 flex-1 grid-cols-1 items-stretch gap-3 overflow-hidden lg:grid-cols-[minmax(0,1fr)_325px] xl:grid-cols-[minmax(0,1fr)_370px]">
        <motion.div className="grid h-full min-h-0 auto-rows-fr grid-cols-1 content-stretch gap-2.5 sm:grid-cols-2 lg:grid-cols-3" initial="hidden" animate="show" variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.03, delayChildren: 0.04 } } }}>
          {visible.map((item) => {
            const active = selectedKey === item.key
            const t = BIN_TONE[item.category]
            return (
              <motion.button
                key={item.key}
                type="button"
                variants={cardIn}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.995 }}
                onClick={() => setSelectedKey(item.key)}
                className={`relative flex h-full min-h-0 items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${active ? 'border-[#0D9488] bg-[#F4FBF9]/40 shadow-sm ring-2 ring-[#0D9488]/20' : 'border-slate-200/80 bg-white hover:border-slate-300 hover:shadow-[0_2px_10px_-4px_rgba(15,23,42,0.08)]'}`}
              >
                {active && (
                  <span className="absolute right-2 top-2 text-[#0D9488]">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                )}
                <div className="flex aspect-square h-[clamp(72px,10vh,104px)] w-[clamp(72px,10vh,104px)] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/50 xl:h-[104px] xl:w-[104px]" style={{ backgroundColor: BG_BY_KEY[item.key] }}>
                  <img src={IMAGE_BY_KEY[item.key]} alt={item.label} className="h-full w-full object-cover" loading="lazy" decoding="async" draggable={false} />
                </div>
                <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 py-0.5">
                  <div className="pr-5 text-[13px] font-bold leading-tight text-[#0F172A] xl:text-sm">{item.label}</div>
                  <div className="font-mono text-[10.5px] leading-none text-slate-400">{item.key}</div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-500 xl:text-[11.5px]">{item.examples.split(',').slice(0, 2).join(', ')}</p>
                  <span className={`mt-1 inline-flex w-fit items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${t.pill}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${t.dot}`} />
                    {t.label}
                  </span>
                </div>
              </motion.button>
            )
          })}
        </motion.div>

        <motion.div key={selected.key} initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }} className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-[0_2px_12px_-2px_rgba(15,23,42,0.05)]">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-slate-400">Panduan kelas terpilih</p>
            <span className="inline-flex items-center rounded-full border border-[#BFE7E1] bg-[#ECF9F7] px-2 py-0.5 text-[10px] font-semibold text-[#0D766E]">Terpilih: {selected.label}</span>
          </div>

          <div className="mt-2.5 flex w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/50" style={{ backgroundColor: BG_BY_KEY[selected.key], height: 'clamp(140px, 24vh, 225px)' }}>
            <img src={IMAGE_BY_KEY[selected.key]} alt={selected.label} className="h-full w-full object-contain p-1" draggable={false} />
          </div>

          <div className="mt-2.5">
            <h2 className="text-lg font-bold leading-tight tracking-[-0.02em] text-[#0F172A] xl:text-xl">{selected.label}</h2>
            <p className="mt-0.5 font-mono text-xs text-slate-400">{selected.key}</p>
          </div>

          <div className={`mt-2.5 rounded-xl border px-3 py-2 ${tone.soft} ${tone.border}`}>
            <p className="text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-500">Masuk kelompok</p>
            <div className="mt-0.5 flex items-center gap-2">
              <span className={`h-2 w-2 rounded-full ${tone.dot}`} />
              <p className={`text-xs font-semibold ${tone.text}`}>{tone.value}</p>
            </div>
          </div>

          <div className="mt-3">
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-slate-400">Contoh sampah</p>
            <div className="flex flex-wrap gap-1.5">
              {examplesFor(selected).map((ex) => (
                <span key={ex} className="inline-flex rounded-lg border border-slate-200/70 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700">{ex}</span>
              ))}
            </div>
          </div>

          <div className="mt-3 min-h-0 flex-1 space-y-1.5 overflow-hidden text-xs leading-relaxed text-slate-600">
            <p className="line-clamp-3"><span className="font-semibold text-slate-700">Kenapa kelompok ini: </span>{reasonFor(selected)}</p>
            <p className="line-clamp-2"><span className="font-semibold text-slate-700">Catatan: </span>{noteFor(selected)}</p>
          </div>

          <div className="mt-auto pt-2.5" />
        </motion.div>
      </div>
    </motion.section>
  )
}
