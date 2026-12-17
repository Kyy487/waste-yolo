import { ArrowLeft, Gauge, Server, UploadCloud } from 'lucide-react'
import { Link } from 'react-router-dom'

export function DashboardPlaceholder() {
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-16">
      <div className="mx-auto max-w-3xl rounded-3xl border border-[#E5E7EB] bg-white p-10 shadow-[0_4px_20px_-2px_rgba(15,23,42,0.05)]">
        <div className="mb-4 inline-flex rounded-full border border-[#BFDBFE] bg-[#EFF6FF] px-3 py-1 mono text-[11px] font-medium text-[#1D4ED8]">/dashboard</div>
        <h1 className="text-3xl font-extrabold tracking-[-0.02em] text-[#0F172A]">Dashboard Operasional</h1>
        <p className="mt-3 max-w-2xl text-[#475569] leading-7">
          Halaman ini disiapkan sebagai fondasi tahap berikutnya. Operasional upload batch, monitoring histori, dan integrasi pelaporan akan ditempatkan di sini tanpa mengubah alur API `/v1` yang sudah ada.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: UploadCloud, title: 'Batch Upload', desc: 'Rencana: unggah banyak gambar ke /v1/predict/batch.' },
            { icon: Gauge, title: 'Monitoring', desc: 'Rencana: metrik sesi, confidence, dan status validasi.' },
            { icon: Server, title: 'Integrasi API', desc: 'Sudah siap: health, classes, model, predict.' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-[#E5E7EB] bg-[#F6F5F1] p-5">
              <item.icon className="text-[#0D9488]" size={20} />
              <div className="mt-3 font-semibold text-[#0F172A]">{item.title}</div>
              <p className="mt-1 text-sm leading-6 text-[#475569]">{item.desc}</p>
            </div>
          ))}
        </div>
        <Link to="/" className="mt-8 inline-flex items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] hover:bg-[#F8FAFC]">
          <ArrowLeft size={16} /> Kembali ke Overview
        </Link>
      </div>
    </main>
  )
}
