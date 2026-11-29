import { sendEmail } from '../config/brevo.js'
import { config } from '../config/env.js'
import ApiError from '../utils/ApiError.js'

const escapeHtml = (value) => {
    const map = { '&': 'amp;', '<': 'lt;', '>': 'gt;', '"': 'quot;', "'": '#039;' }
    return String(value ?? '').replace(/[&<>"']/g, (ch) => '&' + map[ch] + ';')
}

const formatDateTime = (value) =>
    new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'long',
        timeStyle: 'short',
        timeZone: 'Asia/Kolkata',
    }).format(new Date(value))

const currency = (value) =>
    `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const EMAIL_LOGO_URL = 'https://www.rideon.website/logo.png'
const PICKUP_MAPS_URL = 'https://maps.app.goo.gl/zTgfhvZ2WgUUoqjs6?g_st=ac'
const PICKUP_LOCATION_LABEL = 'RideOn Pickup Point · NIT Calicut Campus'
const SUPPORT_EMAIL = 'support@rideon.in'

/** Shared logo header row (white bar, centered logo) */
const emailLogoHeader = () => `
<tr>
  <td align="center" style="padding:28px 32px 12px;background:#ffffff;">
    <a href="https://www.rideon.website" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">
      <img src="${EMAIL_LOGO_URL}" alt="RideOn" width="140" height="auto" style="display:block;border:0;outline:none;text-decoration:none;max-width:140px;height:auto;">
    </a>
  </td>
</tr>`

/**
 * Pickup location card — clear label + address + CTA button.
 * Works in major email clients (table-based, inline styles).
 */
const emailPickupLocationCard = ({ compact = false } = {}) => {
    const padding = compact ? '16px 20px' : '18px 22px'
    return `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:${compact ? '16px 0 0' : '20px 0 0'};border:1px solid #dce7f8;border-radius:12px;background:#f8faff;">
  <tr>
    <td style="padding:${padding};">
      <p style="margin:0 0 4px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#667085;">Pickup location</p>
      <p style="margin:0 0 14px;font-size:15px;font-weight:700;line-height:22px;color:#14213d;">${escapeHtml(PICKUP_LOCATION_LABEL)}</p>
      <a href="${PICKUP_MAPS_URL}" target="_blank" rel="noopener noreferrer"
         style="display:inline-block;background:#1677d2;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:11px 18px;border-radius:8px;">
        Open in Google Maps →
      </a>
    </td>
  </tr>
</table>`
}

/** Shared footer with support + optional map reminder */
const emailFooter = ({ includeMapLink = true } = {}) => {
    const mapLine = includeMapLink
        ? `<p style="margin:0 0 10px;font-size:12px;line-height:18px;color:#98a2b3;">
             Pickup: <a href="${PICKUP_MAPS_URL}" style="color:#1677d2;text-decoration:underline;font-weight:600;" target="_blank" rel="noopener noreferrer">${escapeHtml(PICKUP_LOCATION_LABEL)}</a>
           </p>`
        : ''
    return `
<tr>
  <td align="center" style="padding:22px 36px;background:#f8faff;border-top:1px solid #e8eef8;">
    ${mapLine}
    <p style="margin:0 0 6px;font-size:12px;line-height:18px;color:#98a2b3;">
      Need help? <a href="mailto:${SUPPORT_EMAIL}" style="color:#1677d2;text-decoration:none;">${SUPPORT_EMAIL}</a>
    </p>
    <p style="margin:0;font-size:12px;color:#98a2b3;">© ${new Date().getFullYear()} RideOn. All rights reserved.</p>
  </td>
</tr>`
}

export const sendBookingConfirmationEmail = async ({ booking, payment }) => {
    const user = booking?.user
    // Desk / walk-in: prefer guest contact; never email the internal walk-in user
    const toEmail = (booking?.guestEmail || user?.email || '').trim()
    if (!toEmail || toEmail.toLowerCase() === 'walkin@rideon.internal') {
        return { skipped: true, reason: 'Booking customer has no email' }
    }

    const bookingNumber = escapeHtml(booking.bookingNumber)
    const bikeName = escapeHtml(booking.bike?.name || 'Campus bike')
    const registrationNumber = escapeHtml(booking.bike?.registrationNumber || '—')
    const campusName = escapeHtml(booking.campus?.name || '—')
    const packageName = escapeHtml(booking.pricing?.packageName || `${booking.durationHours} Hour Ride`)
    const customerName = escapeHtml(booking?.guestName || user?.name || 'there')
    const pickup = formatDateTime(booking.pickupAt)
    const returnTime = formatDateTime(booking.returnAt)
    const includedKm = booking.includedKm ?? 0
    const amount = currency(payment?.amount ?? booking.totalAmount)

    const row = (label, value) =>
        `<tr><td style="padding:11px 0;border-bottom:1px solid #e8eef8;color:#667085;font-size:14px;">${label}</td><td align="right" style="padding:11px 0;border-bottom:1px solid #e8eef8;color:#14213d;font-size:14px;font-weight:600;">${value}</td></tr>`

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Booking confirmed</title>
</head>
<body style="margin:0;background:#f4f7fc;font-family:Arial,Helvetica,sans-serif;color:#14213d;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e3eaf6;">
${emailLogoHeader()}
<tr>
  <td style="padding:8px 36px 28px;background:linear-gradient(135deg,#0a2b67,#1677d2);color:#ffffff;">
    <p style="margin:0 0 10px;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#bfe0ff;">RideOn</p>
    <h1 style="margin:0;font-size:28px;line-height:36px;">Your booking is confirmed</h1>
    <p style="margin:12px 0 0;font-size:15px;line-height:23px;color:#e6f2ff;">Booking ${bookingNumber} · Payment received</p>
  </td>
</tr>
<tr>
  <td style="padding:32px 36px;">
    <p style="margin:0;font-size:16px;line-height:25px;">Hi ${customerName},</p>
    <p style="margin:12px 0 0;font-size:15px;line-height:24px;color:#5b6982;">
      Your RideOn booking has been confirmed successfully. Please arrive at the pickup location at the scheduled time.
    </p>

    ${emailPickupLocationCard()}

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;border:1px solid #dce7f8;border-radius:12px;padding:0 16px;">
      <tr><td colspan="2" style="padding:16px 0 7px;font-size:17px;font-weight:700;color:#14213d;">Booking details</td></tr>
      ${row('Bike', bikeName)}
      ${row('Registration no.', registrationNumber)}
      ${row('Campus', campusName)}
      ${row('Package', packageName)}
      ${row('Included KM', String(includedKm))}
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;border:1px solid #dce7f8;border-radius:12px;padding:0 16px;">
      <tr><td colspan="2" style="padding:16px 0 7px;font-size:17px;font-weight:700;color:#14213d;">Pickup and return</td></tr>
      ${row('Pickup', escapeHtml(pickup))}
      ${row('Return', escapeHtml(returnTime))}
    </table>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:20px;border:1px solid #dce7f8;border-radius:12px;padding:0 16px;">
      <tr><td colspan="2" style="padding:16px 0 7px;font-size:17px;font-weight:700;color:#14213d;">Payment</td></tr>
      ${row('Booking amount', amount)}
      ${row('Payment status', '<span style="color:#16803a;">PAID</span>')}
    </table>

    <div style="margin-top:20px;padding:16px;border-radius:10px;background:#fff8e9;border:1px solid #f8dfac;font-size:14px;line-height:22px;color:#7a5200;">
      <strong>Heads up:</strong> Returning the bike after the scheduled return time may attract late charges. Extra KM charges and any applicable late charges are calculated when the bike is returned.
    </div>

    <div style="margin-top:20px;padding:16px;border-radius:10px;background:#fff8e9;border:1px solid #f8dfac;font-size:14px;line-height:22px;color:#7a5200;">
      <strong>Driving licence:</strong> Please bring your full (approved) driving licence when collecting the bike.
      Learner / provisional licences are <strong>not accepted</strong> for RideOn bookings.
    </div>
    <p style="margin:16px 0 0;font-size:14px;line-height:22px;color:#5b6982;">
      Please also carry a valid ID when collecting the bike.
    </p>
    <p style="margin:24px 0 0;font-size:15px;font-weight:700;">
      Thank you for choosing RideOn 🏍️<br>
      <span style="font-size:13px;font-weight:400;color:#667085;">RideOn Team</span>
    </p>
  </td>
</tr>
${emailFooter({ includeMapLink: true })}
</table>
</td></tr>
</table>
</body>
</html>`

    await sendEmail({ to: toEmail, subject: `RideOn Booking Confirmed — ${booking.bookingNumber}`, html })
    return { success: true }
}

/**
 * Desk / walk-in guests only: invite them to create a RideOn account.
 * Does NOT create a user and does NOT send a magic link.
 * Do not use for existing customer bookings.
 */
export const sendGuestSignupInvitationEmail = async ({ guestEmail, guestName, bookingNumber } = {}) => {
    const toEmail = String(guestEmail || '').trim().toLowerCase()
    if (!toEmail || toEmail === 'walkin@rideon.internal') {
        return { skipped: true, reason: 'No guest email' }
    }

    const name = escapeHtml(guestName || 'there')
    const bookingRef = bookingNumber ? escapeHtml(bookingNumber) : null
    const signupUrl = `${config.clientUrl.replace(/\/$/, '')}/signup?email=${encodeURIComponent(toEmail)}`

    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Join RideOn</title>
</head>
<body style="margin:0;background:#f4f7fc;font-family:Arial,Helvetica,sans-serif;color:#14213d;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e3eaf6;">
${emailLogoHeader()}
<tr>
  <td style="padding:8px 36px 28px;background:linear-gradient(135deg,#0a2b67,#1677d2);color:#ffffff;">
    <p style="margin:0 0 10px;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#bfe0ff;">RideOn</p>
    <h1 style="margin:0;font-size:26px;line-height:34px;">Create your RideOn account</h1>
    <p style="margin:12px 0 0;font-size:15px;line-height:23px;color:#e6f2ff;">Manage bookings online anytime</p>
  </td>
</tr>
<tr>
  <td style="padding:32px 36px;">
    <p style="margin:0;font-size:16px;line-height:25px;">Hi ${name},</p>
    <p style="margin:14px 0 0;font-size:15px;line-height:24px;color:#5b6982;">
      ${bookingRef ? `Your desk booking <strong style="color:#14213d;">${bookingRef}</strong> is confirmed.` : 'Your desk booking is confirmed.'}
      You can create a free RideOn account with this email to view bookings, manage future rides, and get updates in the app.
    </p>
    <p style="margin:22px 0 0;text-align:center;">
      <a href="${signupUrl}" target="_blank" rel="noopener noreferrer"
        style="display:inline-block;background:#1677d2;color:#ffffff;text-decoration:none;font-size:16px;font-weight:700;padding:14px 28px;border-radius:10px;">
        Sign up for RideOn
      </a>
    </p>
    <p style="margin:18px 0 0;font-size:13px;line-height:20px;color:#667085;word-break:break-all;">
      Or open: <a href="${signupUrl}" style="color:#1677d2;text-decoration:none;">${escapeHtml(signupUrl)}</a>
    </p>
    <p style="margin:20px 0 0;font-size:13px;line-height:20px;color:#667085;">
      If you already have an account, you can sign in with this email instead.
    </p>
  </td>
</tr>
${emailFooter({ includeMapLink: false })}
</table>
</td></tr>
</table>
</body>
</html>`

    await sendEmail({
        to: toEmail,
        subject: 'You are invited to join RideOn',
        html,
    })
    return { success: true }
}

export const sendMagicLink = async (email, token) => {
    try {
        const magicLink = `${config.clientUrl}/auth/verify?token=${token}`

        const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>RideOn Login</title>
</head>
<body style="margin:0;padding:0;background:#f5f8fc;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:#f5f8fc;padding:40px 15px;">
<tr>
<td align="center">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e3eaf6;">
${emailLogoHeader()}
<tr>
<td align="center" style="padding:8px 35px 0;">
<h1 style="margin:0;font-size:30px;line-height:38px;color:#0f172a;font-weight:700;">
Welcome to Ride<span style="color:#2563eb;">On</span>
</h1>
</td>
</tr>
<tr>
<td align="center" style="padding:18px 40px 8px;">
<p style="margin:0;font-size:16px;line-height:26px;color:#475569;">
Click the button below to securely sign in to your RideOn account.
</p>
</td>
</tr>
<tr>
<td align="center" style="padding:28px 35px 12px;">
<a href="${magicLink}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-size:17px;font-weight:700;padding:15px 36px;border-radius:10px;">
Click Here to Login →
</a>
</td>
</tr>
<tr>
<td align="center" style="padding:8px 35px 0;">
<p style="margin:0;font-size:15px;color:#64748b;">
This magic link expires in <strong style="color:#22c55e;">15 minutes</strong>.
</p>
</td>
</tr>
<tr>
<td style="padding:28px 35px 8px;">
<p style="margin:0 0 8px;font-size:13px;color:#64748b;">
If the button doesn't work, copy and paste this link into your browser:
</p>
<p style="margin:0;word-break:break-all;">
<a href="${magicLink}" style="color:#2563eb;font-size:13px;">${magicLink}</a>
</p>
</td>
</tr>
<tr>
<td style="padding:8px 35px 24px;">
${emailPickupLocationCard({ compact: true })}
</td>
</tr>
${emailFooter({ includeMapLink: false })}
</table>
</td>
</tr>
</table>
</body>
</html>
`

        await sendEmail({ to: email, subject: 'Login to RideOn', html })

        return { success: true, message: 'Email sent' }
    } catch (error) {
        console.error('Error sending magic link:', error.message)
        throw new ApiError(500, `Failed to send magic link to ${email}: ${error.message}`)
    }
}

/**
 * Polished thank-you + feedback email after ride return is completed.
 * Non-blocking for the return flow; failures are logged by the caller.
 */
export const sendRideCompletedFeedbackEmail = async ({ booking } = {}) => {
    if (!booking) return

    const user = booking.user
    const isWalkin =
        user?.email === 'walkin@rideon.internal' ||
        (booking.guestEmail && (!user?.email || user.email === 'walkin@rideon.internal'))

    const toEmail = isWalkin
        ? booking.guestEmail
        : user?.email || booking.guestEmail
    if (!toEmail) return

    const name = escapeHtml(
        (isWalkin ? booking.guestName : user?.name) || 'Rider'
    )
    const bookingNumber = escapeHtml(booking.bookingNumber || '')
    const bikeLabel = escapeHtml(
        booking.bike?.bikeNumber
            ? `${booking.bike.bikeNumber}${booking.bike.name ? ` · ${booking.bike.name}` : ''}`
            : booking.bike?.name || 'your RideOn scooter'
    )
    const returnedLabel = booking.returnedAt
        ? escapeHtml(formatDateTime(booking.returnedAt))
        : ''

    const reviewUrl = 'https://www.rideon.website'
    const feedbackMailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(
        `Ride feedback — ${booking.bookingNumber || ''}`
    )}&body=${encodeURIComponent(
        `Hi RideOn team,\n\nI just completed booking ${booking.bookingNumber || ''}.\n\nMy experience:\n\n`
    )}`

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Thanks for riding with RideOn</title>
</head>
<body style="margin:0;padding:0;background:#eef3fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3fb;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 30px rgba(20,33,61,0.08);">
          ${emailLogoHeader()}
          <tr>
            <td style="padding:8px 36px 0;">
              <p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#1677d2;">Ride complete</p>
              <h1 style="margin:0 0 12px;font-size:26px;line-height:34px;font-weight:800;color:#14213d;">Thank you, ${name}.</h1>
              <p style="margin:0 0 18px;font-size:16px;line-height:26px;color:#475467;">
                Your ride is complete — we hope every kilometre felt smooth, free, and fun.
                It was a pleasure having you with RideOn.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:0 36px 8px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e4ecf8;border-radius:12px;background:#f8faff;">
                <tr>
                  <td style="padding:16px 18px;">
                    <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#667085;">Trip summary</p>
                    <p style="margin:0 0 4px;font-size:15px;font-weight:700;color:#14213d;">Booking ${bookingNumber}</p>
                    <p style="margin:0 0 4px;font-size:14px;line-height:22px;color:#475467;">Vehicle: ${bikeLabel}</p>
                    ${returnedLabel ? `<p style="margin:0;font-size:14px;line-height:22px;color:#475467;">Returned: ${returnedLabel}</p>` : ''}
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:22px 36px 8px;">
              <p style="margin:0 0 10px;font-size:16px;line-height:26px;color:#14213d;font-weight:700;">How was your ride?</p>
              <p style="margin:0 0 18px;font-size:15px;line-height:24px;color:#475467;">
                Your honest feedback helps us keep RideOn sharp for every student and rider on campus.
                A quick note from you means a lot — good or bad, we read every one.
              </p>
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="padding:0 10px 10px 0;">
                    <a href="${feedbackMailto}"
                       style="display:inline-block;background:#1677d2;color:#ffffff;text-decoration:none;font-size:14px;font-weight:700;padding:12px 20px;border-radius:8px;">
                      Share feedback
                    </a>
                  </td>
                  <td style="padding:0 0 10px 0;">
                    <a href="${reviewUrl}"
                       style="display:inline-block;background:#ffffff;color:#1677d2;text-decoration:none;font-size:14px;font-weight:700;padding:12px 20px;border-radius:8px;border:1px solid #d0e4ff;">
                      Book again
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:8px 36px 28px;">
              <p style="margin:0;font-size:14px;line-height:22px;color:#667085;">
                See you on the road,<br>
                <strong style="color:#14213d;">The RideOn Team</strong>
              </p>
            </td>
          </tr>
          ${emailFooter({ includeMapLink: false })}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

    await sendEmail({
        to: toEmail,
        subject: 'Thanks for riding with RideOn — how was your trip?',
        html,
    })
    return { success: true }
}
