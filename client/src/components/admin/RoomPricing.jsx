import React, { useState, useMemo, useEffect, useRef } from 'react'
import { useToast } from '../../context/ToastContext'

/**
 * Stayza HMS — Suite Governance & Inventory Matrix (/admin)
 * 
 * Full CRUD Operations for Luxury Residences across 4 Properties:
 * - Create: Location-driven room numbering with dynamic auto-prefix, series helpers & instant duplicate guard
 * - Read: Multi-property branch filtering with responsive matrix
 * - Update: Full specifications & tariff tuning modal
 * - Delete: Safe decommissioning with active in-house stay protection
 * - Fast Client-side WebP canvas compression (shrinks raw camera photos to ~150KB)
 */

const LOCATIONS_CONFIG = [
  { id: 'sindh-coast', label: 'Sindh Coast (Karachi)', shortName: 'Sindh', prefix: 'SC' },
  { id: 'hunza', label: 'Hunza Valley', shortName: 'Hunza', prefix: 'HZ' },
  { id: 'lahore', label: 'Lahore', shortName: 'Lahore', prefix: 'LH' },
  { id: 'murree', label: 'Murree', shortName: 'Murree', prefix: 'MR' },
]

const TIER_PRESETS = [
  'PRESIDENTIAL PENTHOUSE',
  'CLASSIC HERITAGE RESIDENCE',
  'TIMBER & STONE SANCTUARY',
  'ALPINE GLACIAL PAVILION',
  'OCEANFRONT CLIFF VILLA',
  'ART DECO GRAND PENTHOUSE',
  'TWO-BEDROOM FAMILY RESIDENCE',
  'LUXURY SUITE',
]

const CURATED_IMAGE_PRESETS = [
  {
    label: 'Master Bedroom',
    url: 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019369/hotel-suites/suite-301/suite-301-bedroom.webp',
  },
  {
    label: 'Living Salon',
    url: 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019371/hotel-suites/suite-301/suite-301-living.webp',
  },
  {
    label: 'Stone Balcony / Terrace',
    url: 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019383/hotel-suites/suite-204/suite-204-terrace.webp',
  },
  {
    label: 'Marble Bath & Spa',
    url: 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019373/hotel-suites/suite-301/suite-301-bath.webp',
  },
  {
    label: 'Mughal Courtyard Chamber',
    url: 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795618585/hotel-suites/room-11/room-11-5.webp',
  },
  {
    label: 'Pinecrest Forest Loft',
    url: 'https://res.cloudinary.com/v1rl3ras/image/upload/v1795618641/hotel-suites/room-16/room-16-1.webp',
  },
]

/**
 * Fast in-browser Canvas WebP Compression
 * Resizes heavy raw camera images (5-15MB) to max 1920x1080 and 82% WebP quality in ~70ms.
 */
function compressImageToWebP(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null)
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const maxWidth = 1920
        const maxHeight = 1080
        let { width, height } = img

        if (width > maxWidth || height > maxHeight) {
          const ratio = Math.min(maxWidth / width, maxHeight / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }

        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        const webpDataUrl = canvas.toDataURL('image/webp', 0.82)
        resolve(webpDataUrl)
      }
      img.onerror = () => reject(new Error('Invalid image file'))
      img.src = e.target.result
    }
    reader.onerror = () => reject(new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

export default function RoomPricing({
  rooms = [],
  onCreateSuite,
  onUpdateSuite,
  onDeleteSuite,
  onUpdateRate,
  onToggleMaintenance,
}) {
  const { showToast } = useToast()
  const [editingRoom, setEditingRoom] = useState(null)
  const [newRate, setNewRate] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [locationFilter, setLocationFilter] = useState('all')

  // Modals State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)
  const [selectedSuiteForEdit, setSelectedSuiteForEdit] = useState(null)
  const [selectedSuiteForDelete, setSelectedSuiteForDelete] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Add Suite Form State
  const [addLocationId, setAddLocationId] = useState('sindh-coast')
  const [addRoomSuffix, setAddRoomSuffix] = useState('')
  const [addName, setAddName] = useState('')
  const [addTier, setAddTier] = useState('CLASSIC HERITAGE RESIDENCE')
  const [addRoomType, setAddRoomType] = useState('suite')
  const [addRate, setAddRate] = useState('95000')
  const [addFloor, setAddFloor] = useState('1')
  const [addDimensions, setAddDimensions] = useState('150 m²')
  const [addAdults, setAddAdults] = useState('2')
  const [addChildren, setAddChildren] = useState('0')
  const [addDescription, setAddDescription] = useState('')
  const [addImageUrl, setAddImageUrl] = useState(CURATED_IMAGE_PRESETS[0].url)
  const [addImages, setAddImages] = useState([CURATED_IMAGE_PRESETS[0].url])
  const [isCompressingImage, setIsCompressingImage] = useState(false)

  // Edit Suite Form State
  const [editName, setEditName] = useState('')
  const [editTier, setEditTier] = useState('')
  const [editRoomType, setEditRoomType] = useState('suite')
  const [editRate, setEditRate] = useState('')
  const [editFloor, setEditFloor] = useState('1')
  const [editDimensions, setEditDimensions] = useState('')
  const [editAdults, setEditAdults] = useState('2')
  const [editChildren, setEditChildren] = useState('0')
  const [editDescription, setEditDescription] = useState('')
  const [editImageUrl, setEditImageUrl] = useState('')
  const [editImages, setEditImages] = useState([])
  const [editStatus, setEditStatus] = useState('AVAILABLE')

  // Keyboard escape listener for modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsAddModalOpen(false)
        setIsEditModalOpen(false)
        setIsDeleteModalOpen(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Filtered rooms based on branch tab
  const filteredRooms = useMemo(() => {
    if (!locationFilter || locationFilter === 'all') return rooms
    return rooms.filter((r) => (r.locationId || 'sindh-coast') === locationFilter)
  }, [rooms, locationFilter])

  // Active Location Meta for Add Modal
  const activeLocationMeta = useMemo(() => {
    return LOCATIONS_CONFIG.find((l) => l.id === addLocationId) || LOCATIONS_CONFIG[0]
  }, [addLocationId])

  // Existing rooms in selected location & suggested next room number
  const { existingInLocation, suggestedNextSuffix } = useMemo(() => {
    const locRooms = rooms.filter((r) => (r.locationId || '').toLowerCase() === addLocationId.toLowerCase())
    const existingList = locRooms.map((r) => r.roomNumber)
    const numericParts = existingList
      .map((num) => parseInt(num.replace(/\D/g, ''), 10))
      .filter((n) => !isNaN(n) && n > 0)

    let next = 101
    if (numericParts.length > 0) {
      const maxVal = Math.max(...numericParts)
      next = maxVal + 1
    }
    return { existingInLocation: existingList, suggestedNextSuffix: String(next) }
  }, [rooms, addLocationId])

  // Full formatted room number being added
  const fullAddRoomNumber = useMemo(() => {
    const cleanSuffix = addRoomSuffix.trim().replace(/^[^a-zA-Z0-9]+/, '')
    if (!cleanSuffix) return ''
    return `${activeLocationMeta.prefix}-${cleanSuffix.toUpperCase()}`
  }, [activeLocationMeta.prefix, addRoomSuffix])

  // Duplicate Check
  const isDuplicateRoomNumber = useMemo(() => {
    if (!fullAddRoomNumber) return false
    return rooms.some((r) => (r.roomNumber || '').toUpperCase() === fullAddRoomNumber)
  }, [rooms, fullAddRoomNumber])

  // Reset Add Form
  const resetAddForm = () => {
    setAddRoomSuffix('')
    setAddName('')
    setAddTier('CLASSIC HERITAGE RESIDENCE')
    setAddRoomType('suite')
    setAddRate('95000')
    setAddFloor('1')
    setAddDimensions('150 m²')
    setAddAdults('2')
    setAddChildren('0')
    setAddDescription('')
    setAddImageUrl(CURATED_IMAGE_PRESETS[0].url)
    setIsCompressingImage(false)
  }

  // Open Add Modal
  const handleOpenAddModal = () => {
    resetAddForm()
    // Default suffix to suggested next
    setAddRoomSuffix(suggestedNextSuffix)
    setIsAddModalOpen(true)
  }

  // Handle Local Image Upload with Client-side Canvas WebP Compression
  const handleImageFileChange = async (e, mode = 'add') => {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 8 * 1024 * 1024) {
      showToast({
        type: 'error',
        title: 'Image Too Large',
        message: 'Raw photo must be under 8MB.',
      })
      return
    }

    try {
      setIsCompressingImage(true)
      const compressedWebP = await compressImageToWebP(file)
      if (compressedWebP) {
        if (mode === 'add') setAddImageUrl(compressedWebP)
        else setEditImageUrl(compressedWebP)
        showToast({
          type: 'success',
          title: 'Photo Optimized',
          message: 'Compressed to high-performance WebP (~150KB).',
        })
      }
    } catch {
      showToast({
        type: 'error',
        title: 'Compression Failed',
        message: 'Could not process image file.',
      })
    } finally {
      setIsCompressingImage(false)
    }
  }

  // Handle Submit New Suite
  const handleSubmitAddSuite = async (e) => {
    e.preventDefault()

    if (!fullAddRoomNumber) {
      showToast({ type: 'error', title: 'Room Number Required', message: 'Please specify room number.' })
      return
    }

    if (isDuplicateRoomNumber) {
      showToast({
        type: 'error',
        title: 'Duplicate Room Number',
        message: `Suite ${fullAddRoomNumber} already exists in hotel inventory.`,
      })
      return
    }

    const rateVal = Number(addRate)
    if (!rateVal || rateVal <= 0) {
      showToast({ type: 'error', title: 'Invalid Rate', message: 'Please specify a positive nightly rate.' })
      return
    }

    try {
      setIsSubmitting(true)
      const payload = {
        roomNumber: fullAddRoomNumber,
        locationId: addLocationId,
        name: addName.trim() || `The ${activeLocationMeta.shortName} Suite`,
        tier: addTier,
        roomType: addRoomType,
        baseNightlyRate: rateVal,
        floor: Number(addFloor) || 1,
        dimensions: addDimensions.trim() || '150 m²',
        capacity: {
          adults: Math.max(1, Number(addAdults) || 2),
          children: Math.max(0, Number(addChildren) || 0),
        },
        description: addDescription.trim() || `Tailored luxury suite at ${activeLocationMeta.label}.`,
        images: (() => {
          const list = addImages.map((u) => u.trim()).filter(Boolean).slice(0, 5)
          return list.length > 0 ? list : [addImageUrl || CURATED_IMAGE_PRESETS[0].url]
        })(),
      }

      if (onCreateSuite) {
        await onCreateSuite(payload)
      }

      showToast({
        type: 'success',
        title: 'Suite Created',
        message: `${fullAddRoomNumber} added to ${activeLocationMeta.shortName} inventory.`,
      })
      setIsAddModalOpen(false)
      resetAddForm()
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Creation Failed',
        message: err.message || 'Could not create suite in inventory.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Open Edit Modal with Suite data prefilled
  const handleOpenEditModal = (room) => {
    setSelectedSuiteForEdit(room)
    setEditName(room.name || '')
    setEditTier(room.tier || 'LUXURY SUITE')
    setEditRoomType(room.roomType || 'suite')
    setEditRate(String(room.nightlyRate || room.baseNightlyRate || ''))
    setEditFloor(String(room.floor || '1'))
    setEditDimensions(room.dimensions || '150 m²')
    setEditAdults(String(room.capacity?.adults || 2))
    setEditChildren(String(room.capacity?.children || 0))
    setEditDescription(room.description || '')
    const initialGallery = Array.isArray(room.images) && room.images.length > 0
      ? room.images.slice(0, 5)
      : [room.images?.[0] || room.gallery?.[0]?.url || CURATED_IMAGE_PRESETS[0].url]
    setEditImages(initialGallery)
    setEditImageUrl(initialGallery[0] || '')
    setEditStatus(room.status || 'AVAILABLE')
    setIsEditModalOpen(true)
  }

  // Handle Save Edit Suite
  const handleSaveEditSuite = async (e) => {
    e.preventDefault()
    if (!selectedSuiteForEdit) return

    const rateVal = Number(editRate)
    if (!rateVal || rateVal <= 0) {
      showToast({ type: 'error', title: 'Invalid Rate', message: 'Please specify a positive nightly rate.' })
      return
    }

    try {
      setIsSubmitting(true)
      const payload = {
        name: editName.trim(),
        tier: editTier,
        roomType: editRoomType,
        baseNightlyRate: rateVal,
        floor: Number(editFloor) || 1,
        dimensions: editDimensions.trim(),
        capacity: {
          adults: Math.max(1, Number(editAdults) || 2),
          children: Math.max(0, Number(editChildren) || 0),
        },
        description: editDescription.trim(),
        images: (() => {
          const list = editImages.map((u) => u.trim()).filter(Boolean).slice(0, 5)
          return list.length > 0 ? list : [editImageUrl || CURATED_IMAGE_PRESETS[0].url]
        })(),
        status: editStatus,
      }

      if (onUpdateSuite) {
        await onUpdateSuite(selectedSuiteForEdit.roomNumber, payload)
      }

      showToast({
        type: 'success',
        title: 'Suite Updated',
        message: `Specifications updated for ${selectedSuiteForEdit.roomNumber}.`,
      })
      setIsEditModalOpen(false)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: err.message || 'Could not update suite specifications.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Open Delete Modal
  const handleOpenDeleteModal = (room) => {
    setSelectedSuiteForDelete(room)
    setIsDeleteModalOpen(true)
  }

  // Handle Confirm Delete Suite
  const handleConfirmDeleteSuite = async () => {
    if (!selectedSuiteForDelete) return

    if (selectedSuiteForDelete.status === 'OCCUPIED') {
      showToast({
        type: 'error',
        title: 'Action Blocked',
        message: `Cannot delete ${selectedSuiteForDelete.roomNumber} while currently occupied by in-house guests.`,
      })
      return
    }

    try {
      setIsSubmitting(true)
      if (onDeleteSuite) {
        await onDeleteSuite(selectedSuiteForDelete.roomNumber)
      }
      showToast({
        type: 'info',
        title: 'Suite Decommissioned',
        message: `${selectedSuiteForDelete.roomNumber} removed from active hotel inventory.`,
      })
      setIsDeleteModalOpen(false)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Decommission Failed',
        message: err.message || 'Could not decommission suite from database.',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Inline Quick Rate Edit
  const handleStartInlineRateEdit = (room) => {
    setEditingRoom(room.roomNumber)
    setNewRate(room.nightlyRate || room.baseNightlyRate)
  }

  const handleSaveInlineRate = async (roomNumber) => {
    const rateVal = Number(newRate)
    if (!rateVal || rateVal <= 0) {
      showToast({
        type: 'error',
        title: 'Invalid Price',
        message: 'Please specify a positive nightly rate in PKR.',
      })
      return
    }

    try {
      setIsSaving(true)
      await onUpdateRate(roomNumber, rateVal)
      showToast({
        type: 'success',
        title: 'Price Updated',
        message: `${roomNumber} nightly price set to PKR ${rateVal.toLocaleString()}.`,
      })
      setEditingRoom(null)
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Update Failed',
        message: err.message || 'Could not update room price.',
      })
    } finally {
      setIsSaving(false)
    }
  }

  // Inline Maintenance Toggle
  const handleToggleMaintenanceMode = async (room) => {
    try {
      await onToggleMaintenance(room.roomNumber)
      const nextMode = room.status === 'MAINTENANCE' ? 'Ready for Guests' : 'Under Maintenance'
      showToast({
        type: 'info',
        title: 'Status Updated',
        message: `${room.roomNumber} marked as ${nextMode}.`,
      })
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Action Failed',
        message: err.message || 'Could not update maintenance status.',
      })
    }
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-[2px] shadow-xs overflow-hidden">
      {/* 1. Header & Branch Navigation */}
      <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="font-serif-grand text-xl text-slate-900 font-bold">Suites Inventory &amp; Tariffs</h3>
          <p className="text-xs font-mono text-slate-500 mt-0.5">
            Manage luxury suites, dynamic nightly rates, and property allocations across Pakistan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start lg:self-center">
          {/* Branch Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none no-scrollbar text-xs font-mono shrink-0 max-w-full pb-1 sm:pb-0">
            {[
              { id: 'all', label: `All (${rooms.length || 18})` },
              { id: 'sindh-coast', label: 'Sindh' },
              { id: 'hunza', label: 'Hunza' },
              { id: 'lahore', label: 'Lahore' },
              { id: 'murree', label: 'Murree' },
            ].map((loc) => (
              <button
                key={loc.id}
                type="button"
                onClick={() => setLocationFilter(loc.id)}
                className={`px-3 py-1.5 rounded-lg cursor-pointer uppercase text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                  locationFilter === loc.id
                    ? 'bg-slate-900 text-[#FFF0CA] shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {loc.label}
              </button>
            ))}
          </div>

          {/* + Add New Suite Action Button */}
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="px-3.5 py-1.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-xs font-mono uppercase font-bold tracking-wider rounded-lg transition-all cursor-pointer shadow-2xs shrink-0 flex items-center gap-1.5 active:scale-95"
          >
            <span>+</span>
            <span>Add Suite</span>
          </button>
        </div>
      </div>

      {/* 2. Suites Table Matrix */}
      <div className="overflow-x-auto scrollbar-none no-scrollbar">
        <table className="w-full min-w-[760px] text-left text-xs font-mono">
          <thead className="bg-slate-50 border-b border-slate-200/80 text-[10px] text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="py-3 px-5 whitespace-nowrap">Room / Suite</th>
              <th className="py-3 px-4 whitespace-nowrap">Tier &amp; Type</th>
              <th className="py-3 px-4 whitespace-nowrap">Price Per Night</th>
              <th className="py-3 px-4 whitespace-nowrap">Status</th>
              <th className="py-3 px-5 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredRooms.map((room) => {
              const isEditing = editingRoom === room.roomNumber
              const nightlyVal = room.nightlyRate || room.baseNightlyRate || 0

              return (
                <tr key={room.roomNumber} className="hover:bg-slate-50/80 transition-colors">
                  {/* Room Identifier & City */}
                  <td className="py-3.5 px-5 font-bold text-slate-900 whitespace-nowrap">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-950 px-2 py-0.5 bg-slate-100 border border-slate-200 rounded">
                        {room.roomNumber}
                      </span>
                      <span className="truncate">{room.name}</span>
                    </div>
                    <span className="block text-[10px] text-slate-400 font-normal mt-0.5">
                      {room.city || (room.locationId === 'hunza' ? 'Hunza' : room.locationId === 'lahore' ? 'Lahore' : room.locationId === 'murree' ? 'Murree' : 'Sindh')} &bull; Floor {room.floor || 1} &bull; {room.dimensions || '150 m²'}
                    </span>
                  </td>

                  {/* Tier */}
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                    <span className="font-semibold text-slate-800">{room.tier}</span>
                    <span className="block text-[10px] text-slate-400 uppercase">{room.roomType || 'suite'}</span>
                  </td>

                  {/* Price per night */}
                  <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          required
                          min="1"
                          max="10000000"
                          value={newRate}
                          onChange={(e) => setNewRate(e.target.value)}
                          className="w-28 px-2 py-1 bg-white border border-slate-300 rounded-[2px] text-xs font-mono"
                          disabled={isSaving}
                        />
                        <button
                          type="button"
                          onClick={() => handleSaveInlineRate(room.roomNumber)}
                          disabled={isSaving}
                          className="px-3 py-1.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] text-xs font-semibold rounded-[2px] cursor-pointer disabled:opacity-50"
                        >
                          {isSaving ? '...' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingRoom(null)}
                          className="px-2 py-1 text-slate-400 hover:text-slate-700 text-sm cursor-pointer"
                        >
                          &times;
                        </button>
                      </div>
                    ) : (
                      <span>PKR {nightlyVal.toLocaleString()}</span>
                    )}
                  </td>

                  {/* Status Badge */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider whitespace-nowrap inline-block border ${
                        room.status === 'MAINTENANCE'
                          ? 'bg-rose-50 text-rose-900 border-rose-200/70'
                          : room.status === 'OCCUPIED'
                          ? 'bg-blue-50 text-blue-900 border-blue-200/70'
                          : 'bg-emerald-50 text-emerald-950 border-emerald-200/70'
                      }`}
                    >
                      {room.status === 'MAINTENANCE'
                        ? 'UNDER MAINTENANCE'
                        : room.status === 'OCCUPIED'
                        ? 'OCCUPIED'
                        : 'READY FOR GUESTS'}
                    </span>
                  </td>

                  {/* Action Buttons */}
                  <td className="py-3.5 px-5 text-right whitespace-nowrap space-x-1.5">
                    {/* Full Specs Edit */}
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(room)}
                      className="px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider border border-slate-300 hover:border-slate-900 rounded-[2px] transition-colors cursor-pointer text-slate-800 bg-white shadow-2xs"
                    >
                      Edit
                    </button>

                    {/* Quick Price Edit */}
                    <button
                      type="button"
                      onClick={() => handleStartInlineRateEdit(room)}
                      className="px-2 py-1 text-[10px] uppercase font-semibold tracking-wider text-slate-500 hover:text-slate-900 rounded-[2px] transition-colors cursor-pointer"
                    >
                      Tariff
                    </button>

                    {/* Maintenance Toggle */}
                    <button
                      type="button"
                      onClick={() => handleToggleMaintenanceMode(room)}
                      className={`px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer border ${
                        room.status === 'MAINTENANCE'
                          ? 'border-emerald-200 text-emerald-800 hover:bg-emerald-50'
                          : 'border-amber-200 text-amber-800 hover:bg-amber-50'
                      }`}
                    >
                      {room.status === 'MAINTENANCE' ? 'Available' : 'Lock'}
                    </button>

                    {/* Decommission / Delete */}
                    <button
                      type="button"
                      onClick={() => handleOpenDeleteModal(room)}
                      disabled={room.status === 'OCCUPIED'}
                      title={room.status === 'OCCUPIED' ? 'Cannot delete occupied suite' : 'Decommission Suite'}
                      className={`px-2 py-1 text-[10px] uppercase font-bold tracking-wider rounded-[2px] transition-colors cursor-pointer ${
                        room.status === 'OCCUPIED'
                          ? 'text-slate-300 cursor-not-allowed'
                          : 'text-red-700 hover:text-red-900 hover:bg-red-50'
                      }`}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* ========================================================================= */}
      {/* 3. SLIDE-OVER DRAWER: ADD NEW SUITE (RESPONSIVE FULL-SCREEN ON MOBILE)    */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 overflow-hidden"
        >
          {/* Backdrop */}
          <div
            onClick={() => setIsAddModalOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 cursor-pointer"
          />

          {/* Drawer Panel */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 md:pl-10">
            <div className="w-screen max-w-full md:max-w-xl bg-[#FAF8F5] shadow-2xl flex flex-col h-full border-l border-slate-200">
              {/* Sticky Top Header */}
              <div className="px-5 py-4 sm:px-6 bg-[#FAF8F5] border-b border-slate-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="md:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors"
                    aria-label="Back"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <div>
                    <span className="text-[10px] font-mono tracking-widest text-emerald-900 font-extrabold uppercase block">
                      HOTEL INVENTORY GOVERNANCE
                    </span>
                    <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-bold mt-0.5">
                      Add New Residence
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="w-9 h-9 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 text-xl cursor-pointer font-bold transition-colors shrink-0"
                  aria-label="Close"
                >
                  &times;
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form
                id="add-suite-form"
                onSubmit={handleSubmitAddSuite}
                className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs font-mono"
              >
                {/* Row 1: Location & Room Number */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* 1. Location Selection */}
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Property Location *
                    </label>
                    <select
                      value={addLocationId}
                      onChange={(e) => setAddLocationId(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs font-bold focus:outline-none focus:border-slate-900 shadow-2xs"
                    >
                      {LOCATIONS_CONFIG.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.label} (Code: {loc.prefix})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 2. Room Number with Dynamic Locked Prefix Badge */}
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Suite Number *
                    </label>
                    <div className="flex items-center rounded-[2px] border border-slate-300 bg-white overflow-hidden shadow-2xs focus-within:border-slate-900">
                      <span className="px-3 py-2.5 bg-slate-100 border-r border-slate-300 font-mono font-extrabold text-slate-800 text-xs shrink-0 select-none">
                        {activeLocationMeta.prefix}-
                      </span>
                      <input
                        type="text"
                        required
                        placeholder={`e.g. ${suggestedNextSuffix}`}
                        value={addRoomSuffix}
                        onChange={(e) => setAddRoomSuffix(e.target.value)}
                        className="w-full px-3 py-2 bg-transparent text-slate-900 font-mono text-xs font-bold focus:outline-none"
                      />
                    </div>

                    {/* Guidance Helper & Series Tracker */}
                    <div className="text-[10px] font-mono text-slate-500 mt-1.5 space-y-0.5">
                      <div className="truncate">
                        Existing in {activeLocationMeta.shortName}:{' '}
                        <span className="font-bold text-slate-700">
                          {existingInLocation.join(', ') || 'None'}
                        </span>
                      </div>
                      <div>
                        Suggested Next:{' '}
                        <button
                          type="button"
                          onClick={() => setAddRoomSuffix(suggestedNextSuffix)}
                          className="text-emerald-700 hover:underline font-bold cursor-pointer"
                        >
                          {activeLocationMeta.prefix}-{suggestedNextSuffix} (Auto-Fill)
                        </button>
                      </div>
                    </div>

                    {/* Duplicate Alert */}
                    {isDuplicateRoomNumber && (
                      <div className="text-[10px] font-mono text-red-600 font-bold mt-1 bg-red-50 border border-red-200 px-2 py-1 rounded">
                        ⚠️ Suite {fullAddRoomNumber} already exists in {activeLocationMeta.shortName}! Please enter a unique number.
                      </div>
                    )}
                  </div>
                </div>

                {/* Row 2: Name & Tier */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Suite Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. The Royal Courtyard"
                      value={addName}
                      onChange={(e) => setAddName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Architectural Tier *
                    </label>
                    <select
                      value={addTier}
                      onChange={(e) => setAddTier(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs font-bold focus:outline-none focus:border-slate-900 shadow-2xs"
                    >
                      {TIER_PRESETS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Row 3: Base Rate, Room Type, Floor, Dimensions */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Nightly Rate (PKR) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="1000"
                      placeholder="95000"
                      value={addRate}
                      onChange={(e) => setAddRate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs font-bold focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Category Type
                    </label>
                    <select
                      value={addRoomType}
                      onChange={(e) => setAddRoomType(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    >
                      <option value="suite">Suite</option>
                      <option value="penthouse">Penthouse</option>
                      <option value="villa">Villa</option>
                      <option value="deluxe">Deluxe</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Floor Level
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={addFloor}
                      onChange={(e) => setAddFloor(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Dimensions
                    </label>
                    <input
                      type="text"
                      placeholder="150 m²"
                      value={addDimensions}
                      onChange={(e) => setAddDimensions(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>
                </div>

                {/* Row 4: Capacity */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Adults Capacity
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={addAdults}
                      onChange={(e) => setAddAdults(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Children Capacity
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="6"
                      value={addChildren}
                      onChange={(e) => setAddChildren(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>
                </div>

                {/* Row 5: Single Photo Showcase with Client-side WebP Compression */}
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-700 tracking-wider block">
                        Suite Architectural Photograph *
                      </label>
                      <span className="text-[10px] font-mono text-slate-400">
                        Hero visual representing the residence
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold shrink-0">
                      Auto WebP (~150KB)
                    </span>
                  </div>

                  {/* Image Preview or Upload Dropzone */}
                  {addImageUrl ? (
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 group shadow-2xs">
                      <img
                        src={addImageUrl}
                        alt="Suite Preview"
                        className="w-full h-44 object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end justify-between p-3.5">
                        <div className="text-white text-[11px] font-mono truncate pr-2">
                          <span className="px-1.5 py-0.5 bg-emerald-600/90 text-white rounded text-[9px] font-bold uppercase tracking-wider mr-1.5">
                            Optimized
                          </span>
                          <span className="opacity-90">{addName || 'Suite Hero Photo'}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <label className="px-3 py-1.5 bg-white/95 hover:bg-white text-slate-900 rounded-[2px] text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-sm transition-colors">
                            {isCompressingImage ? '...' : 'Change'}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleImageFileChange(e, 'add')}
                              className="hidden"
                              disabled={isCompressingImage}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setAddImageUrl('')}
                            className="px-2.5 py-1.5 bg-rose-600/90 hover:bg-rose-700 text-white rounded-[2px] text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-sm transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 hover:border-slate-800 rounded-lg cursor-pointer bg-slate-50/70 hover:bg-slate-100/70 transition-all text-center group">
                      <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 group-hover:text-slate-900 group-hover:border-slate-400 mb-2 shadow-2xs transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <span className="text-xs font-bold text-slate-800 group-hover:text-slate-950 font-mono">
                        {isCompressingImage ? 'Optimizing Image to WebP...' : 'Click to Upload Suite Photo'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono mt-1">
                        PNG, JPG, or WebP (Auto-compressed to ~150KB)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileChange(e, 'add')}
                        className="hidden"
                        disabled={isCompressingImage}
                      />
                    </label>
                  )}

                  {/* Optional Direct URL Fallback */}
                  <div className="pt-0.5">
                    <input
                      type="text"
                      placeholder="Or paste direct image URL (Cloudinary, Unsplash, etc.)..."
                      value={addImageUrl}
                      onChange={(e) => setAddImageUrl(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>
                  {/* 5-Slide Sequence Manager (Max 5 Ordered Slides) */}
                  <div className="pt-2 border-t border-slate-200/80 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase font-bold text-slate-500">
                        Gallery Slides ({addImages.length}/5) — Sequence Order
                      </span>
                      {addImages.length < 5 && (
                        <button
                          type="button"
                          onClick={() => setAddImages((prev) => [...prev, ''].slice(0, 5))}
                          className="px-2.5 py-1 bg-slate-900 text-[#FFF0CA] text-[10px] font-mono font-bold uppercase rounded-[2px] cursor-pointer"
                        >
                          + Add Slide
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {addImages.map((imgUrl, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-slate-50 border border-slate-200 p-1.5 rounded-[2px]">
                          <span className="text-[10px] font-mono font-bold text-slate-500 w-6 text-center shrink-0">#{idx + 1}</span>
                          {imgUrl ? (
                            <img src={imgUrl} alt={`Slide ${idx + 1}`} className="w-9 h-7 object-cover rounded-[2px] border border-slate-200 shrink-0" />
                          ) : (
                            <div className="w-9 h-7 bg-slate-200 rounded-[2px] shrink-0" />
                          )}
                          <input
                            type="text"
                            placeholder={`Slide ${idx + 1} Image URL...`}
                            value={imgUrl}
                            onChange={(e) => {
                              const val = e.target.value
                              setAddImages((prev) => prev.map((u, i) => (i === idx ? val : u)))
                              if (idx === 0) setAddImageUrl(val)
                            }}
                            className="flex-1 min-w-0 px-2 py-1 bg-white border border-slate-300 rounded-[2px] text-[11px] font-mono text-slate-900"
                          />
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => setAddImages((prev) => {
                              const next = [...prev]
                              ;[next[idx - 1], next[idx]] = [next[idx], next[idx - 1]]
                              setAddImageUrl(next[0] || '')
                              return next
                            })}
                            className="px-1.5 py-1 text-[10px] font-mono border border-slate-300 bg-white rounded-[2px] disabled:opacity-40 cursor-pointer"
                            title="Move Up"
                          >
                            &uarr;
                          </button>
                          <button
                            type="button"
                            disabled={idx === addImages.length - 1}
                            onClick={() => setAddImages((prev) => {
                              const next = [...prev]
                              ;[next[idx + 1], next[idx]] = [next[idx], next[idx + 1]]
                              setAddImageUrl(next[0] || '')
                              return next
                            })}
                            className="px-1.5 py-1 text-[10px] font-mono border border-slate-300 bg-white rounded-[2px] disabled:opacity-40 cursor-pointer"
                            title="Move Down"
                          >
                            &darr;
                          </button>
                          {addImages.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setAddImages((prev) => {
                                const next = prev.filter((_, i) => i !== idx)
                                setAddImageUrl(next[0] || '')
                                return next
                              })}
                              className="px-1.5 py-1 text-[10px] font-mono text-rose-700 border border-rose-200 bg-rose-50 rounded-[2px] cursor-pointer"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Row 6: Description */}
                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1">
                    Editorial Architecture Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Atmospheric notes on materiality, light exposure, and privacy..."
                    value={addDescription}
                    onChange={(e) => setAddDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs leading-relaxed"
                  />
                </div>
              </form>

              {/* Sticky Bottom Action Bar */}
              <div className="p-4 sm:px-6 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0 shadow-xs">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 text-xs uppercase font-bold text-slate-600 hover:text-slate-900 cursor-pointer min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="add-suite-form"
                  disabled={isSubmitting || isDuplicateRoomNumber || !fullAddRoomNumber}
                  className="flex-1 sm:flex-none px-6 py-2.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] font-bold uppercase tracking-wider rounded-[2px] transition-all cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] text-center"
                >
                  {isSubmitting ? 'Creating Suite...' : `Create ${fullAddRoomNumber || 'Suite'} →`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. SLIDE-OVER DRAWER: EDIT SUITE SPECIFICATIONS (RESPONSIVE ON MOBILE)   */}
      {/* ========================================================================= */}
      {isEditModalOpen && selectedSuiteForEdit && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 overflow-hidden"
        >
          {/* Backdrop */}
          <div
            onClick={() => setIsEditModalOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity duration-300 cursor-pointer"
          />

          {/* Drawer Panel */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 md:pl-10">
            <div className="w-screen max-w-full md:max-w-xl bg-[#FAF8F5] shadow-2xl flex flex-col h-full border-l border-slate-200">
              {/* Sticky Top Header */}
              <div className="px-5 py-4 sm:px-6 bg-[#FAF8F5] border-b border-slate-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="md:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors"
                    aria-label="Back"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <div>
                    <span className="text-[10px] font-mono tracking-widest text-emerald-900 font-extrabold uppercase block">
                      EDIT SPECIFICATIONS &bull; {selectedSuiteForEdit.roomNumber}
                    </span>
                    <h3 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-bold mt-0.5 truncate max-w-[280px] sm:max-w-md">
                      {selectedSuiteForEdit.name}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="w-9 h-9 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-900 text-xl cursor-pointer font-bold transition-colors shrink-0"
                  aria-label="Close"
                >
                  &times;
                </button>
              </div>

              {/* Scrollable Form Body */}
              <form
                id="edit-suite-form"
                onSubmit={handleSaveEditSuite}
                className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 text-xs font-mono"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Suite Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs font-bold focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Architectural Tier *
                    </label>
                    <select
                      value={editTier}
                      onChange={(e) => setEditTier(e.target.value)}
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs font-bold focus:outline-none focus:border-slate-900 shadow-2xs"
                    >
                      {TIER_PRESETS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Nightly Rate (PKR) *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      step="1000"
                      value={editRate}
                      onChange={(e) => setEditRate(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs font-bold focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Category Type
                    </label>
                    <select
                      value={editRoomType}
                      onChange={(e) => setEditRoomType(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    >
                      <option value="suite">Suite</option>
                      <option value="penthouse">Penthouse</option>
                      <option value="villa">Villa</option>
                      <option value="deluxe">Deluxe</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Operational Status
                    </label>
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs font-bold focus:outline-none focus:border-slate-900 shadow-2xs"
                    >
                      <option value="AVAILABLE">AVAILABLE (READY)</option>
                      <option value="MAINTENANCE">MAINTENANCE (LOCKED)</option>
                      <option value="DIRTY">DIRTY (NEEDS TURN)</option>
                      <option value="CLEANING">CLEANING (IN PROGRESS)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Dimensions
                    </label>
                    <input
                      type="text"
                      value={editDimensions}
                      onChange={(e) => setEditDimensions(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Adults Capacity
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={editAdults}
                      onChange={(e) => setEditAdults(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                      Children Capacity
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="6"
                      value={editChildren}
                      onChange={(e) => setEditChildren(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>
                </div>

                {/* Edit Photo Showcase */}
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-[10px] uppercase font-bold text-slate-700 tracking-wider block">
                        Suite Architectural Photograph
                      </label>
                      <span className="text-[10px] font-mono text-slate-400">
                        Update or change the hero photo
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold shrink-0">
                      Auto WebP (~150KB)
                    </span>
                  </div>

                  {editImageUrl ? (
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 group shadow-2xs">
                      <img
                        src={editImageUrl}
                        alt="Suite Preview"
                        className="w-full h-44 object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end justify-between p-3.5">
                        <div className="text-white text-[11px] font-mono truncate pr-2">
                          <span className="px-1.5 py-0.5 bg-emerald-600/90 text-white rounded text-[9px] font-bold uppercase tracking-wider mr-1.5">
                            Active Photo
                          </span>
                          <span className="opacity-90">{editName || selectedSuiteForEdit.name}</span>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <label className="px-3 py-1.5 bg-white/95 hover:bg-white text-slate-900 rounded-[2px] text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-sm transition-colors">
                            {isCompressingImage ? '...' : 'Change'}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleImageFileChange(e, 'edit')}
                              className="hidden"
                              disabled={isCompressingImage}
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => setEditImageUrl('')}
                            className="px-2.5 py-1.5 bg-rose-600/90 hover:bg-rose-700 text-white rounded-[2px] text-[10px] font-bold uppercase tracking-wider cursor-pointer shadow-sm transition-colors"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 hover:border-slate-800 rounded-lg cursor-pointer bg-slate-50/70 hover:bg-slate-100/70 transition-all text-center group">
                      <div className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-600 group-hover:text-slate-900 group-hover:border-slate-400 mb-2 shadow-2xs transition-colors">
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                      <span className="text-xs font-bold text-slate-800 group-hover:text-slate-950 font-mono">
                        {isCompressingImage ? 'Optimizing Image to WebP...' : 'Click to Upload Suite Photo'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-mono mt-1">
                        PNG, JPG, or WebP (Auto-compressed to ~150KB)
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileChange(e, 'edit')}
                        className="hidden"
                        disabled={isCompressingImage}
                      />
                    </label>
                  )}

                  <div className="pt-0.5">
                    <input
                      type="text"
                      placeholder="Or paste direct image URL (Cloudinary, Unsplash, etc.)..."
                      value={editImageUrl}
                      onChange={(e) => setEditImageUrl(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-wider block mb-1.5">
                    Editorial Description
                  </label>
                  <textarea
                    rows={2}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-[2px] text-slate-900 font-mono text-xs focus:outline-none focus:border-slate-900 shadow-2xs leading-relaxed"
                  />
                </div>
              </form>

              {/* Sticky Bottom Action Bar */}
              <div className="p-4 sm:px-6 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0 shadow-xs">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2.5 text-xs uppercase font-bold text-slate-600 hover:text-slate-900 cursor-pointer min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="edit-suite-form"
                  disabled={isSubmitting}
                  className="flex-1 sm:flex-none px-6 py-2.5 bg-[#0E1201] hover:bg-slate-900 text-[#FFF0CA] font-bold uppercase tracking-wider rounded-[2px] transition-all cursor-pointer shadow-md disabled:opacity-50 min-h-[44px] text-center"
                >
                  {isSubmitting ? 'Saving...' : 'Save Changes →'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. MODAL: DELETE / DECOMMISSION CONFIRMATION                               */}
      {/* ========================================================================= */}
      {isDeleteModalOpen && selectedSuiteForDelete && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsDeleteModalOpen(false)
          }}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#FAF8F5] border border-rose-200 rounded-xl shadow-2xl max-w-md w-full p-6 space-y-4 cursor-default"
          >
            <div className="flex items-center justify-between border-b border-rose-100 pb-2">
              <span className="text-[10px] font-mono tracking-widest text-rose-900 font-extrabold uppercase">
                DECOMMISSION INVENTORY
              </span>
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="text-slate-400 hover:text-slate-900 text-lg font-bold min-w-[32px] min-h-[32px] flex items-center justify-center cursor-pointer"
              >
                &times;
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="font-serif-grand text-xl font-bold text-slate-900">
                Decommission Suite {selectedSuiteForDelete.roomNumber}?
              </h4>
              <p className="text-xs font-mono text-slate-600 leading-relaxed">
                Are you sure you want to remove <strong className="text-slate-900">{selectedSuiteForDelete.name}</strong> from active hotel inventory?
              </p>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-[2px] text-[10px] font-mono text-amber-900">
                ⚠️ This action will remove the suite from Front Desk PMS, Housekeeping queue, and the public booking catalog.
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2.5 text-xs uppercase font-bold text-slate-600 hover:text-slate-900 cursor-pointer min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteSuite}
                disabled={isSubmitting || selectedSuiteForDelete.status === 'OCCUPIED'}
                className="px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-bold uppercase tracking-wider rounded-[2px] transition-all cursor-pointer shadow-md disabled:opacity-50 min-h-[44px]"
              >
                {isSubmitting ? 'Decommissioning...' : 'Decommission Suite'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
