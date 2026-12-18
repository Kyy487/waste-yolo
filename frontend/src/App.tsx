import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Navbar, type SectionKey } from './components/layout/Navbar'
import { OverviewPage } from './pages/OverviewPage'
import { DashboardPage } from './pages/DashboardPage'
import { fetchHealth, fetchModelInfo, type ApiStatus } from './services/wasteApi'

export default function App() {
  const [section, setSection] = useState<SectionKey>('overview')
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking')
  const [modelVersion, setModelVersion] = useState('1.0.0')
  const location = useLocation()
  const isDashboard = location.pathname.startsWith('/dashboard')
  const isFixed = location.pathname === '/' && (section === 'overview' || section === 'about' || section === 'kategori' || section === 'tim')

  useEffect(() => {
    let mounted = true
    const check = async () => {
      try {
        const [health, model] = await Promise.all([fetchHealth(), fetchModelInfo()])
        if (!mounted) return
        setApiStatus(health.model_loaded ? 'online' : 'offline')
        setModelVersion(model.version || '1.0.0')
      } catch {
        if (!mounted) return
        setApiStatus('offline')
      }
    }
    void check()
    const id = window.setInterval(check, 15000)
    return () => { mounted = false; window.clearInterval(id) }
  }, [])

  return (
    <div className={isFixed ? 'bg-[#F6F5F1] text-[#0F172A] lg:flex lg:h-screen lg:flex-col lg:overflow-hidden' : 'min-h-screen bg-[#F6F5F1] text-[#0F172A]'}>
      {!isDashboard && (
        <Navbar section={section} onSectionChange={setSection} apiStatus={apiStatus} modelVersion={modelVersion} />
      )}
      <Routes>
        <Route path="/" element={<OverviewPage section={section} onSectionChange={setSection} apiStatus={apiStatus} />} />
        <Route path="/dashboard" element={<DashboardPage apiStatus={apiStatus} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
