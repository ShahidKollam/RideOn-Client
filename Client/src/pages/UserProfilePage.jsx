import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
    Building2,
    CalendarDays,
    GraduationCap,
    IdCard,
    ImageIcon,
    Mail,
    MapPin,
    Phone,
    ShieldCheck,
    UserCircle,
    X,
    ZoomIn,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useAuth } from '@/context/AuthContext'
import { getApiErrorMessage } from '@/lib/apiClient'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { getMyProfile } from '@/services/authService'
import { cn } from '@/lib/utils'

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
                <span className="flex size-7 items-center justify-center rounded-full bg-white/90 text-slate-700 opacity-90 transition group-hover:opacity-100">
                    <ZoomIn className="size-3.5" strokeWidth={2.25} />
                </span>
            </div>
        </button>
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

export default function UserProfilePage() {
    useDocumentTitle('My profile')
    const { user } = useAuth()
    const [profile, setProfile] = useState(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [lightbox, setLightbox] = useState({ url: null, label: '' })

    useEffect(() => {
        let active = true
        ;(async () => {
            setLoading(true)
            setError('')
            try {
                const res = await getMyProfile()
                const data = res?.data?.data ?? res?.data ?? null
                if (active) setProfile(data)
            } catch (err) {
                if (active) {
                    setError(getApiErrorMessage(err, 'Could not load profile.'))
                    setProfile(null)
                }
            } finally {
                if (active) setLoading(false)
            }
        })()
        return () => {
            active = false
        }
    }, [])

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
    const campusName =
        source?.campus?.name ||
        (source?.campus?.location
            ? `${source.campus.name || 'Campus'} · ${source.campus.location}`
            : '')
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

    return (
        <div className="relative min-h-screen overflow-hidden bg-slate-50/60 pb-14 pt-24 sm:pt-28 sm:pb-16">
            <div
                className="pointer-events-none absolute -right-16 top-16 size-64 rounded-full bg-rideon-blue/10 blur-3xl"
                aria-hidden
            />

            <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <p className="text-sm font-bold uppercase tracking-[0.16em] text-rideon-green">
                    Account
                </p>
                <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-rideon-dark sm:text-4xl">
                    My <span className="text-rideon-blue">Profile</span>
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
                    Your ride-ready details and licence documents on file with RideOn.
                </p>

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
                                <h2 className="mt-4 text-lg font-extrabold text-rideon-dark">
                                    {name}
                                </h2>
                                {email && (
                                    <p className="mt-1 max-w-full truncate text-sm text-slate-500">
                                        {email}
                                    </p>
                                )}
                                {campusName && (
                                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                                        <MapPin className="size-3.5 text-rideon-blue" />
                                        {source?.campus?.name || campusName}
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
                                    <Field
                                        icon={GraduationCap}
                                        label="Department"
                                        value={department}
                                    />
                                    <Field
                                        icon={CalendarDays}
                                        label="Year of study"
                                        value={yearOfStudy}
                                    />
                                    <Field
                                        icon={IdCard}
                                        label="Driving licence number"
                                        value={licenseNumber}
                                    />
                                    {source?.campus?.location && (
                                        <Field
                                            icon={MapPin}
                                            label="Campus"
                                            value={
                                                source.campus.name
                                                    ? `${source.campus.name}${source.campus.location ? ` · ${source.campus.location}` : ''}`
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
                                        <span className="mt-0.5 block tracking-wide">
                                            {licenseNumber}
                                        </span>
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
                                        No licence photos on file yet. If you just completed signup,
                                        refresh this page after upload finishes. Contact support if
                                        photos are missing.
                                    </p>
                                )}

                                {needsComplete && (
                                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
                                        Finish your profile to add licence number and photos before
                                        booking.
                                        <Link
                                            to="/auth/complete-profile"
                                            className="ml-1 font-bold text-rideon-blue underline-offset-2 hover:underline"
                                        >
                                            Complete profile
                                        </Link>
                                    </div>
                                )}
                            </section>

                            <p className="text-xs leading-5 text-slate-400">
                                Need to update something? Contact support via the Contact page with
                                your booking or student email.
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
