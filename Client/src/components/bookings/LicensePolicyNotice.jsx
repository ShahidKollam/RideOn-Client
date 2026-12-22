import { IdCard } from 'lucide-react'

/** Full policy — use before payment and on profile */
export const LICENSE_POLICY_LINES = [
    'Your own valid driving licence must be uploaded to your account.',
    'Once a booking is made, only the account holder is allowed to collect and ride the bike.',
    'No refund will be issued if these requirements are not met.',
]

/** Short reminder — success / pickup */
export const LICENSE_POLICY_SHORT =
    'Only the account holder can collect and ride. Please bring the driving licence registered on this account.'

/**
 * Licence & collection policy notice.
 * @param {'full' | 'compact' | 'short'} variant
 */
export default function LicensePolicyNotice({ variant = 'full', className = '' }) {
    if (variant === 'short') {
        return (
            <div
                className={`flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] leading-5 text-amber-950 ${className}`}
            >
                <IdCard className="mt-0.5 size-5 shrink-0 text-amber-700" strokeWidth={2} />
                <p>{LICENSE_POLICY_SHORT}</p>
            </div>
        )
    }

    if (variant === 'compact') {
        return (
            <div
                className={`rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[12px] leading-4.5 text-amber-950 ${className}`}
            >
                <p className="font-bold text-amber-900">Licence & collection rules</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {LICENSE_POLICY_LINES.map((line) => (
                        <li key={line}>{line}</li>
                    ))}
                </ul>
            </div>
        )
    }

    return (
        <div
            className={`rounded-xl border border-amber-200 bg-amber-50 px-4 py-3.5 text-[13px] leading-5 text-amber-950 ${className}`}
            role="note"
            aria-label="Licence and collection policy"
        >
            <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                    <IdCard className="size-5" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                    <p className="text-[14px] font-bold text-amber-950">Important — Licence & collection rules</p>
                    <ul className="mt-2 list-disc space-y-1.5 pl-4">
                        {LICENSE_POLICY_LINES.map((line) => (
                            <li key={line}>{line}</li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    )
}
