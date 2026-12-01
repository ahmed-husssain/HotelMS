import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import BrandLogo from '../components/BrandLogo'
import { useAuth } from '../context/AuthContext'
import { requestForgotPasswordOtp, resetForgotPassword } from '../services/api'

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
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const redirectUrl = searchParams.get('redirect')
  const noticeMsg = searchParams.get('reason') || location.state?.reason || ''
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Custom field validation state
  const [errors, setErrors] = useState({})
  const [touched, setTouched] = useState({})

  // Forgot Password Modal State
  const [isForgotOpen, setIsForgotOpen] = useState(false)
  const [forgotStep, setForgotStep] = useState('request') // 'request' | 'verify'
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotOtp, setForgotOtp] = useState('')
  const [forgotNewPass, setForgotNewPass] = useState('')
  const [forgotConfirmPass, setForgotConfirmPass] = useState('')
  const [showForgotPass, setShowForgotPass] = useState(false)
  const [forgotError, setForgotError] = useState('')
  const [forgotNotice, setForgotNotice] = useState('')
  const [forgotLoading, setForgotLoading] = useState(false)
  const [forgotCooldown, setForgotCooldown] = useState(0)
  const [demoOtpHint, setDemoOtpHint] = useState('')

  useEffect(() => {
    if (forgotCooldown <= 0) return
    const timer = setInterval(() => {
      setForgotCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => clearInterval(timer)
  }, [forgotCooldown])

  useEffect(() => {
    if (!isForgotOpen) return
    const handleEsc = (e) => {
      if (e.key === 'Escape') setIsForgotOpen(false)
    }
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [isForgotOpen])

  const openForgotModal = () => {
    setForgotEmail(email.trim())
    setForgotStep('request')
    setForgotOtp('')
    setForgotNewPass('')
    setForgotConfirmPass('')
    setForgotError('')
    setForgotNotice('')
    setDemoOtpHint('')
    setIsForgotOpen(true)
  }

  const handleRequestForgotOtp = async (e) => {
    if (e) e.preventDefault()
    const clean = forgotEmail.trim().toLowerCase()
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setForgotError('Please enter a valid email address.')
      return
    }
    setForgotError('')
    setForgotLoading(true)
    try {
      const res = await requestForgotPasswordOtp(clean)
      setForgotStep('verify')
      setForgotCooldown(60)
      setForgotNotice(res.message || 'If an account exists, a 6-digit code was sent to your email.')
      if (res.data?.demoOtp) setDemoOtpHint(res.data.demoOtp)
    } catch (err) {
      setForgotError(err.message || 'Could not send verification code. Please try again.')
    } finally {
      setForgotLoading(false)
    }
  }

  const handleResetForgotSubmit = async (e) => {
    e.preventDefault()
    if (!forgotOtp || forgotOtp.trim().length !== 6) {
      setForgotError('Please enter the 6-digit code from your email.')
      return
    }
    if (forgotNewPass.length < 6) {
      setForgotError('New password must be at least 6 characters.')
      return
    }
    if (forgotNewPass !== forgotConfirmPass) {
      setForgotError('Passwords do not match.')
      return
    }
    setForgotError('')
    setForgotLoading(true)
    try {
      const res = await resetForgotPassword(forgotEmail.trim().toLowerCase(), forgotOtp.trim(), forgotNewPass)
      setIsForgotOpen(false)
      setEmail(forgotEmail.trim().toLowerCase())
      setPassword('')
      setErrorMsg('')
      setSuccessMsg(res.message || 'Password reset successful. Please sign in with your new password.')
    } catch (err) {
      setForgotError(err.message || 'Invalid or expired code. Please try again.')
    } finally {
      setForgotLoading(false)
    }
  }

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
      if (redirectUrl && user.role) {
        if (redirectUrl.startsWith('/reception') && (user.role === 'receptionist' || user.role === 'admin')) {
          navigate('/reception')
          return
        }
        if (redirectUrl.startsWith('/housekeeping') && (user.role === 'housekeeping' || user.role === 'admin')) {
          navigate('/housekeeping')
          return
        }
        if (redirectUrl.startsWith('/admin') && user.role === 'admin') {
          navigate('/admin')
          return
        }
        if (!['/admin', '/reception', '/housekeeping', '/pms'].includes(redirectUrl)) {
          navigate(redirectUrl)
          return
        }
      }

      if (user.role === 'admin') {
        navigate('/admin')
      } else if (user.role === 'receptionist') {
        navigate('/reception')
      } else if (user.role === 'housekeeping') {
        navigate('/housekeeping')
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
          <div className="w-2" />
        </div>

        {/* 2. DESKTOP LEFT 5 COLUMNS — Local Photographic Stage */}
        <aside className="hidden md:flex md:col-span-5 bg-[#0E1201] text-[#FAF8F5] relative overflow-hidden flex-col justify-between p-8 lg:p-10 border-r border-slate-800 shrink-0">
          <img
            src="/assets/hero-drone-poster.webp"
            alt="Stayza Architecture"
            loading="lazy"
            decoding="async"
            width="800"
            height="1000"
            className="absolute inset-0 w-full h-full object-cover filter brightness-[0.75] contrast-[1.05] scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0E1201]/70 via-[#0E1201]/25 to-transparent" />

          <div className="relative z-10">
            <span className="font-serif-grand text-2xl font-extrabold tracking-[0.24em] text-[#FAF8F5] block">
              STAYZA
            </span>
            <span className="text-[10px] font-mono uppercase tracking-widest text-[#A8A29E] block mt-1">
              Sindh &bull; Pakistan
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
              Residence Terminal &bull; Sindh
            </span>
            <h1 className="font-serif-grand text-2xl sm:text-3xl md:text-4xl text-slate-900 font-bold tracking-tight">
              Sign In to Your Stay
            </h1>
          </div>

          {/* Feedback Banners */}
          {noticeMsg && (
            <div className="p-3 bg-amber-50 border border-amber-200 text-amber-900 text-xs font-mono rounded-xl md:rounded-[2px]">
              {noticeMsg}
            </div>
          )}
          {errorMsg && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-900 text-xs font-mono rounded-xl md:rounded-[2px]">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="p-3 bg-slate-100 border border-slate-300 text-slate-900 text-xs font-mono rounded-xl md:rounded-[2px]">
              {successMsg}
            </div>
          )}

          {/* Clean Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
            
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
              <span className="text-[10px] text-red-600 font-mono mt-1 block min-h-[16px] leading-4">
                {touched.email && errors.email ? errors.email : ''}
              </span>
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
                <button
                  type="button"
                  onClick={openForgotModal}
                  className="text-[10px] font-mono text-slate-600 hover:text-slate-950 underline underline-offset-2 cursor-pointer transition-colors"
                >
                  Forgot Password?
                </button>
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
              <span className="text-[10px] text-red-600 font-mono mt-1 block min-h-[16px] leading-4">
                {touched.password && errors.password ? errors.password : ''}
              </span>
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

      {/* Forgot Password Modal */}
      {isForgotOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsForgotOpen(false)
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-[#FAF8F5] border border-slate-300 rounded-xl md:rounded-[3px] shadow-2xl p-6 sm:p-7 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-slate-400 block">
                  Account Recovery
                </span>
                <h2 className="font-serif-grand text-xl text-slate-900 font-bold">
                  Reset Your Password
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsForgotOpen(false)}
                className="text-xs font-mono text-slate-500 hover:text-slate-900 p-2 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {forgotStep === 'request' ? (
              <form onSubmit={handleRequestForgotOtp} noValidate className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Enter your registered email address and we will send a 6-digit verification code to reset your password.
                </p>

                <div>
                  <label htmlFor="forgot-email" className="text-[10px] font-mono uppercase tracking-wider text-slate-600 font-bold block mb-1.5">
                    Registered Email
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => {
                      setForgotEmail(e.target.value)
                      if (forgotError) setForgotError('')
                    }}
                    placeholder="name@example.com"
                    className="w-full py-2.5 px-3.5 bg-white border border-slate-300 focus:border-slate-900 rounded-xl md:rounded-[2px] text-xs sm:text-sm font-medium text-slate-900 focus:outline-none"
                  />
                  <span className="text-[10px] text-red-600 font-mono mt-1 block min-h-[16px] leading-4">
                    {forgotError || ''}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-3 bg-slate-900 hover:bg-[#0E1201] text-[#FAF8F5] font-mono text-xs font-bold uppercase tracking-widest rounded-xl md:rounded-[2px] transition-all cursor-pointer disabled:opacity-50 min-h-[44px]"
                >
                  {forgotLoading ? 'Sending Code...' : 'Send 6-Digit Code'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetForgotSubmit} noValidate className="space-y-3">
                {forgotNotice && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-mono rounded-lg">
                    {forgotNotice}
                  </div>
                )}

                {demoOtpHint && (
                  <div className="p-2 bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-mono rounded-lg flex items-center justify-between">
                    <span>Demo Code:</span>
                    <span className="font-bold tracking-widest">{demoOtpHint}</span>
                  </div>
                )}

                <div>
                  <label htmlFor="forgot-otp" className="text-[10px] font-mono uppercase tracking-wider text-slate-600 font-bold block mb-1">
                    6-Digit Verification Code
                  </label>
                  <input
                    id="forgot-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={forgotOtp}
                    onChange={(e) => {
                      setForgotOtp(e.target.value.replace(/\D/g, ''))
                      if (forgotError) setForgotError('')
                    }}
                    placeholder="123456"
                    className="w-full py-2.5 px-3.5 bg-white border border-slate-300 focus:border-slate-900 rounded-xl md:rounded-[2px] text-center text-base font-mono font-bold tracking-[0.3em] text-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="forgot-new-pass" className="text-[10px] font-mono uppercase tracking-wider text-slate-600 font-bold block mb-1">
                    New Password (Min 6 Characters)
                  </label>
                  <div className="relative">
                    <input
                      id="forgot-new-pass"
                      type={showForgotPass ? 'text' : 'password'}
                      value={forgotNewPass}
                      onChange={(e) => {
                        setForgotNewPass(e.target.value)
                        if (forgotError) setForgotError('')
                      }}
                      placeholder="Enter new password"
                      className="w-full py-2.5 px-3.5 pr-14 bg-white border border-slate-300 focus:border-slate-900 rounded-xl md:rounded-[2px] text-xs sm:text-sm font-medium text-slate-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowForgotPass(!showForgotPass)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      {showForgotPass ? 'HIDE' : 'SHOW'}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="forgot-confirm-pass" className="text-[10px] font-mono uppercase tracking-wider text-slate-600 font-bold block mb-1">
                    Confirm New Password
                  </label>
                  <input
                    id="forgot-confirm-pass"
                    type={showForgotPass ? 'text' : 'password'}
                    value={forgotConfirmPass}
                    onChange={(e) => {
                      setForgotConfirmPass(e.target.value)
                      if (forgotError) setForgotError('')
                    }}
                    placeholder="Confirm new password"
                    className="w-full py-2.5 px-3.5 bg-white border border-slate-300 focus:border-slate-900 rounded-xl md:rounded-[2px] text-xs sm:text-sm font-medium text-slate-900 focus:outline-none"
                  />
                  <span className="text-[10px] text-red-600 font-mono mt-1 block min-h-[16px] leading-4">
                    {forgotError || ''}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={forgotLoading}
                  className="w-full py-3 bg-slate-900 hover:bg-[#0E1201] text-[#FAF8F5] font-mono text-xs font-bold uppercase tracking-widest rounded-xl md:rounded-[2px] transition-all cursor-pointer disabled:opacity-50 min-h-[44px]"
                >
                  {forgotLoading ? 'Updating...' : 'Reset Password'}
                </button>

                <div className="flex items-center justify-between pt-1 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setForgotStep('request')}
                    className="text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    &larr; Change Email
                  </button>
                  <button
                    type="button"
                    disabled={forgotCooldown > 0 || forgotLoading}
                    onClick={() => handleRequestForgotOtp()}
                    className="text-slate-700 hover:text-slate-950 underline disabled:opacity-50 cursor-pointer"
                  >
                    {forgotCooldown > 0 ? `Resend in ${forgotCooldown}s` : 'Resend Code'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

    </div>
  )
}
