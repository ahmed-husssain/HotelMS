import React, { useState, useEffect, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Footer from '../components/Footer'
import HeroSection from '../components/HeroSection'
import Navbar from '../components/Navbar'
import ResidenceSpread from '../components/ResidenceSpread'
import SplashScreen from '../components/SplashScreen'
import SuiteSpecsDrawer from '../components/suites/SuiteSpecsDrawer'
import { RESIDENCES } from '../data/residences'
import { fetchPublicRooms } from '../services/api'
import {
  buildPublicResidences,
  getCachedPublicRooms,
  setCachedPublicRooms,
} from '../utils/residenceCatalog'

// Module-level flag: plays on each fresh page load/reload, avoids replaying on internal SPA back-and-forth
let hasPlayedSplashThisPageLoad = false

export default function LandingPage() {
  const navigate = useNavigate()
  const [initialCache] = useState(() => getCachedPublicRooms())
  const [publicRooms, setPublicRooms] = useState(() => initialCache || [])
  const [hasLoadedRemote, setHasLoadedRemote] = useState(() => Boolean(initialCache))

  useEffect(() => {
    let isMounted = true
    fetchPublicRooms()
      .then((d) => {
        if (!isMounted) return
        const list = d?.rooms || d?.data || (Array.isArray(d) ? d : [])
        if (Array.isArray(list)) {
          setCachedPublicRooms(list)
          setPublicRooms(list)
          setHasLoadedRemote(true)
        }
      })
      .catch(() => {})
    return () => {
      isMounted = false
    }
  }, [])

  const activeResidences = useMemo(
    () => buildPublicResidences(publicRooms, { hasLoadedRemote }),
    [publicRooms, hasLoadedRemote]
  )
  const defaultFeatured = activeResidences[0] || RESIDENCES[0]

  // Architectural Specs Drawer State
  const [activeSpecsSuite, setActiveSpecsSuite] = useState(null)

  // Cinematic opening sequence state — plays on each page load/refresh
  const [showSplash, setShowSplash] = useState(() => {
    if (typeof window !== 'undefined') {
      const forceIntro = new URLSearchParams(window.location.search).get('intro') === 'true'
      const skipIntro = new URLSearchParams(window.location.search).get('intro') === 'false'
      if (skipIntro) return false
      if (forceIntro) return true
      return !hasPlayedSplashThisPageLoad
    }
    return true
  })

  const handleSplashComplete = () => {
    hasPlayedSplashThisPageLoad = true
    setShowSplash(false)
  }

  // Navigate to Dedicated Luxury Reservation Flow (/reserve)
  const handleOpenReservation = (residence = defaultFeatured) => {
    navigate(`/reserve?room=${residence.roomNumber}`)
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 selection:bg-emerald-100 selection:text-emerald-950 font-sans-clean">
      {/* Monolithic Opening Portal Sequence */}
      {showSplash && <SplashScreen onComplete={handleSplashComplete} />}

      {/* Floating Header */}
      <Navbar onOpenDrawer={() => handleOpenReservation(defaultFeatured)} />

      {/* Parallax Hero Section */}
      <HeroSection 
        onExplore={() => {
          const el = document.getElementById('residences')
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }}
        onQuickReserve={() => handleOpenReservation(defaultFeatured)} 
      />

      {/* Architectural Residences Showcase — Tight Luxury Editorial Cadence */}
      <main id="residences" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 space-y-10 sm:space-y-14 lg:space-y-18 overflow-x-clip">
        <div className="border-b border-slate-200/80 pb-4 sm:pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[10px] tracking-[0.3em] font-extrabold text-emerald-900 uppercase">
              OUR LUXURY SUITES &amp; VILLAS
            </span>
            <h2 className="font-serif-grand text-2xl sm:text-4xl lg:text-5xl text-slate-900 font-light mt-1">
              Featured Suites &amp; Villas
            </h2>
          </div>
        </div>

        {/* Render Up to 3 Active Signature Residences (excludes MAINTENANCE-locked & deleted rooms) */}
        {activeResidences.slice(0, 3).map((residence, idx) => (
          <ResidenceSpread
            key={residence.id}
            residence={residence}
            index={idx}
            onReserve={(res) => handleOpenReservation(res)}
            onOpenSpecs={(res) => setActiveSpecsSuite(res)}
          />
        ))}

        {/* Explore All Suites Link */}
        <div className="pt-6 sm:pt-10 flex flex-col sm:flex-row items-center justify-between gap-4 p-6 sm:p-8 bg-white border border-slate-200/90 rounded-[2px] shadow-2xs">
          <div>
            <span className="text-[9px] font-mono tracking-[0.25em] text-emerald-900 uppercase font-bold block">
              VIEW ALL SUITES
            </span>
            <p className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-normal mt-0.5">
              Discover All 18 Suites &amp; Private Residences
            </p>
          </div>
          <Link
            to="/suites"
            className="inline-flex items-center gap-3 px-6 py-3.5 bg-slate-900 hover:bg-emerald-950 text-[#FFF0CA] text-xs font-mono tracking-[0.2em] uppercase transition-all duration-300 rounded-[2px] shadow-xs hover:shadow-md cursor-pointer group"
          >
            <span>Explore All Suites</span>
            <span className="transition-transform duration-300 group-hover:translate-x-1">&rarr;</span>
          </Link>
        </div>
      </main>

      {/* Wellness / Estate Brief Section */}
      <section id="experience" className="bg-[#FAF8F5] sm:bg-white border-y border-[#E5DFD5] sm:border-slate-200/80 py-12 sm:py-20 lg:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          
          {/* Responsive Architectural Experience Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-8">
            
            {/* Card 01 */}
            <div className="p-6 sm:p-7 bg-white border border-[#E5DFD5] sm:border-slate-200/90 rounded-lg relative overflow-hidden group hover:border-slate-400 transition-all shadow-2xs">
              <div className="flex justify-between items-start mb-3">
                <span className="text-[10px] font-mono tracking-[0.25em] font-bold text-slate-500 uppercase">
                  01 &bull; Wellness
                </span>
                <span className="font-serif-grand text-3xl text-slate-200 group-hover:text-amber-800/30 transition-colors select-none font-light">
                  01
                </span>
              </div>
              <h3 className="font-serif-grand text-2xl text-slate-900 font-normal mb-3">
                Cedar Spa &amp; Hot Springs
              </h3>
              <div className="pt-3 border-t border-slate-100 text-xs font-mono text-slate-500 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-amber-800 font-bold">&bull;</span>
                  <span>38&deg;C Geothermal Saline Baths</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-amber-800 font-bold">&bull;</span>
                  <span>Clifftop Ocean Saunas</span>
                </div>
              </div>
            </div>

            {/* Card 02 */}
            <div className="p-6 sm:p-7 bg-white border border-[#E5DFD5] sm:border-slate-200/90 rounded-lg relative overflow-hidden group hover:border-slate-400 transition-all shadow-2xs">
              <div className="flex justify-between items-start mb-3">
                <span className="text-[10px] font-mono tracking-[0.25em] font-bold text-slate-500 uppercase">
                  02 &bull; Dining
                </span>
                <span className="font-serif-grand text-3xl text-slate-200 group-hover:text-amber-800/30 transition-colors select-none font-light">
                  02
                </span>
              </div>
              <h3 className="font-serif-grand text-2xl text-slate-900 font-normal mb-3">
                The Harvest Pavilion
              </h3>
              <div className="pt-3 border-t border-slate-100 text-xs font-mono text-slate-500 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-amber-800 font-bold">&bull;</span>
                  <span>Catch of the Day &amp; Wood Grill</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-amber-800 font-bold">&bull;</span>
                  <span>Organic Estate Garden</span>
                </div>
              </div>
            </div>

            {/* Card 03 */}
            <div className="p-6 sm:p-7 bg-white border border-[#E5DFD5] sm:border-slate-200/90 rounded-lg relative overflow-hidden group hover:border-slate-400 transition-all shadow-2xs">
              <div className="flex justify-between items-start mb-3">
                <span className="text-[10px] font-mono tracking-[0.25em] font-bold text-slate-500 uppercase">
                  03 &bull; Seclusion
                </span>
                <span className="font-serif-grand text-3xl text-slate-200 group-hover:text-amber-800/30 transition-colors select-none font-light">
                  03
                </span>
              </div>
              <h3 className="font-serif-grand text-2xl text-slate-900 font-normal mb-3">
                Private Underground Valet
              </h3>
              <div className="pt-3 border-t border-slate-100 text-xs font-mono text-slate-500 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-amber-800 font-bold">&bull;</span>
                  <span>Direct In-Suite Elevators</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-amber-800 font-bold">&bull;</span>
                  <span>Zero Crowded Lobbies</span>
                </div>
              </div>
            </div>

          </div>

          {/* Discover Grounds CTA */}
          <div className="mt-10 sm:mt-12 text-center">
            <Link
              to="/estate"
              className="group inline-flex items-center gap-2 px-6 py-3 bg-slate-900 text-[#FAF8F5] hover:bg-slate-800 transition-colors rounded-full text-xs font-mono uppercase tracking-[0.18em] font-semibold shadow-xs"
            >
              <span>Discover The Estate &amp; Grounds</span>
              <span className="transition-transform duration-300 group-hover:translate-x-1">&rarr;</span>
            </Link>
          </div>

        </div>
      </section>

      {/* Architectural Luxury Footer */}
      <Footer />

      {/* Architectural Specification Dossier Drawer */}
      <SuiteSpecsDrawer
        residence={activeSpecsSuite}
        isOpen={Boolean(activeSpecsSuite)}
        onClose={() => setActiveSpecsSuite(null)}
      />
    </div>
  )
}
