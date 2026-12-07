import React, { useState, useMemo, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import RoomsCarousel from '../components/RoomsCarousel'
import SuiteSpecsDrawer from '../components/suites/SuiteSpecsDrawer'
import SuiteSortDropdown from '../components/suites/SuiteSortDropdown'
import { RESIDENCES } from '../data/residences'
import { LOCATIONS } from '../data/locations'
import { useAuth } from '../context/AuthContext'
import { useHotelData } from '../context/HotelDataContext'

/**
 * Curated Architectural Collections by Destination Property
 * Groups 18 suites into 4 physical hotel sanctuary locations across Pakistan:
 * - Sindh Coast (Karachi, Sindh) — 5 Suites
 * - Hunza Valley (Gilgit-Baltistan) — 5 Suites
 * - Lahore (Lahore, Punjab) — 4 Suites
 * - Murree (Murree, Punjab) — 4 Suites
 */
const ARCHITECTURAL_COLLECTIONS = [
  {
    id: 'all',
    label: 'All Properties',
    keys: '18 Suites',
    subtitle: '18 Private Suites Across Pakistan',
    matcher: () => true,
  },
  {
    id: 'sindh-coast',
    label: 'Sindh',
    keys: '5 Suites',
    subtitle: 'Cliffside Ocean Suites • Karachi, Sindh',
    matcher: (r) => r.locationId === 'sindh-coast',
  },
  {
    id: 'hunza',
    label: 'Hunza',
    keys: '5 Suites',
    subtitle: 'Karakoram Alpine Suites • Gilgit-Baltistan',
    matcher: (r) => r.locationId === 'hunza',
  },
  {
    id: 'lahore',
    label: 'Lahore',
    keys: '4 Suites',
    subtitle: 'Cultural Heritage • Lahore, Punjab',
    matcher: (r) => r.locationId === 'lahore',
  },
  {
    id: 'murree',
    label: 'Murree',
    keys: '4 Suites',
    subtitle: 'Mountain Ridge Retreat • Murree, Punjab',
    matcher: (r) => r.locationId === 'murree',
  },
]

export default function RoomsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { currentUser } = useAuth()
  const { rooms: contextRooms = [] } = useHotelData()
  const [publicRooms, setPublicRooms] = useState([])

  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_URL || 'https://hotel-ms-mu.vercel.app/api'
    fetch(`${apiBase}/rooms`)
      .then((r) => r.json())
      .then((d) => {
        const list = d?.rooms || d?.data || (Array.isArray(d) ? d : [])
        if (Array.isArray(list) && list.length > 0) setPublicRooms(list)
      })
      .catch(() => {})
  }, [])

  const liveRooms = publicRooms.length > 0 ? publicRooms : contextRooms
  const requestedRoom = searchParams.get('room')
  const requestedLocation = searchParams.get('location')

  // Architectural Specs Drawer State
  const [activeSpecsSuite, setActiveSpecsSuite] = useState(null)

  // Auto-resolve collection if deep-linked via ?location=xxx or ?room=xxx
  const initialCollectionId = useMemo(() => {
    if (requestedLocation) {
      const matchLoc = ARCHITECTURAL_COLLECTIONS.find((c) => c.id === requestedLocation.toLowerCase())
      if (matchLoc) return matchLoc.id
    }
    if (requestedRoom) {
      const found = ARCHITECTURAL_COLLECTIONS.find((c) =>
        c.id !== 'all' && RESIDENCES.filter(c.matcher).some((r) => r.roomNumber === requestedRoom || r.displayNumber === requestedRoom)
      )
      if (found) return found.id
    }
    return 'all'
  }, [requestedRoom, requestedLocation])

  const [selectedCollectionId, setSelectedCollectionId] = useState(initialCollectionId)

  // Search, Filter & Sorting States (Issue 10)
  const [searchQuery, setSearchQuery] = useState('')
  const [guestFilter, setGuestFilter] = useState(0) // 0 = All, 2 = up to 2, 4 = 3-4, 5 = 5+
  const [sortBy, setSortBy] = useState('default') // 'default', 'price-asc', 'price-desc', 'capacity-desc'

  // Auto-dismiss welcome banner after 4 seconds (Fix 1)
  const [showWelcome, setShowWelcome] = useState(() => searchParams.get('welcome') === 'true')
  useEffect(() => {
    if (showWelcome) {
      const timer = setTimeout(() => {
        setShowWelcome(false)
      }, 4000)
      return () => clearTimeout(timer)
    }
  }, [showWelcome])

  // Sync collection state dynamically if query param changes
  useEffect(() => {
    if (requestedLocation) {
      const matchLoc = ARCHITECTURAL_COLLECTIONS.find((c) => c.id === requestedLocation.toLowerCase())
      if (matchLoc) setSelectedCollectionId(matchLoc.id)
    } else if (requestedRoom) {
      const match = ARCHITECTURAL_COLLECTIONS.find((c) =>
        c.id !== 'all' && RESIDENCES.filter(c.matcher).some((r) => r.roomNumber === requestedRoom || r.displayNumber === requestedRoom)
      )
      if (match) setSelectedCollectionId(match.id)
    }
  }, [requestedRoom, requestedLocation])

  // Smooth scroll requested suite into view
  useEffect(() => {
    if (requestedRoom) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`suite-card-${requestedRoom}`)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [requestedRoom, selectedCollectionId])

  const activeCollection = useMemo(() => {
    return (
      ARCHITECTURAL_COLLECTIONS.find((c) => c.id === selectedCollectionId) ||
      ARCHITECTURAL_COLLECTIONS[0]
    )
  }, [selectedCollectionId])

  // Merge live MongoDB suites (edits + newly created suites) over static RESIDENCES fallback
  const mergedResidences = useMemo(() => {
    const liveMap = new Map()
    ;(liveRooms || []).forEach((lr) => {
      if (lr?.roomNumber) liveMap.set(lr.roomNumber.toUpperCase(), lr)
    })

    const updatedStatic = RESIDENCES.map((staticRes) => {
      const lr = liveMap.get((staticRes.roomNumber || '').toUpperCase())
      if (!lr) return staticRes
      liveMap.delete((staticRes.roomNumber || '').toUpperCase())

      const liveImages = Array.isArray(lr.images) && lr.images.length > 0 ? lr.images.filter(Boolean) : null
      const nextGallery = liveImages
        ? liveImages.map((url, idx) => ({
            url,
            label: staticRes.gallery?.[idx]?.label || `Suite View ${idx + 1}`,
          }))
        : staticRes.gallery

      return {
        ...staticRes,
        name: lr.name || staticRes.name,
        tier: lr.tier || staticRes.tier,
        roomType: lr.roomType || staticRes.roomType,
        dimensions: lr.dimensions || staticRes.dimensions,
        description: lr.description || staticRes.description,
        nightlyRate: lr.nightlyRate || lr.baseNightlyRate || staticRes.nightlyRate,
        amenities: Array.isArray(lr.amenities) && lr.amenities.length > 0 ? lr.amenities : staticRes.amenities,
        specs: Array.isArray(lr.amenities) && lr.amenities.length > 0 ? lr.amenities : staticRes.specs,
        images: liveImages || staticRes.images,
        gallery: nextGallery,
        maxGuests: lr.capacity?.adults ? lr.capacity.adults + (lr.capacity.children || 0) : staticRes.maxGuests,
      }
    })

    // Append any newly created suites from Admin Panel not in static RESIDENCES
    const extraSuites = Array.from(liveMap.values()).map((lr) => {
      const imgs = Array.isArray(lr.images) ? lr.images.filter(Boolean) : []
      return {
        id: lr._id || lr.id || lr.roomNumber,
        roomNumber: lr.roomNumber,
        displayNumber: lr.roomNumber,
        locationId: lr.locationId || 'sindh-coast',
        city: lr.city || 'Karachi',
        locationName: lr.city || 'Sindh Coast',
        name: lr.name || `Suite ${lr.roomNumber}`,
        tier: lr.tier || 'LUXURY SUITE',
        roomType: lr.roomType || 'suite',
        category: lr.roomType || 'suite',
        categoryLabel: lr.roomType || 'suite',
        dimensions: lr.dimensions || '150 m²',
        description: lr.description || '',
        nightlyRate: lr.nightlyRate || lr.baseNightlyRate || 95000,
        maxGuests: (lr.capacity?.adults || 2) + (lr.capacity?.children || 0),
        amenities: lr.amenities || [],
        specs: lr.amenities || [],
        images: imgs,
        gallery: imgs.map((url, idx) => ({ url, label: `Suite View ${idx + 1}` })),
      }
    })

    return [...updatedStatic, ...extraSuites]
  }, [liveRooms])

  // Pure Curated Filter + Instant Search + Capacity + Sorting Pipeline (Issue 10)
  const filteredSuites = useMemo(() => {
    // 1. Property / Location Matcher
    let list = mergedResidences.filter(activeCollection.matcher)

    // 2. Search Query Filter (name, room code, category, tier, city, location)
    const q = searchQuery.trim().toLowerCase()
    if (q) {
      list = list.filter((r) => {
        const name = (r.name || '').toLowerCase()
        const roomNum = (r.roomNumber || '').toLowerCase()
        const displayNum = (r.displayNumber || '').toLowerCase()
        const cat = (r.categoryLabel || r.category || '').toLowerCase()
        const tier = (r.tier || '').toLowerCase()
        const city = (r.city || '').toLowerCase()
        const loc = (r.locationName || '').toLowerCase()
        return (
          name.includes(q) ||
          roomNum.includes(q) ||
          displayNum.includes(q) ||
          cat.includes(q) ||
          tier.includes(q) ||
          city.includes(q) ||
          loc.includes(q)
        )
      })
    }

    // 3. Guest Capacity Filter
    if (guestFilter === 2) {
      list = list.filter((r) => r.maxGuests <= 2)
    } else if (guestFilter === 4) {
      list = list.filter((r) => r.maxGuests >= 3 && r.maxGuests <= 4)
    } else if (guestFilter === 5) {
      list = list.filter((r) => r.maxGuests >= 5)
    }

    // 4. Price & Capacity Sorting
    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => (a.nightlyRate || 0) - (b.nightlyRate || 0))
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => (b.nightlyRate || 0) - (a.nightlyRate || 0))
    }
    if (sortBy === 'capacity-desc') {
      return [...list].sort((a, b) => (b.maxGuests || 0) - (a.maxGuests || 0))
    }

    return list
  }, [activeCollection, searchQuery, guestFilter, sortBy, mergedResidences])

  // Reset controls (search, guest, sort)
  const handleResetControls = () => {
    setSearchQuery('')
    setGuestFilter(0)
    setSortBy('default')
  }

  // Full reset (including property collection to 'all')
  const handleResetAll = () => {
    setSearchQuery('')
    setGuestFilter(0)
    setSortBy('default')
    setSelectedCollectionId('all')
  }

  const hasActiveControls = searchQuery.trim() !== '' || guestFilter !== 0 || sortBy !== 'default'

  // Navigate directly to /reserve with pre-selected room
  const handleOpenReservation = (residence = RESIDENCES[0]) => {
    navigate(`/reserve?room=${residence.roomNumber}`)
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900 selection:bg-emerald-100 selection:text-emerald-950 font-sans-clean">
      {/* 1. Minimal Fixed Navbar */}
      <Navbar onOpenDrawer={() => handleOpenReservation(RESIDENCES[0])} />

      {/* 2. Low-Profile Architectural Masthead */}
      <header className="pt-24 sm:pt-28 pb-4 sm:pb-6 px-4 sm:px-12 border-b border-slate-200/80 bg-gradient-to-b from-white/70 to-transparent">
        <div className="max-w-7xl mx-auto space-y-3 sm:space-y-4">
          
          {/* Subtle Monograph Eyebrow */}
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono tracking-[0.3em] font-extrabold text-emerald-900 uppercase">
              ROOMS &amp; SUITES &bull; {mergedResidences.length} LUXURY RESIDENCES ACROSS PAKISTAN
            </span>
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest hidden sm:inline-block">
              {activeCollection.subtitle}
            </span>
          </div>

          {/* Welcome Banner for Newly Registered Guests (Auto-dismisses in 4s, clean styling) */}
          {showWelcome && (
            <div className="p-3.5 sm:p-4 bg-[#0E1201] text-[#FAF8F5] border border-slate-800 rounded-[2px] flex items-center justify-between gap-3 text-xs font-mono shadow-md animate-in fade-in duration-300">
              <span className="leading-relaxed">
                Welcome to Stayza{currentUser?.name ? `, ${currentUser.name}` : ''}! Choose your preferred residence to begin your reservation.
              </span>
              <button
                type="button"
                onClick={() => setShowWelcome(false)}
                className="text-slate-400 hover:text-white text-base leading-none px-2 py-1 rounded cursor-pointer transition-colors shrink-0"
                aria-label="Dismiss welcome banner"
              >
                &times;
              </button>
            </div>
          )}

          {/* Grand Architectural Serif Title */}
          <h1 className="font-serif-grand text-3xl sm:text-5xl text-slate-900 font-light tracking-tight leading-tight">
            Private Suites &amp; Residences.
          </h1>

          {/* Quiet Luxury Destination Filter Tabs */}
          <div className="pt-1 sm:pt-2">
            <nav aria-label="Hotel Locations" className="flex items-center gap-4 sm:gap-8 overflow-x-auto pb-1 scrollbar-none text-xs font-mono tracking-wider">
              {ARCHITECTURAL_COLLECTIONS.map((col, idx) => {
                const isActive = selectedCollectionId === col.id
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => setSelectedCollectionId(col.id)}
                    className={`relative py-2.5 transition-colors cursor-pointer whitespace-nowrap min-h-[44px] flex items-center gap-2 select-none ${
                      isActive
                        ? 'text-slate-950 font-extrabold'
                        : 'text-slate-800 hover:text-slate-950 font-semibold'
                    }`}
                  >
                    <span className="text-[10px] text-slate-400 font-normal select-none">
                      0{idx + 1}
                    </span>
                    <span>{col.label}</span>
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded-full font-mono tracking-normal ${
                        isActive
                          ? 'bg-slate-900 text-[#FFF0CA]'
                          : 'bg-slate-200/70 text-slate-600'
                      }`}
                    >
                      {mergedResidences.filter(col.matcher).length} Suites
                    </span>
                    {/* Active Hairline Underline Indicator */}
                    {isActive && (
                      <span className="absolute bottom-0 inset-x-0 h-[2px] bg-slate-900 rounded-full" />
                    )}
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* 2.5 Suite Search, Guest Filter & Price Sorting Control Bar (Issue 10) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 sm:p-5 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            
            {/* Live Instant Search Bar */}
            <div className="relative flex-1 max-w-full lg:max-w-md">
              <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search suites (e.g. Penthouse, Villa, 301)..."
                className="w-full pl-9 pr-8 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:bg-white transition-all min-h-[44px]"
                aria-label="Search luxury suites"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute inset-y-0 right-2.5 flex items-center text-slate-400 hover:text-slate-700 px-1 text-sm font-bold cursor-pointer"
                  aria-label="Clear search text"
                >
                  &times;
                </button>
              )}
            </div>

            {/* Filter Pills & Sorting Group */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
              
              {/* Guest Capacity Filter Pills */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg text-xs font-mono overflow-x-auto scrollbar-none w-full sm:w-auto shrink-0">
                <span className="text-[10px] text-slate-400 font-bold uppercase px-2 select-none shrink-0">
                  Guests:
                </span>
                <button
                  type="button"
                  onClick={() => setGuestFilter(0)}
                  className={`px-3 py-1.5 rounded transition-all select-none min-h-[34px] sm:min-h-0 shrink-0 cursor-pointer ${
                    guestFilter === 0
                      ? 'bg-white text-slate-950 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setGuestFilter(2)}
                  className={`px-3 py-1.5 rounded transition-all select-none min-h-[34px] sm:min-h-0 shrink-0 cursor-pointer ${
                    guestFilter === 2
                      ? 'bg-white text-slate-950 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  2 Guests
                </button>
                <button
                  type="button"
                  onClick={() => setGuestFilter(4)}
                  className={`px-3 py-1.5 rounded transition-all select-none min-h-[34px] sm:min-h-0 shrink-0 cursor-pointer ${
                    guestFilter === 4
                      ? 'bg-white text-slate-950 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  3-4 Guests
                </button>
                <button
                  type="button"
                  onClick={() => setGuestFilter(5)}
                  className={`px-3 py-1.5 rounded transition-all select-none min-h-[34px] sm:min-h-0 shrink-0 cursor-pointer ${
                    guestFilter === 5
                      ? 'bg-white text-slate-950 font-bold shadow-2xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  5+ Family
                </button>
              </div>

              {/* Architectural Inward-Anchored Sort Dropdown */}
              <SuiteSortDropdown
                value={sortBy}
                onChange={(newSort) => setSortBy(newSort)}
              />

            </div>
          </div>

          {/* Active Summary Bar */}
          <div className="flex items-center justify-between text-xs font-mono border-t border-slate-100 pt-3 mt-3 text-slate-500">
            <span>
              Showing <strong className="text-slate-900 font-bold">{filteredSuites.length}</strong> of{' '}
              {mergedResidences.filter(activeCollection.matcher).length}{' '}
              Luxury {filteredSuites.length === 1 ? 'Suite' : 'Suites'}
              {selectedCollectionId !== 'all' && (
                <span className="text-slate-400 ml-1">in {activeCollection.label}</span>
              )}
            </span>

            {hasActiveControls && (
              <button
                type="button"
                onClick={handleResetControls}
                className="text-rose-700 hover:text-rose-900 underline uppercase text-[10px] font-bold tracking-wider cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3. The Curated Suites Showcase (1 row 2 columns on desktop) */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-12">
        {filteredSuites.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-stretch">
            {filteredSuites.map((residence, idx) => (
              <div
                key={`${residence.id}-${residence.images?.[0] || ''}-${residence.gallery?.length || 0}`}
                id={`suite-card-${residence.roomNumber}`}
                className="h-full"
              >
                <RoomsCarousel
                  residence={residence}
                  index={idx}
                  onReserve={(res) => handleOpenReservation(res)}
                  onOpenSpecs={(res) => setActiveSpecsSuite(res)}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 text-center max-w-xl mx-auto space-y-4 shadow-xs">
            <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-light">
              No matching suites found
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 font-mono leading-relaxed">
              We couldn't find any residence matching your current filters. Try searching with different keywords, adjusting guest capacity, or clearing filters.
            </p>
            <div className="pt-2 flex justify-center gap-3">
              <button
                type="button"
                onClick={handleResetAll}
                className="px-5 py-2.5 bg-slate-900 text-white rounded-lg text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors shadow-sm cursor-pointer min-h-[44px]"
              >
                Clear All Filters
              </button>
            </div>
          </div>
        )}
      </main>

      {/* 4. Architectural Footer */}
      <Footer />

      {/* 5. Architectural Specification Dossier Drawer */}
      <SuiteSpecsDrawer
        residence={activeSpecsSuite}
        isOpen={Boolean(activeSpecsSuite)}
        onClose={() => setActiveSpecsSuite(null)}
      />
    </div>
  )
}
