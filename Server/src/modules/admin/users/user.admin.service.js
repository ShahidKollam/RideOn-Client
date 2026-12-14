import prisma from '../../../config/prisma.js'
import ApiError from '../../../utils/ApiError.js'

const userSelect = {
  id: true,
  email: true,
  name: true,
  studentId: true,
  hostel: true,
  department: true,
  yearOfStudy: true,
  drivingLicenseNumber: true,
  phone: true,
  campusId: true,
  isVerified: true,
  acceptedTerms: true,
  acceptedTermsAt: true,
  onboardingStatus: true,
  createdAt: true,
  updatedAt: true,
  campus: { select: { id: true, name: true, location: true } },
  drivingLicense: {
    select: {
      id: true,
      licenseNumber: true,
      fullName: true,
      status: true,
      expiryDate: true,
      // List responses omit image URLs (fetched on user detail)
    },
  },
}

/** Detail select — includes licence image URLs for authorized staff views */
const userDetailLicenseSelect = {
  id: true,
  licenseNumber: true,
  fullName: true,
  status: true,
  expiryDate: true,
  documentUrl: true,
  documentBackUrl: true,
}

export const listUsers = async (query) => {
  const {
    page = 1,
    limit = 20,
    search,
    campusId,
    isVerified,
    onboardingStatus,
    createdFrom,
    createdTo,
  } = query

  const where = {}
  if (campusId) where.campusId = campusId
  if (typeof isVerified === 'boolean') where.isVerified = isVerified
  if (onboardingStatus) where.onboardingStatus = onboardingStatus
  if (createdFrom || createdTo) {
    where.createdAt = {}
    if (createdFrom) where.createdAt.gte = new Date(createdFrom)
    if (createdTo) where.createdAt.lte = new Date(createdTo)
  }
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
      { studentId: { contains: search, mode: 'insensitive' } },
      { drivingLicenseNumber: { contains: search, mode: 'insensitive' } },
      { drivingLicense: { licenseNumber: { contains: search, mode: 'insensitive' } } },
    ]
  }

  const skip = (page - 1) * limit
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userSelect,
      skip,
      take: limit,
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count({ where }),
  ])

  return {
    items: users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  }
}

export const getUserById = async (id) => {
  const [user, bookingAgg, paidAgg, failedPayments, refundedAgg] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      select: {
        ...userSelect,
        drivingLicense: { select: userDetailLicenseSelect },
        bookings: {
          select: {
            id: true,
            bookingNumber: true,
            status: true,
            paymentStatus: true,
            totalAmount: true,
            pickupAt: true,
            returnAt: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
      },
    }),
    prisma.booking.groupBy({
      by: ['status'],
      where: { userId: id },
      _count: { id: true },
      _sum: { totalAmount: true },
    }),
    prisma.payment.aggregate({
      where: { userId: id, status: 'PAID' },
      _sum: { amount: true },
      _count: { id: true },
    }),
    prisma.payment.count({
      where: { userId: id, status: 'FAILED' },
    }),
    prisma.payment.aggregate({
      where: { userId: id, status: { in: ['REFUNDED', 'PARTIALLY_REFUNDED'] } },
      _sum: { amount: true },
      _count: { id: true },
    }),
  ])

  if (!user) throw new ApiError(404, 'User not found')

  const bookingsByStatus = Object.fromEntries(
    (bookingAgg || []).map((row) => [row.status, { count: row._count.id, amount: row._sum.totalAmount || 0 }])
  )
  const totalBookings = (bookingAgg || []).reduce((sum, row) => sum + row._count.id, 0)
  const totalBookingAmount = (bookingAgg || []).reduce((sum, row) => sum + (row._sum.totalAmount || 0), 0)

  return {
    ...user,
    stats: {
      totalBookings,
      totalBookingAmount,
      bookingsByStatus,
      totalPaidAmount: paidAgg._sum.amount || 0,
      paidPaymentsCount: paidAgg._count.id || 0,
      failedPaymentsCount: failedPayments || 0,
      refundedAmount: refundedAgg._sum.amount || 0,
      refundedPaymentsCount: refundedAgg._count.id || 0,
    },
  }
}

export const updateUser = async (id, data) => {
  const existing = await prisma.user.findUnique({ where: { id } })
  if (!existing) throw new ApiError(404, 'User not found')
  return prisma.user.update({ where: { id }, data, select: userSelect })
}

export const updateUserStatus = async (id, data) => {
  const existing = await prisma.user.findUnique({ where: { id } })
  if (!existing) throw new ApiError(404, 'User not found')
  return prisma.user.update({ where: { id }, data, select: userSelect })
}
