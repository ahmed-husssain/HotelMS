import React, { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'
import { useAuth } from '../context/AuthContext'

/**
 * UNIFIED SIGN IN PAGE (/login)
 * 
 * - Desktop: Architectural split-card with local hero imagery
 * - Mobile: Clean responsive layout with zero cut-off elements
 * - 1-Click quick role testing for Admin (GM), Receptionist, Housekeeping, Guest
 * - Pure theme monochrome (no yellowish accents)
 */
export default function LoginPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirectUrl = searchParams.get('redirect')
  const { login } = useAuth()

  const [email, setEmail] = useState('admin@stayza.com')
  const [password, setPassword] = useState('Password123!')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Custom field validation state
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})

  const validateField = (field, value) => {
    switch (field) {
      case 'email':
        if (!value.trim()) return 'Email address is required.'
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
          return 'Please enter a valid email address.'
        }
        return ''
      case 'password':
        if (!value) return 'Password is required.'
        return ''
      default:
        return ''
    }
  }

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }))
    const val = field === 'email' ? email : password
    const err = validateField(field, val)
    setErrors((prev) => ({ ...prev, [field]: err }))
  }

  const handleEmailChange = (val) => {
    setEmail(val)
    if (touched.email) {
      setErrors((prev) => ({ ...prev, email: validateField('email', val) }))
    }
  }

  const handlePasswordChange = (val) => {
    setPassword(val)
    if (touched.password) {
      setErrors((prev) => ({ ...prev, password: validateField('password', val) }))
    }
  }

  // Preload corresponding panel chunk in background to eliminate navigation latency
  const preloadPanel = (roleEmail = '') => {
    const clean = roleEmail.toLowerCase()
    if (clean.includes('cleaning') || clean.includes('housekeep')) import('./HousekeepingPage')
    else if (clean.includes('reception') || clean.includes('pms') || clean.includes('desk')) import('./FrontDeskPage')
    else if (clean.includes('admin') || clean.includes('manager')) import('./AdminPage')
    else if (clean.includes('guest')) import('./GuestPortalPage')
  }

  // 1-Click Role Quick Fill for testing
  const handleQuickFill = (roleEmail) => {
    preloadPanel(roleEmail)
    setEmail(roleEmail)
    setPassword('Password123!')
    setErrorMsg('')
    setSuccessMsg('')
    setErrors({})
    setTouched({})
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMsg('')
    setSuccessMsg('')

    const emailErr = validateField('email', email)
    const passErr = validateField('password', password)

    if (emailErr || passErr) {
      setTouched({ email: true, password: true })
      setErrors({ email: emailErr, password: passErr })
      return
    }

    setIsSubmitting(true)

    try {
      // Trigger preload based on email right as login begins
      preloadPanel(email)

      const user = await login(email, password)
      
      const roleDestinations = {
        guest: { path: '/my-stay', label: 'Guest Portal & Key' },
        receptionist: { path: '/reception', label: 'Reception Desk' },
        housekeeping: { path: '/housekeeping', label: 'Housekeeping & Maintenance' },
        admin: { path: '/admin', label: 'General Manager Console' },
      }

      const target = roleDestinations[user.role] || roleDestinations.guest

      // Direct staff to their respective role terminals; guests to their destination or /my-stay
      if (user.role === 'admin') {
        navigate('/admin')
      } else if (user.role === 'receptionist') {
        navigate('/reception')
      } else if (user.role === 'housekeeping') {
        navigate('/housekeeping')
      } else if (redirectUrl && !['/admin', '/reception', '/housekeeping', '/pms'].includes(redirectUrl)) {
        navigate(redirectUrl)
      } else {
        navigate(target.path)
      }
    } catch (err) {
      setErrorMsg(err.message || 'Invalid credentials. Please verify your email and password.')
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen min-h-dvh bg-[#FAF8F5] md:bg-[#0E1201] text-slate-800 p-0 sm:p-5 md:p-8 pb-0 sm:pb-8 flex flex-col justify-start md:justify-center overflow-y-auto selection:bg-slate-700 selection:text-white">
      
      {/* Top Desktop Brand Bar (Hidden on Mobile: Mobile uses the Aperture Header) */}
      <header className="hidden md:flex max-w-5xl w-full mx-auto mb-3 sm:mb-4 items-center justify-between shrink-0">
        <Link to="/" className="inline-block">
          <BrandLogo variant="full" theme="light" size="sm" />
        </Link>
        <Link
          to="/"
          className="font-mono text-xs text-slate-400 hover:text-white uppercase tracking-widest transition-colors flex items-center gap-1.5"
        >
          <span>&larr;</span> Back to Home
        </Link>
      </header>

      {/* Main Luxury Split Card */}
      <main className="w-full max-w-5xl mx-auto bg-[#FAF8F5] flex-1 md:flex-initial sm:border sm:border-slate-300/80 sm:shadow-2xl sm:rounded-[3px] overflow-hidden flex flex-col md:grid md:grid-cols-12 min-h-full">
        
        {/* 1. MOBILE TOP EDITORIAL HEADER (< md) — Pure Minimalist Light */}
        <div className="md:hidden w-full px-5 py-4 border-b border-slate-200/80 bg-[#FAF8F5] flex items-center justify-between shrink-0">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-500 hover:text-slate-900 uppercase font-semibold"
          >
            <span>&larr;</span> Overview
          </Link>
          <Link to="/" className="flex items-center gap-1">
            <span className="font-display font-black tracking-[0.25em] text-base text-slate-900">STAYZA</span>
          </Link>
          <span className="w-2 h-2 rounded-full bg-emerald-600" />
        </div>

        {/* 2. DESKTOP LEFT 5 COLUMNS — Local Photographic Stage */}
        <aside className="hidden md:flex md:col-span-5 bg-[#0E1201] text-[#FAF8F5] relative overflow-hidden flex-col justify-between p-8 lg:p-10 border-r border-slate-800 shrink-0">
          <img
            src="/assets/hero-drone-poster.webp"
            alt="Stayza Architecture"
            className="absolute inset-0 w-full h-full object-cover filter brightness-[0.5] contrast-[1.08] scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E1201] via-[#0E1201]/40 to-transparent" />

          <div className="relative z-10">
            <span className="font-serif-grand text-2xl font-extrabold tracking-[0.24em] text-[#FAF8F5] block">
              STAYZA
            </span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#A8A29E] block mt-1">
              Sindh Coast &bull; Pakistan
            </span>
          </div>

          <div className="relative z-10 text-[10px] font-mono text-[#A8A29E] tracking-wider">
            Luxury Suites &bull; Beach Resort
          </div>
        </aside>

        {/* 3. RIGHT FORM PANEL — Clean Minimalist Threshold */}
        <section className="md:col-span-7 p-6 sm:p-8 md:p-10 lg:p-12 flex flex-col justify-center flex-1 md:flex-initial bg-[#FAF8F5] space-y-4 sm:space-y-5 pb-8">
          
          <div>
            <span className="md:hidden block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold mb-1">
              Residence Terminal &bull; Sindh Coast
            </span>
            <h1 className="font-serif-grand text-2xl sm:text-3xl md:text-4xl text-slate-900 font-bold tracking-tight">
              Sign In to Your Stay
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-1 leading-relaxed">
              Access your reservations, in-suite controls, and hotel services.
            </p>
          </div>

          {/* Feedback Banners */}
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-900 text-xs font-mono rounded-xl md:rounded-[2px]">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-mono rounded-xl md:rounded-[2px] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Clean Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            
            {/* Email Address */}
            <div>
              <label
                htmlFor="login-email"
                className="text-[10px] font-mono uppercase tracking-wider text-slate-600 font-bold block mb-1.5"
              >
                Email Address
              </label>
              <input
                id="login-email"
                type="email"
                maxLength={120}
                placeholder="name@example.com"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                onBlur={() => handleBlur('email')}
                className={`w-full py-3 md:py-2.5 px-3.5 bg-white border rounded-xl md:rounded-[2px] text-xs sm:text-sm font-medium text-slate-900 focus:outline-none transition-colors shadow-2xs ${
                  touched.email && errors.email
                    ? 'border-red-400 focus:border-red-600 bg-red-50/20'
                    : 'border-slate-300 focus:border-slate-900'
                }`}
              />
              {touched.email && errors.email && (
                <span className="text-[10px] text-red-600 font-mono mt-1 block">
                  {errors.email}
                </span>
              )}
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-pass"
                  className="text-[10px] font-mono uppercase tracking-wider text-slate-600 font-bold"
                >
                  Password
                </label>
                <span className="text-[10px] font-mono text-slate-400 hover:text-slate-800 cursor-default">In-Suite Key</span>
              </div>
              <div className="relative">
                <input
                  id="login-pass"
                  type={showPassword ? 'text' : 'password'}
                  maxLength={100}
                  autoComplete="current-password"
                  placeholder="••••••••••••"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  onBlur={() => handleBlur('password')}
                  className={`w-full py-3 md:py-2.5 px-3.5 bg-white border rounded-xl md:rounded-[2px] text-xs sm:text-sm font-medium text-slate-900 focus:outline-none transition-colors pr-10 shadow-2xs ${
                    touched.password && errors.password
                      ? 'border-red-400 focus:border-red-600 bg-red-50/20'
                      : 'border-slate-300 focus:border-slate-900'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 cursor-pointer p-1"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
              {touched.password && errors.password && (
                <span className="text-[10px] text-red-600 font-mono mt-1 block">
                  {errors.password}
                </span>
              )}
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="group relative w-full py-3.5 bg-slate-900 hover:bg-[#0E1201] text-[#FAF8F5] font-mono text-xs font-bold uppercase tracking-[0.2em] rounded-xl md:rounded-[2px] transition-all cursor-pointer shadow-md hover:shadow-xl active:scale-[0.98] mt-2 flex items-center justify-center gap-2 disabled:opacity-50 min-h-[48px] md:min-h-[44px]"
            >
              <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
              <span className="text-xs">&rarr;</span>
            </button>
          </form>

          {/* Quick 1-Click Role Testing Badges */}
          <div className="pt-3 border-t border-slate-200/80 font-mono">
            <span className="text-[10px] text-slate-400 block mb-2 uppercase tracking-widest font-bold text-center">
              1-Click Panel Quick Fill:
            </span>
            <div className="grid grid-cols-2 md:flex md:flex-wrap items-center justify-center gap-2 text-xs md:text-[11px]">
              <button
                type="button"
                onClick={() => handleQuickFill('admin@stayza.com')}
                className={`py-2 px-2.5 rounded-lg md:rounded-[2px] transition-all cursor-pointer font-bold text-center ${
                  email === 'admin@stayza.com'
                    ? 'bg-slate-900 text-[#FFF0CA] shadow-xs'
                    : 'bg-white md:bg-stone-100 border md:border-transparent border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Admin (GM)
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('reception@stayza.com')}
                className={`py-2 px-2.5 rounded-lg md:rounded-[2px] transition-all cursor-pointer font-bold text-center ${
                  email === 'reception@stayza.com'
                    ? 'bg-slate-900 text-[#FFF0CA] shadow-xs'
                    : 'bg-white md:bg-stone-100 border md:border-transparent border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Reception
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('cleaning@stayza.com')}
                className={`py-2 px-2.5 rounded-lg md:rounded-[2px] transition-all cursor-pointer font-bold text-center ${
                  email === 'cleaning@stayza.com'
                    ? 'bg-slate-900 text-[#FFF0CA] shadow-xs'
                    : 'bg-white md:bg-stone-100 border md:border-transparent border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Housekeeping
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill('guest@stayza.com')}
                className={`py-2 px-2.5 rounded-lg md:rounded-[2px] transition-all cursor-pointer font-bold text-center ${
                  email === 'guest@stayza.com'
                    ? 'bg-slate-900 text-[#FFF0CA] shadow-xs'
                    : 'bg-white md:bg-stone-100 border md:border-transparent border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Guest Portal
              </button>
            </div>
          </div>

          {/* Switch to Register */}
          <div className="text-center pt-1">
            <p className="text-xs text-slate-600 font-normal">
              Don't have an account?{' '}
              <Link
                to="/register"
                className="text-slate-900 font-bold underline hover:text-stone-700 cursor-pointer ml-1"
              >
                Create Guest Account &rarr;
              </Link>
            </p>
          </div>

          {/* Mobile Bottom Security Protocol Strip */}
          <div className="md:hidden pt-2 border-t border-slate-200/80 text-center">
            <span className="text-[9px] font-mono uppercase tracking-widest text-slate-400">
              Sindh Hospitality Protocol &bull; 256-Bit SSL
            </span>
          </div>

        </section>

      </main>

    </div>
  )
}
