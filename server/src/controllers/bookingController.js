const mongoose = require('mongoose')
const jwt = require('jsonwebtoken')
const Room = require('../models/Room')
const Booking = require('../models/Booking')
const Payment = require('../models/Payment')
const User = require('../models/User')
const ActivityLog = require('../models/ActivityLog')
const HotelSettings = require('../models/HotelSettings')
const { calculatePricing } = require('../services/pricingService')
const { checkRoomAvailability } = require('../services/availabilityService')
const { generateInvoicePDF } = require('../services/invoiceService')
const { sendBookingConfirmationEmail } = require('../services/emailService')
const { validateEmailDomain } = require('../utils/emailValidation')

/**
 * LuxuryStay Hospitality — Guest Booking & In-Stay Controller
 * 
 * Implements Zero-Trust pricing, 5-minute pessimistic checkout holds,
 * and live /my-stay Guest OS automation.
 */

// Helper to resolve a room by MongoDB ObjectId or room number string (e.g. 'SC-301', '301', 'res-301', 'Suite 301')
async function resolveRoom(roomId) {
  if (!roomId) return null
  if (mongoose.Types.ObjectId.isValid(roomId)) {
    const room = await Room.findById(roomId)
    if (room) return room
  }

  // 1. Direct exact or regex match on roomNumber (e.g. 'SC-301', 'HZ-101')
  const directMatch = await Room.findOne({
    $or: [
      { roomNumber: roomId },
      { roomNumber: new RegExp(`^${roomId}$`, 'i') },
      { roomNumber: `Suite ${roomId}` },
    ],
  })
  if (directMatch) return directMatch

  // 2. Fallback to clean digits
  const cleanNumber = String(roomId).replace(/\D/g, '')
  if (cleanNumber) {
    return await Room.findOne({
      $or: [
        { roomNumber: cleanNumber },
        { roomNumber: `Suite ${cleanNumber}` },
        { roomNumber: new RegExp(cleanNumber, 'i') },
      ],
    })
  }
  return null
}

// @desc    Calculate verified price quote for a room & dates
// @route   POST /api/bookings/quote
// @access  Public
async function getQuote(req, res) {
  try {
    const { roomId, checkInDate, checkOutDate } = req.body

    if (!roomId || !checkInDate || !checkOutDate) {
      return res.status(400).json({
        success: false,
        message: 'Please provide roomId, checkInDate, and checkOutDate',
      })
    }

    const room = await resolveRoom(roomId)
    if (!room) {
      return res.status(404).json({ success: false, message: 'Suite not found' })
    }

    // 1. Load active deposit policy & calculate pricing strictly on the server
    const settings = await HotelSettings.findOne({ key: 'default' }).lean()
    const depositRate = settings?.depositRate ?? 30
    const pricing = calculatePricing(room.baseNightlyRate, checkInDate, checkOutDate, depositRate)

    // 2. Check if dates are available
    const isAvailable = await checkRoomAvailability(room._id, checkInDate, checkOutDate)

    res.status(200).json({
      success: true,
      data: {
        isAvailable,
        pricing,
        suite: {
          id: room._id,
          name: room.name,
          roomNumber: room.roomNumber,
          tier: room.tier,
          status: room.status,
          nightlyRate: room.baseNightlyRate,
        },
      },
    })
  } catch (error) {
    console.error('[BookingController.getQuote] Error:', error.message)
    res.status(400).json({ success: false, message: error.message })
  }
}

// @desc    Initiate 5-minute temporary hold while guest fills form/pays
// @route   POST /api/bookings/hold
// @access  Public
async function createHold(req, res) {
  try {
    const { roomId, checkInDate, checkOutDate, guestDetails, confirmDuplicate = false } = req.body

    if (!roomId || !checkInDate || !checkOutDate || !guestDetails?.name || !guestDetails?.email) {
      return res.status(400).json({
        success: false,
        message: 'Please provide roomId, checkInDate, checkOutDate, and guestDetails (name, email)',
      })
    }

    const room = await resolveRoom(roomId)
    if (!room) {
      return res.status(404).json({ success: false, message: 'Suite not found' })
    }

    const normalizedEmail = guestDetails.email.toLowerCase().trim()
    const emailErr = validateEmailDomain(normalizedEmail)
    if (emailErr) {
      return res.status(400).json({ success: false, message: emailErr })
    }

    // 1. Check for an active unconfirmed hold by the SAME guest (Hold Renewal)
    const existingHold = await Booking.findOne({
      room: room._id,
      'guestDetails.email': normalizedEmail,
      status: 'AWAITING_PAYMENT',
      holdExpiresAt: { $gt: new Date() },
    })

    // 2. Verify availability (excluding this guest's own active hold if renewing)
    const isAvailable = await checkRoomAvailability(
      room._id,
      checkInDate,
      checkOutDate,
      existingHold ? existingHold._id : null
    )
    if (!isAvailable) {
      return res.status(409).json({
        success: false,
        message: 'This suite is no longer available for the selected dates. Please choose another date or suite.',
      })
    }

    // 2b. Soft Warning: Check if the same guest already has a CONFIRMED or CHECKED_IN stay on overlapping dates
    if (!confirmDuplicate) {
      const normalizedId = (guestDetails.identificationNumber || '').trim()
      const guestMatchClauses = [{ 'guestDetails.email': normalizedEmail }]
      if (normalizedId) {
        guestMatchClauses.push({ 'guestDetails.identificationNumber': normalizedId })
      }
      const overlappingGuestBooking = await Booking.findOne({
        status: { $in: ['CONFIRMED', 'CHECKED_IN', 'CHECKOUT_REQUESTED'] },
        checkInDate: { $lt: new Date(checkOutDate) },
        checkOutDate: { $gt: new Date(checkInDate) },
        $or: guestMatchClauses,
        ...(existingHold ? { _id: { $ne: existingHold._id } } : {}),
      }).select('bookingReference roomNumber checkInDate checkOutDate status')

      if (overlappingGuestBooking) {
        return res.status(200).json({
          success: true,
          requiresDuplicateConfirmation: true,
          existingBooking: {
            bookingReference: overlappingGuestBooking.bookingReference,
            roomNumber: overlappingGuestBooking.roomNumber,
            checkInDate: overlappingGuestBooking.checkInDate,
            checkOutDate: overlappingGuestBooking.checkOutDate,
            status: overlappingGuestBooking.status,
          },
        })
      }
    }

    // 3. Zero-Trust pricing calculation using live DB HotelSettings deposit rate
    const settings = await HotelSettings.findOne({ key: 'default' }).lean()
    const depositRate = settings?.depositRate ?? 30
    const pricing = calculatePricing(room.baseNightlyRate, checkInDate, checkOutDate, depositRate)
    const holdDurationMs = 5 * 60 * 1000
    const holdExpiresAt = new Date(Date.now() + holdDurationMs)

    // Check if guest user already exists in DB
    const existingUser = await User.findOne({ email: normalizedEmail })
    let guestUserId = existingUser ? existingUser._id : null

    // Optional Auto-Registration: If a password (min 6 chars) was provided during checkout
    if (!guestUserId && guestDetails.password && guestDetails.password.length >= 6) {
      try {
        const newUser = await User.create({
          name: guestDetails.name.trim(),
          email: normalizedEmail,
          password: guestDetails.password, // Automatically hashed by User.js pre-save hook (bcrypt 10 rounds)
          role: 'guest',
          phone: guestDetails.phone || '',
        })
        guestUserId = newUser._id
      } catch (userErr) {
        console.warn('[BookingController.createHold] Optional user creation notice:', userErr.message)
      }
    }

    if (existingHold) {
      // Seamlessly renew existing hold for the same guest
      existingHold.checkInDate = new Date(checkInDate)
      existingHold.checkOutDate = new Date(checkOutDate)
      existingHold.numberOfNights = pricing.numberOfNights
      existingHold.holdExpiresAt = holdExpiresAt
      existingHold.pricingSnapshot = {
        nightlyRate: pricing.nightlyRate,
        subtotal: pricing.subtotal,
        taxPercent: pricing.taxPercent,
        taxAmount: pricing.taxAmount,
        totalAmount: pricing.totalAmount,
        advancePercent: pricing.advancePercent,
        advanceAmount: pricing.advanceAmount,
        advancePaid: 0,
        balanceDue: pricing.balanceDue,
        currency: 'PKR',
      }
      existingHold.locationId = room.locationId || 'sindh-coast'
      existingHold.locationName = room.city || 'Stayza Coastal Sanctuary'
      existingHold.guestDetails.name = guestDetails.name.trim()
      existingHold.guestDetails.phone = guestDetails.phone || existingHold.guestDetails.phone || '+92 300 0000000'
      existingHold.guestDetails.identificationNumber = (guestDetails.identificationNumber || existingHold.guestDetails.identificationNumber || '').trim()
      existingHold.guestDetails.specialRequests = guestDetails.specialRequests || existingHold.guestDetails.specialRequests || ''
      await existingHold.save()

      return res.status(200).json({
        success: true,
        message: 'Suite hold renewed successfully',
        data: {
          bookingId: existingHold._id,
          bookingReference: existingHold.bookingReference,
          holdExpiresAt: existingHold.holdExpiresAt,
          pricingSnapshot: existingHold.pricingSnapshot,
          suite: {
            name: room.name,
            roomNumber: room.roomNumber,
            tier: room.tier,
          },
        },
      })
    }

    // 4. Generate unique booking reference: TH-{roomNumber}-{random4}
    const cleanNum = room.roomNumber.replace(/\D/g, '') || '301'
    const randomSuffix = Math.floor(1000 + Math.random() * 9000)
    const bookingReference = `TH-${cleanNum}-${randomSuffix}`

    const booking = await Booking.create({
      bookingReference,
      guest: guestUserId,
      room: room._id,
      locationId: room.locationId || 'sindh-coast',
      locationName: room.city || 'Stayza Coastal Sanctuary',
      roomNumber: room.roomNumber,
      checkInDate: new Date(checkInDate),
      checkOutDate: new Date(checkOutDate),
      numberOfNights: pricing.numberOfNights,
      guestDetails: {
        name: guestDetails.name.trim(),
        email: guestDetails.email.toLowerCase().trim(),
        phone: guestDetails.phone || '+92 300 0000000',
        identificationNumber: (guestDetails.identificationNumber || '').trim(),
        specialRequests: guestDetails.specialRequests || '',
      },
      pricingSnapshot: {
        nightlyRate: pricing.nightlyRate,
        subtotal: pricing.subtotal,
        taxPercent: pricing.taxPercent,
        taxAmount: pricing.taxAmount,
        totalAmount: pricing.totalAmount,
        advancePercent: pricing.advancePercent,
        advanceAmount: pricing.advanceAmount,
        advancePaid: 0,
        balanceDue: pricing.balanceDue,
        currency: 'PKR',
      },
      status: 'AWAITING_PAYMENT',
      holdExpiresAt,
      inStaySettings: {
        isDND: false,
        climateMode: 'ocean',
      },
      digitalKeyAccess: {
        isUnlocked: false,
        lastUnlockedAt: null,
      },
      incidentals: [],
    })

    res.status(201).json({
      success: true,
      message: 'Suite placed on 5-minute checkout hold',
      data: {
        bookingId: booking._id,
        bookingReference: booking.bookingReference,
        holdExpiresAt: booking.holdExpiresAt,
        pricingSnapshot: booking.pricingSnapshot,
        suite: {
          name: room.name,
          roomNumber: room.roomNumber,
          tier: room.tier,
        },
      },
    })
  } catch (error) {
    console.error('[BookingController.createHold] Error:', error.message)
    res.status(400).json({ success: false, message: error.message })
  }
}

// @desc    Release temporary hold if guest cancels checkout
// @route   POST /api/bookings/:reference/release-hold
// @access  Public
async function releaseHold(req, res) {
  try {
    const { reference } = req.params

    const booking = await Booking.findOne({ bookingReference: reference })
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    // Only release if still awaiting payment
    if (booking.status === 'AWAITING_PAYMENT') {
      booking.status = 'CANCELLED'
      booking.holdExpiresAt = null
      await booking.save()
    }

    res.status(200).json({
      success: true,
      message: 'Suite hold released successfully',
    })
  } catch (error) {
    console.error('[BookingController.releaseHold] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Confirm booking upon successful 30% advance deposit
// @route   POST /api/bookings/:reference/confirm
// @access  Public
async function confirmBooking(req, res) {
  try {
    const { reference } = req.params
    const { paymentMethod = 'SAFEPAY_ONLINE', safepayReference, notes } = req.body

    const booking = await Booking.findOne({ bookingReference: reference }).populate('room')
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    if (booking.status === 'CONFIRMED' || booking.status === 'CHECKED_IN') {
      return res.status(200).json({
        success: true,
        message: 'Reservation is already confirmed',
        data: booking,
      })
    }

    // Final atomic availability re-check before confirming to prevent race-condition double-bookings
    const isStillAvailable = await checkRoomAvailability(
      booking.room,
      booking.checkInDate,
      booking.checkOutDate,
      booking._id
    )
    if (!isStillAvailable) {
      return res.status(409).json({
        success: false,
        message: `Conflict: ${booking.roomNumber || 'This suite'} is no longer available for these dates.`,
      })
    }

    // 1. Transition booking to CONFIRMED and release hold lock
    const advancePaid = booking.pricingSnapshot.advanceAmount
    booking.status = 'CONFIRMED'
    booking.holdExpiresAt = null
    booking.pricingSnapshot.advancePaid = advancePaid
    booking.pricingSnapshot.balanceDue = booking.pricingSnapshot.totalAmount - advancePaid
    await booking.save()

    // 2. Append immutable record to payments ledger (Doc TRD 2.4)
    const receiptNumber = `RCP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
    const idempotencyKey = `idemp-${booking.bookingReference}-${Date.now()}`

    const paymentRecord = await Payment.create({
      bookingId: booking._id,
      guestId: booking.guest || null,
      locationId: booking.locationId || 'sindh-coast',
      transactionType: 'ADVANCE_30',
      paymentMethod,
      amount: advancePaid,
      currency: 'PKR',
      status: 'SUCCEEDED',
      idempotencyKey,
      safepayReference: safepayReference || `DEMO-${Date.now()}`,
      receiptNumber,
      notes: notes || `Online ${booking.pricingSnapshot?.advancePercent ?? 30}% advance reservation deposit`,
      paidAt: new Date(),
    })

    // Audit Log: Record confirmed reservation
    try {
      await ActivityLog.create({
        userId: booking.guest || null,
        actorName: booking.guestDetails?.name || 'Online Guest',
        action: 'ONLINE_RESERVATION_CREATED',
        category: 'RESERVATION',
        targetModel: 'Booking',
        targetId: booking._id.toString(),
        details: `Confirmed booking ${booking.bookingReference} for ${booking.roomNumber} (Advance PKR ${advancePaid.toLocaleString()}).`,
      })
    } catch (logErr) {
      console.warn('[BookingController.confirmBooking] Audit log warning:', logErr.message)
    }

    // Transactional Email Dispatch: Send PDF confirmation to guest (awaited for serverless safety)
    try {
      await sendBookingConfirmationEmail(booking, paymentRecord)
    } catch (mailErr) {
      console.warn('[BookingController.confirmBooking] Email dispatch warning:', mailErr.message)
    }

    res.status(200).json({
      success: true,
      message: `Reservation confirmed successfully with ${booking.pricingSnapshot?.advancePercent ?? 30}% advance deposit`,
      data: {
        booking,
        receiptNumber,
      },
    })
  } catch (error) {
    console.error('[BookingController.confirmBooking] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Lookup active booking for /my-stay Guest OS portal
// @route   GET /api/bookings/lookup
// @access  Public
async function lookupBooking(req, res) {
  try {
    const { ref, email } = req.query

    // Optionally decode Bearer token if caller is authenticated
    let authUser = null
    const authHeader = req.headers.authorization || ''
    if (authHeader.startsWith('Bearer ')) {
      try {
        const secret = process.env.JWT_SECRET || (process.env.NODE_ENV === 'production' ? null : 'luxurystay_dev_jwt_secret_2026')
        if (secret) {
          const decoded = jwt.verify(authHeader.split(' ')[1], secret)
          authUser = await User.findById(decoded.id).select('email role')
        }
      } catch {
        authUser = null
      }
    }

    const isStaff = authUser && ['receptionist', 'housekeeping', 'admin'].includes(authUser.role)
    const cleanRef = ref ? String(ref).trim().toUpperCase() : ''
    const cleanEmail = email ? String(email).toLowerCase().trim() : ''

    if (!cleanRef && !cleanEmail) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both your booking reference and email address.',
      })
    }

    // Security Guard: Unauthenticated callers MUST provide BOTH ref AND email matching the same booking.
    // Authenticated guests can only query their own email's bookings (never another guest's ref).
    if (!isStaff) {
      if (!authUser && (!cleanRef || !cleanEmail)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide both your booking reference and registered email address.',
        })
      }
      if (authUser && cleanEmail && cleanEmail !== authUser.email.toLowerCase().trim()) {
        return res.status(403).json({
          success: false,
          message: 'You can only access reservations registered to your own email address.',
        })
      }
    }

    const query = {}
    if (cleanRef) {
      query.bookingReference = cleanRef
    }
    if (!isStaff) {
      // Enforce ownership by matching guest email (from authenticated user or verified query)
      const ownerEmail = authUser ? authUser.email.toLowerCase().trim() : cleanEmail
      query['guestDetails.email'] = ownerEmail
    } else if (cleanEmail) {
      query['guestDetails.email'] = cleanEmail
    }
    if (!cleanRef) {
      query.status = { $in: ['CHECKED_IN', 'CHECKOUT_REQUESTED', 'CONFIRMED'] }
    }

    // Sort by latest stay
    const booking = await Booking.findOne(query)
      .populate('room')
      .populate('guest', 'name email phone activeReservationCode')
      .sort({ createdAt: -1 })

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: `No active reservation found matching query: ${ref || email}`,
      })
    }

    res.status(200).json({
      success: true,
      data: booking,
    })
  } catch (error) {
    console.error('[BookingController.lookupBooking] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Toggle digital key door access
// @route   POST /api/bookings/:reference/unlock
// @access  Public
async function toggleDigitalKey(req, res) {
  try {
    const { reference } = req.params

    const booking = await Booking.findOne({ bookingReference: reference })
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    booking.digitalKeyAccess.isUnlocked = !booking.digitalKeyAccess.isUnlocked
    booking.digitalKeyAccess.lastUnlockedAt = new Date()
    await booking.save()

    res.status(200).json({
      success: true,
      message: booking.digitalKeyAccess.isUnlocked ? 'Suite door unlocked' : 'Suite door secured',
      data: booking.digitalKeyAccess,
    })
  } catch (error) {
    console.error('[BookingController.toggleDigitalKey] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Update in-stay settings (DND, Climate)
// @route   PATCH /api/bookings/:reference/settings
// @access  Public
async function updateInStaySettings(req, res) {
  try {
    const { reference } = req.params
    const { isDND, climateMode } = req.body

    const booking = await Booking.findOne({ bookingReference: reference })
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    if (typeof isDND === 'boolean') {
      booking.inStaySettings.isDND = isDND
    }
    if (climateMode) {
      booking.inStaySettings.climateMode = climateMode
    }

    await booking.save()

    if (typeof isDND === 'boolean') {
      try {
        const io = req.app?.get('io')
        if (io) {
          io.emit('room:dnd_changed', {
            bookingReference: booking.bookingReference,
            roomNumber: booking.roomNumber,
            locationId: booking.locationId || 'sindh-coast',
            isDND: booking.inStaySettings.isDND,
            updatedAt: new Date(),
          })
        }
      } catch (wsErr) {
        console.warn('[Socket.io DND Broadcast] Warning:', wsErr.message)
      }
    }

    res.status(200).json({
      success: true,
      message: 'In-stay settings updated',
      data: booking.inStaySettings,
    })
  } catch (error) {
    console.error('[BookingController.updateInStaySettings] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Append in-stay incidental charge (room service, spa, helipad)
// @route   POST /api/bookings/:reference/incidentals
// @access  Public
async function addIncidental(req, res) {
  try {
    const { reference } = req.params
    const { title, price, category = 'General', addedBy = 'In-House Guest' } = req.body

    if (!title || price === undefined) {
      return res.status(400).json({ success: false, message: 'Title and price are required' })
    }

    const booking = await Booking.findOne({ bookingReference: reference })
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    const cleanPrice = Math.max(0, Math.round(Number(price)))
    const newIncidental = {
      id: `srv-${Date.now()}`,
      title: title.trim(),
      price: cleanPrice,
      category,
      time: new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Karachi',
      }),
      addedBy,
      status: 'PENDING',
    }

    booking.incidentals.push(newIncidental)
    await booking.save()

    const payload = {
      id: newIncidental.id,
      bookingReference: booking.bookingReference,
      roomNumber: booking.roomNumber,
      locationId: booking.locationId || 'sindh-coast',
      locationName: booking.locationName || '',
      guestName: booking.guestDetails?.name || 'In-House Guest',
      request: newIncidental.title,
      category: newIncidental.category,
      price: newIncidental.price,
      time: newIncidental.time,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    }

    try {
      const io = req.app?.get('io')
      if (io) {
        io.emit('service:ordered', payload)
      }
    } catch (wsErr) {
      console.warn('[Socket.io Service Order Broadcast] Warning:', wsErr.message)
    }

    res.status(201).json({
      success: true,
      message: 'Service order sent to Housekeeping & Front Desk',
      data: booking.incidentals,
    })
  } catch (error) {
    console.error('[BookingController.addIncidental] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Update service order delivery status (Housekeeping / Staff)
// @route   PATCH /api/bookings/:reference/incidentals/:incidentalId/status
// @access  Private (Housekeeping, Receptionist, Admin)
async function updateIncidentalStatus(req, res) {
  try {
    const { reference, incidentalId } = req.params
    const nextStatus = String(req.body?.status || 'DELIVERED').toUpperCase()
    if (!['PENDING', 'DELIVERED'].includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Invalid status value.' })
    }

    const booking = await Booking.findOne({ bookingReference: reference })
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    const item = (booking.incidentals || []).find((i) => i.id === incidentalId)
    if (!item) {
      return res.status(404).json({ success: false, message: 'Service request not found' })
    }

    const prevStatus = item.status || 'PENDING'
    const actorName = req.user?.name || 'Housekeeping Staff'
    item.status = nextStatus
    item.deliveredAt = nextStatus === 'DELIVERED' ? new Date() : null
    item.deliveredBy = nextStatus === 'DELIVERED' ? actorName : ''

    // Bill the guest only once the service is actually DELIVERED
    if (prevStatus !== 'DELIVERED' && nextStatus === 'DELIVERED' && booking.pricingSnapshot && (item.price || 0) > 0) {
      booking.pricingSnapshot.totalAmount = (booking.pricingSnapshot.totalAmount || 0) + item.price
      booking.pricingSnapshot.balanceDue = (booking.pricingSnapshot.balanceDue || 0) + item.price
    }

    booking.markModified('incidentals')
    await booking.save()

    try {
      await ActivityLog.create({
        userId: req.user?._id || null,
        actorName,
        action: 'SERVICE_DELIVERED',
        category: 'HOUSEKEEPING',
        targetModel: 'Booking',
        targetId: booking._id.toString(),
        details: `${item.title} marked ${nextStatus} for ${booking.roomNumber} (${booking.bookingReference}).`,
      })
    } catch (logErr) {
      console.warn('[BookingController.updateIncidentalStatus] Audit log warning:', logErr.message)
    }

    try {
      const io = req.app?.get('io')
      if (io) {
        io.emit('service:updated', {
          id: item.id,
          bookingReference: booking.bookingReference,
          roomNumber: booking.roomNumber,
          locationId: booking.locationId || 'sindh-coast',
          status: item.status,
          deliveredBy: item.deliveredBy,
          deliveredAt: item.deliveredAt,
        })
      }
    } catch (wsErr) {
      console.warn('[Socket.io Service Update Broadcast] Warning:', wsErr.message)
    }

    res.status(200).json({
      success: true,
      message: `Service marked ${nextStatus.toLowerCase()}`,
      data: item,
    })
  } catch (error) {
    console.error('[BookingController.updateIncidentalStatus] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Cancel a PENDING in-stay service order (Guest / Staff)
// @route   DELETE /api/bookings/:reference/incidentals/:incidentalId
// @access  Private (Booking Owner or Staff)
async function cancelIncidental(req, res) {
  try {
    const { reference, incidentalId } = req.params
    const booking = await Booking.findOne({ bookingReference: reference })
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    const idx = (booking.incidentals || []).findIndex((i) => i.id === incidentalId)
    if (idx === -1) {
      return res.status(404).json({ success: false, message: 'Service order not found' })
    }

    const item = booking.incidentals[idx]
    if ((item.status || 'PENDING') === 'DELIVERED') {
      return res.status(400).json({
        success: false,
        message: 'Delivered orders cannot be cancelled.',
      })
    }

    booking.incidentals.splice(idx, 1)
    await booking.save()

    try {
      const io = req.app?.get('io')
      if (io) {
        io.emit('service:cancelled', {
          id: incidentalId,
          bookingReference: booking.bookingReference,
          roomNumber: booking.roomNumber,
        })
      }
    } catch {}

    res.status(200).json({
      success: true,
      message: 'Pending service order cancelled.',
      data: booking.incidentals,
    })
  } catch (error) {
    console.error('[BookingController.cancelIncidental] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Guest requests Express / Front Desk Checkout from /my-stay
// @route   POST /api/bookings/:reference/request-checkout
// @access  Private (Booking Owner or Staff)
async function requestCheckout(req, res) {
  try {
    const { reference } = req.params
    const booking = await Booking.findOne({ bookingReference: reference })
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    if (booking.status === 'CHECKED_OUT') {
      return res.status(400).json({ success: false, message: 'This stay has already been checked out.' })
    }
    if (booking.status === 'CHECKOUT_REQUESTED') {
      return res.status(200).json({
        success: true,
        message: 'Checkout request has already been sent to Front Desk.',
        data: { status: booking.status },
      })
    }
    if (booking.status !== 'CHECKED_IN') {
      return res.status(400).json({
        success: false,
        message: 'Checkout can only be requested after check-in.',
      })
    }

    booking.status = 'CHECKOUT_REQUESTED'
    await booking.save()

    try {
      await ActivityLog.create({
        userId: req.user?._id || booking.guest || null,
        actorName: booking.guestDetails?.name || 'In-House Guest',
        action: 'CHECKOUT_REQUESTED',
        category: 'PMS_FRONT_DESK',
        targetModel: 'Booking',
        targetId: booking._id.toString(),
        details: `Guest requested checkout for ${booking.roomNumber} (${booking.bookingReference}).`,
      })
    } catch (logErr) {
      console.warn('[BookingController.requestCheckout] Audit log warning:', logErr.message)
    }

    try {
      const io = req.app?.get('io')
      if (io) {
        io.emit('booking:checkout_requested', {
          bookingReference: booking.bookingReference,
          roomNumber: booking.roomNumber,
          locationId: booking.locationId || 'sindh-coast',
          guestName: booking.guestDetails?.name || 'Guest',
          balanceDue: booking.pricingSnapshot?.balanceDue || 0,
          requestedAt: new Date().toISOString(),
        })
      }
    } catch (wsErr) {
      console.warn('[Socket.io Checkout Request Broadcast] Warning:', wsErr.message)
    }

    res.status(200).json({
      success: true,
      message: 'Checkout request sent to Front Desk.',
      data: { status: booking.status },
    })
  } catch (error) {
    console.error('[BookingController.requestCheckout] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

// @desc    Submit guest experience feedback & rating
// @route   POST /api/bookings/:reference/feedback
// @access  Public
async function submitFeedback(req, res) {
  try {
    const { reference } = req.params
    const { rating, comment, tags = [] } = req.body

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5 stars' })
    }

    const booking = await Booking.findOne({ bookingReference: reference })
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    booking.feedback = {
      rating: Number(rating),
      comment: (comment || '').trim(),
      tags: Array.isArray(tags) ? tags : [],
      submittedAt: new Date(),
    }

    await booking.save()

    res.status(200).json({
      success: true,
      message: 'Thank you for your feedback! It has been submitted directly to hotel management.',
      data: booking.feedback,
    })
  } catch (error) {
    console.error('[BookingController.submitFeedback] Error:', error.message)
    res.status(500).json({ success: false, message: error.message })
  }
}

/**
 * @desc    Generate and stream official PDF tax invoice / advance receipt
 * @route   GET /api/bookings/:reference/invoice
 * @access  Public (Guest with reference) / Staff
 */
async function downloadInvoice(req, res) {
  try {
    const { reference } = req.params

    if (!reference) {
      return res.status(400).json({ success: false, message: 'Please provide a booking reference' })
    }

    // Locate booking in MongoDB (case-insensitive) or reuse from middleware
    let booking = req.booking
    if (!booking) {
      booking = await Booking.findOne({
        bookingReference: new RegExp('^' + reference + '$', 'i'),
      })
    }

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Reservation not found' })
    }

    if (!booking.populated('room')) {
      await booking.populate('room')
    }

    // Fetch any associated payments (e.g. 30% online advance deposit)
    const payments = await Payment.find({ bookingId: booking._id }).sort({ createdAt: 1 })

    // Stream PDF directly to client response
    generateInvoicePDF(booking, payments, res)
  } catch (error) {
    console.error('[BookingController.downloadInvoice] Error:', error.message)
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Failed to generate PDF invoice: ' + error.message })
    }
  }
}

// @desc    Get past (checked-out) stay history for authenticated guest
// @route   GET /api/bookings/history
// @access  Private (Authenticated Guest)
async function getGuestStayHistory(req, res) {
  try {
    const cleanEmail = (req.user?.email || req.query.email || '').toLowerCase().trim()
    if (!cleanEmail) {
      return res.status(400).json({ success: false, message: 'Guest email is required' })
    }

    const pastStays = await Booking.find({
      status: 'CHECKED_OUT',
      $or: [
        { guest: req.user?._id },
        { 'guestDetails.email': cleanEmail },
      ],
    })
      .populate('room', 'name roomNumber tier city')
      .sort({ checkedOutAt: -1, checkOutDate: -1 })
      .limit(20)
      .lean()

    const formatted = pastStays.map((b) => ({
      bookingRef: b.bookingReference,
      roomNumber: b.roomNumber || b.room?.roomNumber || 'Suite',
      suiteName: b.room?.name || 'Luxury Suite',
      tier: b.room?.tier || 'LUXURY SUITE',
      city: b.room?.city || b.locationName || 'Stayza',
      checkInDate: b.checkInDate,
      checkOutDate: b.checkOutDate,
      checkedOutAt: b.checkedOutAt,
      numberOfNights: b.numberOfNights || 1,
      totalAmount: b.pricingSnapshot?.totalAmount || 0,
      incidentals: Array.isArray(b.incidentals) ? b.incidentals : [],
    }))

    res.status(200).json({ success: true, data: formatted })
  } catch (error) {
    console.error('[BookingController.getGuestStayHistory] Error:', error.message)
    res.status(500).json({ success: false, message: 'Failed to load past stays' })
  }
}

module.exports = {
  getQuote,
  createHold,
  releaseHold,
  confirmBooking,
  lookupBooking,
  getGuestStayHistory,
  toggleDigitalKey,
  updateInStaySettings,
  addIncidental,
  updateIncidentalStatus,
  cancelIncidental,
  requestCheckout,
  submitFeedback,
  downloadInvoice,
}
