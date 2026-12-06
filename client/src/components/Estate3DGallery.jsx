import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

const CHAPTERS = [
  {
    num: '01',
    tag: 'Clifftop Horizon',
    title: 'The Cliffside Sanctuary',
    desc: 'Elevated above the Arabian Sea on natural limestone bluffs with uninterrupted western sunset views.',
    img: '/Images/estate/clifftop-sanctuary.webp',
  },
  {
    num: '02',
    tag: 'Private Shoreline',
    title: 'Secluded Coastal Cove',
    desc: 'Direct boardwalk access to a quiet, crowd-free shoreline reserved exclusively for in-house residents.',
    img: '/Images/estate/private-beach.webp',
  },
  {
    num: '03',
    tag: 'Culinary Pavilion',
    title: 'The Harvest Pavilion',
    desc: 'Open-air coastal dining featuring wood-fired catch of the day, organic greens, and private sunset tables.',
    img: '/Images/estate/coastal-dining.webp',
  },
  {
    num: '04',
    tag: 'Thermal Wellness',
    title: 'Cedar Spa & Baths',
    desc: 'Aromatic cedar saunas, heated mineral plunge pools, and restorative cliffside spa suites.',
    img: '/Images/estate/wellness-spa.webp',
  },
  {
    num: '05',
    tag: 'Discreet Arrival',
    title: 'Underground Valet & Privacy',
    desc: 'Direct subterranean arrival with private suite elevators—no crowded hotel lobbies or check-in queues.',
    img: '/Images/estate/complete-privacy.webp',
  },
]

const VERTEX_SHADER = `
  uniform float uVelocity;
  uniform float uCurve;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    // Subtle architectural horizontal curve
    pos.z += sin(uv.x * 3.14159265) * uCurve;
    // Scroll-velocity inertia bend
    pos.z += sin(uv.y * 3.14159265) * uVelocity * 0.42;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const FRAGMENT_SHADER = `
  uniform sampler2D uTexture;
  uniform float uFocus;
  uniform float uVelocity;
  varying vec2 vUv;

  void main() {
    // Subtle chromatic / zoom breathing on scroll
    vec2 centeredUv = (vUv - 0.5) * (1.0 - abs(uVelocity) * 0.03) + 0.5;
    vec4 tex = texture2D(uTexture, centeredUv);
    // Dim side/background planes smoothly while keeping active plane luminous
    float brightness = mix(0.45, 1.0, uFocus);
    vec3 color = tex.rgb * brightness;
    gl_FragColor = vec4(color, 1.0);
  }
`

/**
 * Estate3DGallery — Awwwards-Grade Desktop Three.js 3D Curved Scroll Gallery
 *
 * Uses pure Three.js + custom GLSL shaders + self-hosted WebP photography
 * (zero .glb files, 0 KB on mobile).
 */
export default function Estate3DGallery() {
  const sectionRef = useRef(null)
  const canvasMountRef = useRef(null)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    const section = sectionRef.current
    const container = canvasMountRef.current
    if (!section || !container) return

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      return
    }

    const width = container.clientWidth || window.innerWidth
    const height = container.clientHeight || window.innerHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setSize(width, height)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80)
    camera.position.set(0, 0, 8.6)

    const galleryGroup = new THREE.Group()
    scene.add(galleryGroup)

    const loader = new THREE.TextureLoader()
    const planeGeo = new THREE.PlaneGeometry(5.0, 3.2, 32, 24)
    const spacingX = 6.2

    const meshes = CHAPTERS.map((ch, idx) => {
      const texture = loader.load(ch.img)
      texture.colorSpace = THREE.SRGBColorSpace
      texture.minFilter = THREE.LinearFilter

      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTexture: { value: texture },
          uVelocity: { value: 0 },
          uCurve: { value: 0.22 },
          uFocus: { value: idx === 0 ? 1.0 : 0.4 },
        },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
      })

      const mesh = new THREE.Mesh(planeGeo, mat)
      mesh.position.set(idx * spacingX, 0, 0)
      galleryGroup.add(mesh)
      return { mesh, mat, texture }
    })

    let targetIndex = 0
    let currentFloat = 0
    let targetScrollTilt = 0
    let currentScrollTilt = 0
    let pointerX = 0
    let pointerY = 0

    const updateScrollProgress = () => {
      const rect = section.getBoundingClientRect()
      const vh = window.innerHeight || 1
      // -1 when below viewport, 0 when centered, +1 when scrolled past
      const centerProgress = (vh * 0.5 - (rect.top + rect.height * 0.5)) / vh
      targetScrollTilt = Math.max(-1, Math.min(1, centerProgress))
    }

    const onSelectChapter = (e) => {
      targetIndex = e.detail
    }

    const onPointerMove = (e) => {
      pointerX = (e.clientX / window.innerWidth - 0.5) * 2
      pointerY = (e.clientY / window.innerHeight - 0.5) * 2
    }

    const onResize = () => {
      if (!container) return
      const w = container.clientWidth || window.innerWidth
      const h = container.clientHeight || window.innerHeight
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }

    window.addEventListener('scroll', updateScrollProgress, { passive: true })
    window.addEventListener('estate-3d-select', onSelectChapter)
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('resize', onResize)
    updateScrollProgress()

    let rafId
    const animate = () => {
      rafId = requestAnimationFrame(animate)

      const prevFloat = currentFloat
      currentFloat += (targetIndex - currentFloat) * 0.08
      currentScrollTilt += (targetScrollTilt - currentScrollTilt) * 0.08
      const velocity = Math.max(-1, Math.min(1, (targetIndex - prevFloat) * 1.4))

      // Smoothly glide 3D gallery track horizontally + scroll-driven 3D camera tilt
      galleryGroup.position.x = -currentFloat * spacingX
      galleryGroup.rotation.x = currentScrollTilt * 0.14

      // Subtle mouse parallax + scroll zoom
      camera.position.x += (pointerX * 0.45 - camera.position.x) * 0.06
      camera.position.y += (-pointerY * 0.25 + currentScrollTilt * 0.5 - camera.position.y) * 0.06
      camera.position.z += (8.2 - Math.abs(currentScrollTilt) * 0.6 - camera.position.z) * 0.06
      camera.lookAt(0, 0, 0)

      // Depth arc + tilt per plane
      meshes.forEach(({ mesh, mat }, idx) => {
        const offset = idx - currentFloat
        const dist = Math.abs(offset)
        mesh.position.z = -dist * 1.15
        mesh.rotation.y = -offset * 0.22
        const focus = Math.max(0.35, 1.0 - dist * 0.55)
        mat.uniforms.uFocus.value = focus
        mat.uniforms.uVelocity.value = velocity
      })

      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', updateScrollProgress)
      window.removeEventListener('estate-3d-select', onSelectChapter)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
      planeGeo.dispose()
      meshes.forEach(({ mat, texture }) => {
        mat.dispose()
        texture.dispose()
      })
      renderer.dispose()
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  const jumpToChapter = (idx) => {
    const safeIdx = (idx + CHAPTERS.length) % CHAPTERS.length
    setActiveIndex(safeIdx)
    window.dispatchEvent(new CustomEvent('estate-3d-select', { detail: safeIdx }))
  }

  const active = CHAPTERS[activeIndex] || CHAPTERS[0]

  return (
    <section
      ref={sectionRef}
      aria-label="3D Estate Spatial Tour"
      className="relative h-[82vh] min-h-[580px] max-h-[760px] bg-[#0E1201] text-[#FAF8F5] border-y border-slate-800/80 overflow-hidden"
    >
      <div className="relative h-full w-full flex flex-col justify-between">
        {/* Subtle Warm Atmospheric Radial Glow */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(212, 175, 55, 0.08) 0%, rgba(14, 18, 1, 0.96) 70%)',
          }}
        />

        {/* Three.js WebGL Canvas */}
        <div ref={canvasMountRef} className="absolute inset-0 z-10" />

        {/* Top HUD */}
        <div className="relative z-20 px-8 lg:px-16 pt-10 flex items-center justify-between pointer-events-none">
          <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#D8D2C2]/75">
            3D Spatial Tour &bull; Interactive Showcase
          </span>
          <span className="font-mono text-[11px] tracking-widest text-amber-300/90 font-semibold">
            {active.num} / 0{CHAPTERS.length}
          </span>
        </div>

        {/* Bottom Editorial Overlay + Chapter Selector */}
        <div className="relative z-20 px-8 lg:px-16 pb-10 flex items-end justify-between gap-8">
          <div className="max-w-lg space-y-2 pointer-events-none">
            <span className="font-mono text-[10px] uppercase tracking-[0.24em] text-emerald-300/90 font-semibold block">
              {active.num} &bull; {active.tag}
            </span>
            <h2 className="font-serif-grand text-3xl lg:text-5xl font-light text-[#FAF8F5] leading-tight">
              {active.title}
            </h2>
            <p className="text-xs lg:text-sm text-[#D8D2C2]/80 leading-relaxed">
              {active.desc}
            </p>
          </div>

          {/* Clickable Chapter Pills + Prev/Next */}
          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => jumpToChapter(activeIndex - 1)}
              className="px-3 py-2 rounded-full font-mono text-xs bg-white/5 text-[#D8D2C2] border border-white/15 hover:bg-white/15 cursor-pointer"
              aria-label="Previous chapter"
            >
              &larr;
            </button>
            {CHAPTERS.map((ch, idx) => (
              <button
                key={ch.num}
                type="button"
                onClick={() => jumpToChapter(idx)}
                className={`px-3 py-2 rounded-full font-mono text-[11px] uppercase tracking-wider transition-all cursor-pointer border ${
                  activeIndex === idx
                    ? 'bg-[#FAF8F5] text-[#0E1201] border-[#FAF8F5] font-bold'
                    : 'bg-white/5 text-[#D8D2C2] border-white/15 hover:bg-white/15'
                }`}
              >
                {ch.num}
              </button>
            ))}
            <button
              type="button"
              onClick={() => jumpToChapter(activeIndex + 1)}
              className="px-3 py-2 rounded-full font-mono text-xs bg-white/5 text-[#D8D2C2] border border-white/15 hover:bg-white/15 cursor-pointer"
              aria-label="Next chapter"
            >
              &rarr;
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
