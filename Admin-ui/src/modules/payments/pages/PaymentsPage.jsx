import { MobileList, MobileCard } from '../../../components/ui/MobileList';
import { MobileListSkeleton } from '../../../components/ui/Skeleton';
import { Pagination } from '../../../components/ui/Pagination';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, CreditCard, Eye, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { api } from '../../../lib/api';
import { loadFilters, saveFilters, clearFilters } from '../../../lib/persistedFilters';
import { PageHeader } from '../../../components/ui/PageHeader';
import { DataTable } from '../../../components/ui/DataTable';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { Button } from '../../../components/ui/Button';
import { Input, Select } from '../../../components/ui/Input';
import { Card } from '../../../components/ui/Card';
import { ActionMenu } from '../../../components/ui/ActionMenu';
import { Drawer } from '../../../components/ui/Drawer';

function parseList(data) {
  const rows = data?.payments || data?.items || data?.data || (Array.isArray(data) ? data : []);
  const pagination = data?.pagination || {};
  return {
    rows,
    total: pagination.total ?? data?.total ?? rows.length,
    totalPages: pagination.totalPages ?? Math.max(1, Math.ceil((pagination.total ?? rows.length) / (pagination.limit || 10))),
  };
}

async function fetchPaymentTotal(status) {
  const qs = new URLSearchParams({ page: '1', limit: '1' });
  if (status) qs.set('status', status);
  const res = await api.get(`/payments?${qs}`);
  const data = res.data || res;
  const pagination = data?.pagination || {};
  return pagination.total ?? data?.total ?? 0;
}

export default function PaymentsPage() {
  const savedFilters = loadFilters('payments');
  const [page, setPage] = useState(() => savedFilters?.page ?? 1);
  const [limit, setLimit] = useState(() => savedFilters?.limit ?? 10);
  const [search, setSearch] = useState(() => savedFilters?.search ?? '');
  const [searchInput, setSearchInput] = useState(() => savedFilters?.searchInput ?? savedFilters?.search ?? '');
  const [statusFilter, setStatusFilter] = useState(() => savedFilters?.statusFilter ?? '');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    saveFilters('payments', { page, limit, search, searchInput, statusFilter });
  }, [page, limit, search, searchInput, statusFilter]);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['payments', { page, limit, search, status: statusFilter }],
    queryFn: async () => {
      const qs = new URLSearchParams({ page, limit });
      if (search) qs.set('search', search);
      if (statusFilter) qs.set('status', statusFilter);
      const res = await api.get(`/payments?${qs}`);
      return res.data || res;
    },
  });

  const { rows, total, totalPages } = parseList(data || {});

  const { data: totalPayments = 0 } = useQuery({
    queryKey: ['payments-stats', 'ALL'],
    queryFn: () => fetchPaymentTotal(''),
    staleTime: 30_000,
  });
  const { data: paidCount = 0 } = useQuery({
    queryKey: ['payments-stats', 'PAID'],
    queryFn: () => fetchPaymentTotal('PAID'),
    staleTime: 30_000,
  });
  const { data: pendingCount = 0 } = useQuery({
    queryKey: ['payments-stats', 'PENDING'],
    queryFn: () => fetchPaymentTotal('PENDING'),
    staleTime: 30_000,
  });
  const { data: failedCount = 0 } = useQuery({
    queryKey: ['payments-stats', 'FAILED'],
    queryFn: () => fetchPaymentTotal('FAILED'),
    staleTime: 30_000,
  });

  const paymentStats = [
    {
      label: 'Total',
      value: totalPayments,
      hint: 'All payments',
      icon: CreditCard,
      iconWrap: 'bg-blue-500/15 text-blue-400',
      onClick: () => { setStatusFilter(''); setPage(1); },
    },
    {
      label: 'Paid',
      value: paidCount,
      hint: 'Successful',
      icon: CheckCircle2,
      iconWrap: 'bg-emerald-500/15 text-emerald-400',
      onClick: () => { setStatusFilter('PAID'); setPage(1); },
    },
    {
      label: 'Pending',
      value: pendingCount,
      hint: 'Awaiting',
      icon: Clock,
      iconWrap: 'bg-amber-500/15 text-amber-400',
      onClick: () => { setStatusFilter('PENDING'); setPage(1); },
    },
    {
      label: 'Failed',
      value: failedCount,
      hint: 'Need attention',
      icon: XCircle,
      iconWrap: 'bg-red-500/15 text-red-400',
      onClick: () => { setStatusFilter('FAILED'); setPage(1); },
    },
  ];

  const columns = [
    {
      key: 'id',
      header: 'Payment',
      render: (r) => (
        <div className="min-w-0">
          <p className="font-medium text-primary-token truncate">{r.id?.slice(0, 8) || '—'}</p>
          <p className="text-xs text-muted truncate">{r.bookingNumber || r.booking?.bookingNumber || '—'}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Amount',
      render: (r) => (
        <span className="text-secondary">
          ₹{Number(r.amount || r.totalAmount || 0).toLocaleString('en-IN')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status || 'PENDING'} />,
    },
    {
      key: 'method',
      header: 'Method',
      render: (r) => <span className="text-secondary">{r.paymentMethod || r.method || '—'}</span>,
    },
    {
      key: 'createdAt',
      header: 'Date',
      render: (r) => (
        <span className="text-secondary text-xs">
          {r.createdAt ? new Date(r.createdAt).toLocaleString() : '—'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: '',
      cellClassName: 'w-12',
      render: (r) => (
        <ActionMenu
          items={[{ label: 'View', icon: Eye, onClick: () => setSelected(r) }]}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Payments" description="Track and review payment records" />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
        {paymentStats.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.label}
              type="button"
              onClick={s.onClick}
              className="group flex min-w-0 flex-col rounded-xl border border-token bg-surface p-4 text-left shadow-card transition-colors cursor-pointer hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary-soft)]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50"
            >
              <div className="flex w-full items-center justify-between gap-3">
                <p className="min-w-0 truncate text-sm font-medium text-secondary">{s.label}</p>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${s.iconWrap}`}>
                  <Icon size={18} strokeWidth={2} />
                </div>
              </div>
              <div className="mt-3 flex w-full items-end justify-between gap-3">
                <p className="text-2xl font-bold leading-none tracking-tight tabular-nums text-primary-token">
                  {String(s.value ?? 0).padStart(2, '0')}
                </p>
                <p className="max-w-[60%] text-right text-xs leading-4 text-muted">{s.hint}</p>
              </div>
            </button>
          );
        })}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-token">
          <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput.trim()); setPage(1); }} className="flex-1 flex gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <Input
                className="pl-9"
                placeholder="Search payments…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" size="md">Search</Button>
          </form>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
          </Select>
        </div>

        {isLoading ? <MobileListSkeleton /> : null}
        <MobileList>
          {(rows || []).map((r) => (
            <MobileCard key={r.id} onClick={() => setSelected(r)}>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-primary-token truncate">
                  ₹{Number(r.amount || r.totalAmount || 0).toLocaleString('en-IN')}
                </span>
                <StatusBadge status={r.status || 'PENDING'} />
              </div>
              <p className="text-xs text-muted truncate">{r.bookingNumber || r.booking?.bookingNumber || r.id}</p>
            </MobileCard>
          ))}
        </MobileList>
        <div className="md:hidden">
          <Pagination
            page={page}
            limit={limit}
            total={total}
            totalPages={totalPages}
            onPageChange={setPage}
            onLimitChange={(l) => { setLimit(l); setPage(1); }}
          />
        </div>
        <div className="hidden md:block">
          <DataTable
            columns={columns}
            rows={rows}
            loading={isLoading}
            error={error?.message}
            onRetry={refetch}
            emptyTitle="No payments found"
            emptyDescription="There are no payments matching your filters."
            emptyIcon={CreditCard}
            page={page}
            limit={limit}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
            onLimitChange={(l) => { setLimit(l); setPage(1); }}
            onRowClick={(row) => setSelected(row)}
          />
        </div>
      </Card>

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Payment details"
        description={selected?.id}
        footer={
          <Button variant="secondary" size="md" onClick={() => setSelected(null)}>Close</Button>
        }
      >
        {selected && (
          <div className="space-y-3 text-sm">
            {[
              ['ID', selected.id],
              ['Status', selected.status],
              ['Amount', selected.amount != null ? `₹${Number(selected.amount).toLocaleString('en-IN')}` : null],
              ['Method', selected.paymentMethod || selected.method],
              ['Booking', selected.bookingNumber || selected.booking?.bookingNumber],
              ['Reference', selected.reference || selected.razorpayPaymentId],
              ['Created', selected.createdAt ? new Date(selected.createdAt).toLocaleString() : null],
            ].map(([label, val]) => (
              <div key={label} className="flex justify-between gap-4 border-b border-token pb-2">
                <span className="text-muted">{label}</span>
                <span className="text-primary-token font-medium text-right">{val || '—'}</span>
              </div>
            ))}
          </div>
        )}
      </Drawer>
    </div>
  );
}
