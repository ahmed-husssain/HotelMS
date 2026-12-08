const mongoose = require('mongoose')

/**
 * HotelSettings Schema — Persistent System-Wide Hotel Configuration
 *
 * Stores the single authoritative hotel policy document ('default') in MongoDB Atlas
 * so Online Advance Deposit %, check-in/out times, and terms take effect globally
 * across public booking quotes, Safepay sessions, invoices, and Admin settings.
 */
const hotelSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      unique: true,
      default: 'default',
      trim: true,
    },
    depositRate: {
      type: Number,
      default: 30,
      min: [1, 'Online advance deposit must be at least 1%'],
      max: [100, 'Online advance deposit cannot exceed 100%'],
    },
    taxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    checkInTime: {
      type: String,
      default: '14:00',
      trim: true,
    },
    checkOutTime: {
      type: String,
      default: '11:00',
      trim: true,
    },
    policyNotes: {
      type: String,
      default:
        'Complimentary cancellation permitted up to 48 hours prior to 14:00 PKT check-in. The online advance deposit is non-refundable within 24 hours of scheduled arrival. Remaining balance is settled at the Front Desk.',
      trim: true,
    },
  },
  { timestamps: true }
)

module.exports = mongoose.model('HotelSettings', hotelSettingsSchema)
