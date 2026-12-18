import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Camera,
  Layers,
  SlidersHorizontal,
  UploadCloud,
} from 'lucide-react'
import { BatchUploadTab } from '../components/dashboard/BatchUploadTab'
import { CameraTab } from '../components/dashboard/CameraTab'
import { MonitoringTab } from '../components/dashboard/MonitoringTab'
import { SingleUploadTab } from '../components/dashboard/SingleUploadTab'
import { type ApiStatus } from '../services/wasteApi'
import {
  clearHistoryStorage,
  loadHistory,
  saveHistory,
  type HistoryEntry,
} from '../types/dashboard'

type DashboardTab = 'single' | 'batch' | 'camera' | 'monitoring'

interface Props {
  apiStatus: ApiStatus
}

const TABS: {
  key: DashboardTab
  label: string
  icon: typeof UploadCloud
}[] = [
  { key: 'single', label: 'Pindai Foto', icon: UploadCloud },
  { key: 'batch', label: 'Pindai Banyak', icon: Layers },
  { key: 'camera', label: 'Kamera Live', icon: Camera },
  { key: 'monitoring', label: 'Laporan', icon: Activity },
]

export function DashboardPage({ apiStatus }: Props) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('single')
  const [thresholdPct, setThresholdPct] = useState(70)
  const [topK, setTopK] = useState(3)
  const [showSettings, setShowSettings] = useState(false)
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())

  const handleRecordHistory = useCallback((incoming: HistoryEntry[]) => {
    setHistory((prev) => {
      const updated = [...incoming, ...prev].slice(0, 500)
      saveHistory(updated)
      return updated
    })
  }, [])

  const handleClearHistory = useCallback(() => {
    setHistory([])
    clearHistoryStorage()
  }, [])

  const threshold = thresholdPct / 100
  const apiOnline = apiStatus === 'online'
  const statusDot =
    apiStatus === 'online' ? '#10B981' : apiStatus === 'checking' ? '#94A3B8' : '#F59E0B'

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#0F172A]">
      {/* Serene Minimalist Sortix Dashboard Header (No Overview/Landing Links) */}
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-[#F6F5F1]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-4 px-5">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0D9488] shadow-[0_8px_20px_-8px_rgba(13,148,136,0.7)]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z"
                  fill="white"
                  fillOpacity="0.22"
                  stroke="white"
                  strokeWidth="1.4"
                />
                <path
                  d="M8 12L10.8 14.8L16.5 9"
                  stroke="white"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="leading-none">
              <div className="text-[15px] font-extrabold tracking-[-0.02em] text-[#0F172A]">
                Sortix
              </div>
              <div className="mt-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#64748B]">
                Dashboard Pemilahan
              </div>
            </div>
          </div>

          {/* Center Warm Pill Switcher */}
          <nav className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-[#ECEBE6]/80 p-1 md:flex">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-white text-[#0F172A] shadow-[0_2px_8px_-2px_rgba(15,23,42,0.12)]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  <Icon size={14} className={active ? 'text-[#0D9488]' : ''} />
                  {tab.label}
                  {tab.key === 'monitoring' && history.length > 0 && (
                    <span className="mono ml-0.5 rounded-full bg-[#0D9488]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#0F766E]">
                      {history.length}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right Controls: Live Status, Settings Popover, Subtle Back */}
          <div className="relative flex items-center gap-2">
            <span
              className="hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold sm:inline-flex"
              style={{
                background: apiOnline ? '#ECFDF5' : '#FFFBEB',
                borderColor: apiOnline ? '#A7F3D0' : '#FDE68A',
                color: apiOnline ? '#065F46' : '#92400E',
              }}
            >
              <span className="h-2 w-2 rounded-full" style={{ background: statusDot }} />
              {apiOnline ? 'Siap Memindai' : 'Server Offline'}
            </span>

            <button
              type="button"
              onClick={() => setShowSettings((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                showSettings
                  ? 'border-[#0D9488] bg-[#ECFEFF] text-[#0F766E]'
                  : 'border-slate-200 bg-white text-[#475569] hover:text-[#0F172A]'
              }`}
              title="Atur ambang keyakinan dan jumlah perbandingan"
            >
              <SlidersHorizontal size={13} />
              <span className="hidden sm:inline">Atur</span>
              <span className="mono text-[11px] font-bold text-[#0D9488]">{thresholdPct}%</span>
            </button>

            <Link
              to="/"
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#64748B] transition hover:text-[#0F172A]"
            >
              <ArrowLeft size={13} /> <span className="hidden sm:inline">Beranda</span>
            </Link>

            {/* Clean Settings Popover */}
            <AnimatePresence>
              {showSettings && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-12 z-30 w-72 rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.18)]"
                >
                  <div className="text-xs font-bold text-[#0F172A]">Pengaturan Pemilahan</div>
                  <p className="mt-0.5 text-[11px] text-[#64748B]">
                    Sesuaikan batas keyakinan minimal agar hasil tetap akurat.
                  </p>

                  <div className="mt-4 space-y-4">
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#0F172A]">Batas Validasi</span>
                        <span className="mono font-bold text-[#0D9488]">{thresholdPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={95}
                        step={5}
                        value={thresholdPct}
                        onChange={(e) => setThresholdPct(Number(e.target.value))}
                        className="mt-2 h-1.5 w-full accent-[#0D9488]"
                      />
                    </div>

                    <div>
                      <div className="mb-2 text-xs font-semibold text-[#0F172A]">
                        Jumlah Perbandingan Kelas
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[1, 3, 5, 9].map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setTopK(k)}
                            className={`mono rounded-full border px-3 py-1 text-xs font-bold transition ${
                              topK === k
                                ? 'border-[#0D9488] bg-[#0D9488] text-white'
                                : 'border-slate-200 bg-[#F6F5F1] text-[#475569] hover:bg-white'
                            }`}
                          >
                            {k === 9 ? 'Semua (9)' : `Top ${k}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Mobile Pill Bar */}
        <div className="border-t border-slate-200/70 px-4 py-2 md:hidden">
          <div className="flex gap-1.5 overflow-x-auto">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const active = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                    active ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]'
                  }`}
                >
                  <Icon size={13} className={active ? 'text-[#0D9488]' : ''} />
                  {tab.label}
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main
        className="mx-auto max-w-[1360px] px-5 py-7"
        onClick={() => {
          if (showSettings) setShowSettings(false)
        }}
      >
        {!apiOnline && (
          <div className="mb-6 flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900">
            <AlertCircle size={16} className="shrink-0 text-amber-600" />
            <span>
              Layanan analisis sedang tidak terhubung. Pastikan server lokal sudah dinyalakan terlebih dahulu.
            </span>
          </div>
        )}

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
        >
          {activeTab === 'single' && (
            <SingleUploadTab
              threshold={threshold}
              topK={topK}
              apiOnline={apiOnline}
              onRecordHistory={handleRecordHistory}
            />
          )}
          {activeTab === 'batch' && (
            <BatchUploadTab
              threshold={threshold}
              topK={topK}
              apiOnline={apiOnline}
              onRecordHistory={handleRecordHistory}
            />
          )}
          {activeTab === 'camera' && (
            <CameraTab
              threshold={threshold}
              topK={topK}
              apiOnline={apiOnline}
              onRecordHistory={handleRecordHistory}
            />
          )}
          {activeTab === 'monitoring' && (
            <MonitoringTab history={history} onClearHistory={handleClearHistory} />
          )}
        </motion.div>
      </main>
    </div>
  )
}
