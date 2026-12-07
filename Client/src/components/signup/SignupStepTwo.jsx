import { useEffect, useState } from 'react'
import { ChevronDown, Lock, Upload, ImageIcon, X, CheckCircle2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import departments from '@/data/departments.json'

const hostels = [
    'A Hostel',
    'B Hostel',
    'C Hostel',
    'D Hostel',
    'E Hostel',
    'Ladies Hostel',
    'Mega Hostel',
]

const years = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year']

function LicenseImageSlot({
    id,
    label,
    hint,
    file,
    previewUrl,
    error,
    disabled,
    onSelect,
    onClear,
}) {
    return (
        <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-rideon-dark">
                {label} <span className="text-red-500">*</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-500">{hint}</p>

            {!file ? (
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
                    {previewUrl ? (
                        <img
                            src={previewUrl}
                            alt={label}
                            className="h-36 w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-36 items-center justify-center">
                            <ImageIcon className="size-8 text-slate-400" />
                        </div>
                    )}
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent px-3 py-2">
                        <span className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-white">
                            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-300" />
                            <span className="truncate">{file.name}</span>
                        </span>
                        <button
                            type="button"
                            onClick={onClear}
                            disabled={disabled}
                            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white/90 text-slate-700 hover:bg-white"
                            aria-label={`Remove ${label}`}
                        >
                            <X className="size-3.5" strokeWidth={2.5} />
                        </button>
                    </div>
                </div>
            )}

            {error && (
                <p className="mt-2 text-sm font-medium text-red-600">{error}</p>
            )}
        </div>
    )
}

export default function SignupStepTwo({
    values,
    errors,
    unlocked,
    loading = false,
    onChange,
    onSubmit,
    submitLabel = 'Complete Profile',
}) {
    const [deptOpen, setDeptOpen] = useState(false)

    useEffect(() => {
        if (!deptOpen) return

        const prevOverflow = document.body.style.overflow
        const prevTouch = document.body.style.touchAction

        document.body.style.overflow = 'hidden'
        document.body.style.touchAction = 'none'

        return () => {
            document.body.style.overflow = prevOverflow
            document.body.style.touchAction = prevTouch
        }
    }, [deptOpen])

    const selectDepartment = (department) => {
        onChange('department', department)
        setDeptOpen(false)
    }

    return (
        <section
            className={cn(
                'rounded-xl border border-slate-200 bg-white px-5 py-6 shadow-[0_10px_35px_rgba(15,23,42,0.08)] transition-all duration-500 sm:px-8 lg:grid lg:grid-cols-[260px_1fr] lg:gap-12 lg:px-8 lg:py-12',
                !unlocked && 'opacity-65',
            )}
        >
            <div className="hidden lg:block">
                <p className="text-sm font-bold text-rideon-blue">Step 3</p>
                <h2 className="mt-2 text-lg font-extrabold text-rideon-dark sm:text-xl">
                    Complete Your Profile
                </h2>
                <p className="mt-3 max-w-[14rem] text-sm leading-6 text-slate-500">
                    Phone and driving licence are required. Student details are optional.
                </p>
            </div>

            <form onSubmit={onSubmit} className="mt-2 space-y-5 lg:mt-0">
                <fieldset
                    disabled={!unlocked}
                    className="space-y-5 disabled:pointer-events-none"
                >
                    <div>
                        <label
                            htmlFor="mobileNumber"
                            className="block text-sm font-bold text-rideon-dark"
                        >
                            Mobile Number <span className="text-red-500">*</span>
                        </label>

                        <div
                            className={cn(
                                'mt-3 flex h-12 overflow-hidden rounded-lg border bg-white transition-colors focus-within:border-rideon-blue focus-within:ring-2 focus-within:ring-rideon-blue/15',
                                errors.mobileNumber
                                    ? 'border-red-500 ring-2 ring-red-500/15'
                                    : 'border-slate-300',
                            )}
                        >
                            <div className="flex w-20 shrink-0 items-center justify-center border-r border-slate-200 bg-slate-50 text-sm font-bold text-rideon-dark">
                                +91
                            </div>

                            <input
                                id="mobileNumber"
                                name="mobileNumber"
                                type="tel"
                                inputMode="numeric"
                                value={values.mobileNumber}
                                onChange={(event) =>
                                    onChange(
                                        'mobileNumber',
                                        event.target.value,
                                    )
                                }
                                aria-invalid={Boolean(errors.mobileNumber)}
                                aria-describedby={
                                    errors.mobileNumber
                                        ? 'mobileNumber-error'
                                        : undefined
                                }
                                className="h-full w-full border-0 bg-transparent px-4 text-sm text-rideon-dark outline-none placeholder:text-slate-400"
                                placeholder="10-digit mobile number"
                                autoComplete="tel"
                            />
                        </div>

                        {errors.mobileNumber && (
                            <p
                                id="mobileNumber-error"
                                className="mt-2 text-sm font-medium text-red-600"
                            >
                                {errors.mobileNumber}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="hostel"
                            className="block text-sm font-bold text-rideon-dark"
                        >
                            Hostel <span className="font-normal text-slate-400">(optional)</span>
                        </label>

                        <select
                            id="hostel"
                            name="hostel"
                            value={values.hostel}
                            onChange={(event) =>
                                onChange('hostel', event.target.value)
                            }
                            aria-invalid={Boolean(errors.hostel)}
                            aria-describedby={
                                errors.hostel ? 'hostel-error' : undefined
                            }
                            className={cn(
                                'mt-3 h-12 w-full rounded-lg border bg-white px-4 text-sm text-rideon-dark outline-none transition-colors focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15',
                                errors.hostel
                                    ? 'border-red-500 ring-2 ring-red-500/15'
                                    : 'border-slate-300',
                            )}
                        >
                            <option value="">Select your hostel</option>

                            {hostels.map((hostel) => (
                                <option key={hostel} value={hostel}>
                                    {hostel}
                                </option>
                            ))}
                        </select>

                        {errors.hostel && (
                            <p
                                id="hostel-error"
                                className="mt-2 text-sm font-medium text-red-600"
                            >
                                {errors.hostel}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="department"
                            className="block text-sm font-bold text-rideon-dark"
                        >
                            Department <span className="font-normal text-slate-400">(optional)</span>
                        </label>

                        <select
                            id="department"
                            name="department"
                            value={values.department}
                            onChange={(event) =>
                                onChange('department', event.target.value)
                            }
                            aria-invalid={Boolean(errors.department)}
                            aria-describedby={
                                errors.department
                                    ? 'department-error'
                                    : undefined
                            }
                            className={cn(
                                'mt-3 hidden h-12 w-full rounded-lg border bg-white px-4 text-sm text-rideon-dark outline-none transition-colors focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15 sm:block',
                                errors.department
                                    ? 'border-red-500 ring-2 ring-red-500/15'
                                    : 'border-slate-300',
                            )}
                        >
                            <option value="">
                                Select your department
                            </option>

                            {departments.map((department) => (
                                <option key={department} value={department}>
                                    {department}
                                </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            id="department-mobile-trigger"
                            onClick={() =>
                                unlocked && setDeptOpen(true)
                            }
                            aria-haspopup="dialog"
                            aria-expanded={deptOpen}
                            aria-invalid={Boolean(errors.department)}
                            aria-describedby={
                                errors.department
                                    ? 'department-error'
                                    : undefined
                            }
                            className={cn(
                                'mt-3 flex h-12 w-full items-center justify-between rounded-lg border bg-white px-4 text-left text-sm outline-none transition-colors sm:hidden',
                                errors.department
                                    ? 'border-red-500 ring-2 ring-red-500/15'
                                    : 'border-slate-300',
                                values.department
                                    ? 'text-rideon-dark'
                                    : 'text-slate-400',
                            )}
                        >
                            <span className="truncate">
                                {values.department ||
                                    'Select your department'}
                            </span>

                            <ChevronDown
                                className="size-4 shrink-0 text-slate-400"
                                strokeWidth={2}
                            />
                        </button>

                        {errors.department && (
                            <p
                                id="department-error"
                                className="mt-2 text-sm font-medium text-red-600"
                            >
                                {errors.department}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="yearOfStudy"
                            className="block text-sm font-bold text-rideon-dark"
                        >
                            Year of Study <span className="font-normal text-slate-400">(optional)</span>
                        </label>

                        <select
                            id="yearOfStudy"
                            name="yearOfStudy"
                            value={values.yearOfStudy}
                            onChange={(event) =>
                                onChange(
                                    'yearOfStudy',
                                    event.target.value,
                                )
                            }
                            aria-invalid={Boolean(errors.yearOfStudy)}
                            aria-describedby={
                                errors.yearOfStudy
                                    ? 'yearOfStudy-error'
                                    : undefined
                            }
                            className={cn(
                                'mt-3 h-12 w-full rounded-lg border bg-white px-4 text-sm text-rideon-dark outline-none transition-colors focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15',
                                errors.yearOfStudy
                                    ? 'border-red-500 ring-2 ring-red-500/15'
                                    : 'border-slate-300',
                            )}
                        >
                            <option value="">Select your year</option>

                            {years.map((year) => (
                                <option key={year} value={year}>
                                    {year}
                                </option>
                            ))}
                        </select>

                        {errors.yearOfStudy && (
                            <p
                                id="yearOfStudy-error"
                                className="mt-2 text-sm font-medium text-red-600"
                            >
                                {errors.yearOfStudy}
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="licenseNumber"
                            className="block text-sm font-bold text-rideon-dark"
                        >
                            Driving Licence Number <span className="text-red-500">*</span>
                        </label>

                        <input
                            id="licenseNumber"
                            name="licenseNumber"
                            type="text"
                            value={values.licenseNumber}
                            onChange={(event) =>
                                onChange(
                                    'licenseNumber',
                                    event.target.value.toUpperCase(),
                                )
                            }
                            aria-invalid={Boolean(errors.licenseNumber)}
                            aria-describedby={
                                errors.licenseNumber
                                    ? 'licenseNumber-error'
                                    : undefined
                            }
                            className={cn(
                                'mt-3 h-12 w-full rounded-lg border bg-white px-4 text-sm text-rideon-dark outline-none transition-colors focus:border-rideon-blue focus:ring-2 focus:ring-rideon-blue/15',
                                errors.licenseNumber
                                    ? 'border-red-500 ring-2 ring-red-500/15'
                                    : 'border-slate-300',
                            )}
                            placeholder="e.g. KL01 20201234567"
                            autoComplete="off"
                        />

                        {errors.licenseNumber && (
                            <p
                                id="licenseNumber-error"
                                className="mt-2 text-sm font-medium text-red-600"
                            >
                                {errors.licenseNumber}
                            </p>
                        )}
                        <p className="mt-1.5 text-xs text-slate-500">
                            Format check only — this does not verify that the licence is genuine or valid for two-wheelers.
                        </p>

                        <div
                            role="note"
                            className="mt-3 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm leading-5 text-amber-950"
                        >
                            <span
                                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 text-xs font-bold text-amber-900"
                                aria-hidden="true"
                            >
                                !
                            </span>
                            <div>
                                <p className="font-semibold text-amber-950">
                                    Learner's licence not accepted
                                </p>
                                <p className="mt-0.5 text-amber-900/90">
                                    Only a full (approved) driving licence can be used to book.
                                    Learner / provisional licences are not valid for RideOn rentals.
                                </p>
                            </div>
                        </div>

                        <div className="mt-5">
                            <p className="text-sm font-bold text-rideon-dark">
                                Licence photos <span className="text-red-500">*</span>
                            </p>
                            <p className="mt-1 text-xs leading-5 text-slate-500">
                                Upload a clear photo of the <strong className="font-semibold text-slate-600">front</strong> and{' '}
                                <strong className="font-semibold text-slate-600">back</strong> of your driving licence.
                                Make sure the number and your name are readable.
                            </p>
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                                <LicenseImageSlot
                                    id="licenseFront"
                                    label="Front of licence"
                                    hint="Photo side with your portrait"
                                    file={values.licenseFrontFile}
                                    previewUrl={values.licenseFrontPreview}
                                    error={errors.licenseFrontFile}
                                    disabled={!unlocked}
                                    onSelect={(file) => onChange('licenseFrontFile', file)}
                                    onClear={() => onChange('licenseFrontFile', null)}
                                />
                                <LicenseImageSlot
                                    id="licenseBack"
                                    label="Back of licence"
                                    hint="Reverse side of the card"
                                    file={values.licenseBackFile}
                                    previewUrl={values.licenseBackPreview}
                                    error={errors.licenseBackFile}
                                    disabled={!unlocked}
                                    onSelect={(file) => onChange('licenseBackFile', file)}
                                    onClear={() => onChange('licenseBackFile', null)}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex items-start gap-3 pt-1">
                        <input
                            id="acceptedTerms"
                            name="acceptedTerms"
                            type="checkbox"
                            checked={Boolean(values.acceptedTerms)}
                            onChange={(event) =>
                                onChange(
                                    'acceptedTerms',
                                    event.target.checked,
                                )
                            }
                            aria-invalid={Boolean(errors.acceptedTerms)}
                            className="mt-1 size-4 rounded border-slate-300 text-rideon-blue focus:ring-rideon-blue/20"
                        />

                        <label
                            htmlFor="acceptedTerms"
                            className="text-sm leading-6 text-slate-600"
                        >
                            I agree to the terms and privacy policy.
                        </label>
                    </div>

                    {errors.acceptedTerms && (
                        <p className="text-sm font-medium text-red-600">
                            {errors.acceptedTerms}
                        </p>
                    )}
                </fieldset>

                <Button
                    type="submit"
                    disabled={!unlocked || loading}
                    className="h-12 w-full rounded-lg bg-rideon-green text-sm font-bold text-white shadow-[0_8px_20px_rgba(118,192,67,0.24)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-rideon-green/90 hover:shadow-[0_12px_28px_rgba(118,192,67,0.32)] disabled:pointer-events-none disabled:opacity-60"
                >
                    <Lock
                        className="size-4"
                        strokeWidth={2.25}
                    />

                    {loading ? 'Saving...' : submitLabel}
                </Button>
            </form>

            {deptOpen && (
                <div
                    className="fixed inset-0 z-[80] flex items-end justify-center sm:hidden"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="department-modal-title"
                >
                    <button
                        type="button"
                        className="absolute inset-0 bg-black/45"
                        aria-label="Close department list"
                        onClick={() => setDeptOpen(false)}
                    />

                    <div
                        className="relative z-10 flex w-full max-h-[85vh] flex-col rounded-t-2xl bg-white shadow-[0_-12px_40px_rgba(15,23,42,0.18)]"
                        style={{
                            paddingBottom:
                                'env(safe-area-inset-bottom, 0px)',
                        }}
                    >
                        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                            <h3
                                id="department-modal-title"
                                className="text-base font-bold text-rideon-dark"
                            >
                                Select department
                            </h3>
                            <button
                                type="button"
                                onClick={() => setDeptOpen(false)}
                                className="text-sm font-semibold text-rideon-blue"
                            >
                                Close
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto overscroll-contain px-2 py-2">
                            {departments.map((department) => {
                                const selected =
                                    values.department === department
                                return (
                                    <button
                                        key={department}
                                        type="button"
                                        onClick={() =>
                                            selectDepartment(department)
                                        }
                                        className={cn(
                                            'flex w-full items-center rounded-lg px-3 py-3 text-left text-sm transition-colors',
                                            selected
                                                ? 'bg-rideon-blue/10 font-semibold text-rideon-blue'
                                                : 'text-rideon-dark hover:bg-slate-50',
                                        )}
                                    >
                                        {department}
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}
        </section>
    )
}
