import React, { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import { CoastalGull, CoastalTurtle, CoastalDolphin, CoastalCrab } from '../components/EstateCreatures'
import { useHotelData } from '../context/HotelDataContext'

const Estate3DGallery = lazy(() => import('../components/Estate3DGallery'))

function LazyMountNotifier({ children, onMount }) {
  useEffect(() => {
    onMount?.()
  }, [onMount])
  return children
}

gsap.registerPlugin(ScrollTrigger)

/**
 * CasaMomoArrow — Signature minimal SVG arrow from casamomo.at
 */
function CasaMomoArrow({ left = false, className = '' }) {
  return (
    <svg
      width="14"
      height="12"
      viewBox="0 0 14 12"
      fill="none"
      aria-hidden="true"
      className={`inline-block transition-transform duration-200 ${left ? 'rotate-180' : ''} ${className}`}
    >
      <path
        d="M14,6l-4.9,4.9-.7-.7,2.1-2.1c.6-.6.2-1.6-.7-1.6H0v-1h9.8c.8,0,1.3-1,.7-1.6l-2.1-2.1.7-.7,4.9,4.9Z"
        fill="currentColor"
      />
    </svg>
  )
}

/**
 * CasaMomoParallaxImage
 * 
 * Exact ParallaxImage architecture extracted from casamomo.at (ParallaxImage.CUHZn7sZ.mjs):
 * 1. Container has overflow: hidden and fixed bounds.
 * 2. Image inside is rendered at 130% height (top: -15%).
 * 3. GSAP ScrollTrigger drives translateY from -15% to +15% based on scroll progress [start end, end start].
 * 4. Optional scaleGrow expands the outer frame from 0.88 to 1.0 as you scroll toward it.
 */
function CasaMomoParallaxImage({
  src,
  alt,
  className = '',
  containerClassName = '',
  intensity = 15,
  scaleGrow = false,
}) {
  const containerRef = useRef(null)
  const imgRef = useRef(null)
  const [isLoaded, setIsLoaded] = useState(false)

  // Fast-track if the image is already cached or decoded
  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current?.naturalWidth > 0) {
      setIsLoaded(true)
    }
  }, [src])

  useEffect(() => {
    const container = containerRef.current
    const img = imgRef.current
    if (!container || !img) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    const ctx = gsap.context(() => {
      // 1. Inset window camera drift: -15% to +15%
      gsap.fromTo(
        img,
        { yPercent: -intensity },
        {
          yPercent: intensity,
          ease: 'none',
          scrollTrigger: {
            trigger: container,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1, // Smooth catch-up interpolation
          },
        }
      )

      // 2. Casa Momo Scale-Grow (for featured landscape breaks)
      if (scaleGrow) {
        gsap.fromTo(
          container,
          { scale: 0.88, borderRadius: '16px' },
          {
            scale: 1.0,
            borderRadius: '0px',
            ease: 'none',
            scrollTrigger: {
              trigger: container,
              start: 'top 85%',
              end: 'top 20%',
              scrub: 1,
            },
          }
        )
      }
    }, containerRef)

    return () => ctx.revert()
  }, [intensity, scaleGrow])

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden will-change-transform bg-[#11140E] ${containerClassName}`}
    >
      {/* Luxury Editorial Loading Indicator */}
      {!isLoaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#11140E] text-[#D8D2C2] select-none pointer-events-none transition-opacity duration-500">
          <div className="w-8 h-8 rounded-full border border-white/10 border-t-[#D8D2C2] animate-spin mb-3" />
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D8D2C2]/85">
              Loading Estate...
            </span>
          </div>
        </div>
      )}

      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onLoad={() => setIsLoaded(true)}
        onError={() => setIsLoaded(true)}
        className={`absolute left-0 right-0 w-full object-cover will-change-transform select-none transition-opacity duration-700 ease-out ${
          isLoaded ? 'opacity-100' : 'opacity-0'
        } ${className}`}
        style={{
          top: `-${intensity}%`,
          height: `${100 + 2 * intensity}%`,
        }}
      />
    </div>
  )
}

/**
 * CasaMomoWordReveal
 * 
 * Signature text animation from casamomo.at:
 * Words start dim (opacity: 0.18) and light up to 1.0 in reading sequence as you scroll down.
 */
function CasaMomoWordReveal({ text, className = '' }) {
  const containerRef = useRef(null)
  const words = text.split(' ')

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReducedMotion) return

    const ctx = gsap.context(() => {
      const spans = container.querySelectorAll('.casa-word')
      gsap.fromTo(
        spans,
        { opacity: 0.18 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: 'none',
          scrollTrigger: {
            trigger: container,
            start: 'top 80%',
            end: 'bottom 45%',
            scrub: true,
          },
        }
      )
    }, containerRef)

    return () => ctx.revert()
  }, [])

  return (
    <p ref={containerRef} className={className}>
      {words.map((word, i) => (
        <span key={i} className="casa-word inline-block mr-[0.25em] py-0.5 transition-opacity duration-150">
          {word}
        </span>
      ))}
    </p>
  )
}

/**
 * EstatePage — The Estate & Grounds
 * 
 * Authentic Casa Momo Parallax Architecture (casamomo.at):
 * 1. Hero with Expanding Photo Frame (scale 0.88 -> 1.0) & -15% -> +15% inner camera glide.
 * 2. Scrubbed Word-by-Word Text Illumination across editorial manifestos.
 * 3. Exact ParallaxImage internal vertical travel (130% height) across all suite & landscape cards.
 * 4. High-resolution ocean cliffside resort photography adhering to real-world physics.
 */
export default function EstatePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { systemSettings } = useHotelData()
  const depositRate = systemSettings?.depositRate ?? 30
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false
  )

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = () => setIsDesktop(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!location.hash) return
    const hashMap = {
      '#spa': 'wellness',
      '#wellness': 'wellness',
      '#dining': 'dining',
      '#valet': 'arrival',
      '#arrival': 'arrival',
      '#charters': 'arrival',
    }
    const targetId = hashMap[location.hash] || location.hash.slice(1)
    const timer = setTimeout(() => {
      const el = document.getElementById(targetId)
      if (el) window.scrollTo({ top: Math.max(0, el.offsetTop - 24), behavior: 'smooth' })
    }, 350)
    return () => clearTimeout(timer)
  }, [location.hash])
  const pageRootRef = useRef(null)
  const heroContainerRef = useRef(null)
  const heroHeadlineRef = useRef(null)
  const heroFrameRef = useRef(null)
  const heroImgRef = useRef(null)
  const gullRef = useRef(null)
  const beachSectionRef = useRef(null)
  const turtleRef = useRef(null)
  const dolphinTriggerRef = useRef(null)
  const dolphinRef = useRef(null)
  const ctaSectionRef = useRef(null)
  const crabRef = useRef(null)

  // Real, authentic resort photography (100% self-hosted & cohesive)
  const HERO_IMG = '/Images/estate/clifftop-sanctuary.webp'
  const BEACH_IMG = '/Images/estate/private-beach.webp'
  const DINING_IMG = '/Images/estate/coastal-dining.webp'
  const SPA_IMG = '/Images/estate/wellness-spa.webp'
  const VALET_IMG = '/Images/estate/complete-privacy.webp'

  const [heroLoaded, setHeroLoaded] = useState(false)

  // Fast-track hero if already cached
  useEffect(() => {
    if (heroImgRef.current?.complete && heroImgRef.current?.naturalWidth > 0) {
      setHeroLoaded(true)
    }
  }, [HERO_IMG])

  // Eager background preloading for all 5 estate sanctuary photographs
  useEffect(() => {
    [HERO_IMG, BEACH_IMG, DINING_IMG, SPA_IMG, VALET_IMG].forEach((src) => {
      const img = new Image()
      img.src = src
    })
  }, [])

  const handleGalleryMount = useCallback(() => {
    ScrollTrigger.refresh()
  }, [])

  const isSaveData =
    typeof navigator !== 'undefined' && Boolean(navigator?.connection?.saveData)

  // Hero headline entrance: set initial yPercent before first paint (no opacity: 0 flash)
  useLayoutEffect(() => {
    if (!heroHeadlineRef.current) return
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from(heroHeadlineRef.current, {
        yPercent: 100,
        duration: 0.8,
        ease: 'power3.out',
        clearProps: 'transform',
      })
    })
    return () => mm.revert()
  }, [])

  // Hero Expanding Photo Animation & Scroll-Linked Coastal Creatures
  useEffect(() => {
    const timer = setTimeout(() => {
      ScrollTrigger.refresh()
    }, 200)

    const onWindowLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onWindowLoad)

    const mm = gsap.matchMedia()
    const ctx = gsap.context(() => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (prefersReducedMotion) return

      // Awwwards-style chapter heading & media curtain reveals (zero heavy assets)
      gsap.utils.toArray('section h2').forEach((heading) => {
        gsap.fromTo(
          heading,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.75,
            ease: 'power3.out',
            scrollTrigger: { trigger: heading, start: 'top 86%', once: true },
          }
        )
      })

      gsap.utils.toArray('section .shadow-xl').forEach((frame) => {
        gsap.fromTo(
          frame,
          { clipPath: 'inset(10% 0% 0% 0%)', scale: 1.03 },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            scale: 1,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: { trigger: frame, start: 'top 85%', once: true },
          }
        )
      })

      // Outer frame expands from contained 88% width to full width
      if (heroFrameRef.current) {
        gsap.fromTo(
          heroFrameRef.current,
          { scale: 0.90, borderRadius: '16px' },
          {
            scale: 1.0,
            borderRadius: '0px',
            ease: 'none',
            scrollTrigger: {
              trigger: heroContainerRef.current,
              start: 'top top',
              end: 'bottom 60%',
              scrub: 1,
            },
          }
        )
      }

      // Inner image glides from -15% to +15%
      if (heroImgRef.current) {
        gsap.fromTo(
          heroImgRef.current,
          { yPercent: -15 },
          {
            yPercent: 15,
            ease: 'none',
            scrollTrigger: {
              trigger: heroContainerRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: 1,
            },
          }
        )
      }
    }, pageRootRef)

    // Reactive creature motion: re-evaluates on resize/orientation/reduced-motion changes
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      if (navigator?.connection?.saveData) return

      if (gullRef.current && heroContainerRef.current) {
        gsap.fromTo(
          gullRef.current,
          { x: 36, y: 8, rotation: -3 },
          {
            x: -96,
            y: -24,
            rotation: 4,
            ease: 'none',
            scrollTrigger: {
              trigger: heroContainerRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: 1,
              onToggle: (self) => {
                gullRef.current?.classList.toggle('creature-active', self.isActive)
              },
            },
          }
        )
      }

      if (turtleRef.current && beachSectionRef.current) {
        gsap.fromTo(
          turtleRef.current,
          { x: -160, y: 12, rotation: -6 },
          {
            x: 140,
            y: -14,
            rotation: 5,
            ease: 'none',
            scrollTrigger: {
              trigger: beachSectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1,
              onToggle: (self) => {
                turtleRef.current?.classList.toggle('creature-active', self.isActive)
              },
            },
          }
        )
      }

      if (dolphinRef.current && dolphinTriggerRef.current) {
        gsap
          .timeline({
            scrollTrigger: {
              trigger: dolphinTriggerRef.current,
              start: 'top 90%',
              end: 'top 20%',
              scrub: 1,
            },
          })
          .fromTo(
            dolphinRef.current,
            { x: 140, y: 36, rotation: 18 },
            { x: 10, y: -34, rotation: -4, ease: 'sine.out' }
          )
          .to(dolphinRef.current, { x: -120, y: 24, rotation: -22, ease: 'sine.in' })
      }

      if (crabRef.current && ctaSectionRef.current) {
        gsap.fromTo(
          crabRef.current,
          { x: 140, y: 6, rotation: 4 },
          {
            x: -70,
            y: 0,
            rotation: -4,
            ease: 'none',
            scrollTrigger: {
              trigger: ctaSectionRef.current,
              start: 'top bottom',
              end: 'bottom bottom',
              scrub: 1,
            },
          }
        )
      }

      return () => {
        gullRef.current?.classList.remove('creature-active')
        turtleRef.current?.classList.remove('creature-active')
      }
    })

    return () => {
      clearTimeout(timer)
      window.removeEventListener('load', onWindowLoad)
      mm.revert()
      ctx.revert()
    }
  }, [])

  return (
    <div ref={pageRootRef} className="min-h-screen bg-[#FAF8F5] text-slate-900 selection:bg-emerald-100 selection:text-emerald-950 font-sans-clean overflow-x-clip">
      {/* 1. Header Navigation */}
      <Navbar onOpenDrawer={() => navigate('/reserve')} />

      {/* ========================================================= */}
      {/* HERO SECTION: CASA MOMO EXPANDING ARCHITECTURAL FRAME     */}
      {/* ========================================================= */}
      <section
        ref={heroContainerRef}
        className="relative pt-32 sm:pt-36 pb-16 sm:pb-24 px-4 sm:px-8 lg:px-14 flex flex-col items-center justify-between min-h-[92vh] overflow-hidden"
      >
        {!isSaveData && (
          <CoastalGull ref={gullRef} className="hidden md:block absolute top-28 right-8 lg:right-20 z-0 text-[#064E3B]/35" />
        )}

        {/* Grand Editorial Headline */}
        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-4 my-auto py-6">
          <div className="overflow-hidden pb-2 sm:pb-3">
            <h1 ref={heroHeadlineRef} className="font-serif-grand text-4xl sm:text-7xl lg:text-8xl font-light text-slate-900 tracking-tight leading-[1.12]">
              An Oceanfront Retreat Built into the Coast.
            </h1>
          </div>
        </div>

        {/* CASA MOMO SIGNATURE GROWING PHOTO FRAME */}
        <div className="relative z-10 w-full max-w-7xl mx-auto mt-6">
          <div
            ref={heroFrameRef}
            className="relative h-[55vh] sm:h-[75vh] w-full overflow-hidden shadow-2xl bg-[#11140E] will-change-transform"
          >
            {/* Luxury Editorial Loading Indicator */}
            {!heroLoaded && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#11140E] text-[#D8D2C2] select-none pointer-events-none transition-opacity duration-500">
                <div className="w-8 h-8 rounded-full border border-white/10 border-t-[#D8D2C2] animate-spin mb-3" />
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D8D2C2]/85">
                    Loading Estate...
                  </span>
                </div>
              </div>
            )}

            <img
              ref={heroImgRef}
              src={HERO_IMG}
              alt="Stayza ocean cliffside architectural sanctuary"
              loading="eager"
              decoding="async"
              onLoad={() => setHeroLoaded(true)}
              onError={() => setHeroLoaded(true)}
              className={`absolute left-0 right-0 w-full object-cover will-change-transform select-none transition-opacity duration-700 ease-out ${
                heroLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              style={{ top: '-15%', height: '130%' }}
            />
            {/* Subtle Gradient Shadow */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 via-transparent to-transparent pointer-events-none" />

            {/* Bottom Caption Pill */}
            <div className="absolute bottom-6 left-6 right-6 flex items-center justify-between text-xs font-mono text-[#FAF8F5] pointer-events-none">
              <span className="bg-black/40 backdrop-blur-md px-3.5 py-1.5 rounded-[2px] border border-white/10 uppercase tracking-widest text-[10px]">
                THE CLIFFSIDE RESIDENCES
              </span>
              <span className="hidden sm:inline-block text-[#FFF0CA] text-[11px] font-medium">
                SCROLL DOWN TO EXPLORE &darr;
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* DESKTOP 3D SPATIAL GALLERY (0 KB ON MOBILE)               */}
      {/* ========================================================= */}
      {isDesktop && (
        <Suspense fallback={null}>
          <LazyMountNotifier onMount={handleGalleryMount}>
            <Estate3DGallery />
          </LazyMountNotifier>
        </Suspense>
      )}


      {/* ========================================================= */}
      {/* CHAPTER 01: THE GROUNDS (WORD REVEAL + INSET PARALLAX)    */}
      {/* ========================================================= */}
      <section ref={beachSectionRef} className="relative overflow-hidden py-14 sm:py-20 px-5 sm:px-12 lg:px-20 border-t border-slate-200/80">
        {!isSaveData && (
          <CoastalTurtle ref={turtleRef} className="hidden md:block absolute bottom-8 left-6 lg:left-16 z-0 text-[#064E3B]/25" />
        )}
        <div className="relative z-10 max-w-7xl mx-auto space-y-20">
          
          {/* Casa Momo Scroll-Scrubbed Text Manifesto */}
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-emerald-900 font-bold block">
              01 &bull; THE GROUNDS &bull; SINDH
            </span>
            <CasaMomoWordReveal
              text="Located on an untouched stretch of the Sindh coastline, Stayza spans forty-two secluded acres between raw bedrock and sky. Designed for quiet privacy, open space, and the unbroken rhythm of the sea."
              className="font-sans-clean text-2xl sm:text-4xl lg:text-5xl text-slate-900 font-light leading-relaxed tracking-tight"
            />
          </div>

          {/* Grounds Inset Parallax Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center pt-8">
            <div className="lg:col-span-5 space-y-6">
              <h2 className="font-serif-grand text-3xl sm:text-4xl text-slate-900 font-light leading-tight">
                A Kilometer of Private, Undisturbed Beach.
              </h2>
              
              <div className="grid grid-cols-2 gap-3 sm:gap-4 font-mono">
                <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-1 shadow-2xs">
                  <span className="text-2xl sm:text-3xl font-bold text-slate-900 block">1.2 km</span>
                  <span className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider block">Secluded Sand</span>
                </div>
                <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-1 shadow-2xs">
                  <span className="text-2xl sm:text-3xl font-bold text-slate-900 block">42</span>
                  <span className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider block">Private Acres</span>
                </div>
                <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-1 shadow-2xs">
                  <span className="text-2xl sm:text-3xl font-bold text-slate-900 block">100%</span>
                  <span className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider block">West Sunset Facing</span>
                </div>
                <div className="p-4 bg-white border border-slate-200 rounded-lg space-y-1 shadow-2xs">
                  <span className="text-2xl sm:text-3xl font-bold text-slate-900 block">Zero</span>
                  <span className="text-[10px] uppercase text-slate-500 font-semibold tracking-wider block">Commercial Crowds</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200 text-xs font-mono text-slate-600 space-y-1.5">
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">Shoreline Access</span>
                  <span className="font-bold text-slate-900">Private Clifftop Boardwalk</span>
                </div>
                <div className="flex justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400">Tidal Coastline</span>
                  <span className="font-bold text-slate-900">Direct Arabian Sea Surf</span>
                </div>
              </div>
            </div>

            {/* Casa Momo Gliding Image Window */}
            <div className="lg:col-span-7">
              <CasaMomoParallaxImage
                src={BEACH_IMG}
                alt="Secluded beach sands and clear ocean tide"
                containerClassName="h-96 sm:h-[500px] w-full rounded-[4px] shadow-xl border border-slate-200"
                intensity={16}
              />
            </div>
          </div>

        </div>
      </section>


      {/* ========================================================= */}
      {/* CHAPTER 02: LIVING SPACES (7 RESIDENCES WITH PARALLAX)    */}
      {/* ========================================================= */}
      <section className="py-14 sm:py-20 px-5 sm:px-12 lg:px-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto space-y-16">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 pb-6">
            <div className="space-y-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-emerald-900 font-bold block">
                02 &bull; LIVING SPACES
              </span>
              <h2 className="font-serif-grand text-3xl sm:text-5xl text-slate-900 font-light leading-tight">
                Eighteen Private Residences.
              </h2>
            </div>
            <Link
              to="/suites"
              className="px-6 py-3 bg-slate-900 text-white font-mono text-xs uppercase tracking-wider rounded-[2px] hover:bg-emerald-950 transition-colors shrink-0 flex items-center gap-2"
            >
              <span>Explore All 18 Suites</span>
              <CasaMomoArrow className="text-[#FFF0CA]" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
            {/* Suite 301 */}
            <Link to="/reserve?room=SC-301" className="space-y-4 group block">
              <CasaMomoParallaxImage
                src="https://res.cloudinary.com/v1rl3ras/image/upload/v1795019369/hotel-suites/suite-301/suite-301-bedroom.webp"
                alt="The Horizon Penthouse Master Suite"
                containerClassName="h-80 sm:h-96 w-full rounded-lg shadow-md border border-slate-100 group-hover:border-slate-400 transition-colors"
                intensity={14}
              />
              <div className="space-y-2 pt-1">
                <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-wider">
                  <span className="font-bold text-emerald-900">SUITE 301 &bull; PENTHOUSE</span>
                  <span className="font-bold text-slate-900">PKR 110k / NT</span>
                </div>
                <h3 className="font-serif-grand text-2xl text-slate-900 font-light group-hover:text-amber-800 transition-colors">
                  The Horizon Penthouse
                </h3>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono text-slate-500">
                  <span>4 Guests &bull; Infinity Plunge Pool</span>
                  <span className="text-slate-900 group-hover:translate-x-1 transition-transform font-bold">&rarr;</span>
                </div>
              </div>
            </Link>

            {/* Suite 204 */}
            <Link to="/reserve?room=SC-204" className="space-y-4 group block">
              <CasaMomoParallaxImage
                src="https://res.cloudinary.com/v1rl3ras/image/upload/v1795019379/hotel-suites/suite-204/suite-204-bedroom.webp"
                alt="The Courtyard Villa Master Suite"
                containerClassName="h-80 sm:h-96 w-full rounded-lg shadow-md border border-slate-100 group-hover:border-slate-400 transition-colors"
                intensity={14}
              />
              <div className="space-y-2 pt-1">
                <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-wider">
                  <span className="font-bold text-emerald-900">SUITE 204 &bull; VILLA</span>
                  <span className="font-bold text-slate-900">PKR 75k / NT</span>
                </div>
                <h3 className="font-serif-grand text-2xl text-slate-900 font-light group-hover:text-amber-800 transition-colors">
                  The Courtyard Villa
                </h3>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono text-slate-500">
                  <span>2 Guests &bull; Private Basalt Garden</span>
                  <span className="text-slate-900 group-hover:translate-x-1 transition-transform font-bold">&rarr;</span>
                </div>
              </div>
            </Link>

            {/* Suite 102 */}
            <Link to="/reserve?room=SC-102" className="space-y-4 group block">
              <CasaMomoParallaxImage
                src="https://res.cloudinary.com/v1rl3ras/image/upload/v1794997220/hotel-suites/room-03/room-03-1.webp"
                alt="The Ocean Pavilion Overwater Sundeck"
                containerClassName="h-80 sm:h-96 w-full rounded-lg shadow-md border border-slate-100 group-hover:border-slate-400 transition-colors"
                intensity={14}
              />
              <div className="space-y-2 pt-1">
                <div className="flex justify-between items-center text-[10px] font-mono uppercase tracking-wider">
                  <span className="font-bold text-emerald-900">SUITE 102 &bull; PAVILION</span>
                  <span className="font-bold text-slate-900">PKR 95k / NT</span>
                </div>
                <h3 className="font-serif-grand text-2xl text-slate-900 font-light group-hover:text-amber-800 transition-colors">
                  The Ocean Pavilion
                </h3>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono text-slate-500">
                  <span>3 Guests &bull; Overwater Sundeck</span>
                  <span className="text-slate-900 group-hover:translate-x-1 transition-transform font-bold">&rarr;</span>
                </div>
              </div>
            </Link>
          </div>

        </div>
      </section>


      {/* ========================================================= */}
      {/* CHAPTER 03: COASTAL DINING (CASA MOMO SCALE-GROW BREAK)   */}
      {/* ========================================================= */}
      <section id="dining" className="py-14 sm:py-20 px-5 sm:px-12 lg:px-20 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto space-y-16">
          
          <div className="max-w-3xl space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-emerald-900 font-bold block">
              03 &bull; COASTAL DINING
            </span>
            <h2 className="font-serif-grand text-3xl sm:text-5xl text-slate-900 font-light leading-tight">
              The Harvest Pavilion
            </h2>
          </div>

          {/* Full-Width Casa Momo Scale-Grow Dining Photo */}
          <div className="w-full">
            <CasaMomoParallaxImage
              src={DINING_IMG}
              alt="Open-air seaside dining overlooking the ocean"
              containerClassName="h-[60vh] sm:h-[75vh] w-full shadow-2xl bg-[#11140E]"
              intensity={18}
              scaleGrow={true}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 pt-6">
            <div className="p-6 sm:p-7 bg-white border border-slate-200 rounded-lg space-y-3 hover:border-slate-400 hover:shadow-xs transition-all duration-300">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400 block font-semibold">BREAKFAST</span>
              <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-light">The Morning Terrace</h3>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-mono">
                <span className="font-bold text-slate-900">07:00 &ndash; 11:00</span>
                <span className="text-slate-500">Oceanfront Bakery</span>
              </div>
            </div>
            <div className="p-6 sm:p-7 bg-white border border-slate-200 rounded-lg space-y-3 hover:border-slate-400 hover:shadow-xs transition-all duration-300">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400 block font-semibold">COASTAL DINNER</span>
              <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-light">Seaside Wood-Fired Grill</h3>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-mono">
                <span className="font-bold text-slate-900">18:00 &ndash; 23:00</span>
                <span className="text-slate-500">Catch of the Day</span>
              </div>
            </div>
            <div className="p-6 sm:p-7 bg-white border border-slate-200 rounded-lg space-y-3 hover:border-slate-400 hover:shadow-xs transition-all duration-300">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400 block font-semibold">PRIVATE CHEF</span>
              <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-light">In-Suite Multi-Course</h3>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs font-mono">
                <span className="font-bold text-slate-900">On Demand</span>
                <span className="text-slate-500">Terrace Service</span>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* Coastal Transition Seam: Dolphin arc between #dining and #wellness */}
      <div ref={dolphinTriggerRef} className="relative h-0 overflow-visible pointer-events-none select-none z-0" aria-hidden="true">
        {!isSaveData && (
          <CoastalDolphin ref={dolphinRef} className="hidden md:block absolute -top-9 right-8 lg:right-24 text-[#064E3B]/30" />
        )}
      </div>

      {/* ========================================================= */}
      {/* CHAPTER 04: GEOTHERMAL MINERAL SPRINGS (INSET PARALLAX)   */}
      {/* ========================================================= */}
      <section id="wellness" className="relative py-14 sm:py-20 px-5 sm:px-12 lg:px-20 bg-white border-t border-slate-200/80">
        <div className="relative z-10 max-w-7xl mx-auto space-y-16">
          
          <div className="max-w-3xl space-y-4">
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-emerald-900 font-bold block">
              04 &bull; WELLNESS &amp; MINERAL WATERS
            </span>
            <h2 className="font-serif-grand text-3xl sm:text-5xl text-slate-900 font-light leading-tight">
              Mineral Hot Springs &amp; Cedar Saunas.
            </h2>
          </div>

          {/* Full-Width Casa Momo Scale-Grow Spa Photo */}
          <div className="w-full">
            <CasaMomoParallaxImage
              src={SPA_IMG}
              alt="Outdoor geothermal mineral hot spring pool over ocean surf"
              containerClassName="h-[60vh] sm:h-[75vh] w-full shadow-2xl bg-[#11140E]"
              intensity={18}
              scaleGrow={true}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 pt-4">
            <div className="p-6 sm:p-7 bg-[#FAF8F5] border border-slate-200 rounded-lg space-y-3 hover:border-slate-400 hover:shadow-xs transition-all duration-300">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900">38°C</div>
              <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-light">Thermal Plunge Baths</h3>
              <div className="pt-2 border-t border-slate-200/60 text-xs font-mono text-slate-500">
                Geothermal Saline &bull; Clifftop Terrace
              </div>
            </div>
            <div className="p-6 sm:p-7 bg-[#FAF8F5] border border-slate-200 rounded-lg space-y-3 hover:border-slate-400 hover:shadow-xs transition-all duration-300">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900">100%</div>
              <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-light">Panoramic Cedar Saunas</h3>
              <div className="pt-2 border-t border-slate-200/60 text-xs font-mono text-slate-500">
                Wild Coastal Thyme &bull; Ocean Horizon
              </div>
            </div>
            <div className="p-6 sm:p-7 bg-[#FAF8F5] border border-slate-200 rounded-lg space-y-3 hover:border-slate-400 hover:shadow-xs transition-all duration-300">
              <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900">Pure</div>
              <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-light">Marine Body Therapies</h3>
              <div className="pt-2 border-t border-slate-200/60 text-xs font-mono text-slate-500">
                Organic Sea Salt &bull; Private Cabanas
              </div>
            </div>
          </div>

        </div>
      </section>


      {/* ========================================================= */}
      {/* CHAPTER 05: ARRIVAL SANCTUARY & PRIVACY                   */}
      {/* ========================================================= */}
      <section id="arrival" className="py-14 sm:py-20 px-5 sm:px-12 lg:px-20 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          <div className="lg:col-span-6 space-y-6">
            <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-emerald-900 font-bold block">
              05 &bull; COMPLETE PRIVACY
            </span>
            <h2 className="font-serif-grand text-3xl sm:text-5xl text-slate-900 font-light leading-tight">
              Underground Valet &amp; Zero Hotel Lobbies.
            </h2>
            
            <div className="space-y-3 pt-2 text-xs font-mono">
              <div className="p-4 bg-white border border-slate-200 rounded-[2px] flex items-center gap-3 hover:border-slate-400 hover:bg-slate-50 transition-all duration-300">
                <span className="text-slate-400">&mdash;</span>
                <span>Private Chauffeur Transfers from Karachi (75 Minutes)</span>
              </div>
              <div className="p-4 bg-white border border-slate-200 rounded-[2px] flex items-center gap-3 hover:border-slate-400 hover:bg-slate-50 transition-all duration-300">
                <span className="text-slate-400">&mdash;</span>
                <span>Underground Parking &amp; Direct Suite Elevators</span>
              </div>
              <div className="p-4 bg-white border border-slate-200 rounded-[2px] flex items-center gap-3 hover:border-slate-400 hover:bg-slate-50 transition-all duration-300">
                <span className="text-slate-400">&mdash;</span>
                <span>100% In-Suite Check-In (No Crowds, No Waiting)</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <CasaMomoParallaxImage
              src={VALET_IMG}
              alt="Private residence entrance, pergola and travertine pathway overlooking the ocean"
              containerClassName="h-80 sm:h-[480px] w-full rounded-[4px] shadow-xl border border-slate-200"
              intensity={15}
            />
          </div>

        </div>
      </section>


      {/* ========================================================= */}
      {/* FINAL CALL TO ACTION (RESERVE A SUITE)                    */}
      {/* ========================================================= */}
      <section ref={ctaSectionRef} className="relative overflow-hidden py-24 sm:py-32 px-5 sm:px-12 lg:px-20 bg-[#0E1201] text-[#FAF8F5] text-center select-none border-t border-slate-800">
        {!isSaveData && (
          <CoastalCrab ref={crabRef} className="hidden md:block absolute bottom-8 right-8 lg:right-20 z-0 text-[#FFF0CA]/25" />
        )}
        <div className="relative z-10 max-w-3xl mx-auto space-y-6">
          <span className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#FFF0CA] font-bold block">
            STAYZA RESIDENCES &bull; 18 PRIVATE SUITES
          </span>
          <h2 className="font-serif-grand text-3xl sm:text-6xl font-light tracking-tight text-white leading-tight">
            Reserve Your Stay on the Coast.
          </h2>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4 text-xs font-mono">
            <Link
              to="/suites"
              className="w-full sm:w-auto px-8 py-4 bg-[#FFF0CA] text-slate-950 font-bold uppercase tracking-wider rounded-[2px] hover:bg-white transition-colors min-h-[44px] flex items-center justify-center gap-2"
            >
              <span>Explore All 18 Suites</span>
              <CasaMomoArrow className="text-slate-950" />
            </Link>
            <Link
              to="/reserve"
              className="w-full sm:w-auto px-8 py-4 border border-slate-700 text-[#FAF8F5] font-bold uppercase tracking-wider rounded-[2px] hover:bg-slate-900 transition-colors min-h-[44px] flex items-center justify-center gap-2"
            >
              <span>Book a Stay ({depositRate}% Deposit)</span>
              <CasaMomoArrow className="text-white" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Architectural Footer */}
      <Footer />
    </div>
  )
}
