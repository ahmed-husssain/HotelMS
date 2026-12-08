const mongoose = require('mongoose')
const User = require('../models/User')
const Room = require('../models/Room')
const Booking = require('../models/Booking')
const Payment = require('../models/Payment')
const ActivityLog = require('../models/ActivityLog')
const HotelSettings = require('../models/HotelSettings')
const { LOCATIONS } = require('../config/locations')
const { validateEmailDomain } = require('../utils/emailValidation')

/**
 * Stayza HMS — Admin & Executive Analytics Controller
 * 
 * Executive Operations, Revenue Analytics, Staff Governance & RBAC Management
 * in strict compliance with AGENTS.md architectural principles.
 */

// @desc    Get 5 Core Executive Hotel Analytics (Real Database Aggregation)
// @route   GET /api/admin/analytics
// @access  Private (Admin Only)
async function getExecutiveAnalytics(req, res) {
  try {
    const { location, range = 'all' } = req.query

    // Date Range Filtering (Today, 7 Days, 30 Days, All Time)
    let dateFilter = null
    if (range === 'today') {
      const start = new Date()
      start.setHours(0, 0, 0, 0)
      dateFilter = { $gte: start }
    } else if (range === '7d') {
      dateFilter = { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
    } else if (range === '30d') {
      dateFilter = { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) }
    }

    // Multi-Property Location Filtering
    const paymentQuery = { status: 'SUCCEEDED' }
    const roomQuery = {}
    const bookingQuery = {}
    if (dateFilter) {
      paymentQuery.createdAt = dateFilter
      bookingQuery.createdAt = dateFilter
    }
    if (location && location !== 'all') {
      paymentQuery.locationId = location.toLowerCase()
      roomQuery.locationId = location.toLowerCase()
      bookingQuery.locationId = location.toLowerCase()
    }

    // -------------------------------------------------------------
    // METRIC 1: Gross Realized Revenue & Payment Split (PRD FR-6.2, TRD §2.4)
    // -------------------------------------------------------------
    const payments = await Payment.find(paymentQuery)
    const allPaymentsQuery = { status: 'SUCCEEDED' }
    if (dateFilter) allPaymentsQuery.createdAt = dateFilter
    const allPayments = await Payment.find(allPaymentsQuery)

    const advancePayments = payments.filter((p) => p.transactionType === 'ADVANCE_30')
    const balancePayments = payments.filter((p) => p.transactionType === 'BALANCE_70')
    const extraPayments = payments.filter((p) => p.transactionType === 'EXTRA_SERVICE')

    const advanceTotal = advancePayments.reduce((sum, p) => sum + p.amount, 0)
    const balanceTotal = balancePayments.reduce((sum, p) => sum + p.amount, 0)
    const extrasTotal = extraPayments.reduce((sum, p) => sum + p.amount, 0)
    const grossRevenue = advanceTotal + balanceTotal + extrasTotal

    // Payment Channel Breakdown
    const safepayOnlineTotal = payments
      .filter((p) => p.paymentMethod === 'SAFEPAY_ONLINE')
      .reduce((sum, p) => sum + p.amount, 0)
    const deskCashTotal = payments
      .filter((p) => p.paymentMethod === 'CASH_AT_DESK')
      .reduce((sum, p) => sum + p.amount, 0)
    const deskCardTotal = payments
      .filter((p) => p.paymentMethod === 'CARD_POS' || p.paymentMethod === 'CREDIT_CARD_DESK')
      .reduce((sum, p) => sum + p.amount, 0)

    // -------------------------------------------------------------
    // METRIC 2: Live Occupancy Rate & Operational Distribution (PRD FR-6.1, TRD §2.2)
    // -------------------------------------------------------------
    const rooms = await Room.find(roomQuery)
    const allRooms = await Room.find({})

    // Multi-Property Location Executive Distribution
    const locationsOverview = LOCATIONS.map((loc) => {
      const locRooms = allRooms.filter((r) => (r.locationId || 'sindh-coast') === loc.id)
      const locOccupied = locRooms.filter((r) => r.status === 'OCCUPIED').length
      const locAvailable = locRooms.filter((r) => r.status === 'AVAILABLE' || r.status === 'INSPECTED').length
      const locPayments = allPayments.filter((p) => (p.locationId || 'sindh-coast') === loc.id)
      const locRevenue = locPayments.reduce((sum, p) => sum + p.amount, 0)
      return {
        id: loc.id,
        code: loc.code,
        name: loc.name,
        shortName: loc.shortName,
        city: loc.city,
        province: loc.province,
        totalSuites: locRooms.length || loc.suitesCount,
        occupiedSuites: locOccupied,
        availableSuites: locAvailable,
        occupancyRate: locRooms.length > 0 ? Math.round((locOccupied / locRooms.length) * 100) : 0,
        revenue: locRevenue,
      }
    })
    const totalRooms = rooms.length
    const occupiedCount = rooms.filter((r) => r.status === 'OCCUPIED').length
    const inspectedCount = rooms.filter((r) => r.status === 'INSPECTED').length
    const availableCount = rooms.filter((r) => r.status === 'AVAILABLE' || r.status === 'INSPECTED').length
    const dirtyCount = rooms.filter((r) => r.status === 'DIRTY').length
    const cleaningCount = rooms.filter((r) => r.status === 'CLEANING').length
    const maintenanceCount = rooms.filter((r) => r.status === 'MAINTENANCE').length
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedCount / totalRooms) * 100) : 0

    // -------------------------------------------------------------
    // METRIC 3: Average Daily Rate (ADR) & RevPAR (PRD §4 Module 6, TRD §3)
    // -------------------------------------------------------------
    const activeBookings = await Booking.find({
      ...bookingQuery,
      status: { $in: ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'] },
    })

    const totalRoomNights = activeBookings.reduce((sum, b) => sum + (b.numberOfNights || 1), 0)
    const totalRoomRevenue = activeBookings.reduce(
      (sum, b) => sum + (b.pricingSnapshot?.subtotal || b.pricingSnapshot?.totalAmount || 0),
      0
    )

    const adr = totalRoomNights > 0 ? Math.round(totalRoomRevenue / totalRoomNights) : 85000
    const revPar = Math.round(adr * (occupancyRate / 100))

    // -------------------------------------------------------------
    // METRIC 4: Checkout Hold Conversion vs. Abandonment (PRD FR-1.4, TRD §2.3)
    // -------------------------------------------------------------
    const allBookings = await Booking.find(bookingQuery)
    const now = new Date()

    const confirmedStays = allBookings.filter((b) =>
      ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'].includes(b.status)
    ).length
    const pendingHolds = allBookings.filter(
      (b) => b.status === 'AWAITING_PAYMENT' && b.holdExpiresAt && new Date(b.holdExpiresAt) > now
    ).length
    const cancelledBookings = allBookings.filter((b) => b.status === 'CANCELLED').length
    const expiredHolds = allBookings.filter(
      (b) => b.status === 'EXPIRED' || (b.status === 'AWAITING_PAYMENT' && b.holdExpiresAt && new Date(b.holdExpiresAt) <= now)
    ).length

    const totalHoldsInitiated = allBookings.length
    const abandonedHolds = cancelledBookings + expiredHolds

    const conversionRate =
      totalHoldsInitiated > 0 ? Math.round((confirmedStays / totalHoldsInitiated) * 100) : 0
    const abandonmentRate = 100 - conversionRate

    // -------------------------------------------------------------
    // METRIC 5: Incidental Folio Upsell & Top Concierge Services (Doc TRD §2.5)
    // -------------------------------------------------------------
    let totalIncidentalRevenue = 0
    const catalogCount = {}

    allBookings.forEach((b) => {
      if (Array.isArray(b.incidentals)) {
        b.incidentals.forEach((inc) => {
          const itemPrice = Number(inc.price || inc.amount || 0)
          totalIncidentalRevenue += itemPrice
          const itemTitle = inc.title || inc.item || 'Concierge Service'
          catalogCount[itemTitle] = (catalogCount[itemTitle] || 0) + itemPrice
        })
      }
    })

    // Rank top extra services
    const topServices = Object.entries(catalogCount)
      .map(([title, revenue]) => ({ title, revenue }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 4)

    const ancillaryShare =
      grossRevenue > 0 ? Math.round((totalIncidentalRevenue / grossRevenue) * 100) : 0

    res.status(200).json({
      success: true,
      data: {
        locationsOverview,
        // Metric 1: Revenue & Split
        revenue: {
          grossRevenue,
          advanceTotal,
          balanceTotal,
          extrasTotal,
          channels: {
            safepayOnline: safepayOnlineTotal,
            deskCash: deskCashTotal,
            deskCard: deskCardTotal,
          },
          advancePercent: grossRevenue > 0 ? Math.round((advanceTotal / grossRevenue) * 100) : 30,
          balancePercent: grossRevenue > 0 ? Math.round((balanceTotal / grossRevenue) * 100) : 70,
        },
        // Metric 2: Occupancy & Distribution
        occupancy: {
          occupancyRate,
          totalRooms,
          occupiedCount,
          availableCount,
          dirtyCount,
          cleaningCount,
          inspectedCount,
          maintenanceCount,
        },
        // Metric 3: Pricing Yield
        pricingYield: {
          adr,
          revPar,
          totalRoomNights,
          totalRoomRevenue,
        },
        // Metric 4: Concurrency & Booking Funnel
        bookingFunnel: {
          totalHoldsInitiated,
          confirmedStays,
          pendingHolds,
          cancelledBookings,
          expiredHolds,
          abandonedHolds,
          conversionRate,
          abandonmentRate,
        },
        // Metric 5: Incidental Folio Upsell
        incidentals: {
          totalIncidentalRevenue,
          ancillaryShare,
          topServices,
        },
      },
    })
  } catch (error) {
    console.error('[AdminController.getExecutiveAnalytics] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Get all staff accounts (receptionist, housekeeping, admin)
// @route   GET /api/admin/staff
// @access  Private (Admin Only)
async function getStaffAccounts(req, res) {
  try {
    const staff = await User.find({
      role: { $in: ['receptionist', 'housekeeping', 'admin'] },
    }).select('-password').sort({ role: 1, name: 1 })

    res.status(200).json({
      success: true,
      data: staff,
    })
  } catch (error) {
    console.error('[AdminController.getStaffAccounts] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Create new staff account
// @route   POST /api/admin/staff
// @access  Private (Admin Only)
async function createStaffAccount(req, res) {
  try {
    const { name, email, password = 'Password123!', role, phone } = req.body

    if (!name || !email || !role) {
      return res.status(400).json({
        success: false,
        message: 'Name, email, and role are required.',
      })
    }

    const validRoles = ['receptionist', 'housekeeping', 'admin']
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Permitted staff roles: ${validRoles.join(', ')}`,
      })
    }

    const cleanEmail = email.trim().toLowerCase()
    const emailErr = validateEmailDomain(cleanEmail)
    if (emailErr) {
      return res.status(400).json({ success: false, message: emailErr })
    }
    const existing = await User.findOne({ email: cleanEmail })
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'An account with this email address already exists.',
      })
    }

    const newStaff = await User.create({
      name: name.trim(),
      email: cleanEmail,
      password, // User.js pre-save hook handles bcrypt hashing
      role,
      phone: phone || '',
      isActive: true,
    })

    // Audit Log Entry
    await ActivityLog.create({
      userId: req.user._id,
      actorName: req.user.name || 'General Manager',
      action: 'STAFF_ACCOUNT_CREATED',
      category: 'SECURITY',
      details: `Created new ${role} account for ${newStaff.name} (${newStaff.email}).`,
      targetModel: 'User',
      targetId: newStaff._id.toString(),
    })

    res.status(201).json({
      success: true,
      message: `Staff account for ${newStaff.name} created successfully.`,
      data: {
        id: newStaff._id,
        name: newStaff.name,
        email: newStaff.email,
        role: newStaff.role,
        phone: newStaff.phone,
        isActive: newStaff.isActive,
      },
    })
  } catch (error) {
    console.error('[AdminController.createStaffAccount] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Toggle staff active status (enable/deactivate)
// @route   PATCH /api/admin/staff/:id/status
// @access  Private (Admin Only)
async function toggleStaffStatus(req, res) {
  try {
    const { id } = req.params
    const staff = await User.findById(id)

    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff member not found.' })
    }

    if (String(staff._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'General Managers cannot deactivate their own active administrative account.',
      })
    }

    staff.isActive = !staff.isActive
    await staff.save()

    // Audit Log Entry
    await ActivityLog.create({
      userId: req.user._id,
      actorName: req.user.name || 'General Manager',
      action: staff.isActive ? 'STAFF_ACCOUNT_ACTIVATED' : 'STAFF_ACCOUNT_DEACTIVATED',
      category: 'SECURITY',
      details: `Changed account status of ${staff.name} (${staff.email}) to ${staff.isActive ? 'ACTIVE' : 'DEACTIVATED'}.`,
      targetModel: 'User',
      targetId: staff._id.toString(),
    })

    res.status(200).json({
      success: true,
      message: `Account status updated to ${staff.isActive ? 'active' : 'deactivated'}.`,
      data: staff,
    })
  } catch (error) {
    console.error('[AdminController.toggleStaffStatus] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Update staff account details (Name, Email, Role, Phone, Shift)
// @route   PUT /api/admin/staff/:id
// @access  Private (Admin Only)
async function updateStaffAccount(req, res) {
  try {
    const { id } = req.params
    const { name, email, role, phone, shiftStatus } = req.body

    const staff = await User.findById(id)
    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff member not found.' })
    }

    const validRoles = ['receptionist', 'housekeeping', 'admin']
    if (role && !validRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: `Invalid role. Permitted staff roles: ${validRoles.join(', ')}`,
      })
    }

    // Safety guard: General manager cannot remove their own admin role
    if (String(staff._id) === String(req.user._id) && role && role !== 'admin') {
      return res.status(400).json({
        success: false,
        message: 'You cannot remove your own General Manager role.',
      })
    }

    // If changing email, check uniqueness
    if (email && email.toLowerCase().trim() !== staff.email.toLowerCase()) {
      const existing = await User.findOne({ email: email.toLowerCase().trim() })
      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email address already exists.',
        })
      }
      staff.email = email.toLowerCase().trim()
    }

    if (name) staff.name = name.trim()
    if (role) staff.role = role
    if (phone !== undefined) staff.phone = phone.trim()
    if (shiftStatus !== undefined) staff.shiftStatus = shiftStatus.trim()

    await staff.save()

    // Audit Log Entry
    await ActivityLog.create({
      userId: req.user._id,
      actorName: req.user.name || 'General Manager',
      action: 'STAFF_ACCOUNT_UPDATED',
      category: 'SECURITY',
      details: `Updated staff profile for ${staff.name} (${staff.role}, ${staff.email}).`,
      targetModel: 'User',
      targetId: staff._id.toString(),
    })

    res.status(200).json({
      success: true,
      message: `Staff member ${staff.name} updated successfully.`,
      data: {
        id: staff._id,
        name: staff.name,
        email: staff.email,
        role: staff.role,
        phone: staff.phone,
        shiftStatus: staff.shiftStatus,
        isActive: staff.isActive,
      },
    })
  } catch (error) {
    console.error('[AdminController.updateStaffAccount] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Delete staff account
// @route   DELETE /api/admin/staff/:id
// @access  Private (Admin Only)
async function deleteStaffAccount(req, res) {
  try {
    const { id } = req.params
    const staff = await User.findById(id)

    if (!staff) {
      return res.status(404).json({ success: false, message: 'Staff member not found.' })
    }

    if (String(staff._id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: 'General Managers cannot delete their own administrative account.',
      })
    }

    await User.findByIdAndDelete(id)

    // Audit Log Entry
    await ActivityLog.create({
      userId: req.user._id,
      actorName: req.user.name || 'General Manager',
      action: 'STAFF_ACCOUNT_DELETED',
      category: 'SECURITY',
      details: `Permanently removed staff account ${staff.name} (${staff.email}, role: ${staff.role}).`,
      targetModel: 'User',
      targetId: id,
    })

    res.status(200).json({
      success: true,
      message: `Staff account for ${staff.name} deleted successfully.`,
      data: { id },
    })
  } catch (error) {
    console.error('[AdminController.deleteStaffAccount] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Get Guest Directory with deduplicated profiles, real CNIC & aggregated stays
// @route   GET /api/admin/guests
// @access  Private (Admin Only)
async function getGuestDirectory(req, res) {
  try {
    const guests = await User.find({ role: 'guest' }).select('-password')
    const bookings = await Booking.find({})
    const payments = await Payment.find({ status: 'SUCCEEDED' })

    // Consolidate unique guest emails (deduplication by normalized email)
    const emailToUser = new Map()
    guests.forEach((g) => {
      if (g.email) emailToUser.set(g.email.toLowerCase().trim(), g)
    })

    const uniqueEmails = new Set([
      ...Array.from(emailToUser.keys()),
      ...bookings
        .map((b) => b.guestDetails?.email?.toLowerCase().trim())
        .filter(Boolean),
    ])

    const guestProfiles = Array.from(uniqueEmails).map((email) => {
      const user = emailToUser.get(email)
      const guestBookings = bookings.filter(
        (b) =>
          b.guestDetails?.email?.toLowerCase().trim() === email ||
          (user && String(b.guest) === String(user._id))
      )

      const guestPayments = payments.filter(
        (p) =>
          (user && String(p.guestId) === String(user._id)) ||
          guestBookings.some((b) => String(b._id) === String(p.bookingId))
      )

      const totalStays = guestBookings.filter((b) =>
        ['CONFIRMED', 'CHECKED_IN', 'CHECKED_OUT'].includes(b.status)
      ).length

      // Calculate lifetime spend from succeeded payments, or confirmed booking advance payments
      const lifetimeSpend =
        guestPayments.length > 0
          ? guestPayments.reduce((sum, p) => sum + p.amount, 0)
          : guestBookings.reduce(
              (sum, b) => sum + (b.pricingSnapshot?.advancePaid || b.pricingSnapshot?.advanceAmount || 0),
              0
            )

      let tier = 'STANDARD GUEST'
      if (lifetimeSpend > 1500000) tier = 'VIP PLATINUM'
      else if (lifetimeSpend > 800000) tier = 'VIP GOLD'
      else if (totalStays >= 2) tier = 'RETURNING RESIDENT'

      // Latest active or confirmed booking only (never treat unpaid holds or cancelled/expired stays as assigned suites)
      const activeBooking =
        guestBookings.find((b) => ['CHECKED_IN', 'CHECKOUT_REQUESTED'].includes(b.status)) ||
        guestBookings.find((b) => b.status === 'CONFIRMED') ||
        null

      const cleanRef = activeBooking?.bookingReference
        ? activeBooking.bookingReference.split('?')[0].split('&')[0]
        : ''

      // Real CNIC from booking identificationNumber or cnic fallback
      const realCnic =
        activeBooking?.guestDetails?.identificationNumber ||
        activeBooking?.guestDetails?.cnic ||
        'Not Provided'

      return {
        id: user?._id || activeBooking?._id || `gst-${Date.now()}`,
        name: user?.name || activeBooking?.guestDetails?.name || 'Valued Guest',
        email,
        phone: user?.phone || activeBooking?.guestDetails?.phone || '+92 300 0000000',
        tier,
        totalStays,
        lifetimeSpend,
        activeReservationCode: cleanRef,
        suiteNumber: activeBooking?.roomNumber || null,
        checkInDate: activeBooking?.checkInDate || null,
        checkOutDate: activeBooking?.checkOutDate || null,
        numberOfNights: activeBooking?.numberOfNights || 0,
        bookingStatus: activeBooking?.status || 'NO_BOOKING',
        advancePaid: activeBooking?.pricingSnapshot?.advancePaid || activeBooking?.pricingSnapshot?.advanceAmount || 0,
        balanceDue: activeBooking?.pricingSnapshot?.balanceDue || 0,
        totalStayAmount: activeBooking?.pricingSnapshot?.totalAmount || 0,
        cnic: realCnic,
        preferences: user?.preferences
          ? `${user.preferences.pillowType || 'Custom Pillow'}, Climate: ${user.preferences.climatePreference || '21°C'}`
          : 'High-thread-count Egyptian linen, Silent check-in',
      }
    })

    res.status(200).json({
      success: true,
      data: guestProfiles,
    })
  } catch (error) {
    console.error('[AdminController.getGuestDirectory] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Create a New Luxury Suite / Residence
// @route   POST /api/admin/rooms
// @access  Private (Admin Only)
async function createSuite(req, res) {
  try {
    const {
      roomNumber,
      name,
      tier,
      locationId,
      roomType = 'suite',
      baseNightlyRate,
      floor = 1,
      dimensions = '150 m²',
      capacity = { adults: 2, children: 0 },
      description = '',
      amenities = [],
      images = [],
    } = req.body

    // 1. Validation
    if (!roomNumber || !name || !tier || !locationId || !baseNightlyRate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide roomNumber, name, tier, locationId, and baseNightlyRate.',
      })
    }

    const cleanRoomNum = String(roomNumber).trim().toUpperCase()
    const rateNum = Number(baseNightlyRate)
    if (isNaN(rateNum) || rateNum <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Base nightly rate must be a positive number.',
      })
    }

    const cleanRoomType = String(roomType || 'suite').toLowerCase()
    if (!['suite', 'penthouse'].includes(cleanRoomType)) {
      return res.status(400).json({
        success: false,
        message: 'Room type must be either Suite or Penthouse.',
      })
    }

    const floorNum = Number(floor)
    if (!Number.isInteger(floorNum) || floorNum < 1 || floorNum > 5) {
      return res.status(400).json({
        success: false,
        message: 'Floor must be between 1 and 5.',
      })
    }

    const adultsNum = Number(capacity?.adults)
    if (!Number.isInteger(adultsNum) || adultsNum < 1 || adultsNum > 6) {
      return res.status(400).json({
        success: false,
        message: 'Max adults must be between 1 and 6.',
      })
    }

    const childrenNum = Number(capacity?.children ?? 0)
    if (!Number.isInteger(childrenNum) || childrenNum < 0 || childrenNum > 4) {
      return res.status(400).json({
        success: false,
        message: 'Max children must be between 0 and 4.',
      })
    }

    if (!Array.isArray(amenities) || amenities.length < 4) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least 4 amenities for this suite.',
      })
    }

    // 2. Uniqueness check
    const existing = await Room.findOne({ roomNumber: cleanRoomNum })
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `Suite ${cleanRoomNum} already exists in hotel inventory.`,
      })
    }

    // 3. Derive city and property label
    const locMeta = (LOCATIONS || []).find((l) => l.id === locationId.toLowerCase())
    const city = locMeta?.city || (locationId === 'hunza' ? 'Karimabad, Hunza' : locationId === 'lahore' ? 'Lahore' : locationId === 'murree' ? 'Murree' : 'Karachi')
    const propertyName = locMeta?.name || 'Stayza Sanctuary'

    // 4. Create Room Document
    const newRoom = await Room.create({
      roomNumber: cleanRoomNum,
      locationId: locationId.toLowerCase(),
      city,
      name: String(name).trim(),
      tier: String(tier).trim().toUpperCase(),
      roomType: String(roomType).toLowerCase(),
      floor: Number(floor) || 1,
      dimensions: String(dimensions).trim() || '150 m²',
      baseNightlyRate: rateNum,
      capacity: {
        adults: Math.max(1, Number(capacity?.adults) || 2),
        children: Math.max(0, Number(capacity?.children) || 0),
      },
      amenities: Array.isArray(amenities) ? amenities : [],
      images: Array.isArray(images) && images.length > 0 ? images : [
        'https://res.cloudinary.com/v1rl3ras/image/upload/v1795019369/hotel-suites/suite-301/suite-301-bedroom.webp'
      ],
      description: String(description).trim() || `${tier} residence located at ${propertyName}.`,
      status: 'AVAILABLE',
      credentials: {
        wifiNetwork: `Stayza_${locMeta?.shortName || 'Guest'}`,
        wifiPassword: `${locationId}2026`,
      },
      valetBay: `${locMeta?.shortName || 'Courtyard'} Bay #${cleanRoomNum.replace(/\D/g, '') || '1'}`,
      assignedButler: 'Hamza Malik',
      cleaningTasks: { linen: true, bathSalts: true, minibar: true, inspection: true },
    })

    // 5. Audit Log Entry
    await ActivityLog.create({
      userId: req.user._id,
      actorName: req.user.name || 'General Manager',
      action: 'SUITE_CREATED',
      category: 'INVENTORY',
      details: `Created new ${newRoom.tier} ${newRoom.roomNumber} (${newRoom.name}) at ${locMeta?.shortName || locationId} with nightly rate PKR ${rateNum.toLocaleString()}.`,
      targetModel: 'Room',
      targetId: newRoom._id.toString(),
    })

    // 6. Broadcast via WebSocket
    const io = req.app.get('io')
    if (io) {
      io.emit('room:created', newRoom)
    }

    return res.status(201).json({
      success: true,
      message: `Suite ${cleanRoomNum} created successfully.`,
      data: newRoom,
    })
  } catch (error) {
    console.error('[AdminController.createSuite] Error:', error.message)
    return res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Update Existing Luxury Suite / Residence
// @route   PUT /api/admin/rooms/:id
// @access  Private (Admin Only)
async function updateSuite(req, res) {
  try {
    const { id } = req.params
    const {
      name,
      tier,
      baseNightlyRate,
      roomType,
      floor,
      dimensions,
      capacity,
      description,
      amenities,
      images,
      status,
    } = req.body

    let room = null
    if (mongoose.Types.ObjectId.isValid(id)) {
      room = await Room.findById(id)
    }
    if (!room) {
      room = await Room.findOne({ roomNumber: id.toUpperCase() })
    }

    if (!room) {
      return res.status(404).json({ success: false, message: 'Suite not found.' })
    }

    if (name) room.name = String(name).trim()
    if (tier) room.tier = String(tier).trim().toUpperCase()
    if (baseNightlyRate) {
      const rateNum = Number(baseNightlyRate)
      if (rateNum > 0) room.baseNightlyRate = rateNum
    }
    if (roomType) room.roomType = String(roomType).toLowerCase()
    if (floor !== undefined) room.floor = Number(floor) || room.floor
    if (dimensions) room.dimensions = String(dimensions).trim()
    if (capacity) {
      if (capacity.adults !== undefined) room.capacity.adults = Math.max(1, Number(capacity.adults))
      if (capacity.children !== undefined) room.capacity.children = Math.max(0, Number(capacity.children))
    }
    if (description !== undefined) room.description = String(description).trim()
    if (Array.isArray(amenities)) room.amenities = amenities
    if (Array.isArray(images) && images.length > 0) room.images = images
    if (status) room.status = status

    await room.save()

    // Audit Log Entry
    await ActivityLog.create({
      userId: req.user._id,
      actorName: req.user.name || 'General Manager',
      action: 'SUITE_UPDATED',
      category: 'INVENTORY',
      details: `Updated suite ${room.roomNumber} (${room.name}) details and specifications.`,
      targetModel: 'Room',
      targetId: room._id.toString(),
    })

    // Broadcast via WebSocket
    const io = req.app.get('io')
    if (io) {
      io.emit('room:updated', room)
    }

    return res.status(200).json({
      success: true,
      message: `Suite ${room.roomNumber} updated successfully.`,
      data: room,
    })
  } catch (error) {
    console.error('[AdminController.updateSuite] Error:', error.message)
    return res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Delete / Decommission a Suite from Inventory
// @route   DELETE /api/admin/rooms/:id
// @access  Private (Admin Only)
async function deleteSuite(req, res) {
  try {
    const { id } = req.params

    let room = null
    if (mongoose.Types.ObjectId.isValid(id)) {
      room = await Room.findById(id)
    }
    if (!room) {
      room = await Room.findOne({ roomNumber: id.toUpperCase() })
    }

    if (!room) {
      return res.status(404).json({ success: false, message: 'Suite not found.' })
    }

    // Safety Guard 1: Active in-house guest
    if (room.status === 'OCCUPIED') {
      return res.status(400).json({
        success: false,
        message: `Cannot decommission suite ${room.roomNumber} while currently occupied by in-house guests.`,
      })
    }

    // Safety Guard 2: Active or upcoming confirmed bookings
    const activeBooking = await Booking.findOne({
      roomNumber: room.roomNumber,
      status: { $in: ['CONFIRMED', 'CHECKED_IN'] },
    })
    if (activeBooking) {
      return res.status(400).json({
        success: false,
        message: `Cannot decommission suite ${room.roomNumber} with active or upcoming confirmed bookings.`,
      })
    }

    await Room.findByIdAndDelete(room._id)

    // Audit Log Entry
    await ActivityLog.create({
      userId: req.user._id,
      actorName: req.user.name || 'General Manager',
      action: 'SUITE_DECOMMISSIONED',
      category: 'INVENTORY',
      details: `Decommissioned suite ${room.roomNumber} (${room.name}) from ${room.locationId} inventory.`,
      targetModel: 'Room',
      targetId: room._id.toString(),
    })

    // Broadcast via WebSocket
    const io = req.app.get('io')
    if (io) {
      io.emit('room:deleted', { roomNumber: room.roomNumber })
    }

    return res.status(200).json({
      success: true,
      message: `Suite ${room.roomNumber} decommissioned successfully.`,
    })
  } catch (error) {
    console.error('[AdminController.deleteSuite] Error:', error.message)
    return res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Update Base Nightly Tariff for a Residence
// @route   PATCH /api/admin/rooms/:id/rate
// @access  Private (Admin Only)
async function updateRoomRate(req, res) {
  try {
    const { id } = req.params
    const { nightlyRate } = req.body

    const rateNum = Number(nightlyRate)
    if (!rateNum || rateNum <= 0) {
      return res.status(400).json({ success: false, message: 'Valid nightly rate required.' })
    }

    let room = null
    if (mongoose.Types.ObjectId.isValid(id)) {
      room = await Room.findById(id)
    }
    if (!room) {
      room = await Room.findOne({
        $or: [{ roomNumber: id }, { roomNumber: `Suite ${id.replace(/\D/g, '')}` }],
      })
    }

    if (!room) {
      return res.status(404).json({ success: false, message: 'Residence not found.' })
    }

    const oldRate = room.baseNightlyRate
    room.baseNightlyRate = rateNum
    await room.save()

    // Audit Log Entry
    await ActivityLog.create({
      userId: req.user._id,
      actorName: req.user.name || 'General Manager',
      action: 'ROOM_RATE_UPDATED',
      category: 'SETTINGS',
      details: `Updated ${room.roomNumber} base nightly tariff from PKR ${oldRate.toLocaleString()} to PKR ${rateNum.toLocaleString()}.`,
      targetModel: 'Room',
      targetId: room._id.toString(),
    })

    // Broadcast update across WebSockets
    const io = req.app.get('io')
    if (io) {
      io.emit('room:rate_updated', {
        roomNumber: room.roomNumber,
        nightlyRate: room.baseNightlyRate,
        actor: req.user.name || 'General Manager',
      })
    }

    res.status(200).json({
      success: true,
      message: `Updated ${room.roomNumber} rate to PKR ${rateNum.toLocaleString()}`,
      data: room,
    })
  } catch (error) {
    console.error('[AdminController.updateRoomRate] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Get immutable audit log trail with full date & time formatting and sanitized references
// @route   GET /api/admin/audit-logs
// @access  Private (Admin Only)
async function getAuditLogs(req, res) {
  try {
    const logs = await ActivityLog.find({}).sort({ createdAt: -1 }).limit(100)

    const formatted = logs.map((l) => {
      const d = new Date(l.createdAt)
      const dateStr = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
      const timeStr = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
      const cleanDetails = (l.details || '')
        .replace(/\?order_id=[^ &]*/g, '')
        .replace(/\?ref=[^ &]*/g, '')

      return {
        id: l._id,
        timestamp: `${dateStr}, ${timeStr} PKT`,
        actor: l.actorName || 'System Operator',
        action: l.action,
        category: l.category,
        details: cleanDetails,
        createdAt: l.createdAt,
      }
    })

    res.status(200).json({
      success: true,
      data: formatted,
    })
  } catch (error) {
    console.error('[AdminController.getAuditLogs] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Get live system-wide Hotel Settings (publicly readable for pricing/deposit split & check-in times)
// @route   GET /api/rooms/settings
// @access  Public
async function getHotelSettings(req, res) {
  try {
    let settings = await HotelSettings.findOne({ key: 'default' }).lean()
    if (!settings) {
      settings = await HotelSettings.create({ key: 'default' })
      settings = settings.toObject()
    }
    return res.status(200).json({
      success: true,
      data: {
        depositRate: settings.depositRate ?? 30,
        taxRate: settings.taxRate ?? 0,
        checkInTime: settings.checkInTime || '14:00',
        checkOutTime: settings.checkOutTime || '11:00',
        policyNotes: settings.policyNotes || '',
      },
    })
  } catch (error) {
    console.error('[AdminController.getHotelSettings] Error:', error.message)
    return res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Update system-wide Hotel Settings (Online Advance Split %, Check-In/Out times, Policy notes)
// @route   PUT /api/admin/settings
// @access  Private (Admin Only)
async function updateHotelSettings(req, res) {
  try {
    const rawRate = Number(req.body.depositRate)
    if (!Number.isFinite(rawRate) || rawRate < 1 || rawRate > 100) {
      return res.status(400).json({
        success: false,
        message: 'Online Advance Split (%) must be between 1 and 100.',
      })
    }

    const depositRate = Math.round(rawRate)
    const checkInTime = String(req.body.checkInTime || '14:00').trim()
    const checkOutTime = String(req.body.checkOutTime || '11:00').trim()
    const policyNotes = String(req.body.policyNotes || '').trim().slice(0, 2000)

    const settings = await HotelSettings.findOneAndUpdate(
      { key: 'default' },
      {
        key: 'default',
        depositRate,
        taxRate: 0,
        checkInTime,
        checkOutTime,
        policyNotes,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    await ActivityLog.create({
      userId: req.user._id,
      actorName: req.user.name || 'General Manager',
      action: 'SYSTEM_SETTINGS_UPDATE',
      category: 'SETTINGS',
      details: `Updated Online Advance Deposit requirement to ${depositRate}% (Remaining ${100 - depositRate}% at Front Desk).`,
      targetModel: 'HotelSettings',
      targetId: settings._id.toString(),
    })

    const payload = {
      depositRate: settings.depositRate,
      taxRate: settings.taxRate,
      checkInTime: settings.checkInTime,
      checkOutTime: settings.checkOutTime,
      policyNotes: settings.policyNotes,
    }

    const io = req.app.get('io')
    if (io) {
      io.emit('settings:updated', payload)
    }

    return res.status(200).json({
      success: true,
      message: `Hotel settings saved. Online Advance Split set to ${depositRate}%.`,
      data: payload,
    })
  } catch (error) {
    console.error('[AdminController.updateHotelSettings] Error:', error.message)
    return res.status(500).json({ success: false, message: error.message })
  }
}

module.exports = {
  getExecutiveAnalytics,
  getStaffAccounts,
  createStaffAccount,
  toggleStaffStatus,
  updateStaffAccount,
  deleteStaffAccount,
  getGuestDirectory,
  createSuite,
  updateSuite,
  deleteSuite,
  updateRoomRate,
  getAuditLogs,
  getHotelSettings,
  updateHotelSettings,
}
