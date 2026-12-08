import React, { useState, useMemo } from 'react'
import RoomsCarousel from '../RoomsCarousel'
import { useHotelData } from '../../context/HotelDataContext'

const ALL_SUITE_AMENITIES = [
  '24/7 Dedicated Butler Service',
  'Acoustic Soundproofing',
  'Bang & Olufsen Acoustics',
  'Private Reserve Drinks Library',
  'Calacatta Marble Waterfall Chef Kitchen',
  'Cantilevered Sunset Daybed',
  'Chauffeured Airport Transfer Service',
  'Complimentary High Tea Service',
  'Custom Wine Cellar & Sommelier Service',
  'Dedicated 24-Hour Private Butler & Chauffeur',
  'Dedicated Private Executive Office & Illuminated Bookshelves',
  'Direct Lagoon Access Path',
  'Direct Private Helipad Access on Bluff',
  'Double-Height Coastal Windows',
  'Egyptian Cotton 1000TC Bedding',
  'En-Suite Cedar Sauna & Rain Shower',
  'Floor-to-Ceiling Panoramic Windows with Mountain Horizon Vistas',
  'Freestanding Italian Onyx Soaking Tub',
  'Freestanding Oval Tub & Walk-In Glass Rain Shower',
  'Full Marble Waterfall Kitchen with Espresso Bar',
  'Handcrafted Woolen Blankets & Down Quilts',
  'Heated Outdoor Hydrotherapy Plunge Pool',
  'Helipad Shuttle from Gilgit Airport Included',
  'High-Speed Satellite Starlink Internet',
  'Karakoram Herbal Tea Bar & Samovar',
  'Organic Cedar Spa Amenities',
  'Outdoor Aromatic Cedar Spa Tub',
  'Panoramic Ocean View',
  'Panoramic Views of 7,788m Rakaposhi Peak',
  'Private Balcony Immersed in Coastal Palm Canopies',
  'Private Dining Pavilion',
  'Private Fluted-Walnut Home Theater & Media Lounge',
  'Private Heated Cedar Soaking Hot Tub',
  'Private Heated Infinity Pool',
  'Private In-Suite Spa Room with Hydraulic Massage Table & Yoga Gear',
  'Private Jasmine Zen Courtyard',
  'Private Outdoor Stargazing Daybed',
  'Private Reading Library & Walnut Writing Desk',
  'Private Subterranean Valet Bay',
  'Private Walk-In Dressing Suite with Jewelry Island',
  'Roaring Natural River Stone Hearth',
  'Sound-Insulated Acoustic Navy Cinema Lounge',
  'VIP Airport Limousine & Dedicated 24/7 Butler',
  'Walk-In Natural Sandstone Rain Shower',
]

/**
 * Full-page Suite Builder with 5-slide image sequencer, complete suite amenities,
 * and live Website Card (RoomsCarousel) & Detail Preview.
 */
export default function SuiteBuilder({
  mode = 'add', // 'add' | 'edit'
  fixedRoomNumber = '',
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  locations,
  activeLocationMeta,
  addLocationId,
  setAddLocationId,
  addRoomSuffix,
  setAddRoomSuffix,
  addName,
  setAddName,
  addTier,
  setAddTier,
  addRoomType,
  setAddRoomType,
  addRate,
  setAddRate,
  addFloor,
  setAddFloor,
  addDimensions,
  setAddDimensions,
  addAdults,
  setAddAdults,
  addChildren,
  setAddChildren,
  addAmenities,
  setAddAmenities,
  addDescription,
  setAddDescription,
  addImageUrl,
  setAddImageUrl,
  addImages,
  setAddImages,
  isCompressingImage,
  handleImageFileChange,
}) {
  const { systemSettings } = useHotelData()
  const depositRate = systemSettings?.depositRate ?? 30
  const [previewTab, setPreviewTab] = useState('card') // 'card' | 'detail'
  const [detailSlideIdx, setDetailSlideIdx] = useState(0)
  const [amenityQuery, setAmenityQuery] = useState('')
  const [customAmenity, setCustomAmenity] = useState('')

  const filteredAmenities = useMemo(() => {
    const q = amenityQuery.trim().toLowerCase()
    if (!q) return ALL_SUITE_AMENITIES
    return ALL_SUITE_AMENITIES.filter((a) => a.toLowerCase().includes(q))
  }, [amenityQuery])

  if (!isOpen) return null

  const toggleAmenity = (item) => {
    setAddAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    )
  }

  const handleAddCustomAmenity = () => {
    const val = customAmenity.trim()
    if (!val) return
    if (!addAmenities.includes(val)) {
      setAddAmenities((prev) => [...prev, val])
    }
    setCustomAmenity('')
  }

  const moveSlide = (idx, dir) => {
    const target = idx + dir
    if (target < 0 || target >= addImages.length) return
    const next = [...addImages]
    ;[next[idx], next[target]] = [next[target], next[idx]]
    setAddImages(next)
    setAddImageUrl(next[0] || '')
  }

  const removeSlide = (idx) => {
    const next = addImages.filter((_, i) => i !== idx)
    setAddImages(next)
    setAddImageUrl(next[0] || '')
    setDetailSlideIdx(0)
  }

  const isEdit = mode === 'edit'
  const previewTitle = addName.trim() || `The ${activeLocationMeta?.shortName || 'Stayza'} Suite`
  const previewRate = Number(addRate) > 0 ? Number(addRate) : 95000
  const previewRoomCode = isEdit
    ? fixedRoomNumber || 'SC-101'
    : `${activeLocationMeta?.prefix || 'SC-'}${addRoomSuffix || '101'}`

  const previewResidence = {
    id: 'preview-suite',
    roomNumber: previewRoomCode,
    locationId: addLocationId,
    city: activeLocationMeta?.shortName || 'Karachi',
    name: previewTitle,
    tier: addTier || 'SUITE RESIDENCE',
    roomType: addRoomType || 'suite',
    floor: Number(addFloor) || 1,
    dimensions: addDimensions || '150 m²',
    baseNightlyRate: previewRate,
    nightlyRate: previewRate,
    capacity: {
      adults: Math.max(1, Number(addAdults) || 2),
      children: Math.max(0, Number(addChildren) || 0),
    },
    amenities: addAmenities,
    specs: addAmenities,
    images: addImages.filter(Boolean),
    gallery: addImages.filter(Boolean).map((url, idx) => ({ url, label: `Slide ${idx + 1}` })),
    description:
      addDescription.trim() ||
      `Tailored luxury suite at ${activeLocationMeta?.label || 'Stayza'}.`,
    status: 'AVAILABLE',
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add New Suite"
      className="fixed inset-0 z-50 bg-[#FAF8F5] overflow-y-auto"
    >
      {/* Sticky Top Bar */}
      <header className="sticky top-0 z-20 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-slate-200 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono uppercase tracking-wider text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded-[2px] cursor-pointer transition-colors"
            >
              <span>&larr;</span>
              <span>Back</span>
            </button>
            <div>
              <span className="text-[10px] font-mono tracking-widest text-emerald-900 font-bold uppercase block">
                Suite Studio
              </span>
              <h2 className="font-serif-grand text-xl sm:text-2xl text-slate-900 font-bold leading-tight">
                {isEdit ? `Edit Suite ${fixedRoomNumber}` : 'Add New Suite'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting || isCompressingImage}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-[#FAF8F5] text-xs font-mono font-bold uppercase tracking-widest rounded-[2px] cursor-pointer transition-colors"
          >
            {isSubmitting
              ? isEdit
                ? 'Saving...'
                : 'Creating...'
              : isEdit
                ? 'Save Changes'
                : 'Create Suite'}
          </button>
        </div>
      </header>

      {/* Main 2-Column Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* LEFT COLUMN: FORM */}
        <form onSubmit={onSubmit} className="lg:col-span-7 space-y-6">
          {/* Section 1: Basic Info */}
          <section className="bg-white border border-slate-200 rounded-[3px] p-5 sm:p-6 space-y-4">
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-900 border-b border-slate-100 pb-2">
              1. Suite Identity
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Property / Destination
                </label>
                <select
                  value={addLocationId}
                  onChange={(e) => setAddLocationId(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Room Number
                </label>
                <div className="flex items-center">
                  <span className="px-3 py-2.5 bg-slate-100 border border-r-0 border-slate-300 text-slate-600 text-xs font-mono rounded-l-[2px]">
                    {activeLocationMeta?.prefix || 'SC-'}
                  </span>
                  <input
                    type="text"
                    required
                    placeholder="305"
                    value={addRoomSuffix}
                    onChange={(e) => setAddRoomSuffix(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-r-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Suite Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., The Clifton Horizon Suite"
                  value={addName}
                  onChange={(e) => setAddName(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Category / Room Type
                </label>
                <select
                  value={addRoomType}
                  onChange={(e) => setAddRoomType(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                >
                  <option value="suite">Suite</option>
                  <option value="penthouse">Penthouse</option>
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                Suite Tier Label
              </label>
              <input
                type="text"
                value={addTier}
                onChange={(e) => setAddTier(e.target.value.toUpperCase())}
                placeholder="CLASSIC HERITAGE RESIDENCE"
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
              />
            </div>
          </section>

          {/* Section 2: Pricing & Specs */}
          <section className="bg-white border border-slate-200 rounded-[3px] p-5 sm:p-6 space-y-4">
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-900 border-b border-slate-100 pb-2">
              2. Pricing &amp; Specifications
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="col-span-2 sm:col-span-1">
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Nightly Rate (PKR)
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={addRate}
                  onChange={(e) => setAddRate(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Dimensions
                </label>
                <input
                  type="text"
                  value={addDimensions}
                  onChange={(e) => setAddDimensions(e.target.value)}
                  placeholder="150 m²"
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Floor (1–5)
                </label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  required
                  value={addFloor}
                  onChange={(e) => setAddFloor(e.target.value.replace(/\D/g, '').slice(0, 1))}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Max Adults (1–6)
                </label>
                <input
                  type="number"
                  min="1"
                  max="6"
                  required
                  value={addAdults}
                  onChange={(e) => setAddAdults(e.target.value.replace(/\D/g, '').slice(0, 1))}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Max Children (0–4)
                </label>
                <input
                  type="number"
                  min="0"
                  max="4"
                  required
                  value={addChildren}
                  onChange={(e) => setAddChildren(e.target.value.replace(/\D/g, '').slice(0, 1))}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Amenities */}
          <section className="bg-white border border-slate-200 rounded-[3px] p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-900">
                3. Suite Amenities
              </h3>
              <span className={`text-[10px] font-mono font-bold ${addAmenities.length >= 4 ? 'text-emerald-700' : 'text-rose-600'}`}>
                {addAmenities.length} / 4 min selected
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={amenityQuery}
                onChange={(e) => setAmenityQuery(e.target.value)}
                placeholder="Search amenities (e.g., Butler, Pool, Kitchen, Ocean)..."
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-[2px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={customAmenity}
                  onChange={(e) => setCustomAmenity(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      handleAddCustomAmenity()
                    }
                  }}
                  placeholder="Add custom..."
                  className="w-36 px-2.5 py-2 bg-white border border-slate-300 rounded-[2px] text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-900"
                />
                <button
                  type="button"
                  onClick={handleAddCustomAmenity}
                  className="px-3 py-2 bg-slate-900 text-white text-[10px] font-mono uppercase tracking-wider rounded-[2px] cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto pr-1 flex flex-wrap gap-1.5 pt-1">
              {filteredAmenities.map((item) => {
                const active = addAmenities.includes(item)
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAmenity(item)}
                    className={`px-2.5 py-1.5 text-[11px] font-mono rounded-[2px] border cursor-pointer transition-colors text-left ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {item}
                  </button>
                )
              })}
            </div>
          </section>

          {/* Section 4: Photos & 5-Slide Sequence Row */}
          <section className="bg-white border border-slate-200 rounded-[3px] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-900">
                4. Suite Photos (Slide Sequence)
              </h3>
              <div className="flex items-center gap-3">
                {addImages.filter(Boolean).length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddImages([])
                      setAddImageUrl('')
                      setDetailSlideIdx(0)
                    }}
                    className="text-[10px] font-mono uppercase tracking-wider text-rose-600 hover:text-rose-800 cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
                <span className="text-[10px] font-mono text-slate-500 font-semibold">
                  {addImages.filter(Boolean).length} / 5 slides
                </span>
              </div>
            </div>

            {addImages.filter(Boolean).length < 5 && (
              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  if (isCompressingImage) return
                  const dtFiles = e.dataTransfer?.files
                  if (dtFiles?.length) {
                    handleImageFileChange({ target: { files: dtFiles } }, isEdit ? 'edit' : 'add')
                  }
                }}
                className="flex flex-col items-center justify-center p-5 border-2 border-dashed border-slate-300 hover:border-slate-900 rounded-[3px] cursor-pointer bg-slate-50/70 hover:bg-slate-100/70 transition-all text-center"
              >
                <span className="text-xs font-bold text-slate-800 font-mono">
                  {isCompressingImage ? 'Optimizing Photos...' : 'Click or Drag & Drop Suite Photos'}
                </span>
                <span className="text-[10px] text-slate-400 font-mono mt-1">
                  Select up to {5 - addImages.filter(Boolean).length} photo(s) at once (PNG, JPG, WebP)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => handleImageFileChange(e, isEdit ? 'edit' : 'add')}
                  className="hidden"
                  disabled={isCompressingImage}
                />
              </label>
            )}

            {/* 5-Slide Sequence Row */}
            {addImages.filter(Boolean).length > 0 ? (
              <div className="space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block">
                  Slide Order (1st slide = Cover Photo):
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {addImages.filter(Boolean).map((imgUrl, idx) => (
                    <div
                      key={`${idx}-${String(imgUrl || '').slice(0, 24)}`}
                      className="border border-slate-200 rounded-[2px] overflow-hidden bg-slate-50 flex flex-col"
                    >
                      <div className="relative aspect-[4/3] bg-slate-200">
                        <img
                          src={imgUrl}
                          alt={`Slide ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 bg-slate-900/85 text-white text-[9px] font-mono font-bold rounded-[2px]">
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-1.5 bg-white border-t border-slate-200 gap-1">
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, -1)}
                          disabled={idx === 0}
                          className="px-2 py-1 text-xs font-mono font-bold text-slate-700 hover:bg-slate-100 rounded-[2px] disabled:opacity-30 cursor-pointer"
                          title="Move Left"
                        >
                          &larr;
                        </button>
                        {idx === 0 && (
                          <span
                            className="px-2 py-1 text-xs font-mono text-amber-500 bg-amber-50 font-bold rounded-[2px] select-none"
                            title="Hero Cover Photo"
                            aria-label="Hero Cover Photo"
                          >
                            ★
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeSlide(idx)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-[2px] cursor-pointer flex items-center justify-center"
                          title="Remove Slide"
                          aria-label={`Remove slide ${idx + 1}`}
                        >
                          <svg
                            className="w-3.5 h-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                            <path d="M10 11v6" />
                            <path d="M14 11v6" />
                            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => moveSlide(idx, 1)}
                          disabled={idx === addImages.length - 1}
                          className="px-2 py-1 text-xs font-mono font-bold text-slate-700 hover:bg-slate-100 rounded-[2px] disabled:opacity-30 cursor-pointer"
                          title="Move Right"
                        >
                          &rarr;
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-[11px] font-mono text-slate-400 text-center py-2">
                No photos uploaded yet. Upload up to 5 photos to build your suite carousel.
              </p>
            )}
          </section>

          {/* Section 5: Description */}
          <section className="bg-white border border-slate-200 rounded-[3px] p-5 sm:p-6 space-y-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-900 border-b border-slate-100 pb-2">
              5. Suite Description
            </h3>
            <textarea
              rows={4}
              value={addDescription}
              onChange={(e) => setAddDescription(e.target.value)}
              placeholder="Describe the suite view, layout, and signature guest experience..."
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
            />
          </section>
        </form>

        {/* RIGHT COLUMN: STICKY LIVE PREVIEW */}
        <aside className="lg:col-span-5">
          <div className="lg:sticky lg:top-24 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">
                Live Website Preview
              </span>
              <div className="inline-flex bg-white border border-slate-200 rounded-[2px] p-0.5">
                <button
                  type="button"
                  onClick={() => setPreviewTab('card')}
                  className={`px-3 py-1 text-[10px] font-mono uppercase tracking-wider rounded-[2px] cursor-pointer ${
                    previewTab === 'card'
                      ? 'bg-slate-900 text-white font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Card View
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab('detail')}
                  className={`px-3 py-1 text-[10px] font-mono uppercase tracking-wider rounded-[2px] cursor-pointer ${
                    previewTab === 'detail'
                      ? 'bg-slate-900 text-white font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Detail View
                </button>
              </div>
            </div>

            {previewTab === 'card' ? (
              addImages.filter(Boolean).length === 0 ? (
                <div className="bg-white border-2 border-dashed border-slate-300 rounded-[3px] p-10 text-center space-y-2">
                  <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700">
                    No Photos Added Yet
                  </p>
                  <p className="text-[11px] font-mono text-slate-500">
                    Upload at least 1 suite photo on the left to see the live website card preview here.
                  </p>
                </div>
              ) : (
                /* Exact Website Card + Carousel */
                <RoomsCarousel
                  residence={previewResidence}
                  index={0}
                  onReserve={() => {}}
                  onOpenSpecs={() => setPreviewTab('detail')}
                />
              )
            ) : (
              /* Full Detail Preview matching SuiteSpecsDrawer */
              <div className="bg-[#FAF8F5] border border-slate-200 rounded-[3px] overflow-hidden shadow-sm">
                {/* Header */}
                <div className="p-5 pb-3 border-b border-slate-200/80">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-900 font-bold block">
                    SUITE {previewRoomCode} &bull; {activeLocationMeta?.shortName?.toUpperCase() || 'STAYZA'}
                  </span>
                  <h4 className="font-serif-grand text-2xl font-bold text-slate-900 mt-0.5">
                    {previewTitle}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Location: {activeLocationMeta?.shortName || 'Karachi'}
                  </p>
                </div>

                {/* Hero Photo + Thumbnail Strip */}
                <div className="p-5 space-y-4">
                  {addImages.filter(Boolean).length > 0 ? (
                    <div className="space-y-2.5">
                      <div className="relative aspect-[16/10] bg-slate-200 rounded-[2px] overflow-hidden">
                        <img
                          src={addImages.filter(Boolean)[detailSlideIdx] || addImages.filter(Boolean)[0]}
                          alt={previewTitle}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-slate-900/80 text-white text-[10px] font-mono rounded-[2px]">
                          {detailSlideIdx + 1} / {addImages.filter(Boolean).length}
                        </span>
                        <span className="absolute bottom-2.5 left-2.5 px-2.5 py-1 bg-slate-900/85 text-white text-[10px] font-mono uppercase tracking-wider rounded-[2px]">
                          SUITE {previewRoomCode} &bull; SLIDE {detailSlideIdx + 1}
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-2">
                        {addImages.filter(Boolean).map((imgUrl, idx) => (
                          <button
                            key={`thumb-${idx}`}
                            type="button"
                            onClick={() => setDetailSlideIdx(idx)}
                            className={`aspect-[16/10] rounded-[2px] overflow-hidden border-2 cursor-pointer ${
                              detailSlideIdx === idx ? 'border-slate-900' : 'border-transparent opacity-70 hover:opacity-100'
                            }`}
                          >
                            <img src={imgUrl} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-white border-2 border-dashed border-slate-300 rounded-[2px] p-6 text-center text-xs font-mono text-slate-500">
                      Upload photos on the left to preview the gallery.
                    </div>
                  )}

                  {/* Italic Quote Description */}
                  <p className="text-xs text-slate-600 italic leading-relaxed border-l-2 border-amber-500 pl-3">
                    &ldquo;{previewResidence.description}&rdquo;
                  </p>

                  {/* Room Features / Amenities Grid */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-slate-500">
                      <span className="font-bold text-slate-800">Room Features</span>
                      <span>{addDimensions || '150 m²'} &bull; Floor {addFloor || 1}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white border border-slate-200 rounded-[2px] p-2.5">
                        <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block">
                          Occupancy
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          {addAdults || 2} Adults, {addChildren || 0} Children
                        </span>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-[2px] p-2.5">
                        <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block">
                          Category
                        </span>
                        <span className="text-xs font-semibold text-slate-900 capitalize">
                          {addRoomType || 'suite'}
                        </span>
                      </div>
                      {addAmenities.slice(0, 4).map((item) => (
                        <div key={item} className="bg-white border border-slate-200 rounded-[2px] p-2.5">
                          <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block">
                            Amenity
                          </span>
                          <span className="text-[11px] font-medium text-slate-900 line-clamp-1">
                            {item}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bottom Safepay Deposit Bar */}
                <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-[9px] font-mono uppercase tracking-wider text-slate-400 block">
                      {depositRate}% Safepay Online Deposit
                    </span>
                    <span className="text-sm font-mono font-bold text-slate-900">
                      PKR {Math.round((previewRate * depositRate) / 100).toLocaleString()}
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 ml-1">
                      / total PKR {previewRate.toLocaleString()}
                    </span>
                  </div>
                  <span className="px-3.5 py-2 bg-[#0E1201] text-[#FAF8F5] text-[10px] font-mono font-bold uppercase tracking-widest rounded-[2px]">
                    Reserve Suite {previewRoomCode} &rarr;
                  </span>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
