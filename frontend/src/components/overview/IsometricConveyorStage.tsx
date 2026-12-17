import { AnimatePresence, motion } from 'framer-motion'

interface Props {
  imageUrl?: string
  label: string
  scanning: boolean
  activeBin: 'blue' | 'green'
}

export function IsometricConveyorStage({ imageUrl, label, scanning, activeBin }: Props) {
  const blueActive = activeBin === 'blue'
  const greenActive = activeBin === 'green'

  return (
    <div className="absolute inset-0 z-0 overflow-hidden bg-[#ECEAE4]">
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="bgG" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor="#F6F5F1" />
            <stop offset="100%" stopColor="#DADDD6" />
          </linearGradient>
          <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E7E8E2" />
            <stop offset="100%" stopColor="#C9CDC5" />
          </linearGradient>
          <linearGradient id="beltTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8B919A" />
            <stop offset="100%" stopColor="#5F6670" />
          </linearGradient>
          <linearGradient id="beltSide" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5B616A" />
            <stop offset="100%" stopColor="#3F454D" />
          </linearGradient>
          <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D7DBE0" />
            <stop offset="100%" stopColor="#9AA3AE" />
          </linearGradient>
          <linearGradient id="beamG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" stopOpacity="0.0" />
            <stop offset="45%" stopColor="#34D399" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#34D399" stopOpacity="0.02" />
          </linearGradient>
          <filter id="softShadow" x="-10%" y="-10%" width="130%" height="140%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#0F172A" floodOpacity="0.15" />
          </filter>
          <filter id="glowBlue" x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#60A5FA" floodOpacity="0.95" />
          </filter>
          <filter id="glowGreen" x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="0" dy="0" stdDeviation="10" floodColor="#4ADE80" floodOpacity="0.95" />
          </filter>
        </defs>

        <rect width="1000" height="700" fill="url(#bgG)" />
        <ellipse cx="520" cy="560" rx="520" ry="150" fill="url(#floorG)" />
        <ellipse cx="520" cy="585" rx="430" ry="105" fill="#C7CCC3" opacity="0.45" />

        {/* back wall hint */}
        <rect x="0" y="0" width="1000" height="260" fill="#F2F2EE" opacity="0.55" />
        <line x1="0" y1="260" x2="1000" y2="260" stroke="#D7DAD3" strokeWidth="2" />

        {/* conveyor support legs */}
        <g filter="url(#softShadow)">
          <g fill="url(#metal)">
            <rect x="210" y="430" width="16" height="120" rx="3" />
            <rect x="300" y="385" width="16" height="120" rx="3" />
            <rect x="650" y="300" width="16" height="120" rx="3" />
            <rect x="740" y="255" width="16" height="120" rx="3" />
          </g>
          <g fill="#7B848F">
            <rect x="202" y="540" width="34" height="10" rx="2" />
            <rect x="292" y="495" width="34" height="10" rx="2" />
            <rect x="642" y="410" width="34" height="10" rx="2" />
            <rect x="732" y="365" width="34" height="10" rx="2" />
          </g>
        </g>

        {/* conveyor belt */}
        <g filter="url(#softShadow)">
          <polygon points="120,470 700,240 810,285 230,515" fill="url(#beltSide)" />
          <polygon points="120,445 700,215 810,260 230,490" fill="url(#beltTop)" />
          <polygon points="120,445 700,215 810,260 230,490" fill="none" stroke="#D1D5DB" strokeWidth="2" opacity="0.7" />
          {[0,1,2,3,4,5,6,7,8,9,10].map((i) => {
            const x = 165 + i * 58
            const y = 434 - i * 23
            return <line key={i} x1={x} y1={y} x2={x + 52} y2={y - 20.5} stroke="#A8B0BA" strokeWidth="2.2" opacity="0.55" />
          })}
          {/* side rails */}
          <polyline points="128,438 700,212 802,254" fill="none" stroke="#CBD5E1" strokeWidth="5" strokeLinecap="round" />
          <polyline points="225,492 805,262" fill="none" stroke="#94A3B8" strokeWidth="5" strokeLinecap="round" />
        </g>

        {/* scanner gantry */}
        <g>
          <g fill="url(#metal)" filter="url(#softShadow)">
            <rect x="430" y="170" width="26" height="250" rx="4" />
            <rect x="560" y="120" width="26" height="250" rx="4" />
            <polygon points="430,170 560,120 586,130 456,180" fill="#D9DDE2" />
            <polygon points="456,180 586,130 586,155 456,205" fill="#AEB7C2" />
          </g>
          {/* scanner head */}
          <rect x="470" y="165" width="70" height="30" rx="6" fill="#475569" />
          <rect x="478" y="171" width="54" height="18" rx="4" fill="#0F172A" />
          <circle cx="492" cy="180" r="4" fill="#34D399" />
          <circle cx="525" cy="180" r="4" fill="#34D399" />
          <text x="505" y="183" fontSize="7" fill="#86EFAC" fontFamily="JetBrains Mono, monospace">SCAN</text>

          {/* emerald light cone */}
          <motion.polygon points="470,195 540,168 620,340 470,395" fill="url(#beamG)"
            animate={{ opacity: [0.45, 0.9, 0.45] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }} />
          <motion.ellipse cx="525" cy="355" rx="95" ry="34" fill="#34D399" opacity="0.12"
            animate={{ opacity: [0.08, 0.2, 0.08], rx: [90, 100, 90] }} transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }} />
        </g>

        {/* diverter arrows */}
        <path d="M 640 320 C 700 310, 760 330, 790 390" fill="none" stroke={blueActive ? '#34D399' : '#94A3B8'} strokeWidth={blueActive ? 5 : 3} strokeDasharray="10 8" opacity={blueActive ? 1 : 0.35} />
        <polygon points="784,382 800,394 782,402" fill={blueActive ? '#34D399' : '#94A3B8'} opacity={blueActive ? 1 : 0.4} />
        <path d="M 610 335 C 620 390, 610 430, 585 470" fill="none" stroke={greenActive ? '#34D399' : '#94A3B8'} strokeWidth={greenActive ? 5 : 3} strokeDasharray="10 8" opacity={greenActive ? 1 : 0.35} />
        <polygon points="578,462 592,478 574,476" fill={greenActive ? '#34D399' : '#94A3B8'} opacity={greenActive ? 1 : 0.4} />
        <path d="M 585 350 C 500 390, 430 430, 390 470" fill="none" stroke={blueActive ? '#60A5FA' : '#94A3B8'} strokeWidth={blueActive ? 4 : 2.5} strokeDasharray="8 8" opacity={blueActive ? 0.9 : 0.25} />
        <polygon points="396,462 382,478 400,476" fill={blueActive ? '#60A5FA' : '#94A3B8'} opacity={blueActive ? 0.9 : 0.3} />

        {/* blue bin left */}
        <g transform="translate(290,430)" opacity={blueActive ? 1 : 0.55} filter={blueActive ? 'url(#glowBlue)' : undefined}>
          <polygon points="18,45 90,20 135,38 63,63" fill="#1E3A8A" />
          <polygon points="24,45 86,24 126,39 64,60" fill="#172554" />
          <polygon points="0,48 63,70 63,150 0,128" fill="#3B82F6" />
          <polygon points="63,70 135,42 135,122 63,150" fill="#1D4ED8" />
          <polygon points="0,48 18,45 18,125 0,128" fill="#60A5FA" />
          <polygon points="90,20 135,38 135,42 90,24" fill="#93C5FD" />
          <path d="M55 92 L75 78 L75 86 L95 86 L95 98 L75 98 L75 106 Z" fill="#DBEAFE" opacity="0.9" />
          <text x="44" y="132" fontSize="12" fill="#EFF6FF" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="700">DAUR ULANG</text>
        </g>

        {/* green bin middle front */}
        <g transform="translate(500,470)" opacity={greenActive ? 1 : 0.55} filter={greenActive ? 'url(#glowGreen)' : undefined}>
          <polygon points="18,42 86,18 128,34 60,58" fill="#14532D" />
          <polygon points="24,42 82,22 120,35 62,55" fill="#052E16" />
          <polygon points="0,45 60,66 60,145 0,124" fill="#22C55E" />
          <polygon points="60,66 128,40 128,119 60,145" fill="#16A34A" />
          <polygon points="0,45 18,42 18,121 0,124" fill="#4ADE80" />
          <polygon points="86,18 128,34 128,40 86,24" fill="#86EFAC" />
          <path d="M58 84 C58 74 74 74 74 84 C74 94 66 102 66 110 C66 102 58 94 58 84 Z" fill="#DCFCE7" opacity="0.9" />
          <text x="46" y="128" fontSize="12" fill="#F0FDF4" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="700">KOMPOS</text>
        </g>

        {/* blue bin right */}
        <g transform="translate(730,390)" opacity={blueActive ? 1 : 0.55} filter={blueActive ? 'url(#glowBlue)' : undefined}>
          <polygon points="16,40 80,18 120,34 56,56" fill="#1E3A8A" />
          <polygon points="22,40 76,22 112,35 58,53" fill="#172554" />
          <polygon points="0,44 56,63 56,136 0,117" fill="#3B82F6" />
          <polygon points="56,63 120,39 120,112 56,136" fill="#1D4ED8" />
          <polygon points="0,44 16,40 16,113 0,117" fill="#60A5FA" />
          <polygon points="80,18 120,34 120,39 80,23" fill="#93C5FD" />
          <path d="M48 84 L66 72 L66 79 L84 79 L84 90 L66 90 L66 97 Z" fill="#DBEAFE" opacity="0.9" />
          <text x="36" y="120" fontSize="11" fill="#EFF6FF" fontFamily="Plus Jakarta Sans, sans-serif" fontWeight="700">DAUR ULANG</text>
        </g>
      </svg>

      {/* object on conveyor (under scanner) */}
      <div className="absolute left-[50%] top-[46%] z-[5] -translate-x-1/2 -translate-y-1/2">
        <div className="relative">
          {/* scanning aura */}
          <motion.div className="absolute -inset-6 rounded-full bg-emerald-400/10 blur-xl"
            animate={{ opacity: scanning ? [0.3, 0.7, 0.3] : 0.25, scale: scanning ? [0.95, 1.05, 0.95] : 1 }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }} />
          <div className="relative rounded-lg p-0.5">
            <div className="relative h-[112px] w-[112px] overflow-hidden rounded-md bg-transparent xl:h-[128px] xl:w-[128px]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={imageUrl || 'empty'}
                  src={imageUrl}
                  alt={label}
                  className="h-full w-full object-contain drop-shadow-[0_14px_20px_rgba(15,23,42,0.38)]"
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.98 }}
                  transition={{ duration: 0.28 }}
                />
              </AnimatePresence>

              {/* wireframe corners */}
              <div className="pointer-events-none absolute inset-0 border border-cyan-300/50 rounded-sm" />
              <div className="absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-cyan-300" />
              <div className="absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-cyan-300" />
              <div className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-cyan-300" />
              <div className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-cyan-300" />
              {/* inner target markers */}
              <div className="absolute left-1/2 top-0 h-2 w-px -translate-x-1/2 bg-cyan-300/70" />
              <div className="absolute bottom-0 left-1/2 h-2 w-px -translate-x-1/2 bg-cyan-300/70" />
              <div className="absolute left-0 top-1/2 h-px w-2 -translate-y-1/2 bg-cyan-300/70" />
              <div className="absolute right-0 top-1/2 h-px w-2 -translate-y-1/2 bg-cyan-300/70" />

              {/* scan laser */}
              {scanning ? (
                <motion.div
                  className="absolute left-0 right-0 z-20 h-[2px] bg-gradient-to-r from-transparent via-[#34D399] to-transparent shadow-[0_0_10px_#34D399]"
                  animate={{ top: ['5%', '90%', '5%'] }}
                  transition={{ duration: 1.3, repeat: Infinity, ease: 'easeInOut' }}
                />
              ) : (
                <motion.div
                  className="absolute left-1 right-1 top-1/2 z-20 h-[2px] -translate-y-1/2 bg-gradient-to-r from-transparent via-[#34D399]/80 to-transparent shadow-[0_0_8px_#34D399]"
                  animate={{ opacity: [0.35, 0.8, 0.35] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

    </div>
  )
}
