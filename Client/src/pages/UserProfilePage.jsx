import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    Building2,
    CalendarDays,
    GraduationCap,
    IdCard,
    ImageIcon,
    Loader2,
    Mail,
    MapPin,
    Pencil,
    Phone,
    ShieldCheck,
    Upload,
    UserCircle,
    X,
    ZoomIn,
    CheckCircle2,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { getApiErrorMessage } from '@/lib/apiClient'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import {
    getMyProfile,
    updateMyProfile,
    uploadLicenseDocuments,
} from '@/services/authService'
import { cn } from '@/lib/utils'
import departments from '@/data/departments.json'

const HOSTELS = [
    'A Hostel',
    'B Hostel',
    'C Hostel',
    'D Hostel',
    'E Hostel',
    'Ladies Hostel',
    'Mega Hostel',
]
const YEARS = [
    { value: '1', label: '1st Year' },
    { value: '2', label: '2nd Year' },
    { value: '3', label: '3rd Year' },
    { value: '4', label: '4th Year' },
    { value: '5', label: '5th Year' },
]
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp'])
const MAX_IMAGE_BYTES = 2 * 1024 * 1024
const MOBILE_PATTERN = /^[6-9]\d{9}$/

function normalizeLicense(raw) {
    return String(raw || '').trim().toUpperCase()
}

function isPlausibleIndianDl(raw) {
    const compact = normalizeLicense(raw).replace(/[\s-]+/g, '')
    if (!compact) return 'Driving licence number is required.'
    if (!/^[A-Z0-9]+$/.test(compact)) {
        return 'Use only letters and numbers (spaces and hyphens are fine).'
    }
    if (compact.length < 8 || compact.length > 20) {
        return 'This does not look like a valid Indian driving licence number. Please check and try again.'
    }
    const modern = /^[A-Z]{2}[0-9]{2}[0-9A-Z]{4,16}$/.test(compact)
    if (modern || (compact.length >= 10 && /[A-Z]/.test(compact) && /\d/.test(compact))) {
        return null
    }
    if (compact.length >= 10) return null
    return 'This does not look like a common Indian driving licence format. Please double-check the number.'
}

function Field({ icon: Icon, label, value }) {
    return (
        <div className="flex gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rideon-blue/10 text-rideon-blue">
                <Icon className="size-5" strokeWidth={1.9} />
            </span>
            <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                <p className="mt-1 truncate text-sm font-semibold text-rideon-dark">
                    {value || '—'}
                </p>
            </div>
        </div>
    )
}

function LicenseStatusBadge({ status }) {
    const s = String(status || 'PENDING').toUpperCase()
    const styles =
        s === 'APPROVED'
            ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
            : s === 'REJECTED'
              ? 'bg-red-50 text-red-700 ring-red-200'
              : 'bg-amber-50 text-amber-800 ring-amber-200'
    const label =
        s === 'APPROVED' ? 'Verified' : s === 'REJECTED' ? 'Rejected' : 'Pending review'
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset',
                styles,
            )}
        >
            {label}
        </span>
    )
}

function LicenseImageCard({ label, url, onOpen }) {
    const [failed, setFailed] = useState(false)

    if (!url || failed) {
        return (
            <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 text-center">
                <ImageIcon className="size-8 text-slate-300" strokeWidth={1.5} />
                <p className="text-xs font-semibold text-slate-500">{label}</p>
                <p className="text-[11px] text-slate-400">No photo on file</p>
            </div>
        )
    }

    return (
        <button
            type="button"
            onClick={() => onOpen(url, label)}
            className="group relative block w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left shadow-sm transition hover:border-rideon-blue/40 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-rideon-blue/30"
        >
            <img
                src={url}
                alt={label}
                className="h-44 w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                loading="lazy"
                onError={() => setFailed(true)}
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 to-transparent px-3 py-2.5">
                <span className="text-xs font-semibold text-white">{label}</span>
                <span className="flex size-7 items-center justify-center rounded-full bg-white/90 text-slate-700">
                    <ZoomIn className="size-3.5" strokeWidth={2.25} />
                </span>
            </div>
        </button>
    )
}

function EditImageSlot({ id, label, file, previewUrl, existingUrl, error, disabled, onSelect, onClear }) {
    const showPreview = previewUrl || existingUrl
    return (
        <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-rideon-dark">{label}</p>
            <p className="mt-0.5 text-xs text-slate-500">
                {file ? 'New photo selected' : existingUrl ? 'Current photo — replace optional' : 'Optional if already uploaded'}
            </p>
            {!file && !existingUrl ? (
                <label
                    htmlFor={id}
                    className={cn(
                        'mt-3 flex h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-3 text-center transition-colors',
                        error
                            ? 'border-red-400 bg-red-50/50'
                            : 'border-slate-200 bg-slate-50/80 hover:border-rideon-blue/50 hover:bg-rideon-blue/5',
                        disabled && 'pointer-events-none opacity-60',
                    )}
                >
                    <span className="flex size-10 items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-slate-200">
                        <Upload className="size-4 text-rideon-blue" strokeWidth={2.25} />
                    </span>
                    <span className="text-xs font-semibold text-rideon-dark">Tap to upload</span>
                    <span className="text-[11px] text-slate-400">JPG, PNG or WebP · max 2 MB</span>
                    <input
                        id={id}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={disabled}
                        onChange={(e) => {
                            const f = e.target.files?.[0]
                            if (f) onSelect(f)
                            e.target.value = ''
                        }}
                    />
                </label>
            ) : (
                <div className="relative mt-3 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    {showPreview ? (
                        <img src={showPreview} alt={label} className="h-36 w-full object-cover" />
                    ) : (
                        <div className="flex h-36 items-center justify-center">
                            <ImageIcon className="size-8 text-slate-400" />
                        </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-3 py-2">
                        <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-white">
                            {file && <CheckCircle2 className="size-3.5 shrink-0 text-emerald-300" />}
                            <span className="truncate">{file ? file.name : 'On file'}</span>
                        </span>
                        <div className="flex shrink-0 gap-1.5">
                            <label
                                htmlFor={id}
                                className="flex size-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-slate-700 hover:bg-white"
                                title="Replace"
                            >
                                <Upload className="size-3.5" strokeWidth={2.25} />
                                <input
                                    id={id}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    className="sr-only"
                                    disabled={disabled}
                                    onChange={(e) => {
                                        const f = e.target.files?.[0]
                                        if (f) onSelect(f)
                                        e.target.value = ''
                                    }}
                                />
                            </label>
                            {file && (
                                <button
                                    type="button"
                                    onClick={onClear}
                                    disabled={disabled}
                                    className="flex size-7 items-center justify-center rounded-full bg-white/90 text-slate-700 hover:bg-white"
                                    aria-label={`Clear ${label}`}
                                >
                                    <X className="size-3.5" strokeWidth={2.5} />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}
            {error && <p className="mt-2 text-sm font-medium text-red-600">{error}</p>}
        </div>
    )
}

function ImageLightbox({ url, label, onClose }) {
    useEffect(() => {
        const onKey = (e) => {
            if (e.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', onKey)
        const prev = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.removeEventListener('keydown', onKey)
            document.body.style.overflow = prev
        }
    }, [onClose])

    if (!url) return null

    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={label || 'Licence photo'}
            onClick={onClose}
        >
            <button
                type="button"
                onClick={onClose}
                className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/95 text-slate-800 shadow"
                aria-label="Close"
            >
                <X className="size-5" strokeWidth={2.25} />
            </button>
            <div
                className="relative max-h-[90vh] max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                {label && (
                    <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-rideon-dark">
                        {label}
                    </p>
                )}
                <img
                    src={url}
                    alt={label || 'Licence'}
                    className="max-h-[min(80vh,720px)] w-full object-contain bg-slate-900"
                />
            </div>
        </div>
    )
}

function profileToForm(source) {
    const year = source?.yearOfStudy
    return {
        name: source?.name || '',
        phone: source?.phone || '',
        studentId: source?.studentId || '',
        hostel: source?.hostel || '',
        department: source?.department || '',
        yearOfStudy: year != null && year !== '' ? String(year) : '',
        licenseNumber:
            source?.drivingLicenseNumber ||
            source?.drivingLicense?.licenseNumber ||
            '',
        frontFile: null,
        backFile: null,
        frontPreview: null,
        backPreview: null,
    }
}

export default function UserProfilePage() {
    useDocumentTitle('My profile')
    const { user, updateUser } = useAuth()
    const { showToast } = useToast()
    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [editing, setEditing] = useState(false)
    const [saving, setSaving] = useState(false)
    const [form, setForm] = useState(null)
    const [formErrors, setFormErrors] = useState({})
    const [lightbox, setLightbox] = useState({ url: null, label: '' })

    const loadProfile = useCallback(async () => {
        setLoading(true)
        setError('')
        try {
            const res = await getMyProfile()
            const data = res?.data?.data ?? res?.data ?? null
            setProfile(data)
            if (data && updateUser) {
                updateUser({ ...user, ...data })
            }
        } catch (err) {
            setError(getApiErrorMessage(err, 'Could not load profile.'))
            setProfile(null)
        } finally {
            setLoading(false)
        }
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        loadProfile()
    }, [loadProfile])

    const source = profile || user || {}
    const name = source?.name || source?.fullName || 'Rider'
    const email = source?.email || ''
    const phone = source?.phone || source?.mobileNumber || source?.mobile || ''
    const hostel = source?.hostel || ''
    const department = source?.department || ''
    const yearOfStudy =
        source?.yearOfStudy != null && source?.yearOfStudy !== ''
            ? String(source.yearOfStudy)
            : ''
    const studentId = source?.studentId || source?.collegeId || ''
    const campusName = source?.campus?.name || ''
    const licenseNumber =
        source?.drivingLicenseNumber ||
        source?.drivingLicense?.licenseNumber ||
        source?.licenseNumber ||
        ''
    const dl = source?.drivingLicense || null
    const frontUrl = dl?.documentUrl || null
    const backUrl = dl?.documentBackUrl || null
    const licenseStatus = dl?.status || null
    const onboarding = source?.onboardingStatus || user?.onboardingStatus || ''
    const needsComplete = onboarding === 'EMAIL_VERIFIED' || onboarding === 'SIGNED_UP'
    const hasAnyLicenseImage = Boolean(frontUrl || backUrl)

    const startEdit = () => {
        if (form?.frontPreview) URL.revokeObjectURL(form.frontPreview)
        if (form?.backPreview) URL.revokeObjectURL(form.backPreview)
        setForm(profileToForm(source))
        setFormErrors({})
        setEditing(true)
    }

    const cancelEdit = () => {
        if (form?.frontPreview) URL.revokeObjectURL(form.frontPreview)
        if (form?.backPreview) URL.revokeObjectURL(form.backPreview)
        setForm(null)
        setFormErrors({})
        setEditing(false)
    }

    const setField = (key, value) => {
        if (key === 'frontFile' || key === 'backFile') {
            const previewKey = key === 'frontFile' ? 'frontPreview' : 'backPreview'
            setForm((prev) => {
                if (!prev) return prev
                if (prev[previewKey]) URL.revokeObjectURL(prev[previewKey])
                const preview = value ? URL.createObjectURL(value) : null
                return { ...prev, [key]: value, [previewKey]: preview }
            })
            setFormErrors((prev) => {
                if (!prev[key]) return prev
                const next = { ...prev }
                delete next[key]
                return next
            })
            return
        }
        setForm((prev) => (prev ? { ...prev, [key]: value } : prev))
        setFormErrors((prev) => {
            if (!prev[key]) return prev
            const next = { ...prev }
            delete next[key]
            return next
        })
    }

    const validateForm = (values) => {
        const errors = {}
        if (!values.name?.trim() || values.name.trim().length < 2) {
            errors.name = 'Name must be at least 2 characters.'
        }
        if (!values.phone?.trim()) {
            errors.phone = 'Mobile number is required.'
        } else if (!MOBILE_PATTERN.test(values.phone.trim())) {
            errors.phone = 'Enter a valid 10-digit Indian mobile number.'
        }
        const licErr = isPlausibleIndianDl(values.licenseNumber)
        if (licErr) errors.licenseNumber = licErr

        const needImages = !frontUrl || !backUrl
        if (needImages) {
            if (!values.frontFile && !frontUrl) {
                errors.frontFile = 'Front of licence is required.'
            }
            if (!values.backFile && !backUrl) {
                errors.backFile = 'Back of licence is required.'
            }
        }
        if (values.frontFile) {
            if (!ALLOWED_IMAGE_TYPES.has(values.frontFile.type)) {
                errors.frontFile = 'Front must be JPG, PNG, or WebP.'
            } else if (values.frontFile.size > MAX_IMAGE_BYTES) {
                errors.frontFile = 'Front must be 2 MB or smaller.'
            }
        }
        if (values.backFile) {
            if (!ALLOWED_IMAGE_TYPES.has(values.backFile.type)) {
                errors.backFile = 'Back must be JPG, PNG, or WebP.'
            } else if (values.backFile.size > MAX_IMAGE_BYTES) {
                errors.backFile = 'Back must be 2 MB or smaller.'
            }
        }
        if (values.frontFile || values.backFile) {
            if ((values.frontFile && !values.backFile) || (values.backFile && !values.frontFile)) {
                if (values.frontFile && !values.backFile) {
                    errors.backFile = 'Please select both front and back when updating photos.'
                }
                if (values.backFile && !values.frontFile) {
                    errors.frontFile = 'Please select both front and back when updating photos.'
                }
            }
        }
        return errors
    }

    const handleSave = async (e) => {
        e.preventDefault()
        if (!form) return
        const errors = validateForm(form)
        setFormErrors(errors)
        if (Object.keys(errors).length > 0) {
            showToast({
                type: 'error',
                title: 'Please fix the errors',
                description: 'Some fields are missing or invalid.',
            })
            return
        }

        setSaving(true)
        try {
            const payload = {
                name: form.name.trim(),
                phone: form.phone.trim(),
                drivingLicenseNumber: normalizeLicense(form.licenseNumber),
            }
            if (form.hostel) payload.hostel = form.hostel
            else payload.hostel = null
            if (form.department) payload.department = form.department
            else payload.department = null
            if (form.studentId) payload.studentId = form.studentId.trim()
            else payload.studentId = null
            if (form.yearOfStudy) payload.yearOfStudy = Number.parseInt(form.yearOfStudy, 10)
            else payload.yearOfStudy = null

            const res = await updateMyProfile(payload)
            let updated = res?.data?.data ?? res?.data ?? null

            if (form.frontFile && form.backFile) {
                await uploadLicenseDocuments({
                    front: form.frontFile,
                    back: form.backFile,
                })
                const refresh = await getMyProfile()
                updated = refresh?.data?.data ?? refresh?.data ?? updated
            }

            setProfile(updated)
            if (updated && updateUser) {
                updateUser({ ...user, ...updated })
            }

            if (form.frontPreview) URL.revokeObjectURL(form.frontPreview)
            if (form.backPreview) URL.revokeObjectURL(form.backPreview)
            setForm(null)
            setEditing(false)

            showToast({
                type: 'success',
                title: 'Profile updated',
                description: 'Your details were saved successfully.',
            })
        } catch (err) {
            showToast({
                type: 'error',
                title: 'Could not update profile',
                description: getApiErrorMessage(err, 'Please try again.'),
            })
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="relative min-h-screen overflow-hidden bg-slate-50/60 pb-14 pt-24 sm:pt-28 sm:pb-16">
            <div
                className="pointer-events-none absolute -right-16 top-16 size-64 rounded-full bg-rideon-blue/10 blur-3xl"
                aria-hidden
            />

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-sm font-bold uppercase tracking-[0.16em] text-rideon-green">
                            Account
                        </p>
                        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-rideon-dark sm:text-4xl">
                            My <span className="text-rideon-blue">Profile</span>
                        </h1>
                        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
                            Your ride-ready details and licence documents on file with RideOn.
                        </p>
                    </div>
                    {!loading && !needsComplete && !editing && (
                        <Button
                            type="button"
                            onClick={startEdit}
                            className="bg-rideon-blue text-white shadow-sm hover:bg-rideon-blue/90"
                        >
                            <Pencil className="size-4" strokeWidth={2.25} />
                            Edit profile
                        </Button>
                    )}
                </div>

                {loading && (
                    <div className="mt-10 grid gap-6 lg:grid-cols-[280px_1fr]">
                        <div className="h-64 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-slate-100" />
                        <div className="h-80 animate-pulse rounded-2xl bg-white shadow-sm ring-1 ring-slate-100" />
                    </div>
                )}

                {!loading && error && (
                    <div className="mt-8 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {!loading && (
                    <div className="mt-8 grid gap-6 lg:grid-cols-[280px_1fr] lg:items-start">
                        <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:p-6">
                            <div className="flex flex-col items-center text-center">
                                <span className="flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-rideon-blue/15 to-rideon-green/15 text-rideon-blue ring-4 ring-white shadow-inner">
                                    <UserCircle className="size-12" strokeWidth={1.25} />
                                </span>
                                <h2 className="mt-4 text-lg font-extrabold text-rideon-dark">{name}</h2>
                                {email && (
                                    <p className="mt-1 max-w-full truncate text-sm text-slate-500">
                                        {email}
                                    </p>
                                )}
                                {campusName && (
                                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                                        <MapPin className="size-3.5 text-rideon-blue" />
                                        {campusName}
                                    </p>
                                )}
                            </div>

                            <div className="mt-6 space-y-2">
                                <Button className="w-full bg-rideon-blue text-white" asChild>
                                    <Link to="/bookings">
                                        <CalendarDays className="size-4" />
                                        My bookings
                                    </Link>
                                </Button>
                                <Button
                                    variant="outline"
                                    className="w-full border-rideon-blue text-rideon-blue"
                                    asChild
                                >
                                    <Link to="/booking">Book a ride</Link>
                                </Button>
                                {needsComplete && (
                                    <Button variant="outline" className="w-full" asChild>
                                        <Link to="/auth/complete-profile">Complete profile</Link>
                                    </Button>
                                )}
                            </div>
                        </aside>

                        <div className="space-y-6">
                            {editing && form ? (
                                <form
                                    onSubmit={handleSave}
                                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:p-6"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <h3 className="text-base font-extrabold text-rideon-dark">
                                                Edit profile
                                            </h3>
                                            <p className="mt-1 text-sm text-slate-500">
                                                Update your details and licence photos. Email cannot be changed here.
                                            </p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={cancelEdit}
                                            disabled={saving}
                                            className="text-sm font-semibold text-slate-500 hover:text-rideon-dark"
                                        >
                                            Cancel
                                        </button>
                                    </div>

                                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                                        <div className="sm:col-span-2">
                                            <label htmlFor="edit-name" className="block text-sm font-bold text-rideon-dark">
                                                Full name <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                id="edit-name"
                                                value={form.name}
                                                onChange={(e) => setField('name', e.target.value)}
                                                className={cn(
                                                    'mt-2 h-11 w-full rounded-lg border bg-white px-3 text-sm outline-none focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15',
                                                    formErrors.name ? 'border-red-500' : 'border-slate-300',
                                                )}
                                            />
                                            {formErrors.name && (
                                                <p className="mt-1 text-sm text-red-600">{formErrors.name}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="edit-phone" className="block text-sm font-bold text-rideon-dark">
                                                Mobile <span className="text-red-500">*</span>
                                            </label>
                                            <div
                                                className={cn(
                                                    'mt-2 flex h-11 overflow-hidden rounded-lg border bg-white focus-within:border-rideon-blue focus-within:ring-2 focus-within:ring-rideon-blue/15',
                                                    formErrors.phone ? 'border-red-500' : 'border-slate-300',
                                                )}
                                            >
                                                <span className="flex w-14 items-center justify-center border-r border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
                                                    +91
                                                </span>
                                                <input
                                                    id="edit-phone"
                                                    inputMode="numeric"
                                                    value={form.phone}
                                                    onChange={(e) => setField('phone', e.target.value.replace(/\D/g, '').slice(0, 10))}
                                                    className="h-full w-full border-0 bg-transparent px-3 text-sm outline-none"
                                                    placeholder="10-digit number"
                                                />
                                            </div>
                                            {formErrors.phone && (
                                                <p className="mt-1 text-sm text-red-600">{formErrors.phone}</p>
                                            )}
                                        </div>

                                        <div>
                                            <label htmlFor="edit-studentId" className="block text-sm font-bold text-rideon-dark">
                                                Student ID <span className="font-normal text-slate-400">(optional)</span>
                                            </label>
                                            <input
                                                id="edit-studentId"
                                                value={form.studentId}
                                                onChange={(e) => setField('studentId', e.target.value)}
                                                className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15"
                                            />
                                        </div>

                                        <div>
                                            <label htmlFor="edit-hostel" className="block text-sm font-bold text-rideon-dark">
                                                Hostel <span className="font-normal text-slate-400">(optional)</span>
                                            </label>
                                            <select
                                                id="edit-hostel"
                                                value={form.hostel}
                                                onChange={(e) => setField('hostel', e.target.value)}
                                                className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15"
                                            >
                                                <option value="">Select hostel</option>
                                                {HOSTELS.map((h) => (
                                                    <option key={h} value={h}>
                                                        {h}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label htmlFor="edit-department" className="block text-sm font-bold text-rideon-dark">
                                                Department <span className="font-normal text-slate-400">(optional)</span>
                                            </label>
                                            <select
                                                id="edit-department"
                                                value={form.department}
                                                onChange={(e) => setField('department', e.target.value)}
                                                className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15"
                                            >
                                                <option value="">Select department</option>
                                                {departments.map((d) => (
                                                    <option key={d} value={d}>
                                                        {d}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label htmlFor="edit-year" className="block text-sm font-bold text-rideon-dark">
                                                Year of study <span className="font-normal text-slate-400">(optional)</span>
                                            </label>
                                            <select
                                                id="edit-year"
                                                value={form.yearOfStudy}
                                                onChange={(e) => setField('yearOfStudy', e.target.value)}
                                                className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15"
                                            >
                                                <option value="">Select year</option>
                                                {YEARS.map((y) => (
                                                    <option key={y.value} value={y.value}>
                                                        {y.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="sm:col-span-2">
                                            <label htmlFor="edit-license" className="block text-sm font-bold text-rideon-dark">
                                                Driving licence number <span className="text-red-500">*</span>
                                            </label>
                                            <input
                                                id="edit-license"
                                                value={form.licenseNumber}
                                                onChange={(e) => setField('licenseNumber', e.target.value.toUpperCase())}
                                                className={cn(
                                                    'mt-2 h-11 w-full rounded-lg border bg-white px-3 text-sm outline-none focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15',
                                                    formErrors.licenseNumber ? 'border-red-500' : 'border-slate-300',
                                                )}
                                                placeholder="e.g. KL01 20201234567"
                                            />
                                            {formErrors.licenseNumber && (
                                                <p className="mt-1 text-sm text-red-600">{formErrors.licenseNumber}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-6 border-t border-slate-100 pt-5">
                                        <h4 className="text-sm font-extrabold text-rideon-dark">Licence photos</h4>
                                        <p className="mt-1 text-xs text-slate-500">
                                            To replace photos, select <strong>both</strong> front and back (JPG, PNG or WebP, max 2 MB each).
                                        </p>
                                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                            <EditImageSlot
                                                id="edit-front"
                                                label="Front of licence"
                                                file={form.frontFile}
                                                previewUrl={form.frontPreview}
                                                existingUrl={frontUrl}
                                                error={formErrors.frontFile}
                                                disabled={saving}
                                                onSelect={(f) => setField('frontFile', f)}
                                                onClear={() => setField('frontFile', null)}
                                            />
                                            <EditImageSlot
                                                id="edit-back"
                                                label="Back of licence"
                                                file={form.backFile}
                                                previewUrl={form.backPreview}
                                                existingUrl={backUrl}
                                                error={formErrors.backFile}
                                                disabled={saving}
                                                onSelect={(f) => setField('backFile', f)}
                                                onClear={() => setField('backFile', null)}
                                            />
                                        </div>
                                    </div>

                                    <div className="mt-6 flex flex-wrap gap-3">
                                        <Button
                                            type="submit"
                                            disabled={saving}
                                            className="min-w-[140px] bg-rideon-green text-white hover:bg-rideon-green/90"
                                        >
                                            {saving ? (
                                                <>
                                                    <Loader2 className="size-4 animate-spin" />
                                                    Saving...
                                                </>
                                            ) : (
                                                'Save changes'
                                            )}
                                        </Button>
                                        <Button type="button" variant="outline" disabled={saving} onClick={cancelEdit}>
                                            Cancel
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <>
                                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:p-6">
                                        <h3 className="text-base font-extrabold text-rideon-dark">
                                            Account details
                                        </h3>
                                        <p className="mt-1 text-sm text-slate-500">
                                            Information on file for verification and campus rentals.
                                        </p>
                                        <div className="mt-5 grid gap-3 sm:grid-cols-2">
                                            <Field icon={Mail} label="Email" value={email} />
                                            <Field icon={Phone} label="Mobile" value={phone} />
                                            <Field icon={IdCard} label="Student ID" value={studentId} />
                                            <Field icon={Building2} label="Hostel" value={hostel} />
                                            <Field icon={GraduationCap} label="Department" value={department} />
                                            <Field icon={CalendarDays} label="Year of study" value={yearOfStudy} />
                                            <Field icon={IdCard} label="Driving licence number" value={licenseNumber} />
                                            {source?.campus?.location && (
                                                <Field
                                                    icon={MapPin}
                                                    label="Campus"
                                                    value={
                                                        source.campus.name
                                                            ? `${source.campus.name} · ${source.campus.location}`
                                                            : source.campus.location
                                                    }
                                                />
                                            )}
                                        </div>
                                    </section>

                                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,0.04)] sm:p-6">
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <h3 className="flex items-center gap-2 text-base font-extrabold text-rideon-dark">
                                                    <ShieldCheck
                                                        className="size-5 text-rideon-green"
                                                        strokeWidth={2.25}
                                                    />
                                                    Driving licence
                                                </h3>
                                                <p className="mt-1 text-sm text-slate-500">
                                                    Front and back photos used for pickup verification.
                                                </p>
                                            </div>
                                            {licenseStatus && <LicenseStatusBadge status={licenseStatus} />}
                                        </div>

                                        {licenseNumber && (
                                            <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-rideon-dark ring-1 ring-slate-100">
                                                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Number
                                                </span>
                                                <span className="mt-0.5 block tracking-wide">{licenseNumber}</span>
                                            </p>
                                        )}

                                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                                            <LicenseImageCard
                                                label="Front of licence"
                                                url={frontUrl}
                                                onOpen={(url, label) => setLightbox({ url, label })}
                                            />
                                            <LicenseImageCard
                                                label="Back of licence"
                                                url={backUrl}
                                                onOpen={(url, label) => setLightbox({ url, label })}
                                            />
                                        </div>

                                        {!hasAnyLicenseImage && !needsComplete && (
                                            <p className="mt-4 text-sm text-slate-500">
                                                No licence photos on file yet. Use Edit profile to upload them.
                                            </p>
                                        )}

                                        {needsComplete && (
                                            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                                                Finish your profile to add licence number and photos before booking.
                                                <Link
                                                    to="/auth/complete-profile"
                                                    className="ml-1 font-bold text-rideon-blue underline-offset-2 hover:underline"
                                                >
                                                    Complete profile
                                                </Link>
                                            </div>
                                        )}
                                    </section>
                                </>
                            )}

                            <p className="text-xs leading-5 text-slate-400">
                                Email is managed via your login link and cannot be changed here. For other account
                                issues, contact support via the Contact page.
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {lightbox.url && (
                <ImageLightbox
                    url={lightbox.url}
                    label={lightbox.label}
                    onClose={() => setLightbox({ url: null, label: '' })}
                />
            )}
        </div>
    )
}
