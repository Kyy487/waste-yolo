import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export type SectionKey = 'overview' | 'about' | 'kategori' | 'tim'

interface Props {
  section: SectionKey
  onSectionChange: (section: SectionKey) => void
  apiStatus: 'checking' | 'online' | 'offline'
  modelVersion: string
}

const navItems: { key: SectionKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'about', label: 'About' },
  { key: 'kategori', label: 'Kategori' },
  { key: 'tim', label: 'Tim' },
]

export function Navbar({ section, onSectionChange, apiStatus }: Props) {
  const navigate = useNavigate()
  const location = useLocation()
  const isOverviewRoute = location.pathname === '/'
  const handleSelectSection = (target: SectionKey) => {
    onSectionChange(target)
    if (!isOverviewRoute) navigate('/')
  }
  const statusColor = apiStatus === 'online' ? '#10B981' : apiStatus === 'checking' ? '#94A3B8' : '#F59E0B'
  const statusBg = apiStatus === 'online' ? '#ECFDF5' : apiStatus === 'checking' ? '#F8FAFC' : '#FFFBEB'
  const statusBorder = apiStatus === 'online' ? '#A7F3D0' : apiStatus === 'checking' ? '#E2E8F0' : '#FDE68A'

  return (
    <header className="shrink-0 border-b border-[#E5E7EB]/80 bg-[#F6F5F1]/95 backdrop-blur-md">
      <div className="mx-auto flex h-12 w-full max-w-[1440px] items-center justify-between gap-4 px-5">
        <button onClick={() => handleSelectSection('overview')} className="flex items-center gap-2.5 text-left">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D9488] shadow-[0_8px_20px_-8px_rgba(13,148,136,0.7)]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z" fill="white" fillOpacity="0.22" stroke="white" strokeWidth="1.4"/>
              <path d="M8 12L10.8 14.8L16.5 9" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <div className="leading-none">
            <div className="text-[15px] font-extrabold tracking-[-0.02em] text-[#0F172A]">Sortix</div>
            <div className="mt-0.5 text-[9px] font-semibold tracking-[0.08em] text-[#64748B]">Vision & ESG</div>
          </div>
        </button>

        <nav className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-[#ECEBE6]/80 p-1 md:flex">
          {navItems.map((item) => {
            const active = isOverviewRoute && section === item.key
            return (
              <button
                key={item.key}
                onClick={() => handleSelectSection(item.key)}
                className={`rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all duration-200 ${active ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.06)]' : 'text-[#64748B] hover:text-[#0F172A]'}`}
              >
                {item.label}
              </button>
            )
          })}
        </nav>

        <div className="flex items-center gap-2.5">
          <div className="hidden items-center gap-2 rounded-full border px-2.5 py-1.5 md:flex" style={{ background: statusBg, borderColor: statusBorder }} title={apiStatus === 'online' ? 'API v1 Aktif' : apiStatus === 'checking' ? 'Mengecek API' : 'API v1 Offline'}>
            <span className="relative flex h-2 w-2">
              {apiStatus === 'online' && <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" style={{ background: statusColor }} />}
              <span className="relative inline-flex h-2 w-2 rounded-full" style={{ background: statusColor }} />
            </span>
            <span className="text-[10px] font-semibold whitespace-nowrap" style={{ color: apiStatus === 'online' ? '#065F46' : apiStatus === 'checking' ? '#64748B' : '#92400E' }}>
              {apiStatus === 'online' ? 'API v1 Aktif' : apiStatus === 'checking' ? 'Mengecek API' : 'API v1 Offline'}
            </span>
          </div>
          <NavLink to="/dashboard" className="inline-flex items-center gap-2 rounded-lg bg-[#0D9488] px-3.5 py-2 text-[12px] font-semibold text-white shadow-[0_8px_20px_-8px_rgba(13,148,136,0.7)] transition hover:bg-[#0F766E]">
            Buka Dashboard <ArrowRight size={14} />
          </NavLink>
        </div>
      </div>
      <div className="border-t border-[#E5E7EB] px-5 py-1.5 md:hidden">
        <div className="mx-auto flex max-w-[1440px] gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const active = isOverviewRoute && section === item.key
            return (
              <button key={item.key} onClick={() => handleSelectSection(item.key)} className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${active ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]'}`}>{item.label}</button>
            )
          })}
        </div>
      </div>
    </header>
  )
}
