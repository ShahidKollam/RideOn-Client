import prisma from '../../config/prisma.js'
import ApiError from '../../utils/ApiError.js'
import { config } from '../../config/env.js'
import { uploadLicenseImageBuffer } from '../../config/cloudinary.js'

const ALLOWED_MIME = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const MAX_BYTES = 2 * 1024 * 1024 // 2 MB

export const uploadLicense = async (userId, data) => {
    const existing = await prisma.drivingLicense.findUnique({ where: { userId } })
    if (existing) throw new ApiError(409, 'License already uploaded')

    return prisma.drivingLicense.create({
        data: {
            ...data,
            userId,
        },
    })
}

export const updateLicense = async (userId, data) => {
    return prisma.drivingLicense.update({
        where: { userId },
        data,
    })
}

export const getLicense = async (userId) => {
    const license = await prisma.drivingLicense.findUnique({
        where: { userId },
    })
    if (!license) throw new ApiError(404, 'No license found')
    return license
}

function assertImageFile(file, label) {
    if (!file) throw new ApiError(400, `${label} image is required`)
    if (!ALLOWED_MIME.has(file.mimetype)) {
        throw new ApiError(400, `${label} must be a JPG, PNG, or WebP image`)
    }
    if (file.size > MAX_BYTES) {
        throw new ApiError(400, `${label} must be 2 MB or smaller`)
    }
}

/**
 * Upload front + back licence images to Cloudinary and upsert DrivingLicense.
 * Requires the user to already have drivingLicenseNumber (complete-profile first).
 */
export const uploadLicenseDocuments = async (userId, files = {}) => {
    const front = files.front?.[0] || files.front
    const back = files.back?.[0] || files.back

    assertImageFile(front, 'Front')
    assertImageFile(back, 'Back')

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw new ApiError(404, 'User not found')

    const licenseNumber = String(user.drivingLicenseNumber || '').trim().toUpperCase()
    if (!licenseNumber) {
        throw new ApiError(
            400,
            'Complete your profile with a driving licence number before uploading licence images',
        )
    }

    const folder = `${config.cloudinaryLicenseFolder}/${userId}`

    const [frontResult, backResult] = await Promise.all([
        uploadLicenseImageBuffer(front.buffer, { folder, publicId: 'front' }),
        uploadLicenseImageBuffer(back.buffer, { folder, publicId: 'back' }),
    ])

    const documentUrl = frontResult.secure_url || frontResult.public_id
    const documentBackUrl = backResult.secure_url || backResult.public_id

    const existingByUser = await prisma.drivingLicense.findUnique({ where: { userId } })
    const existingByNumber = await prisma.drivingLicense.findUnique({
        where: { licenseNumber },
    })

    if (existingByNumber && existingByNumber.userId !== userId) {
        throw new ApiError(400, 'Driving licence number already registered to another account')
    }

    if (existingByUser) {
        return prisma.drivingLicense.update({
            where: { userId },
            data: {
                licenseNumber,
                fullName: user.name || existingByUser.fullName,
                documentUrl,
                documentBackUrl,
                status: 'PENDING',
            },
        })
    }

    return prisma.drivingLicense.create({
        data: {
            userId,
            licenseNumber,
            fullName: user.name || null,
            documentUrl,
            documentBackUrl,
            status: 'PENDING',
        },
    })
}
