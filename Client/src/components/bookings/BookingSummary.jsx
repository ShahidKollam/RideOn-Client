import { CalendarDays, Check, Clock3, Gauge, Info, MapPin, Settings2 } from 'lucide-react'

const emptyValue = '\u2014'
const formatDateTime = (value) =>
    value
        ? new Date(value).toLocaleString([], {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : emptyValue
const money = (value) =>
    value === undefined || value === null
        ? emptyValue
        : `\u20B9${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

function DetailRow({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center justify-between gap-5 text-[14px]">
            <span className="flex items-center gap-4 text-[#40537e]">
                <Icon className="size-[19px] text-[#31558d]" />
                {label}
            </span>
            <strong className="text-right font-semibold text-[#101c45]">{value}</strong>
        </div>
    )
}

function PriceRow({ label, value, emphasized = false, valueClassName = 'text-[#101c45]', helper, rowClassName = '' }) {
    return (
        <div className={`flex justify-between gap-4 text-[#40537e] ${emphasized ? 'border-t border-slate-100 pt-2.5' : ''} ${rowClassName}`}>
            <span className="min-w-0">
                {label}
                {helper ? <span className="mt-0.5 block text-[12px] font-normal text-[#7a8bb0]">{helper}</span> : null}
            </span>
            <strong className={`shrink-0 ${valueClassName}`}>{value}</strong>
        </div>
    )
}

/**
 * Booking summary sidebar.
 * Outstanding late amount is shown only when backend returns a value > 0
 * (from check-availability and/or create-order pricing).
 * Frontend does not recalculate GST or outstanding — display only.
 */
export default function BookingSummary({
    vehicle,
    pickupAt,
    returnAt,
    availability,
    orderPricing,
    status = 'AVAILABLE',
    className = '',
}) {
    const image = vehicle?.imageUrls?.[0]
    const name =
        vehicle?.bikeNumber ||
        vehicle?.name ||
        `${vehicle?.brand || ''} ${vehicle?.model || ''}`.trim() ||
        'HONDA ACTIVA'
    const isAvailable = availability?.available ?? status === 'AVAILABLE'
    const includedKm = availability?.includedKm
    const gstLabel =
        availability?.gstPercentage !== undefined ? `GST (${availability.gstPercentage}%)` : 'GST'
    const helmetAmount = availability ? (availability.helmetAmount ?? 0) : undefined

    // Prefer create-order pricing when present; else check-availability amounts
    const pricing = orderPricing || availability

    const outstandingLateAmount = Number(
        pricing?.outstandingLateAmount ?? availability?.outstandingLateAmount ?? 0
    )
    const hasOutstanding = outstandingLateAmount > 0

    // Rental total for THIS booking only (no outstanding)
    const rentalTotal =
        pricing?.rentalAmount ??
        availability?.totalAmountWithHelmet ??
        availability?.totalAmount

    // What customer pays: rental + outstanding (backend total when provided)
    const payableTotal = hasOutstanding
        ? (pricing?.totalAmount ??
           pricing?.amount ??
           (rentalTotal != null ? Number(rentalTotal) + outstandingLateAmount : undefined))
        : (availability?.totalAmountWithHelmet ?? availability?.totalAmount ?? pricing?.totalAmount)

    return (
        <aside
            className={`h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-[0_8px_20px_rgba(28,55,113,0.045)] xl:sticky xl:top-24 ${className}`}
        >
            <h2 className="text-[22px] font-extrabold tracking-[-0.025em] text-[#0b1742]">Booking summary</h2>
            <div className="mt-5 flex gap-5">
                <div className="flex size-[150px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white p-2">
                    {image ? (
                        <img src={image} alt={name} className="size-full object-contain" />
                    ) : (
                        <Gauge className="size-9 text-rideon-blue/40" />
                    )}
                </div>
                <div className="min-w-0 pt-1">
                    <h3 className="truncate text-[18px] font-bold text-[#0b1742]">{name}</h3>
                    {vehicle?.registrationNumber && vehicle?.bikeNumber && (
                        <p className="mt-1 text-[13px] text-[#7a8bb0]">{vehicle.registrationNumber}</p>
                    )}
                    <span
                        className={`mt-3 inline-flex rounded-md px-2 py-1 text-xs font-medium ${isAvailable ? 'bg-[#e7f9e9] text-[#138a34]' : 'bg-amber-100 text-amber-700'}`}
                    >
                        {isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                    <div className="mt-4 space-y-3 text-[14px] text-[#40537e]">
                        <p className="flex items-center gap-3">
                            <MapPin className="size-[18px] text-rideon-blue" />
                            {vehicle?.campus?.name || 'Campus pickup'}
                        </p>
                        <p className="flex items-center gap-3">
                            <Settings2 className="size-[18px] text-[#40537e]" />
                            {vehicle?.model || 'Automatic Transmission'}
                        </p>
                    </div>
                </div>
            </div>

            <section className="mt-7 border-t border-slate-200 pt-5">
                <p className="text-[13px] font-bold uppercase text-rideon-blue">Ride details</p>
                <div className="mt-5 space-y-5">
                    <DetailRow icon={CalendarDays} label="Pickup" value={formatDateTime(pickupAt)} />
                    <DetailRow icon={CalendarDays} label="Return" value={formatDateTime(returnAt)} />
                    <DetailRow
                        icon={Clock3}
                        label="Duration"
                        value={availability?.durationHours ? `${availability.durationHours} Hours` : emptyValue}
                    />
                </div>
            </section>

            <section className="mt-8">
                <p className="text-[13px] font-bold uppercase text-rideon-blue">Pricing breakdown</p>
                <div className="mt-3 space-y-2.5 text-[13px]">
                    {Number(availability?.discountAmount) > 0 && (
                        <PriceRow
                            label="List price"
                            value={money(availability?.listPrice ?? (Number(availability?.baseAmount || 0) + Number(availability?.discountAmount || 0)))}
                            valueClassName="text-[#7a8bb0] line-through"
                        />
                    )}
                    {Number(availability?.discountAmount) > 0 && (
                        <PriceRow
                            label="Package discount"
                            value={`−${money(availability.discountAmount)}`}
                            valueClassName="font-bold text-orange-700"
                            rowClassName="rounded-lg bg-orange-50 px-2.5 py-1.5"
                        />
                    )}
                    <PriceRow
                        label={`${Number(availability?.discountAmount) > 0 ? 'Offer price' : 'Base amount'}${availability?.pricing?.packageName ? ` (${availability.pricing.packageName})` : ''}`}
                        value={money(availability?.baseAmount)}
                        valueClassName={Number(availability?.discountAmount) > 0 ? 'font-bold text-orange-700' : 'text-[#101c45]'}
                    />
                    <PriceRow label="Helmet" value={money(helmetAmount)} />
                    <PriceRow label="Platform fee" value={money(availability?.platformFee)} />
                    <PriceRow label="Subtotal" value={money(availability?.subtotal)} emphasized />
                    <PriceRow label={gstLabel} value={money(availability?.gstAmount)} />
                    <PriceRow label="Security deposit (Refundable)" value={money(availability?.depositAmount)} />
                    <PriceRow
                        label="Included KM"
                        value={includedKm === undefined ? emptyValue : `${includedKm} km`}
                        valueClassName="text-[#148a36]"
                    />
                    <PriceRow
                        label="Extra KM rate"
                        value={
                            availability?.extraKmRate === undefined
                                ? emptyValue
                                : `${money(availability.extraKmRate)} / km`
                        }
                    />

                    {/* Only when backend returns outstanding > 0 */}
                    {hasOutstanding && (
                        <PriceRow
                            label="Previous outstanding"
                            helper="Unpaid amount from an earlier late return. It is added to this payment."
                            value={money(outstandingLateAmount)}
                            valueClassName="text-[#c97800]"
                        />
                    )}
                </div>
            </section>

            {hasOutstanding && (
                <div className="mt-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
                    <Info className="mt-0.5 size-5 shrink-0 text-amber-600" />
                    <p>
                        You have an unpaid balance of <strong>{money(outstandingLateAmount)}</strong> from a previous
                        booking. It will be collected together with this ride so your account is clear.
                    </p>
                </div>
            )}

            <section className="mt-7 overflow-hidden rounded-lg border border-[#c9dbff]">
                <div className="flex items-center justify-between bg-[#f7faff] px-5 py-4">
                    <h3 className="text-[15px] font-bold">{hasOutstanding ? 'TOTAL PAYABLE' : 'TOTAL AMOUNT'}</h3>
                    <strong className="text-[26px] leading-none text-rideon-blue">{money(payableTotal)}</strong>
                </div>
                <div className="space-y-2.5 border-t border-[#dbe6fa] px-5 py-3 text-[13px]">
                    {hasOutstanding && rentalTotal != null && (
                        <div className="flex justify-between text-[#40537e]">
                            <span>This ride</span>
                            <strong className="text-[#101c45]">{money(rentalTotal)}</strong>
                        </div>
                    )}
                    {hasOutstanding && (
                        <div className="flex justify-between text-[#40537e]">
                            <span>Previous outstanding</span>
                            <strong className="text-[#c97800]">{money(outstandingLateAmount)}</strong>
                        </div>
                    )}
                    <div className="flex justify-between">
                        <span className="text-[#40537e]">Includes</span>
                        <strong className="flex items-center gap-2 text-[#148a36]">
                            <Check className="size-4" />
                            {includedKm === undefined ? emptyValue : `${includedKm} km`}
                        </strong>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-[#40537e]">
                            Extra KM charge <Info className="ml-1 inline size-4" />
                        </span>
                        <strong>After {includedKm === undefined ? emptyValue : `${includedKm} km`}</strong>
                    </div>
                    <div className="flex justify-between">
                        <span className="text-[#40537e]">Payment status</span>
                        <strong className="rounded-md bg-[#fff2d8] px-2 py-1 text-xs text-[#c97800]">PENDING</strong>
                    </div>
                </div>
            </section>
            <div className="mt-6 flex items-center gap-4 rounded-lg border border-[#e5edf9] bg-[#f7faff] px-5 py-3 text-[13px] text-[#40537e]">
                <Info className="size-5 shrink-0 text-rideon-blue" />
                You can cancel while payment is pending.
            </div>
        </aside>
    )
}
