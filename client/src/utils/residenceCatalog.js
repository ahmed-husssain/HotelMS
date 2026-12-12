import { RESIDENCES } from '../data/residences'

const PUBLIC_CACHE_KEY = 'stayza_public_suites_cache'

export function getCachedPublicRooms() {
  try {
    const raw = localStorage.getItem(PUBLIC_CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

export function setCachedPublicRooms(list) {
  try {
    if (!Array.isArray(list)) return
    const active = list.filter((lr) => lr && lr.status !== 'MAINTENANCE' && lr.isPublished !== false)
    localStorage.setItem(PUBLIC_CACHE_KEY, JSON.stringify(active))
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Merges live MongoDB suites with static presentation metadata (gallery labels, specs).
 * Excludes any suite currently locked under MAINTENANCE or unpublished, and excludes
 * decommissioned/deleted suites once the authoritative backend list has loaded.
 */
export function buildPublicResidences(liveRooms = [], { hasLoadedRemote = false } = {}) {
  const staticByNumber = new Map()
  RESIDENCES.forEach((res) => {
    if (res?.roomNumber) {
      staticByNumber.set(res.roomNumber.toUpperCase(), res)
    }
  })

  const activeLiveRooms = (Array.isArray(liveRooms) ? liveRooms : []).filter(
    (lr) => lr && lr.status !== 'MAINTENANCE' && lr.isPublished !== false
  )

  const enrichRoom = (lr) => {
    const key = String(lr.roomNumber || '').toUpperCase()
    const base = staticByNumber.get(key)
    const imgs = Array.isArray(lr.images) && lr.images.length > 0 ? lr.images.filter(Boolean) : base?.images || []
    const nextGallery =
      imgs.length > 0
        ? imgs.map((url, idx) => ({
            url,
            label: base?.gallery?.[idx]?.label || `Suite View ${idx + 1}`,
          }))
        : base?.gallery || []

    // Derive capacity, maxGuests, and capacityLabel from one authoritative source
    // so the displayed label never contradicts the guest occupancy stepper limit.
    const hasBackendCap = lr.capacity?.adults !== undefined
    const adultsCap = hasBackendCap
      ? Math.max(1, Number(lr.capacity.adults) || 2)
      : base?.capacity?.adults ?? 2
    const childrenCap = hasBackendCap
      ? Math.max(0, Number(lr.capacity.children) || 0)
      : base?.capacity?.children ?? Math.max(0, (base?.maxGuests || 2) - adultsCap)
    const totalGuests = adultsCap + childrenCap

    let capacityLabel
    if (
      base?.capacityLabel &&
      base?.capacity?.adults === adultsCap &&
      (base?.capacity?.children ?? 0) === childrenCap
    ) {
      capacityLabel = base.capacityLabel
    } else if (childrenCap > 0) {
      capacityLabel = `Up to ${totalGuests} Guests (${adultsCap} Adults, ${childrenCap} ${childrenCap === 1 ? 'Kid' : 'Kids'})`
    } else if (adultsCap === 2) {
      capacityLabel = '2 Adults (Couples Sanctuary)'
    } else {
      capacityLabel = `Up to ${totalGuests} Adults`
    }

    return {
      ...(base || {}),
      id: base?.id || lr._id || lr.id || lr.roomNumber,
      roomNumber: lr.roomNumber,
      displayNumber: base?.displayNumber || lr.roomNumber,
      locationId: lr.locationId || base?.locationId || 'sindh-coast',
      city: lr.city || base?.city || 'Karachi',
      locationName: base?.locationName || lr.city || 'Sindh Coast',
      name: lr.name || base?.name || `Suite ${lr.roomNumber}`,
      tier: lr.tier || base?.tier || 'LUXURY SUITE',
      roomType: lr.roomType || base?.roomType || 'suite',
      category: lr.roomType || base?.category || 'suite',
      categoryLabel: base?.categoryLabel || lr.roomType || 'suite',
      dimensions: lr.dimensions || base?.dimensions || '150 m²',
      description: lr.description || base?.description || '',
      nightlyRate: lr.nightlyRate || lr.baseNightlyRate || base?.nightlyRate || 95000,
      capacity: {
        adults: adultsCap,
        children: childrenCap,
        total: totalGuests,
        label: capacityLabel,
      },
      maxGuests: totalGuests,
      capacityLabel,
      amenities:
        Array.isArray(lr.amenities) && lr.amenities.length > 0
          ? lr.amenities
          : base?.amenities || [],
      specs:
        base?.specs ||
        (Array.isArray(lr.amenities) ? lr.amenities : []),
      images: imgs,
      gallery: nextGallery,
      detailImage: imgs[0] || base?.detailImage,
      status: lr.status || 'AVAILABLE',
    }
  }

  // Once live backend catalog is loaded, treat MongoDB as the sole source of truth
  // (hides both MAINTENANCE-locked and deleted suites)
  if (hasLoadedRemote) {
    return activeLiveRooms.map(enrichRoom)
  }

  // Pre-fetch / offline fallback: apply any known live status overrides from contextRooms
  const liveMap = new Map()
  ;(Array.isArray(liveRooms) ? liveRooms : []).forEach((lr) => {
    if (lr?.roomNumber) liveMap.set(lr.roomNumber.toUpperCase(), lr)
  })

  const updatedStatic = RESIDENCES.reduce((acc, staticRes) => {
    const lr = liveMap.get((staticRes.roomNumber || '').toUpperCase())
    if (!lr) {
      acc.push(staticRes)
      return acc
    }
    liveMap.delete((staticRes.roomNumber || '').toUpperCase())
    if (lr.status === 'MAINTENANCE' || lr.isPublished === false) {
      return acc
    }
    acc.push(enrichRoom(lr))
    return acc
  }, [])

  const extraSuites = Array.from(liveMap.values())
    .filter((lr) => lr && lr.status !== 'MAINTENANCE' && lr.isPublished !== false)
    .map(enrichRoom)

  return [...updatedStatic, ...extraSuites]
}
