import React, { useState } from 'react'

const AMENITY_OPTIONS = [
  'High-Speed Wi-Fi',
  'Ocean View',
  'Private Terrace',
  '24/7 Butler',
  'Plunge Pool',
  'King Bed',
  'Espresso Bar',
  'Soaking Tub',
  'Airport Transfer',
  'Workspace',
]

/**
 * Full-page Suite Builder with live User Card & Detail Preview.
 * Replaces the cramped slide-over drawer for adding a new suite.
 */
export default function SuiteBuilder({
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
  curatedPresets,
}) {
  const [previewTab, setPreviewTab] = useState('card') // 'card' | 'detail'

  if (!isOpen) return null

  const toggleAmenity = (item) => {
    setAddAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    )
  }

  const previewTitle = addName.trim() || `The ${activeLocationMeta?.shortName || 'Stayza'} Suite`
  const previewRate = Number(addRate) > 0 ? Number(addRate).toLocaleString() : '95,000'
  const previewHero = addImageUrl || addImages[0] || curatedPresets[0]?.url
  const previewRoomCode = `${activeLocationMeta?.prefix || 'SC-'}${addRoomSuffix || '101'}`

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
                Add New Suite
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onSubmit}
            disabled={isSubmitting || isCompressingImage}
            className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-400 text-[#FAF8F5] text-xs font-mono font-bold uppercase tracking-widest rounded-[2px] cursor-pointer transition-colors"
          >
            {isSubmitting ? 'Creating...' : 'Create Suite'}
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
                  <option value="villa">Villa</option>
                  <option value="deluxe">Deluxe</option>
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
                  Floor
                </label>
                <input
                  type="number"
                  min="1"
                  value={addFloor}
                  onChange={(e) => setAddFloor(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Max Adults
                </label>
                <input
                  type="number"
                  min="1"
                  value={addAdults}
                  onChange={(e) => setAddAdults(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-[2px] text-slate-900 text-xs font-mono focus:outline-none focus:border-slate-900"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase tracking-wider text-slate-500 font-semibold block mb-1.5">
                  Max Children
                </label>
                <input
                  type="number"
                  min="0"
                  value={addChildren}
                  onChange={(e) => setAddChildren(e.target.value)}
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
              <span className="text-[10px] font-mono text-slate-400">
                {addAmenities.length} selected
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {AMENITY_OPTIONS.map((item) => {
                const active = addAmenities.includes(item)
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleAmenity(item)}
                    className={`px-3 py-1.5 text-xs font-mono rounded-[2px] border cursor-pointer transition-colors ${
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

          {/* Section 4: Photos */}
          <section className="bg-white border border-slate-200 rounded-[3px] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-900">
                4. Suite Photos
              </h3>
              <span className="text-[10px] font-mono text-slate-400">
                {addImages.filter(Boolean).length} / 5 slides
              </span>
            </div>

            {/* Direct File Upload */}
            <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-300 hover:border-slate-900 rounded-[3px] cursor-pointer bg-slate-50/70 hover:bg-slate-100/70 transition-all text-center">
              <span className="text-xs font-bold text-slate-800 font-mono">
                {isCompressingImage ? 'Optimizing Image...' : 'Click to Upload Suite Photo'}
              </span>
              <span className="text-[10px] text-slate-400 font-mono mt-1">
                PNG, JPG, or WebP from your computer (auto-optimized)
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleImageFileChange(e, 'add')}
                className="hidden"
                disabled={isCompressingImage}
              />
            </label>

            {/* Quick Curated Presets */}
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 block mb-2">
                Or choose a curated hotel photo:
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {curatedPresets.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => {
                      setAddImageUrl(preset.url)
                      setAddImages((prev) =>
                        prev.includes(preset.url) ? prev : [preset.url, ...prev].slice(0, 5)
                      )
                    }}
                    className={`group relative aspect-square rounded-[2px] overflow-hidden border-2 cursor-pointer ${
                      previewHero === preset.url ? 'border-slate-900' : 'border-transparent'
                    }`}
                  >
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>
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
                Live User Preview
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
              /* Clean, uncluttered User Card Preview */
              <div className="bg-white border border-slate-200 rounded-[3px] overflow-hidden shadow-sm">
                <div className="aspect-[16/10] bg-slate-100 relative overflow-hidden">
                  {previewHero && (
                    <img
                      src={previewHero}
                      alt={previewTitle}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-1 bg-[#FAF8F5]/95 text-slate-900 text-[10px] font-mono font-bold uppercase tracking-widest rounded-[2px]">
                    {addRoomType}
                  </span>
                </div>
                <div className="p-5 space-y-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block">
                      {addTier || 'SUITE RESIDENCE'}
                    </span>
                    <h4 className="font-serif-grand text-xl font-bold text-slate-900 mt-0.5">
                      {previewTitle}
                    </h4>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-mono">
                    <span className="text-slate-500">
                      {addDimensions || '150 m²'} &bull; {addAdults || 2} Guests
                    </span>
                    <span className="font-bold text-slate-900">
                      PKR {previewRate} <span className="text-slate-400 font-normal">/ night</span>
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              /* Full Detail Preview */
              <div className="bg-white border border-slate-200 rounded-[3px] overflow-hidden shadow-sm p-5 space-y-4">
                <div className="aspect-[16/9] bg-slate-100 rounded-[2px] overflow-hidden">
                  {previewHero && (
                    <img
                      src={previewHero}
                      alt={previewTitle}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-slate-400">
                    <span>{activeLocationMeta?.label}</span>
                    <span>Room {previewRoomCode} &bull; Floor {addFloor || 1}</span>
                  </div>
                  <h4 className="font-serif-grand text-2xl font-bold text-slate-900 mt-1">
                    {previewTitle}
                  </h4>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {addDescription.trim() ||
                      `Tailored luxury suite at ${activeLocationMeta?.label || 'Stayza'}.`}
                  </p>
                </div>

                {addAmenities.length > 0 && (
                  <div className="pt-3 border-t border-slate-100">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block mb-2">
                      Included Amenities
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {addAmenities.map((item) => (
                        <span
                          key={item}
                          className="px-2 py-1 bg-slate-100 text-slate-700 text-[10px] font-mono rounded-[2px]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs font-mono">
                  <span className="text-slate-500">
                    {addAdults || 2} Adults, {addChildren || 0} Children &bull; {addDimensions || '150 m²'}
                  </span>
                  <span className="font-bold text-slate-900">PKR {previewRate} / night</span>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
