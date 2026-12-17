import { useRef } from 'react'
import type { SectionKey } from '../components/layout/Navbar'
import { HeroSection } from '../components/overview/HeroSection'
import { BottomSummaryCards } from '../components/overview/BottomSummaryCards'
import { AboutSection } from '../components/about/AboutSection'
import { KategoriSection } from '../components/kategori/KategoriSection'
import { TeamSection } from '../components/team/TeamSection'
import type { ApiStatus } from '../services/wasteApi'

interface Props {
  section: SectionKey
  onSectionChange: (s: SectionKey) => void
  apiStatus: ApiStatus
}


export function OverviewPage({ section, onSectionChange, apiStatus }: Props) {
  const sandboxRef = useRef<HTMLDivElement>(null)

  const focusSandbox = () => {
    onSectionChange('overview')
    window.setTimeout(() => sandboxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }

  const fixed = section === 'overview' || section === 'about' || section === 'kategori' || section === 'tim'

  return (
    <main className={fixed ? 'mx-auto flex h-full min-h-0 w-full max-w-[1440px] flex-1 flex-col px-5 py-2.5 lg:overflow-hidden' : 'mx-auto w-full max-w-[1440px] flex-1 px-6 py-4'}>
      {section === 'about' && <AboutSection apiStatus={apiStatus} />}
      {section === 'kategori' && <KategoriSection />}
      {section === 'tim' && <TeamSection />}

      {section === 'overview' ? (
        <>
          <HeroSection onTryDemo={focusSandbox} sandboxRef={sandboxRef} apiStatus={apiStatus} compact />
          <BottomSummaryCards compact />
        </>
      ) : null}
    </main>
  )
}
