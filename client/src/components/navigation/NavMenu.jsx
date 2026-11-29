import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useHotelData } from '../../context/HotelDataContext'
import AnimatedButton from '../AnimatedButton'

/**
 * NavMenu — Expanding Circular Aperture Overlay Sheet
 * Clean, lightweight, luxury navigation drawer with suite preview.
 */
export default function NavMenu({
  isOpen,
  onClose,
  onOpenDrawer,
  navItems,
  activePreview,
  setActivePreview,
  fullDateLabel,
  currentUser,
  logout,
}) {
  const navigate = useNavigate()
  const workspacePath =
    currentUser?.role === 'admin'
      ? '/admin'
      : currentUser?.role === 'receptionist'
      ? '/reception'
      : currentUser?.role === 'housekeeping'
      ? '/housekeeping'
      : '/my-stay'

  const roleLabel =
    currentUser?.roleLabel ||
    (currentUser?.role === 'admin'
      ? 'Executive Administration'
      : currentUser?.role === 'receptionist'
      ? 'Front Desk Operations'
      : currentUser?.role === 'housekeeping'
      ? 'Housekeeping Dispatch'
      : `${currentUser?.role || 'Staff'} Staff`)

  let availableSuitesCount = null
  try {
    const hotelData = useHotelData()
    if (hotelData?.rooms) {
      availableSuitesCount = hotelData.rooms.filter((r) => r.status === 'AVAILABLE').length
    }
  } catch (e) {}
  return (
    <>
      {/* Dimmed Dark Luxury Backdrop */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-slate-950/70 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Expanding Circular Aperture Overlay Sheet */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Main Navigation Menu"
        className={`fixed inset-0 z-50 flex flex-col md:flex-row bg-[#FAF8F5] shadow-2xl overflow-hidden transition-[clip-path] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          isOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        style={{
          clipPath: isOpen
            ? 'circle(150% at calc(100% - 48px) 36px)'
            : 'circle(0% at calc(100% - 48px) 36px)',
        }}
      >
        {/* Left 45%: Live Suite Image Preview Window (Desktop Only) */}
        <div className="hidden md:block md:w-5/12 h-full relative overflow-hidden bg-slate-950 border-r border-slate-200/80">
          <img
            src={activePreview.image}
            alt={activePreview.title}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover transition-all duration-700 filter brightness-[0.88] scale-100"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 to-transparent flex flex-col justify-end p-10 lg:p-14 text-white">
            <span className="font-mono text-[10px] tracking-[0.28em] text-slate-300 font-medium uppercase">
              {activePreview.tag}
            </span>
            <h3 className="font-serif-grand text-3xl font-light mt-1.5 text-white">
              {activePreview.title}
            </h3>
            <p className="font-mono text-xs text-slate-300 mt-2 max-w-sm leading-relaxed">
              {activePreview.subtitle}
            </p>
          </div>
        </div>

        {/* Right 55%: Navigation Index & Controls */}
        <div className="w-full md:w-7/12 h-full flex flex-col justify-between p-6 sm:p-8 lg:p-9 overflow-y-auto overscroll-contain scrollbar-none [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          {/* Top Bar: Clean Branding & Dedicated Close Button */}
          <div className="flex items-center justify-between text-xs font-mono uppercase tracking-widest border-b border-slate-200/80 pb-3 shrink-0">
            <div className="flex items-center gap-3">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-700" />
              <span className="text-slate-900 font-semibold tracking-wider">Navigation</span>
              <span className="text-slate-300 hidden sm:inline">&middot;</span>
              <span className="text-slate-500 hidden sm:inline text-[10px]">Hotel &amp; Residences</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Navigation Menu"
              className="group flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-900 hover:text-white text-[10px] font-mono uppercase tracking-wider text-slate-800 transition-all cursor-pointer active:scale-95 shadow-xs"
            >
              <span>Close</span>
              <span className="font-bold">&times;</span>
            </button>
          </div>

          {/* Navigation Links with Proportional Luxury Spacing */}
          <nav className="my-auto py-4 sm:py-6 space-y-4 sm:space-y-3.5 flex-1 flex flex-col justify-center max-h-[520px]" aria-label="Menu Items">
            {navItems.map((item) => {
              const linkContent = (
                <div
                  onMouseEnter={() => setActivePreview(item.preview)}
                  onClick={onClose}
                  className="group block border-b border-slate-200/80 pb-3 sm:pb-2.5 hover:border-slate-900 transition-colors cursor-pointer"
                >
                  <div className="flex items-baseline gap-3 sm:gap-4">
                    <span className="font-mono text-xs text-slate-400 group-hover:text-emerald-800 transition-colors">
                      [{item.num}]
                    </span>
                    <span className="font-serif-grand text-2xl sm:text-3xl lg:text-[2rem] text-slate-900 font-normal group-hover:translate-x-2 transition-transform duration-300 leading-tight">
                      {item.label}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] sm:text-xs text-slate-500 tracking-wider block mt-1 pl-7 sm:pl-9">
                    {item.desc}
                  </span>
                </div>
              )

              return (
                <div key={item.label}>
                  {item.isRouter ? (
                    <Link to={item.href}>{linkContent}</Link>
                  ) : (
                    <a href={item.href}>{linkContent}</a>
                  )}
                </div>
              )
            })}

            {/* Direct Reserve Sanctuary CTA */}
            <div className="pt-3 sm:pt-4">
              <button
                type="button"
                onClick={() => {
                  onClose()
                  onOpenDrawer()
                }}
                className="w-full py-3.5 px-5 bg-slate-900 text-[#FAF8F5] text-xs font-mono uppercase tracking-[0.25em] font-semibold hover:bg-emerald-950 transition-colors flex items-center justify-between cursor-pointer active:scale-[0.98] shadow-md min-h-[44px]"
              >
                <span>Reserve a Suite (30% Deposit)</span>
                <span>&rarr;</span>
              </button>
            </div>

            {/* If Logged in as Staff: Exclusive Operational Workspace Module with Kinetic Wave Animation */}
            {currentUser && currentUser.role !== 'guest' ? (
              <div className="pt-2.5">
                {/* Mobile View (< sm): Redesigned 2-Tier Architectural Card */}
                <div className="sm:hidden bg-white/95 border border-slate-300/90 rounded-[2px] p-3 space-y-2.5 shadow-2xs">
                  {/* Top Row: Staff Identity, Status Dot & Sign Out */}
                  <div className="flex items-center justify-between gap-2 border-b border-slate-200/60 pb-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                      </span>
                      <div className="flex flex-col min-w-0">
                        <span className="font-mono text-[10px] text-slate-500 uppercase tracking-widest leading-none">
                          {roleLabel}
                        </span>
                        <span className="font-mono text-xs text-slate-900 font-bold mt-1 truncate">
                          {currentUser.name}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        logout()
                        onClose()
                      }}
                      className="text-slate-400 hover:text-red-700 text-xs font-mono underline transition-colors cursor-pointer py-1 px-1.5 shrink-0"
                    >
                      Sign Out
                    </button>
                  </div>

                  {/* Bottom Row: Full-Width Kinetic Workspace CTA */}
                  <AnimatedButton
                    text="Open Workspace"
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      onClose()
                      navigate(workspacePath)
                    }}
                    className="w-full h-11 text-xs tracking-[0.2em] bg-slate-900 hover:bg-emerald-950 text-[#FAF8F5] justify-center"
                  />
                </div>

                {/* Tablet / Desktop View (>= sm): Compact Single-Row Layout */}
                <div className="hidden sm:flex bg-white/85 border border-slate-300/90 rounded-[2px] p-2.5 px-3.5 items-center justify-between shadow-2xs">
                  {/* Left: Staff Status Indicator */}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600" />
                    </span>
                    <div className="flex flex-col min-w-0">
                      <span className="font-mono text-[10px] text-slate-500 uppercase tracking-widest leading-none truncate">
                        {roleLabel}
                      </span>
                      <span className="font-mono text-xs text-slate-900 font-bold mt-0.5 truncate">
                        {currentUser.name}
                      </span>
                    </div>
                  </div>

                  {/* Right: Signature Kinetic AnimatedButton + Sign Out */}
                  <div className="flex items-center gap-3 shrink-0">
                    <AnimatedButton
                      text="Workspace"
                      size="xs"
                      variant="primary"
                      onClick={() => {
                        onClose()
                        navigate(workspacePath)
                      }}
                      className="h-8 px-3 text-[10px] tracking-[0.2em] bg-slate-900 hover:bg-emerald-950 text-[#FAF8F5]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        logout()
                        onClose()
                      }}
                      className="text-slate-400 hover:text-red-700 text-[11px] font-mono underline transition-colors cursor-pointer ml-1"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Account Session Strip inside Menu for Guests & Visitors */
              <div className="pt-2 border-t border-slate-200/80 text-xs font-mono">
                {currentUser ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-2">
                    <span className="text-slate-600 truncate">
                      Signed in as <strong>{currentUser.name}</strong> ({currentUser.role})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        logout()
                        onClose()
                      }}
                      className="text-red-700 hover:text-red-900 font-bold underline cursor-pointer self-start sm:self-auto"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between w-full gap-2">
                    <span className="text-slate-500">Guest Account:</span>
                    <div className="flex items-center gap-3">
                      <Link
                        to="/login"
                        onClick={onClose}
                        className="text-slate-900 hover:text-amber-800 font-bold underline"
                      >
                        Sign In &rarr;
                      </Link>
                      <Link
                        to="/register"
                        onClick={onClose}
                        className="text-slate-500 hover:text-slate-900"
                      >
                        Create Profile
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* Bottom Information & Metadata Strip */}
          <div className="border-t border-slate-200/80 pt-3 text-[10px] font-mono text-slate-500 space-y-1.5 shrink-0">
            <div className="flex justify-between items-center text-slate-800">
              <span className="uppercase tracking-widest">Active Vacation Dates</span>
              <span className="font-semibold">{fullDateLabel}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-mono text-[10px] uppercase tracking-wider">
                {availableSuitesCount !== null ? `${availableSuitesCount} Available Suites` : 'Coastal Suites Ready'}
              </span>
              <span className="text-slate-400 text-[9px] uppercase tracking-wider">
                Stayza Resorts &middot; Sindh Coast
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
