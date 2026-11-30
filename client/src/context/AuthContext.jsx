import React, { createContext, useContext, useState, useEffect } from 'react'
import {
  loginUser,
  registerUser,
  fetchCurrentUser,
  fetchAdminStaff,
  createAdminStaff,
  toggleAdminStaffStatus,
  updateAdminStaff,
  deleteAdminStaff,
} from '../services/api'

/**
 * STAYZA HOSPITALITY — AUTHENTICATION & RBAC CONTEXT
 * 
 * User Management, Authentication & Role-Based Access Control (RBAC):
 * - Role-Based Access Control: 'guest', 'receptionist', 'housekeeping', 'admin'
 * - Single source of truth for user session (persisted to localStorage)
 * - Automatic role detection on login (no toggles needed)
 * - Safe client-side role guarding for navigation
 */

// Canonical seed accounts for testing and evaluation
export const INITIAL_STAFF_ACCOUNTS = [
  {
    id: 'usr-guest-001',
    name: 'Dr. Tariq Khan',
    email: 'guest@gmail.com',
    role: 'guest',
    roleLabel: 'Verified Guest',
    phone: '+92 300 8219401',
    activeReservationCode: 'TH-301-9041',
    suiteNumber: 'Suite 301',
    status: 'active',
    password: 'guest123',
  },
  {
    id: 'usr-guest-002',
    name: 'Dr. Tariq Khan',
    email: 'guest@stayza.com',
    role: 'guest',
    roleLabel: 'Verified Guest',
    phone: '+92 300 8219401',
    activeReservationCode: 'TH-301-9041',
    suiteNumber: 'Suite 301',
    status: 'active',
    password: 'guest123',
  },
  {
    id: 'usr-rec-001',
    name: 'Sara Ahmed',
    email: 'reception@gmail.com',
    role: 'receptionist',
    roleLabel: 'Front Desk Receptionist',
    phone: '+92 321 4455667',
    shiftStatus: 'Morning Shift (Active)',
    status: 'active',
    password: 'reception123',
  },
  {
    id: 'usr-rec-002',
    name: 'Sara Ahmed',
    email: 'reception@stayza.com',
    role: 'receptionist',
    roleLabel: 'Front Desk Receptionist',
    phone: '+92 321 4455667',
    shiftStatus: 'Morning Shift (Active)',
    status: 'active',
    password: 'reception123',
  },
  {
    id: 'usr-hk-001',
    name: 'Bilal Farooq',
    email: 'housekeeping@gmail.com',
    role: 'housekeeping',
    roleLabel: 'Housekeeping Lead',
    phone: '+92 333 1122334',
    shiftStatus: 'Active Duty',
    status: 'active',
    password: 'housekeeping123',
  },
  {
    id: 'usr-hk-002',
    name: 'Bilal Farooq',
    email: 'cleaning@stayza.com',
    role: 'housekeeping',
    roleLabel: 'Housekeeping Lead',
    phone: '+92 333 1122334',
    shiftStatus: 'Active Duty',
    status: 'active',
    password: 'housekeeping123',
  },
  {
    id: 'usr-adm-001',
    name: 'Karim Mansoor',
    email: 'admin@gmail.com',
    role: 'admin',
    roleLabel: 'General Manager',
    phone: '+92 300 0001122',
    department: 'Executive Operations',
    status: 'active',
    password: 'admin123',
  },
  {
    id: 'usr-adm-002',
    name: 'Karim Mansoor',
    email: 'admin@stayza.com',
    role: 'admin',
    roleLabel: 'General Manager',
    phone: '+92 300 0001122',
    department: 'Executive Operations',
    status: 'active',
    password: 'admin123',
  },
]

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // 1. Load active user session from localStorage (with legacy migration fallback)
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem('stayza_auth_user') || localStorage.getItem('habitas_auth_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })

  // 2. Load staff registry (automatically syncs canonical credentials and purges stale cache)
  const REGISTRY_VERSION = 'v2_simplified_credentials'
  const [staffAccounts, setStaffAccounts] = useState(() => {
    try {
      const currentVer = localStorage.getItem('stayza_staff_reg_ver')
      if (currentVer !== REGISTRY_VERSION) {
        localStorage.setItem('stayza_staff_reg_ver', REGISTRY_VERSION)
        localStorage.setItem('stayza_staff_registry', JSON.stringify(INITIAL_STAFF_ACCOUNTS))
        localStorage.removeItem('habitas_staff_registry')
        return INITIAL_STAFF_ACCOUNTS
      }
      const saved = localStorage.getItem('stayza_staff_registry')
      return saved ? JSON.parse(saved) : INITIAL_STAFF_ACCOUNTS
    } catch {
      return INITIAL_STAFF_ACCOUNTS
    }
  })

  // Persist session changes
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('stayza_auth_user', JSON.stringify(currentUser))
      localStorage.removeItem('habitas_auth_user')
    } else {
      localStorage.removeItem('stayza_auth_user')
      localStorage.removeItem('habitas_auth_user')
    }
  }, [currentUser])

  // Persist staff accounts
  useEffect(() => {
    localStorage.setItem('stayza_staff_registry', JSON.stringify(staffAccounts))
    localStorage.removeItem('habitas_staff_registry')
  }, [staffAccounts])

  // Live Staff Registry Sync for Admin
  useEffect(() => {
    let isMounted = true
    if (currentUser?.role === 'admin') {
      fetchAdminStaff()
        .then((res) => {
          if (isMounted && res.success && Array.isArray(res.data) && res.data.length > 0) {
            const mapped = res.data.map((s) => ({
              id: s._id || s.id,
              name: s.name,
              email: s.email,
              role: s.role,
              phone: s.phone || '',
              status: s.isActive !== false ? 'active' : 'inactive',
              createdAt: s.createdAt,
            }))
            setStaffAccounts(mapped)
          }
        })
        .catch((err) => console.warn('[AuthContext] Staff fetch warning:', err.message))
    }
    return () => { isMounted = false }
  }, [currentUser?.role])

  // Cryptographically validate session against Express JWT backend on boot
  useEffect(() => {
    let isMounted = true
    const token =
      typeof localStorage !== 'undefined'
        ? localStorage.getItem('stayza_auth_token') || localStorage.getItem('habitas_auth_token')
        : null

    if (token) {
      fetchCurrentUser()
        .then((res) => {
          if (!isMounted) return
          if (res?.success && res.data) {
            // Server verified cryptographic JWT signature; enforce true database role & profile
            const verified = res.data
            const roleLabels = {
              guest: 'Verified Guest',
              receptionist: 'Front Desk Receptionist',
              housekeeping: 'Housekeeping Lead',
              admin: 'General Manager',
            }

            setCurrentUser((prev) => {
              if (!prev) return prev
              return {
                ...prev,
                id: verified.id || verified._id,
                name: verified.name,
                email: verified.email,
                role: verified.role,
                roleLabel: roleLabels[verified.role] || verified.role,
                phone: verified.phone || prev.phone || '',
                activeReservationCode: verified.activeReservationCode || prev.activeReservationCode || '',
                token,
              }
            })
          }
        })
        .catch((err) => {
          if (!isMounted) return
          // If server explicitly rejected the token (401 Unauthorized or 403 Forbidden), purge session
          if (err.status === 401 || err.status === 403) {
            console.warn('[AuthContext] Session expired or invalid JWT token. Clearing credentials.')
            localStorage.removeItem('stayza_auth_token')
            localStorage.removeItem('stayza_auth_user')
            localStorage.removeItem('habitas_auth_token')
            localStorage.removeItem('habitas_auth_user')
            setCurrentUser(null)
          }
        })
    } else if (currentUser) {
      // In offline/client demo mode with no JWT token, prevent local role tampering:
      const matched = staffAccounts.find(
        (acc) => acc.email?.toLowerCase() === currentUser.email?.toLowerCase()
      )
      if (matched && matched.role !== currentUser.role) {
        console.warn('[AuthContext] Detected unauthorized role tampering. Resetting to registered role.')
        setCurrentUser((prev) => ({
          ...prev,
          role: matched.role,
          roleLabel: matched.roleLabel,
        }))
      } else if (!matched && currentUser.role !== 'guest') {
        // Unknown account claiming staff privileges without a server JWT token
        console.warn('[AuthContext] Unregistered account claiming staff privileges. Resetting to guest.')
        setCurrentUser((prev) => ({
          ...prev,
          role: 'guest',
          roleLabel: 'Guest Profile',
        }))
      }
    }

    return () => {
      isMounted = false
    }
  }, [])

  /**
   * Login function with Server-Side JWT Authentication & Automatic Role Detection.
   * Calls Express POST /api/auth/login and securely persists JWT.
   */
  const login = async (email, password = 'Password123!') => {
    const cleanEmail = email.trim().toLowerCase()

    try {
      // 1. Attempt Real Server-Side JWT Authentication (Priority 1)
      const res = await loginUser({ email: cleanEmail, password })
      if (res.success && res.data) {
        const { token, user } = res.data

        // Store JWT token for all subsequent authenticated API calls
        localStorage.setItem('stayza_auth_token', token)
        localStorage.setItem('habitas_auth_token', token)

        const roleLabels = {
          guest: 'Verified Guest',
          receptionist: 'Front Desk Receptionist',
          housekeeping: 'Housekeeping Lead',
          admin: 'General Manager',
        }

        const userSession = {
          id: user.id || user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          roleLabel: roleLabels[user.role] || user.role,
          phone: user.phone || '',
          activeReservationCode: user.activeReservationCode || 'ST-301-9041',
          suiteNumber: user.role === 'guest' ? 'Suite 301' : null,
          token,
          lastLogin: new Date().toISOString(),
        }

        setCurrentUser(userSession)
        return userSession
      }
    } catch (apiErr) {
      // Check if this is an explicit business rejection from Express (e.g. 401 invalid password)
      const isNetworkOrProxyFailure =
        !apiErr.message ||
        apiErr.status === 404 ||
        apiErr.status >= 500 ||
        apiErr.message.toLowerCase().includes('failed to fetch') ||
        apiErr.message.toLowerCase().includes('networkerror') ||
        apiErr.message.toLowerCase().includes('backend api unavailable') ||
        apiErr.message.toLowerCase().includes('route not found') ||
        apiErr.message.toLowerCase().includes('cannot post') ||
        apiErr.message.toLowerCase().includes('not found') ||
        apiErr.message.toLowerCase().includes('non-json') ||
        apiErr.message.toLowerCase().includes('unexpected token') ||
        apiErr.message.includes('<!doctype')

      if (!isNetworkOrProxyFailure) {
        throw apiErr
      }
      console.warn('[AuthContext] Backend API unreachable, falling back to cached registry:', apiErr.message)
    }

    // 2. Offline / Hosted static fallback
    if (!password || !password.trim()) {
      throw new Error('Please enter your password.')
    }

    const matchedAccount = staffAccounts.find(
      (acc) =>
        acc.email.toLowerCase() === cleanEmail ||
        acc.email.toLowerCase() === cleanEmail.replace('@gmail.com', '@stayza.com') ||
        acc.email.toLowerCase() === cleanEmail.replace('@stayza.com', '@gmail.com') ||
        acc.email.toLowerCase() === cleanEmail.replace('@habitas.com', '@stayza.com') ||
        acc.email.toLowerCase() === cleanEmail.replace('@stayza.com', '@habitas.com') ||
        (cleanEmail === 'cleaning@gmail.com' && acc.email.includes('cleaning')) ||
        (cleanEmail === 'housekeeping@gmail.com' && acc.email.includes('cleaning')) ||
        (cleanEmail === 'housekeeping@stayza.com' && acc.email.includes('cleaning'))
    )

    if (!matchedAccount) {
      throw new Error('Invalid email or password. Please check your credentials or create an account.')
    }

    if (matchedAccount.status === 'inactive') {
      throw new Error('This account has been deactivated by the General Manager.')
    }

    // Check password: match registered password, role-specific simple password, or legacy Password123!
    const validPasswords = [
      matchedAccount.password,
      'Password123!',
      matchedAccount.role === 'admin' ? 'admin123' : null,
      matchedAccount.role === 'receptionist' ? 'reception123' : null,
      matchedAccount.role === 'housekeeping' ? 'housekeeping123' : null,
      matchedAccount.role === 'guest' ? 'guest123' : null,
    ].filter(Boolean)

    const isPasswordValid = validPasswords.includes(password)

    if (!isPasswordValid) {
      throw new Error('Invalid email or password.')
    }

    const userSession = {
      ...matchedAccount,
      lastLogin: new Date().toISOString(),
    }
    setCurrentUser(userSession)
    return userSession
  }

  /**
   * Public Registration (Strictly creates role: 'guest' in MongoDB Atlas)
   */
  const registerGuest = async ({ name, email, password = 'Password123!', phone }) => {
    const cleanEmail = email.trim().toLowerCase()

    try {
      // 1. Attempt Server-Side Registration
      const res = await registerUser({ name, email: cleanEmail, password, phone })
      if (res.success && res.data) {
        const { token, user } = res.data
        localStorage.setItem('stayza_auth_token', token)
        localStorage.setItem('habitas_auth_token', token)

        const userSession = {
          id: user.id || user._id,
          name: user.name,
          email: user.email,
          role: 'guest',
          roleLabel: 'Registered Guest',
          phone: user.phone || phone || '',
          activeReservationCode: null,
          suiteNumber: null,
          token,
          createdAt: new Date().toISOString(),
          lastLogin: new Date().toISOString(),
        }

        setCurrentUser(userSession)
        return userSession
      }
    } catch (apiErr) {
      const isNetworkOrProxyFailure =
        !apiErr.message ||
        apiErr.status === 404 ||
        apiErr.status >= 500 ||
        apiErr.message.toLowerCase().includes('failed to fetch') ||
        apiErr.message.toLowerCase().includes('networkerror') ||
        apiErr.message.toLowerCase().includes('backend api unavailable') ||
        apiErr.message.toLowerCase().includes('route not found') ||
        apiErr.message.toLowerCase().includes('cannot post') ||
        apiErr.message.toLowerCase().includes('not found') ||
        apiErr.message.toLowerCase().includes('non-json') ||
        apiErr.message.toLowerCase().includes('unexpected token') ||
        apiErr.message.includes('<!doctype')

      if (!isNetworkOrProxyFailure) {
        throw apiErr
      }
      console.warn('[AuthContext] Backend unreachable, falling back to local registration:', apiErr.message)
    }

    // 2. Offline fallback
    const exists = staffAccounts.some((acc) => acc.email.toLowerCase() === cleanEmail)
    if (exists) {
      throw new Error('An account with this email address already exists. Please sign in.')
    }

    const newGuest = {
      id: `usr-guest-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      email: cleanEmail,
      password: password,
      phone: phone || '+92 300 0000000',
      role: 'guest',
      roleLabel: 'Registered Guest',
      activeReservationCode: null,
      suiteNumber: null,
      status: 'active',
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    }

    setStaffAccounts((prev) => [...prev, newGuest])
    setCurrentUser(newGuest)
    return newGuest
  }

  /**
   * Admin Function: Create new staff member
   */
  const createStaffAccount = async ({ name, email, role, phone, password = 'Password123!' }) => {
    const cleanEmail = email.trim().toLowerCase().replace('@habitas.com', '@stayza.com')
    
    if (staffAccounts.some((acc) => acc.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists.')
    }

    const roleLabels = {
      receptionist: 'Front Desk Receptionist',
      housekeeping: 'Housekeeping Staff',
      admin: 'Operations Manager',
    }

    const tempId = `usr-${role.slice(0, 3)}-${Date.now().toString().slice(-3)}`
    const newStaff = {
      id: tempId,
      name: name.trim(),
      email: cleanEmail,
      password,
      role,
      roleLabel: roleLabels[role] || role,
      phone: phone || 'Internal Extension',
      shiftStatus: 'Standard Duty',
      status: 'active',
      createdAt: new Date().toISOString(),
    }

    setStaffAccounts((prev) => [...prev, newStaff])

    // Persist to MongoDB Atlas
    try {
      const res = await createAdminStaff({ name, email: cleanEmail, role, phone, password })
      if (res.success && res.data) {
        setStaffAccounts((prev) =>
          prev.map((s) => (s.id === tempId ? { ...s, id: res.data.id || s.id } : s))
        )
      }
    } catch (err) {
      console.warn('[Staff Create] Remote Atlas sync warning:', err.message)
      const isNetworkOrProxyFailure =
        !err.message ||
        err.status === 404 ||
        err.status >= 500 ||
        err.message.toLowerCase().includes('failed to fetch') ||
        err.message.toLowerCase().includes('networkerror') ||
        err.message.toLowerCase().includes('backend api unavailable') ||
        err.message.toLowerCase().includes('route not found') ||
        err.message.toLowerCase().includes('cannot post') ||
        err.message.toLowerCase().includes('not found') ||
        err.message.toLowerCase().includes('non-json') ||
        err.message.toLowerCase().includes('unexpected token') ||
        err.message.includes('<!doctype')

      if (!isNetworkOrProxyFailure) {
        throw err
      }
    }

    return newStaff
  }

  /**
   * Admin Function: Toggle account activation (active / inactive)
   */
  const toggleStaffStatus = async (id) => {
    setStaffAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === id) {
          const nextStatus = acc.status === 'active' ? 'inactive' : 'active'
          return { ...acc, status: nextStatus }
        }
        return acc
      })
    )

    try {
      await toggleAdminStaffStatus(id)
    } catch (err) {
      console.warn('[Staff Toggle] Remote Atlas sync warning:', err.message)
    }
  }

  /**
   * Admin Function: Update staff member details
   */
  const updateStaffAccount = async (id, updatedFields) => {
    const roleLabels = {
      receptionist: 'Front Desk Receptionist',
      housekeeping: 'Housekeeping Staff',
      admin: 'Operations Manager',
    }

    setStaffAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === id) {
          return {
            ...acc,
            ...updatedFields,
            roleLabel: updatedFields.role ? (roleLabels[updatedFields.role] || updatedFields.role) : acc.roleLabel,
          }
        }
        return acc
      })
    )

    try {
      await updateAdminStaff(id, updatedFields)
    } catch (err) {
      console.warn('[Staff Update] Remote Atlas sync warning:', err.message)
    }
  }

  /**
   * Admin Function: Delete staff member
   */
  const deleteStaffAccount = async (id) => {
    setStaffAccounts((prev) => prev.filter((acc) => acc.id !== id))
    try {
      await deleteAdminStaff(id)
    } catch (err) {
      console.warn('[Staff Delete] Remote Atlas sync warning:', err.message)
    }
  }

  /**
   * Link an active reservation code to the current logged-in guest session
   */
  const linkReservationCode = (code, suiteNumber = null) => {
    setCurrentUser((prev) => {
      if (!prev) return prev
      const updated = {
        ...prev,
        activeReservationCode: code,
        suiteNumber: suiteNumber || prev.suiteNumber,
      }
      localStorage.setItem('stayza_auth_user', JSON.stringify(updated))
      return updated
    })
  }

  /**
   * Set authenticated user session directly (e.g. following payment confirmation auto-login)
   */
  const setAuthenticatedSession = (user, token) => {
    if (!user) return null
    if (token) {
      localStorage.setItem('stayza_auth_token', token)
    }
    const roleLabels = {
      guest: 'Verified Guest',
      receptionist: 'Front Desk Receptionist',
      housekeeping: 'Housekeeping Lead',
      admin: 'General Manager',
    }
    const session = {
      id: user.id || user._id,
      name: user.name,
      email: user.email,
      role: user.role || 'guest',
      roleLabel: roleLabels[user.role] || 'Verified Guest',
      phone: user.phone || '',
      activeReservationCode: user.activeReservationCode || '',
      suiteNumber: user.role === 'guest' ? (user.suiteNumber || 'Suite 301') : null,
      token: token || null,
      lastLogin: new Date().toISOString(),
    }
    setCurrentUser(session)
    localStorage.setItem('stayza_auth_user', JSON.stringify(session))
    return session
  }

  /**
   * Log out active session & purge JWT tokens
   */
  const logout = () => {
    if (currentUser) {
      try {
        const savedAudit = localStorage.getItem('stayza_hotel_audit')
        const logs = savedAudit ? JSON.parse(savedAudit) : []
        const now = new Date()
        const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
        const timeStr = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
        const newLog = {
          id: `LOG-${Math.floor(700 + Math.random() * 300)}`,
          timestamp: `${dateStr}, ${timeStr} PKT`,
          actor: currentUser.name || 'User',
          action: 'USER_LOGOUT',
          category: 'SECURITY',
          details: `${currentUser.name} (${currentUser.role}) signed out of the console.`,
        }
        localStorage.setItem('stayza_hotel_audit', JSON.stringify([newLog, ...logs]))
      } catch (e) {
        console.warn('Failed to record logout audit log:', e)
      }
    }

    setCurrentUser(null)
    localStorage.removeItem('stayza_auth_user')
    localStorage.removeItem('habitas_auth_user')
    localStorage.removeItem('stayza_auth_token')
    localStorage.removeItem('habitas_auth_token')
  }

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        staffAccounts,
        login,
        logout,
        registerGuest,
        linkReservationCode,
        setAuthenticatedSession,
        createStaffAccount,
        toggleStaffStatus,
        updateStaffAccount,
        deleteStaffAccount,
        isAuthenticated: !!currentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
