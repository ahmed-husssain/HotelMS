import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOptimizedImageUrl } from '../../utils/cloudinary'
import { useHotelData } from '../../context/HotelDataContext'

/**
 * SuiteSpecsDrawer
 * 
 * Architectural Specification Dossier for Stayza Residences:
 * - Mobile-First: Bottom-sheet on mobile (< 768px), elegant slide-over drawer on desktop
 * - Full architectural room specifications: square meters, ceiling heights, heated plunge pool specs, acoustics
 * - Direct luxury booking CTA with 30% deposit calculation
 */
export default function SuiteSpecsDrawer({ residence, isOpen, onClose }) {
  const { systemSettings } = useHotelData()
  const depositRate = systemSettings?.depositRate ?? 30
  const [isRendered, setIsRendered] = useState(false)
  const [isVisible, setIsVisible] = useState(false)
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState(0)

  // Reset selected photo to 0 whenever a new suite is opened
  useEffect(() => {
    if (isOpen) {
      setSelectedPhotoIndex(0)
    }
  }, [isOpen, residence?.id, residence?.roomNumber])

  // Fluid Hardware-Accelerated Mount/Unmount lifecycle
  useEffect(() => {
    if (isOpen) {
      setIsRendered(true)
      const raf = requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsVisible(true)
        })
      })
      return () => cancelAnimationFrame(raf)
    } else {
      setIsVisible(false)
      const timer = setTimeout(() => {
        setIsRendered(false)
      }, 300)
      return () => clearTimeout(timer)
    }
  }, [isOpen])

  // Lock document body scroll while drawer is open
  useEffect(() => {
    if (!isOpen) return
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  if (!isRendered || !residence) return null

  // Calculate advance deposit preview
  const advanceDepositPreview = Math.round(residence.nightlyRate * (depositRate / 100))

  const locMap = {
    'sindh-coast': 'Sindh',
    hunza: 'Hunza',
    lahore: 'Lahore',
    murree: 'Murree',
  }
  const branchLabel = locMap[residence?.locationId] || residence?.locationName || 'Stayza Suites'
  const locationAddress = residence?.city || (residence?.locationId === 'hunza' ? 'Karimabad, Hunza, Gilgit-Baltistan' : 'Sindh, Pakistan')

  // Derive dynamic interior area directly from the single source of truth in residence.specs
  const rawArea = residence?.specs?.find((s) => s.label === 'AREA')?.value
  const areaNum = parseInt(rawArea?.replace(/\D/g, '') || '', 10)
  const dynamicInteriorArea = areaNum
    ? `${areaNum} m² (${Math.round(areaNum * 10.7639).toLocaleString()} sq ft)`
    : null

  // Architectural specifications mapped by suite tier and room number
  const specsMap = {
    '301': {
      interiorArea: '210 m² (2,260 sq ft)',
      terraceArea: '65 m² cantilevered rooftop deck',
      ceilingHeight: 'High Ceilings',
      plungePool: '14 m² heated mineral infinity pool (28°C)',
      orientation: '180° Arabian Sunset & Ocean Panorama',
      acoustics: 'STC 64 triple-glazed ocean acoustic isolation',
      valetBay: 'Dedicated Bay #301 (EV Ultra-Fast 150kW)',
      maxOccupancy: '4 Guests • Presidential Penthouse',
    },
    '302': {
      interiorArea: '240 m² (2,583 sq ft)',
      terraceArea: '70 m² dual-level terrace',
      ceilingHeight: '5.5m double-height sculptural atrium',
      plungePool: '15 m² private thermal plunge pool',
      orientation: 'Arabian Sea Panorama & Palm Garden',
      acoustics: 'STC 62 luxury sound-damped glazing',
      valetBay: 'Dedicated Bay #302 (EV Ready)',
      maxOccupancy: '2 Guests • Duplex Suite',
    },
    '204': {
      interiorArea: '160 m² (1,722 sq ft)',
      terraceArea: '48 m² enclosed basalt garden court',
      ceilingHeight: '3.8m acoustic cedar beams',
      plungePool: '10 m² heated cedar hydrotherapy tub',
      orientation: 'East-Facing Cliff & Courtyard Garden',
      acoustics: 'STC 60 tranquil courtyard barrier',
      valetBay: 'Dedicated Bay #204 (EV Ready)',
      maxOccupancy: '2 Guests • Garden Courtyard',
    },
    '401': {
      interiorArea: '175 m² (1,883 sq ft)',
      terraceArea: '58 m² garden deck',
      ceilingHeight: '4.0m warm teak & volcanic stone',
      plungePool: '12 m² natural freshwater stone plunge',
      orientation: 'Coastal Flora Canopy & Garden Views',
      acoustics: 'STC 62 organic sound isolation',
      valetBay: 'Dedicated Bay #401 (EV Ready)',
      maxOccupancy: '4 Guests • Garden Privacy',
    },
    '501': {
      interiorArea: '290 m² (3,121 sq ft)',
      terraceArea: '95 m² basalt terrace with fire basin',
      ceilingHeight: '4.5m charred timber & travertine',
      plungePool: '25 m² private Olympic-grade lap pool',
      orientation: '360° Uninterrupted Coastline & Horizon',
      acoustics: 'Soundproof Room',
      valetBay: 'Dual Bays #501A & #501B (Dual EV Fast-Charge)',
      maxOccupancy: '4 Guests • Maximum Privacy',
    },
    '102': {
      interiorArea: '185 m² (1,991 sq ft)',
      terraceArea: '55 m² tide-line stone terrace',
      ceilingHeight: '4.0m travertine ceilings',
      plungePool: '12 m² tidal infinity plunge pool',
      orientation: 'Direct Sea-Level Ocean Edge',
      acoustics: 'STC 62 marine acoustic glazing',
      valetBay: 'Dedicated Bay #102 (EV Ready)',
      maxOccupancy: '3 Guests • Sea-Level Pavilion',
    },
    '201': {
      interiorArea: '180 m² (1,937 sq ft)',
      terraceArea: '60 m² suspended clifftop overlook',
      ceilingHeight: '3.9m driftwood & fair-faced concrete',
      plungePool: '13 m² heated glass-edge cliff plunge',
      orientation: 'Dramatic Clifftop Ocean Panorama',
      acoustics: 'STC 64 high-wind acoustic isolation',
      valetBay: 'Dedicated Bay #201 (EV Ready)',
      maxOccupancy: '4 Guests • Clifftop Residence',
    },
    '101': {
      interiorArea: '220 m² (2,368 sq ft)',
      terraceArea: '55 m² panoramic mountain terrace',
      ceilingHeight: '4.0m timber & carved granite',
      plungePool: '12 m² thermal mineral hot tub',
      orientation: 'Rakaposhi Peak & Valley Vista',
      acoustics: 'STC 62 alpine acoustic barrier',
      valetBay: 'Dedicated Bay #101',
      maxOccupancy: '2 Guests • Mountain View',
    },
    '202': {
      interiorArea: '230 m² (2,476 sq ft)',
      terraceArea: '60 m² mountain balcony',
      ceilingHeight: '4.2m walnut & stone',
      plungePool: '14 m² heated plunge pool',
      orientation: 'Glacier & Peak Panorama',
      acoustics: 'STC 64 high-insulation glazing',
      valetBay: 'Dedicated Bay #202',
      maxOccupancy: '4 Guests • Valley Residence',
    },
  }

  // Robust multi-key resolution: matches full roomNumber (SC-301), displayNumber (301), or numeric digits (301)
  const roomNumberKey = residence?.roomNumber || ''
  const displayNumberKey = residence?.displayNumber || ''
  const digitsKey = roomNumberKey.replace(/\D/g, '')

  const matchedSpecs =
    specsMap[roomNumberKey] ||
    specsMap[displayNumberKey] ||
    specsMap[digitsKey] ||
    specsMap['301']

  const specs = {
    ...matchedSpecs,
    interiorArea: dynamicInteriorArea || matchedSpecs.interiorArea || '210 m² (2,260 sq ft)',
    maxOccupancy: residence?.maxGuests
      ? `${residence.maxGuests} Guests • ${residence.tier || 'Luxury Suite'}`
      : matchedSpecs.maxOccupancy,
  }

  return (
    <div 
      className="fixed inset-0 z-50 overflow-hidden" 
      role="dialog" 
      aria-modal="true" 
      aria-labelledby="suite-specs-title"
      data-lenis-prevent="true"
    >
      {/* 1. Backdrop */}
      <div 
        onClick={onClose} 
        className={`absolute inset-0 bg-slate-950/70 transition-opacity duration-300 ease-out cursor-pointer ${
          isVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* 2. Slide-Over Panel (Mobile: Bottom Sheet | Desktop: Right Drawer) */}
      <div 
        data-lenis-prevent="true"
        className={`fixed inset-x-0 bottom-0 md:inset-x-auto md:right-0 md:top-0 md:bottom-0 w-full md:max-w-xl bg-[#FAF8F5] text-slate-900 border-t md:border-t-0 md:border-l border-[#E5DFD5] shadow-2xl flex flex-col max-h-[92vh] md:max-h-full overflow-hidden rounded-t-2xl md:rounded-none will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isVisible
            ? 'translate-y-0 md:translate-x-0'
            : 'translate-y-full md:translate-y-0 md:translate-x-full'
        }`}
      >
        {/* Mobile iOS Sheet Grab Handle */}
        <div className="pt-2.5 pb-1 md:hidden flex justify-center bg-[#FAF8F5]">
          <div className="w-10 h-1 bg-slate-300 rounded-full" />
        </div>
        
        {/* Drawer Header (Fix 2: Simple Room Code + Branch Location without Jargon) */}
        <div className="px-5 sm:px-8 py-4 sm:py-5 border-b border-[#E5DFD5] flex items-center justify-between bg-[#FAF8F5] shrink-0">
          <div>
            <span className="text-[11px] font-mono tracking-[0.18em] font-bold text-emerald-900 uppercase">
              SUITE {residence.roomNumber} &bull; {branchLabel}
            </span>
            <h2 id="suite-specs-title" className="font-serif-grand text-xl sm:text-2xl text-slate-900 mt-0.5">
              {residence.name}
            </h2>
            <p className="text-xs font-mono text-slate-600 mt-0.5">
              Location: <span className="text-slate-900 font-semibold">{locationAddress}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close specifications drawer"
            className="w-9 h-9 rounded-full border border-slate-300 hover:border-slate-900 flex items-center justify-center text-slate-600 hover:text-slate-950 text-lg cursor-pointer transition-colors"
          >
            &times;
          </button>
        </div>

        {/* Scrollable Content */}
        <div 
          data-lenis-prevent="true"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-8 space-y-6 sm:space-y-8 font-sans-clean"
        >
          
          {/* Hero Perspective Photo with Multi-Room Gallery Switcher */}
          {(() => {
            const photos =
              residence.gallery && residence.gallery.length > 0
                ? residence.gallery
                : [
                    {
                      title: residence.name,
                      tag: 'OVERVIEW',
                      url: residence.detailImage || residence.gallery?.[0]?.url || '',
                    },
                  ]
            const currentPhoto = photos[selectedPhotoIndex] || photos[0]

            return (
              <div className="space-y-2.5">
                <div className="relative aspect-[16/9] w-full rounded-[2px] overflow-hidden bg-slate-900 border border-slate-200 shadow-sm group">
                  <img
                    key={currentPhoto?.url}
                    src={getOptimizedImageUrl(currentPhoto?.url || '', { width: 900 })}
                    alt={`${residence.name} - ${currentPhoto?.title || currentPhoto?.tag || 'Suite Photo'}`}
                    width="900"
                    height="506"
                    loading="eager"
                    decoding="async"
                    onError={(e) => {
                      if (e.currentTarget.src !== currentPhoto?.url && currentPhoto?.url) {
                        e.currentTarget.src = currentPhoto.url
                      }
                    }}
                    className="w-full h-full object-cover filter brightness-[0.96] transition-all duration-500 ease-out"
                  />
                  <div className="absolute bottom-2.5 left-2.5 px-3 py-1 bg-black/80 backdrop-blur-xs rounded-[2px] text-[10px] font-mono text-[#FFF0CA] uppercase tracking-wider flex items-center gap-2">
                    <span className="font-bold">SUITE {residence.roomNumber}</span>
                    <span>&bull;</span>
                    <span className="text-white/90">{currentPhoto?.tag || currentPhoto?.title || 'Master Suite'}</span>
                  </div>
                  {photos.length > 1 && (
                    <div className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-black/60 backdrop-blur-xs rounded font-mono text-[10px] text-white/90">
                      {selectedPhotoIndex + 1} / {photos.length}
                    </div>
                  )}
                </div>

                {/* Interactive Multi-Room Thumbnail Strip */}
                {photos.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none no-scrollbar">
                    {photos.map((p, idx) => {
                      const isSelected = idx === selectedPhotoIndex
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedPhotoIndex(idx)}
                          className={`relative shrink-0 w-20 h-14 rounded-[2px] overflow-hidden border-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-slate-900 ring-2 ring-slate-900/30 opacity-100 scale-[1.02]'
                              : 'border-transparent opacity-60 hover:opacity-100'
                          }`}
                          title={p.title || p.tag}
                          aria-label={`View ${p.title || `Photo ${idx + 1}`}`}
                        >
                          <img
                            src={getOptimizedImageUrl(p.url, { width: 160 })}
                            alt={p.title || `Thumbnail ${idx + 1}`}
                            className="w-full h-full object-cover"
                            loading="lazy"
                          />
                          <span className="absolute bottom-0 inset-x-0 bg-black/75 text-[8px] font-mono text-[#FFF0CA] px-1 py-0.5 truncate text-center block">
                            {p.tag || p.title}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })()}

          {/* Editorial Philosophy Statement */}
          <div className="border-l-2 border-[#D4AF37] pl-4 py-0.5">
            <p className="font-sans-clean italic text-sm text-slate-700 leading-relaxed font-light">
              "{residence.description || 'Spacious oceanfront residence designed for comfort, natural light, and quiet privacy.'}"
            </p>
          </div>

          {/* Architectural Specifications Matrix */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-[#E5DFD5] pb-2">
              <span className="text-[10px] font-mono tracking-[0.25em] uppercase font-bold text-slate-900">
                ROOM FEATURES
              </span>
              <span className="text-[10px] font-mono text-slate-500">UNITS: METRIC / IMPERIAL</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-white border border-[#E5DFD5] rounded-[2px]">
                <span className="text-[11px] font-mono text-slate-600 uppercase tracking-wider block">Interior Living Space</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">{specs.interiorArea}</span>
              </div>

              <div className="p-3 bg-white border border-[#E5DFD5] rounded-[2px]">
                <span className="text-[11px] font-mono text-slate-600 uppercase tracking-wider block">
                  {residence?.locationId === 'hunza' ? 'Mountain Terrace Deck' : residence?.locationId === 'lahore' ? 'Courtyard Garden Deck' : residence?.locationId === 'murree' ? 'Pine Forest Balcony Deck' : 'Oceanfront Terrace Deck'}
                </span>
                <span className="font-semibold text-slate-900 mt-0.5 block">{specs.terraceArea}</span>
              </div>

              <div className="p-3 bg-white border border-[#E5DFD5] rounded-[2px]">
                <span className="text-[11px] font-mono text-slate-600 uppercase tracking-wider block">Ceiling Height</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">{specs.ceilingHeight}</span>
              </div>

              <div className="p-3 bg-white border border-[#E5DFD5] rounded-[2px]">
                <span className="text-[11px] font-mono text-slate-600 uppercase tracking-wider block">Private Pool System</span>
                <span className="font-semibold text-emerald-950 mt-0.5 block">{specs.plungePool}</span>
              </div>

              <div className="p-3 bg-white border border-[#E5DFD5] rounded-[2px]">
                <span className="text-[11px] font-mono text-slate-600 uppercase tracking-wider block">Acoustic Isolation</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">{specs.acoustics}</span>
              </div>

              <div className="p-3 bg-white border border-[#E5DFD5] rounded-[2px]">
                <span className="text-[11px] font-mono text-slate-600 uppercase tracking-wider block">Valet &amp; Parking</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">{specs.valetBay}</span>
              </div>

              <div className="p-3 bg-emerald-50/40 border border-emerald-200/80 rounded-[2px]">
                <span className="text-[11px] font-mono text-emerald-900 uppercase tracking-wider block font-semibold">Max Guest Capacity</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">{residence?.capacityLabel || specs.maxOccupancy}</span>
              </div>

              <div className="p-3 bg-white border border-[#E5DFD5] rounded-[2px]">
                <span className="text-[11px] font-mono text-slate-600 uppercase tracking-wider block">Family &amp; Bedding Policy</span>
                <span className="font-semibold text-slate-900 mt-0.5 block">
                  {residence.capacity?.children > 0
                    ? `Family friendly (${residence.capacity.adults} Adults + ${residence.capacity.children} Children)`
                    : `${residence.capacity?.adults || 2} Adults (Couples Suite)`}
                </span>
              </div>
            </div>
          </div>

          {/* Curated In-Suite Inclusions */}
          <div className="space-y-3">
            <span className="text-[10px] font-mono tracking-[0.25em] uppercase font-bold text-slate-900 block border-b border-[#E5DFD5] pb-2">
              02 &bull; COMPLIMENTARY SUITE INCLUSIONS
            </span>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
              <li className="flex items-center gap-2">
                <span className="text-slate-400 font-mono text-[10px]">&mdash;</span>
                <span>Executive airport luxury chauffeur</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-slate-400 font-mono text-[10px]">&mdash;</span>
                <span>Daily terrace organic orchard breakfast</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-slate-400 font-mono text-[10px]">&mdash;</span>
                <span>Bang &amp; Olufsen sound system</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-slate-400 font-mono text-[10px]">&mdash;</span>
                <span>Subterranean valet &amp; EV recharge</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-slate-400 font-mono text-[10px]">&mdash;</span>
                <span>Cedar spa steam &amp; bath amenities</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-slate-400 font-mono text-[10px]">&mdash;</span>
                <span>24/7 dedicated private suite host</span>
              </li>
            </ul>
          </div>

        </div>

        {/* Drawer Sticky Footer Action Bar */}
        <div className="p-4 sm:p-6 border-t border-[#E5DFD5] bg-[#FAF8F5] flex flex-col sm:flex-row items-center justify-between gap-4 shrink-0">
          <div>
            <span className="text-[11px] font-mono text-slate-600 uppercase tracking-wider block">
              {depositRate}% Safepay Online Deposit
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-lg font-bold text-slate-900">
                PKR {advanceDepositPreview.toLocaleString()}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                / total PKR {residence.nightlyRate.toLocaleString()}
              </span>
            </div>
          </div>

          <Link
            to={`/reserve?room=${residence.roomNumber}`}
            className="w-full sm:w-auto px-6 py-3.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] font-mono text-xs font-bold uppercase tracking-[0.2em] rounded-[2px] transition-colors text-center shadow-md active:scale-95"
          >
            Reserve Suite {residence.roomNumber} &rarr;
          </Link>
        </div>

      </div>
    </div>
  )
}
