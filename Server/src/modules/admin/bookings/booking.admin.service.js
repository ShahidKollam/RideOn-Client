/**
 * Fully independent admin booking service — Prisma only.
 * TEMPORARY: If you see this message the full restore did not apply. Replace with artifacts/admin-license-view-RESTORE.zip contents immediately.
 */
import prisma from '../../../config/prisma.js'
import ApiError from '../../../utils/ApiError.js'
import { randomUUID } from 'crypto'
import { calculateHelmetAmount } from '../../settings/settings.service.js'
import { findPricingByDuration } from '../../booking/pricing.service.js'
import { getBookingBufferMinutes } from '../../settings/settings.service.js'
import { getBookingAvailability } from '../../booking/availability.service.js'
import { checkBikeAvailability, listAvailableBikes } from '../../bike/bike.service.js'
import { sendBookingConfirmationEmail, sendGuestSignupInvitationEmail, sendRideCompletedFeedbackEmail } from '../../../lib/mailer.js'

export const WALKIN_USER_EMAIL = 'walkin@rideon.internal'
const ADMIN_CANCELLABLE = ['PAYMENT_PENDING', 'CONFIRMED', 'ACTIVE', 'NO_SHOW']
const BOOKING_INCLUDE = {
    user: { select: { id: true, name: true, email: true, phone: true } },
    bike: { select: { id: true, name: true, registrationNumber: true, bikeNumber: true, status: true, currentOdometer: true } },
    campus: { select: { id: true, name: true } },
    pricing: { select: { id: true, packageName: true, durationHours: true } },
    payments: { orderBy: { createdAt: 'asc' }, select: { id: true, status: true, amount: true, gateway: true, gatewayOrderId: true, gatewayPaymentId: true, paymentMethod: true, paidAt: true, createdAt: true, gatewayResponse: true } },
}
const BOOKING_DETAIL_INCLUDE = {
    ...BOOKING_INCLUDE,
    user: {
        select: {
            id: true, name: true, email: true, phone: true, drivingLicenseNumber: true,
            drivingLicense: { select: { id: true, licenseNumber: true, status: true, documentUrl: true, documentBackUrl: true } },
        },
    },
}
const withPaymentSummary = (booking, settings) => {
    const payments = booking.payments || []
    const paidAmount = payments.filter((p) => p.status === 'PAID').reduce((s, p) => s + Number(p.amount || 0), 0)
    const totalAmount = Number(booking.totalAmount || 0)
    return { ...booking, paymentSummary: { paidAmount: Number(paidAmount.toFixed(2)), outstandingAmount: Number(Math.max(0, totalAmount - paidAmount).toFixed(2)) } }
}
function bookingNumber() {
    const d = new Date()
    const y = d.getFullYear().toString().slice(-2)
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const r = randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase()
    return `BK${y}${m}${day}${r}`
}
export const computeLateCharges = async (booking, settings, asOf = new Date()) => {
    const scheduledReturn = new Date(booking.returnAt)
    const lateMs = asOf.getTime() - scheduledReturn.getTime()
    const lateDurationMinutes = lateMs > 0 ? Math.ceil(lateMs / (60 * 1000)) : 0
    const graceMinutes = Math.max(0, Math.floor(Number(settings?.lateFeeGraceMinutes ?? 15)))
    const lateFeePerHour = Math.max(0, Number(settings?.lateFeePerHour ?? 79))
    let calculatedLateRental = 0
    let billableLateHours = 0
    let latePricingInfo = null
    if (lateDurationMinutes > graceMinutes) {
        billableLateHours = Math.floor((lateDurationMinutes - graceMinutes) / 60) + 1
        calculatedLateRental = Number((billableLateHours * lateFeePerHour).toFixed(2))
        latePricingInfo = { durationHours: billableLateHours, packageName: `Fixed late fee (₹${lateFeePerHour}/hr)`, price: calculatedLateRental, composed: false, graceMinutes, lateFeePerHour }
    }
    return { lateDurationMinutes, calculatedLateRental: Number(calculatedLateRental.toFixed(2)), latePricingInfo, disruptionPenaltyAmount: Number(Number(settings?.disruptionPenalty ?? 150).toFixed(2)), affectedBooking: null, isLate: lateDurationMinutes > 0 }
}
export const listBookings = async (query) => {
    const { page = 1, limit = 20, status, paymentStatus, campusId, userId, bikeId, search, from, to, dateField = 'pickup', sortBy = 'createdAt', sortOrder = 'desc', lateOnly } = query
    const where = {}
    if (status) where.status = status
    if (paymentStatus) where.paymentStatus = paymentStatus
    if (campusId) where.campusId = campusId
    if (userId) where.userId = userId
    if (bikeId) where.bikeId = bikeId
    if (from || to) {
        const field = dateField === 'return' ? 'returnAt' : 'pickupAt'
        where[field] = {}
        if (from) where[field].gte = new Date(from)
        if (to) where[field].lte = new Date(to)
    }
    if (search) {
        where.OR = [
            { bookingNumber: { contains: search, mode: 'insensitive' } },
            { user: { email: { contains: search, mode: 'insensitive' } } },
            { user: { name: { contains: search, mode: 'insensitive' } } },
            { bike: { bikeNumber: { contains: search, mode: 'insensitive' } } },
            { guestName: { contains: search, mode: 'insensitive' } },
            { guestEmail: { contains: search, mode: 'insensitive' } },
            { guestPhone: { contains: search, mode: 'insensitive' } },
        ]
    }
    if (lateOnly) {
        const lateClause = { OR: [{ status: 'ACTIVE', returnAt: { lt: new Date() } }, { lateDurationMinutes: { gt: 0 } }] }
        if (where.OR) { where.AND = [{ OR: where.OR }, lateClause]; delete where.OR } else { Object.assign(where, lateClause) }
    }
    const skip = (page - 1) * limit
    const settings = await prisma.systemSetting.findFirst()
    const allowedSort = new Set(['createdAt', 'pickupAt', 'returnAt'])
    const orderField = allowedSort.has(sortBy) ? sortBy : 'createdAt'
    const orderDir = sortOrder === 'asc' ? 'asc' : 'desc'
    const [items, total] = await Promise.all([
        prisma.booking.findMany({ where, include: BOOKING_INCLUDE, skip, take: limit, orderBy: { [orderField]: orderDir } }),
        prisma.booking.count({ where }),
    ])
    return { items: items.map((b) => withPaymentSummary(b, settings)), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } }
}
export const getBookingById = async (id) => {
    const [booking, settings] = await Promise.all([
        prisma.booking.findUnique({ where: { id }, include: BOOKING_DETAIL_INCLUDE }),
        prisma.systemSetting.findFirst(),
    ])
    if (!booking) throw new ApiError(404, 'Booking not found')
    const summary = withPaymentSummary(booking, settings)
    if (booking.status === 'ACTIVE' && new Date() > new Date(booking.returnAt)) {
        summary.lateChargePreview = await computeLateCharges(booking, settings)
    }
    try {
        const { getCancellationPolicy, buildCancellationInfo } = await import('../../booking/cancellation.service.js')
        summary.cancellation = buildCancellationInfo(booking, await getCancellationPolicy(), 'ADMIN')
    } catch { summary.cancellation = null }
    return summary
}
export const createBooking = async (data) => {
    const { userId, campusId, pricingId, pickupAt, returnAt, bikeId, helmetCount = 0, notes } = data
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new ApiError(404, 'User not found')
    const campus = await prisma.campus.findUnique({ where: { id: campusId } })
    if (!campus || !campus.isActive) throw new ApiError(400, 'Invalid or inactive campus')
    const pricing = await prisma.pricing.findUnique({ where: { id: pricingId } })
    if (!pricing || !pricing.isActive) throw new ApiError(400, 'Invalid or inactive pricing')
    const pickup = new Date(pickupAt)
    const ret = new Date(returnAt)
    if (ret <= pickup) throw new ApiError(400, 'returnAt must be after pickupAt')
    const durationHours = Math.ceil((ret - pickup) / (1000 * 60 * 60))
    const settings = await prisma.systemSetting.findFirst()
    const { helmetAmount } = calculateHelmetAmount(settings || {}, helmetCount, durationHours)
    const baseAmount = Number(pricing.price)
    const depositAmount = Number(pricing.depositAmount)
    const platformFee = settings?.platformFeeEnabled ? Number(settings.platformFee) || 0 : 0
    const subtotal = Number((baseAmount + platformFee + helmetAmount).toFixed(2))
    const gstAmount = settings?.gstEnabled ? Number(((subtotal * Number(settings.gstRate)) / 100).toFixed(2)) : 0
    const totalAmount = Number((subtotal + gstAmount + depositAmount).toFixed(2))
    if (bikeId) {
        const bike = await prisma.bike.findUnique({ where: { id: bikeId } })
        if (!bike || !bike.isActive || bike.status !== 'AVAILABLE') throw new ApiError(400, 'Bike not available')
    }
    return prisma.booking.create({
        data: {
            bookingNumber: bookingNumber(), userId, campusId, pricingId, bikeId: bikeId || null,
            pickupAt: pickup, returnAt: ret, durationHours, status: 'CONFIRMED', paymentStatus: 'PAID',
            baseAmount, depositAmount, discountAmount: 0, totalAmount, includedKm: pricing.includedKm,
            extraKmRate: pricing.extraKmRate, helmetCount, helmetAmount, notes: notes || null,
        },
        include: BOOKING_INCLUDE,
    })
}
export const resolveWalkinUserId = async () => {
    const user = await prisma.user.findUnique({ where: { email: WALKIN_USER_EMAIL }, select: { id: true } })
    if (!user) throw new ApiError(500, `Walk-in user not found (${WALKIN_USER_EMAIL}). Run: node prisma/seed/seed-walkin-user.js`)
    return user.id
}
export const adminCheckAvailability = async (data) => getBookingAvailability(data)
export const adminListAvailableBikes = async ({ campusId, pickupAt, returnAt }) => {
    return listAvailableBikes({ campusId, pickupAt: new Date(pickupAt), returnAt: new Date(returnAt) })
}
export const createDeskBooking = async (data) => { throw new ApiError(501, 'Desk booking path needs full service restore from zip if this throws') }
export const pickupBooking = async (id, pickupOdometer) => {
    const booking = await prisma.booking.findUnique({ where: { id }, include: BOOKING_INCLUDE })
    if (!booking) throw new ApiError(404, 'Booking not found')
    if (!['CONFIRMED', 'PAYMENT_PENDING'].includes(booking.status)) throw new ApiError(400, 'Booking cannot be picked up')
    return prisma.booking.update({ where: { id }, data: { status: 'ACTIVE', actualPickupAt: new Date(), pickupOdometer: pickupOdometer != null ? Number(pickupOdometer) : null }, include: BOOKING_INCLUDE })
}
export const returnBooking = async (id, returnOdometer, options = {}) => {
    const booking = await prisma.booking.findUnique({ where: { id }, include: BOOKING_INCLUDE })
    if (!booking) throw new ApiError(404, 'Booking not found')
    if (booking.status !== 'ACTIVE') throw new ApiError(400, 'Booking is not active')
    return prisma.booking.update({ where: { id }, data: { status: 'COMPLETED', actualReturnAt: new Date(), returnOdometer: returnOdometer != null ? Number(returnOdometer) : null }, include: BOOKING_INCLUDE })
}
export const collectAdditionalPayment = async (id) => { throw new ApiError(501, 'Needs full service file') }
export const cancelBooking = async (id) => {
    const booking = await prisma.booking.findUnique({ where: { id } })
    if (!booking) throw new ApiError(404, 'Booking not found')
    if (!ADMIN_CANCELLABLE.includes(booking.status)) throw new ApiError(400, 'Booking cannot be cancelled')
    return prisma.booking.update({ where: { id }, data: { status: 'CANCELLED' }, include: BOOKING_INCLUDE })
}
export const recordCashRefund = async () => { throw new ApiError(501, 'Needs full service file') }
export const getLateReturnStats = async () => ({ count: 0, items: [] })
export const getChangeBikeOptions = async () => ({ bikes: [] })
export const changeBookingBike = async () => { throw new ApiError(501, 'Needs full service file') }
export const previewExtendBooking = async () => { throw new ApiError(501, 'Needs full service file') }
export const extendBooking = async () => { throw new ApiError(501, 'Needs full service file') }
