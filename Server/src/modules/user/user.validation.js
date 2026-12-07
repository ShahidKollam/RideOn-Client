import { z } from 'zod'

/** Soft Indian DL check (same rules as complete-profile). */
function isPlausibleIndianDl(raw) {
    const compact = String(raw || '')
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, '')
    if (!compact) return { ok: false, message: 'Driving licence number is required.' }
    if (!/^[A-Z0-9]+$/.test(compact)) {
        return { ok: false, message: 'Use only letters and numbers (spaces and hyphens are fine).' }
    }
    if (compact.length < 8 || compact.length > 20) {
        return {
            ok: false,
            message: 'This does not look like a valid Indian driving licence number. Please check and try again.',
        }
    }
    const modern = /^[A-Z]{2}[0-9]{2}[0-9A-Z]{4,16}$/.test(compact)
    if (modern || (compact.length >= 10 && /[A-Z]/.test(compact) && /\d/.test(compact))) {
        return { ok: true }
    }
    if (compact.length >= 10) return { ok: true }
    return {
        ok: false,
        message: 'This does not look like a common Indian driving licence format. Please double-check the number.',
    }
}

const optionalTrimmed = z
    .string()
    .optional()
    .nullable()
    .transform((v) => {
        if (v === undefined || v === null) return undefined
        const t = String(v).trim()
        return t === '' ? null : t
    })

export const updateProfileSchema = z.object({
    name: z
        .string()
        .min(2, 'Name must be at least 2 characters')
        .max(80)
        .optional(),
    phone: z
        .string()
        .trim()
        .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
        .optional(),
    hostel: optionalTrimmed,
    department: optionalTrimmed,
    studentId: optionalTrimmed,
    yearOfStudy: z
        .union([z.number().int().min(1).max(5), z.string().regex(/^[1-5]$/), z.null()])
        .optional()
        .transform((v) => {
            if (v === undefined) return undefined
            if (v === null || v === '') return null
            const n = typeof v === 'number' ? v : Number.parseInt(String(v), 10)
            return Number.isNaN(n) ? null : n
        }),
    drivingLicenseNumber: z
        .string()
        .min(1)
        .optional()
        .transform((v) => (v === undefined ? undefined : String(v).trim().toUpperCase()))
        .superRefine((val, ctx) => {
            if (val === undefined) return
            const check = isPlausibleIndianDl(val)
            if (!check.ok) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, message: check.message })
            }
        }),
})
