import express from 'express'
import multer from 'multer'
import { validate } from '../../middlewares/validation.middleware.js'
import { uploadLicenseSchema } from './driving-license.validation.js'
import {
    uploadLicenseController,
    updateLicenseController,
    getLicenseController,
    uploadLicenseDocumentsController,
} from './driving-license.controller.js'
import { protect } from '../../middlewares/auth.middleware.js'

const router = express.Router()

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024, files: 2 },
})

router.post('/', protect, validate(uploadLicenseSchema), uploadLicenseController)
router.put('/', protect, validate(uploadLicenseSchema), updateLicenseController)
router.get('/', protect, getLicenseController)

// Front + back licence images (multipart): fields "front" and "back"
router.post(
    '/documents',
    protect,
    upload.fields([
        { name: 'front', maxCount: 1 },
        { name: 'back', maxCount: 1 },
    ]),
    uploadLicenseDocumentsController,
)

export default router
