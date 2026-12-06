import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

/**
 * EstateVillaCanvas — Lightweight Desktop-Only Procedural Three.js Villa/Pavilion
 *
 * - 0ms external model download (pure procedural travertine, cedar & water geometry)
 * - Smoothly orbits across Pavilion, Infinity Pool, and Coastal Deck as user scrolls
 * - Subtle pointer parallax + capped pixel ratio for 60fps performance
 */
export default function EstateVillaCanvas() {
  const mountRef = useRef(null)

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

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
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.fog = new THREE.FogExp2(0x0e1208, 0.028)

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120)
    camera.position.set(11, 5.2, 13.5)

    // Lighting — warm coastal golden hour
    const ambient = new THREE.AmbientLight(0xfaf8f5, 0.55)
    scene.add(ambient)

    const sunLight = new THREE.DirectionalLight(0xffe1b5, 2.2)
    sunLight.position.set(14, 16, 10)
    sunLight.castShadow = true
    sunLight.shadow.mapSize.width = 1024
    sunLight.shadow.mapSize.height = 1024
    scene.add(sunLight)

    const interiorGlow = new THREE.PointLight(0xffb86c, 3.2, 14)
    interiorGlow.position.set(-1.5, 2.1, -0.5)
    scene.add(interiorGlow)

    // Materials
    const travertineMat = new THREE.MeshStandardMaterial({ color: 0xe8e0d2, roughness: 0.78, metalness: 0.04 })
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x262922, roughness: 0.85, metalness: 0.1 })
    const cedarMat = new THREE.MeshStandardMaterial({ color: 0x6b4b32, roughness: 0.72, metalness: 0.05 })
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbe7e4,
      transparent: true,
      opacity: 0.34,
      roughness: 0.08,
      metalness: 0.1,
    })
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x164a4e,
      roughness: 0.14,
      metalness: 0.55,
      flatShading: true,
    })

    const villaGroup = new THREE.Group()
    scene.add(villaGroup)

    // 1. Cliffside Plinth & Main Terrace
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(16, 1.2, 11), darkStoneMat)
    plinth.position.set(0, -0.6, 0)
    plinth.receiveShadow = true
    villaGroup.add(plinth)

    const terrace = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.25, 9.8), travertineMat)
    terrace.position.set(0, 0.12, 0)
    terrace.receiveShadow = true
    villaGroup.add(terrace)

    // 2. Main Glass & Travertine Pavilion
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(7.5, 3.2, 0.35), travertineMat)
    backWall.position.set(-2.2, 1.85, -3.2)
    backWall.castShadow = true
    villaGroup.add(backWall)

    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.2, 5.2), travertineMat)
    sideWall.position.set(-5.8, 1.85, -0.7)
    sideWall.castShadow = true
    villaGroup.add(sideWall)

    const glassFront = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.0, 0.08), glassMat)
    glassFront.position.set(-2.2, 1.75, 1.8)
    villaGroup.add(glassFront)

    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.32, 6.8), travertineMat)
    roofSlab.position.set(-1.6, 3.55, -0.5)
    roofSlab.castShadow = true
    villaGroup.add(roofSlab)

    // 3. Cedar Pergola Louvers (Dining Deck)
    for (let i = 0; i < 8; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 5.2), cedarMat)
      slat.position.set(3.2 + i * 0.52, 3.42, -0.5)
      slat.castShadow = true
      villaGroup.add(slat)
    }

    const pergolaBeam = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 0.24), cedarMat)
    pergolaBeam.position.set(5.0, 3.3, 2.0)
    villaGroup.add(pergolaBeam)

    const colPositions = [
      [1.5, 1.75, 2.0],
      [6.8, 1.75, 2.0],
      [6.8, 1.75, -3.0],
    ]
    colPositions.forEach(([x, y, z]) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.25, 0.24), darkStoneMat)
      col.position.set(x, y, z)
      col.castShadow = true
      villaGroup.add(col)
    })

    // 4. Infinity Pool (animated water plane)
    const poolGeo = new THREE.PlaneGeometry(7.6, 3.4, 24, 12)
    poolGeo.rotateX(-Math.PI / 2)
    const poolWater = new THREE.Mesh(poolGeo, waterMat)
    poolWater.position.set(2.4, 0.27, 2.8)
    villaGroup.add(poolWater)

    const poolBasePos = poolGeo.attributes.position.array.slice()

    // 5. Subtle Coastal Horizon Particles
    const particleCount = 90
    const particleGeo = new THREE.BufferGeometry()
    const particlePositions = new Float32Array(particleCount * 3)
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (Math.random() - 0.5) * 28
      particlePositions[i * 3 + 1] = Math.random() * 8 + 0.5
      particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 24
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3))
    const particleMat = new THREE.PointsMaterial({ color: 0xffe4b5, size: 0.06, transparent: true, opacity: 0.45 })
    const particles = new THREE.Points(particleGeo, particleMat)
    scene.add(particles)

    // Scroll & Pointer state
    let targetScroll = 0
    let currentScroll = 0
    let pointerX = 0
    let pointerY = 0

    const onScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      targetScroll = Math.min(1, Math.max(0, window.scrollY / maxScroll))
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

    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('resize', onResize)
    onScroll()

    let rafId
    const clock = new THREE.Clock()

    const animate = () => {
      rafId = requestAnimationFrame(animate)
      const t = clock.getElapsedTime()

      currentScroll += (targetScroll - currentScroll) * 0.055

      // Orbit camera smoothly across Villa chapters as user scrolls
      const angle = 0.55 + currentScroll * 2.15
      const radius = 14.5 - Math.sin(currentScroll * Math.PI) * 3.2
      const camY = 4.8 - currentScroll * 1.4 + pointerY * -0.35

      camera.position.x = Math.sin(angle) * radius + pointerX * 0.65
      camera.position.z = Math.cos(angle) * radius
      camera.position.y = camY
      camera.lookAt(currentScroll * 1.4 - 0.5, 1.3, 0.2)

      // Subtle water ripple
      const pos = poolGeo.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const bx = poolBasePos[i * 3]
        const bz = poolBasePos[i * 3 + 2]
        pos.setY(i, Math.sin(bx * 1.6 + t * 1.4) * 0.025 + Math.cos(bz * 2.1 + t * 1.1) * 0.02)
      }
      pos.needsUpdate = true

      particles.rotation.y = t * 0.015
      renderer.render(scene, camera)
    }

    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose()
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose())
          else obj.material.dispose()
        }
      })
      renderer.dispose()
      if (renderer.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={mountRef} className="w-full h-full pointer-events-none" aria-hidden="true" />
}
