import prisma from '../../config/prisma.js'
import ApiError from '../../utils/ApiError.js'

export const getProfile = async (userId) => {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { campus: true, drivingLicense: true },
    })
    if (!user) throw new ApiError(404, 'User not found')
    return user
}

/**
 * Update editable profile fields only (whitelist).
 * Syncs driving licence number onto DrivingLicense when present.
 */
export const updateProfile = async (userId, data = {}) => {
    const existing = await prisma.user.findUnique({ where: { id: userId } })
    if (!existing) throw new ApiError(404, 'User not found')

    const updateData = {}

    if (data.name !== undefined) updateData.name = String(data.name).trim()
    if (data.phone !== undefined) updateData.phone = String(data.phone).trim()
    if (data.hostel !== undefined) updateData.hostel = data.hostel
    if (data.department !== undefined) updateData.department = data.department
    if (data.studentId !== undefined) updateData.studentId = data.studentId
    if (data.yearOfStudy !== undefined) updateData.yearOfStudy = data.yearOfStudy

    if (data.drivingLicenseNumber !== undefined) {
        const licenseNumber = String(data.drivingLicenseNumber || '')
            .trim()
            .toUpperCase()
        if (!licenseNumber) {
            throw new ApiError(400, 'Driving licence number cannot be empty')
        }

        const taken = await prisma.user.findFirst({
            where: {
                drivingLicenseNumber: licenseNumber,
                id: { not: userId },
            },
        })
        if (taken) throw new ApiError(400, 'Driving licence number already exists')

        const takenOnLicense = await prisma.drivingLicense.findFirst({
            where: {
                licenseNumber,
                userId: { not: userId },
            },
        })
        if (takenOnLicense) {
            throw new ApiError(400, 'Driving licence number already registered to another account')
        }

        updateData.drivingLicenseNumber = licenseNumber
    }

    if (Object.keys(updateData).length === 0) {
        throw new ApiError(400, 'No valid fields to update')
    }

    const user = await prisma.$transaction(async (tx) => {
        const updated = await tx.user.update({
            where: { id: userId },
            data: updateData,
            include: { campus: true, drivingLicense: true },
        })

        if (updateData.drivingLicenseNumber) {
            const licenseNumber = updateData.drivingLicenseNumber
            const existingDl = await tx.drivingLicense.findUnique({ where: { userId } })
            if (existingDl) {
                await tx.drivingLicense.update({
                    where: { userId },
                    data: {
                        licenseNumber,
                        fullName: updated.name || existingDl.fullName,
                    },
                })
            } else {
                await tx.drivingLicense.create({
                    data: {
                        userId,
                        licenseNumber,
                        fullName: updated.name || null,
                        status: 'PENDING',
                    },
                })
            }
        }

        return tx.user.findUnique({
            where: { id: userId },
            include: { campus: true, drivingLicense: true },
        })
    })

    return user
}
