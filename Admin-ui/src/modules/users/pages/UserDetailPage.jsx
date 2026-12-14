import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  User,
  Mail,
  BadgeCheck,
  ClipboardList,
  CreditCard,
  AlertTriangle,
  IdCard,
  Copy,
  Bike,
} from 'lucide-react';
import { PageLoader } from '../../../components/ui/LoadingSpinner';
import { api } from '../../../lib/api';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { LicenseDocuments } from '../../../components/ui/LicenseDocuments';
import { Button } from '../../../components/ui/Button';
import { cn } from '../../../utils/cn';

const money = (n) =>
  n === undefined || n === null
    ? '—'
    : `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const dateTime = (v) =>
  v
    ? new Date(v).toLocaleString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '—';

const dateOnly = (v) =>
  v
    ? new Date(v).toLocaleDateString([], {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : '—';

function Row({ label, value, copy }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <div className="flex items-start justify-between gap-3 py-2.5 text-sm border-b border-token/60 last:border-0">
      <span className="text-muted shrink-0">{label}</span>
      <span className="text-right font-medium text-primary-token flex items-center gap-1.5 min-w-0">
        <span className="truncate">{value}</span>
        {copy && (
          <button
            type="button"
            className="text-muted hover:text-primary-token shrink-0"
            onClick={() => navigator.clipboard?.writeText(String(copy))}
            aria-label="Copy"
          >
            <Copy size={13} />
          </button>
        )}
      </span>
    </div>
  );
}

function Panel({ title, icon: Icon, children, className }) {
  return (
    <section
      className={cn(
        'rounded-xl border border-token bg-surface overflow-hidden',
        className
      )}
    >
      <div className="flex items-center gap-2.5 border-b border-token px-4 sm:px-5 py-3.5">
        {Icon && <Icon size={16} className="text-[var(--color-primary)] shrink-0" />}
        <h3 className="text-sm font-semibold text-primary-token">{title}</h3>
      </div>
      <div className="px-4 sm:px-5 py-1">{children}</div>
    </section>
  );
}

function StatCard({ label, value, hint, icon: Icon, tone = 'default' }) {
  const toneClass =
    tone === 'success'
      ? 'bg-emerald-500/12 text-emerald-500'
      : tone === 'danger'
        ? 'bg-red-500/12 text-red-500'
        : tone === 'warning'
          ? 'bg-amber-500/12 text-amber-500'
          : 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]';

  return (
    <div className="rounded-xl border border-token bg-surface p-4 shadow-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">{label}</p>
          <p className="mt-1.5 text-xl font-bold tabular-nums tracking-tight text-primary-token">
            {value}
          </p>
          {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
        </div>
        {Icon && (
          <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg', toneClass)}>
            <Icon size={18} strokeWidth={2} />
          </div>
        )}
      </div>
    </div>
  );
}

export default function UserDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['user', id],
    queryFn: async () => {
      const res = await api.get(`/users/${id}`);
      const payload = res?.data?.data ?? res?.data ?? res;
      return payload;
    },
    enabled: !!id,
  });

  const user = data;
  const stats = user?.stats || {};
  const bookings = user?.bookings || [];

  if (isLoading) {
    return <PageLoader label="Loading user…" />;
  }

  if (error || !user) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={() => navigate('/users')}>
          <ArrowLeft size={16} /> Back
        </Button>
        <div className="rounded-xl border border-token bg-surface p-6 text-center text-sm text-danger">
          {error?.message || 'User not found'}
          <div className="mt-3">
            <Button variant="secondary" onClick={refetch}>
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const statusLabel =
    user.onboardingStatus ||
    (user.isVerified === false ? 'PENDING' : user.isVerified ? 'ACTIVE' : 'PENDING');

  const initials = (user.name || user.email || '?').charAt(0).toUpperCase();

  return (
    <div className="max-w-6xl mx-auto space-y-5 pb-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/users')}
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary-token"
          >
            <ArrowLeft size={16} /> Back to Users
          </button>

          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] text-brand text-lg font-semibold">
              {initials}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-primary-token truncate">
                  {user.name || '—'}
                </h1>
                <StatusBadge status={statusLabel} />
                {user.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <BadgeCheck size={12} /> Verified
                  </span>
                )}
              </div>
              <p className="text-sm text-secondary truncate flex items-center gap-1.5">
                <Mail size={13} className="shrink-0 text-muted" />
                {user.email || '—'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* KPI stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Total bookings"
          value={stats.totalBookings ?? bookings.length ?? 0}
          hint="All time"
          icon={ClipboardList}
        />
        <StatCard
          label="Total amount"
          value={money(stats.totalBookingAmount)}
          hint="Booking value"
          icon={CreditCard}
        />
        <StatCard
          label="Paid"
          value={money(stats.totalPaidAmount)}
          hint={`${stats.paidPaymentsCount ?? 0} payments`}
          icon={BadgeCheck}
          tone="success"
        />
        <StatCard
          label="Failed payments"
          value={stats.failedPaymentsCount ?? 0}
          hint={
            stats.refundedPaymentsCount
              ? `${stats.refundedPaymentsCount} refunded · ${money(stats.refundedAmount)}`
              : 'Payment failures'
          }
          icon={AlertTriangle}
          tone={stats.failedPaymentsCount > 0 ? 'danger' : 'default'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Profile */}
        <Panel title="Profile" icon={User}>
          <Row label="Name" value={user.name} />
          <Row label="Email" value={user.email} copy={user.email} />
          <Row label="Phone" value={user.phone} copy={user.phone} />
          <Row label="Student ID" value={user.studentId} copy={user.studentId} />
          <Row label="Hostel" value={user.hostel} />
          <Row label="Department" value={user.department} />
          <Row
            label="Year of study"
            value={user.yearOfStudy != null ? String(user.yearOfStudy) : null}
          />
          <Row
            label="Campus"
            value={user.campus?.name || user.campusName}
          />
          <Row
            label="Campus location"
            value={user.campus?.location}
          />
        </Panel>

        {/* Account & onboarding */}
        <Panel title="Account" icon={IdCard}>
          <Row label="Onboarding" value={user.onboardingStatus} />
          <Row label="Verified" value={user.isVerified ? 'Yes' : 'No'} />
          <Row
            label="Terms accepted"
            value={
              user.acceptedTerms
                ? user.acceptedTermsAt
                  ? `Yes · ${dateTime(user.acceptedTermsAt)}`
                  : 'Yes'
                : 'No'
            }
          />
          <Row label="Joined" value={dateTime(user.createdAt)} />
          <Row label="Last updated" value={dateTime(user.updatedAt)} />
          <Row label="User ID" value={user.id} copy={user.id} />
        </Panel>
      </div>

      {/* Licence */}
      <Panel title="Driving licence" icon={IdCard}>
        <div className="py-3">
          <LicenseDocuments
            licenseNumber={
              user.drivingLicenseNumber || user.drivingLicense?.licenseNumber
            }
            status={user.drivingLicense?.status}
            frontUrl={user.drivingLicense?.documentUrl}
            backUrl={user.drivingLicense?.documentBackUrl}
          />
          {(user.drivingLicense?.fullName || user.drivingLicense?.expiryDate) && (
            <div className="mt-3 border-t border-token pt-2">
              <Row label="Name on licence" value={user.drivingLicense?.fullName} />
              <Row
                label="Expiry"
                value={
                  user.drivingLicense?.expiryDate
                    ? dateOnly(user.drivingLicense.expiryDate)
                    : null
                }
              />
            </div>
          )}
        </div>
      </Panel>

      {/* Recent bookings */}
      <Panel title="Recent bookings" icon={Bike} className="!overflow-visible">
        {bookings.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted">No bookings yet</div>
        ) : (
          <div className="divide-y divide-token/60 -mx-4 sm:-mx-5">
            {bookings.map((b) => (
              <Link
                key={b.id}
                to={`/bookings/${b.id}`}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-4 sm:px-5 py-3.5 hover:bg-[var(--color-primary-soft)]/20 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-primary-token">
                      #{b.bookingNumber || b.id?.slice(0, 8)}
                    </span>
                    <StatusBadge status={b.status} />
                    {b.paymentStatus && <StatusBadge status={b.paymentStatus} />}
                  </div>
                  <p className="text-xs text-muted">
                    {dateTime(b.pickupAt)} → {dateTime(b.returnAt)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold tabular-nums text-primary-token">
                    {money(b.totalAmount)}
                  </p>
                  <p className="text-[11px] text-muted">{dateOnly(b.createdAt)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
        {(stats.totalBookings ?? 0) > bookings.length && (
          <div className="border-t border-token px-4 sm:px-5 py-3 text-center">
            <p className="text-xs text-muted">
              Showing latest {bookings.length} of {stats.totalBookings} bookings
            </p>
          </div>
        )}
      </Panel>

      {/* Booking status breakdown */}
      {stats.bookingsByStatus && Object.keys(stats.bookingsByStatus).length > 0 && (
        <Panel title="Bookings by status" icon={ClipboardList}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 py-3">
            {Object.entries(stats.bookingsByStatus).map(([status, info]) => (
              <div
                key={status}
                className="rounded-lg border border-token/80 bg-[var(--color-primary-soft)]/10 px-3 py-2.5"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <StatusBadge status={status} />
                  <span className="text-sm font-bold tabular-nums text-primary-token">
                    {info.count}
                  </span>
                </div>
                <p className="text-xs text-muted tabular-nums">{money(info.amount)}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
