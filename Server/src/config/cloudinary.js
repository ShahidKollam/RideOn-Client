import { v2 as cloudinary } from 'cloudinary'
import { config } from './env.js'
import ApiError from '../utils/ApiError.js'

let configured = false

export function ensureCloudinaryConfigured() {
    if (configured) return

    const { cloudinaryCloudName, cloudinaryApiKey, cloudinaryApiSecret } = config
    if (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret) {
        throw new ApiError(
            503,
            'Image upload is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET on the server.',
        )
    }

    cloudinary.config({
        cloud_name: cloudinaryCloudName,
        api_key: cloudinaryApiKey,
        api_secret: cloudinaryApiSecret,
        secure: true,
    })
    configured = true
}

/**
 * Upload a buffer to Cloudinary under the licence folder.
 * @param {Buffer} buffer
 * @param {{ folder: string, publicId: string }} options
 */
export async function uploadLicenseImageBuffer(buffer, { folder, publicId }) {
    ensureCloudinaryConfigured()

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder,
                public_id: publicId,
                resource_type: 'image',
                overwrite: true,
                invalidate: true,
                transformation: [{ quality: 'auto:good', fetch_format: 'auto' }],
            },
            (error, result) => {
                if (error) {
                    reject(new ApiError(500, `Cloudinary upload failed: ${error.message}`))
                    return
                }
                resolve(result)
            },
        )
        stream.end(buffer)
    })
}

export { cloudinary }
