import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Bike, Eye, Pencil, Trash2, Wrench, Plus, CircleCheck, CircleDot, AlertTriangle } from 'lucide-react';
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
import { Modal } from '../../../components/ui/Modal';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../components/ui/Toast';
import { MobileList, MobileCard } from '../../../components/ui/MobileList';
import { MobileListSkeleton } from '../../../components/ui/Skeleton';
import { Pagination } from '../../../components/ui/Pagination';

function parseList(data) {
  const rows = data?.bikes || data?.items || data?.data || (Array.isArray(data) ? data : []);
  const pagination = data?.pagination || data?.meta || {};
  return {
    rows,
    total: pagination.total ?? data?.total ?? rows.length,
    totalPages:
      pagination.totalPages ??
      data?.totalPages ??
      Math.max(1, Math.ceil((pagination.total ?? rows.length) / (pagination.limit || 10))),
  };
}

async function fetchBikeTotal(status) {
  const qs = new URLSearchParams({ page: '1', limit: '1' });
  if (status) qs.set('status', status);
  const res = await api.get(`/bikes?${qs}`);
  const data = res.data || res;
  const pagination = data?.pagination || data?.meta || {};
  return pagination.total ?? data?.total ?? 0;
}

const EMPTY_FORM = {
  campusId: '',
  registrationNumber: '',
  bikeNumber: '',
  name: '',
  brand: '',
  model: '',
  year: '',
  color: '',
  currentOdometer: 0,
  imageUrls: '',
};

// Same campus list used by Reserve Ride — maps name → id for the API.
const CAMPUSES = [
  {
    id: 'cmr5yu5r70000vhicku98sn2n',
    name: 'NIT Calicut',
    location: 'Kozhikode, Kerala',
  },
];

export default function BikesPage() {
  const { hasPermission } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const savedFilters = loadFilters('bikes');
  const [page, setPage] = useState(() => savedFilters?.page ?? 1);
  const [limit, setLimit] = useState(() => savedFilters?.limit ?? 10);
  const [search, setSearch] = useState(() => savedFilters?.search ?? '');
  const [searchInput, setSearchInput] = useState(() => savedFilters?.searchInput ?? savedFilters?.search ?? '');
  const [statusFilter, setStatusFilter] = useState(() => savedFilters?.statusFilter ?? '');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    saveFilters('bikes', { page, limit, search, searchInput, statusFilter });
  }, [page, limit, search, searchInput, statusFilter]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [statusTarget, setStatusTarget] = useState(null);
  const [newStatus, setNewStatus] = useState('AVAILABLE');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const canCreate = hasPermission('bikes.create') || hasPermission('*');
  const canUpdate = hasPermission('bikes.update') || hasPermission('*');
  const canDelete = hasPermission('bikes.delete') || hasPermission('*');

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['bikes', { page, limit, search, status: statusFilter }],
    queryFn: async () => {
      const qs = new URLSearchParams({ page, limit });
      if (search) qs.set('search', search);
      if (statusFilter) qs.set('status', statusFilter);
      const res = await api.get(`/bikes?${qs}`);
      return res.data || res;
    },
  });

  const { rows, total, totalPages } = parseList(data || {});

  const { data: totalBikes = 0 } = useQuery({
    queryKey: ['bikes-stats', 'ALL'],
    queryFn: () => fetchBikeTotal(''),
    staleTime: 30_000,
  });
  const { data: availableBikes = 0 } = useQuery({
    queryKey: ['bikes-stats', 'AVAILABLE'],
    queryFn: () => fetchBikeTotal('AVAILABLE'),
    staleTime: 30_000,
  });
  const { data: inUseBikes = 0 } = useQuery({
    queryKey: ['bikes-stats', 'IN_USE'],
    queryFn: () => fetchBikeTotal('IN_USE'),
    staleTime: 30_000,
  });
  const { data: maintenanceBikes = 0 } = useQuery({
    queryKey: ['bikes-stats', 'MAINTENANCE'],
    queryFn: () => fetchBikeTotal('MAINTENANCE'),
    staleTime: 30_000,
  });

  const bikeStats = [
    {
      label: 'Total Bikes',
      value: totalBikes,
      hint: 'Fleet size',
      icon: Bike,
      iconWrap: 'bg-blue-500/15 text-blue-400',
      valueClass: 'text-primary-token',
      onClick: () => {
        setStatusFilter('');
        setPage(1);
      },
    },
    {
      label: 'Available',
      value: availableBikes,
      hint: 'Ready to rent',
      icon: CircleCheck,
      iconWrap: 'bg-emerald-500/15 text-emerald-400',
      valueClass: 'text-primary-token',
      onClick: () => {
        setStatusFilter('AVAILABLE');
        setPage(1);
      },
    },
    {
      label: 'In Use',
      value: inUseBikes,
      hint: 'On active rides',
      icon: CircleDot,
      iconWrap: 'bg-amber-500/15 text-amber-400',
      valueClass: 'text-primary-token',
      onClick: () => {
        setStatusFilter('IN_USE');
        setPage(1);
      },
    },
    {
      label: 'Maintenance',
      value: maintenanceBikes,
      hint: 'Needs attention',
      icon: AlertTriangle,
      iconWrap: 'bg-red-500/15 text-red-400',
      valueClass: maintenanceBikes > 0 ? 'text-red-400' : 'text-primary-token',
      onClick: () => {
        setStatusFilter('MAINTENANCE');
        setPage(1);
      },
    },
  ];

  const saveMut = useMutation({
    mutationFn: (payload) => {
      if (editing?.id) {
        const { campusId, registrationNumber, ...body } = payload;
        return api.patch(`/bikes/${editing.id}`, body);
      }
      return api.post('/bikes', payload);
    },
    onSuccess: () => {
      toast.success(editing ? 'Bike updated successfully' : 'Bike created successfully');
      setModalOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      qc.invalidateQueries({ queryKey: ['bikes'] });
    },
    onError: (e) => {
      setFormError(e?.message || e?.data?.message || 'Failed to save bike');
      toast.error(e?.message || 'Failed to save bike');
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id) => api.delete(`/bikes/${id}`),
    onSuccess: () => {
      toast.success('Bike deleted successfully');
      setDeleteTarget(null);
      if (selected?.id === deleteTarget?.id) setSelected(null);
      qc.invalidateQueries({ queryKey: ['bikes'] });
    },
    onError: (e) => toast.error(e.message || 'Failed to delete bike'),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }) => api.patch(`/bikes/${id}/status`, { status }),
    onSuccess: () => {
      toast.success('Status updated');
      setStatusTarget(null);
      qc.invalidateQueries({ queryKey: ['bikes'] });
      if (selected?.id === statusTarget?.id) {
        setSelected((s) => (s ? { ...s, status: newStatus } : s));
      }
    },
    onError: (e) => toast.error(e.message || 'Failed to update status'),
  });

  function openCreate() {
    setEditing(null);
    const defaultCampusId = CAMPUSES.length === 1 ? CAMPUSES[0].id : '';
    setForm({ ...EMPTY_FORM, campusId: defaultCampusId });
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(row) {
    setEditing(row);
    setForm({
      campusId: row.campusId || row.campus?.id || '',
      registrationNumber: row.registrationNumber || '',
      bikeNumber: row.bikeNumber || '',
      name: row.name || '',
      brand: row.brand || '',
      model: row.model || '',
      year: row.year ?? '',
      color: row.color || '',
      currentOdometer: row.currentOdometer ?? 0,
      imageUrls: Array.isArray(row.imageUrls) ? row.imageUrls.join(', ') : row.imageUrls || '',
    });
    setFormError('');
    setModalOpen(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!editing && !form.campusId.trim()) {
      setFormError('Please select a campus');
      return;
    }
    if (!editing && !form.registrationNumber.trim()) {
      setFormError('Registration number is required');
      return;
    }
    if (!form.name.trim() && !form.brand.trim()) {
      setFormError('Name or brand is required');
      return;
    }

    const payload = {
      bikeNumber: form.bikeNumber.trim() || null,
      name: form.name.trim() || undefined,
      brand: form.brand.trim() || undefined,
      model: form.model.trim() || undefined,
      year: form.year ? Number(form.year) : undefined,
      color: form.color.trim() || undefined,
      currentOdometer: Number(form.currentOdometer) || 0,
    };
    if (form.imageUrls.trim()) {
      payload.imageUrls = form.imageUrls
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (!editing) {
      payload.campusId = form.campusId.trim();
      payload.registrationNumber = form.registrationNumber.trim();
      if (form.bikeNumber.trim()) payload.bikeNumber = form.bikeNumber.trim();
    }
    saveMut.mutate(payload);
  }

  const columns = [
    {
      key: 'name',
      header: 'Bike',
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-[var(--color-primary-soft)] text-brand flex items-center justify-center shrink-0">
            <Bike size={16} />
          </div>
          <div className="min-w-0">
            <p className="font-medium text-primary-token truncate">
              {r.name || `${r.brand || ''} ${r.model || ''}`.trim() || '—'}
            </p>
            <p className="text-xs text-muted truncate">
              {[r.bikeNumber, r.registrationNumber || r.regNo].filter(Boolean).join(' · ') || '—'}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'brand',
      header: 'Brand / Model',
      render: (r) => (
        <span className="text-secondary">
          {[r.brand, r.model].filter(Boolean).join(' ') || '—'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge status={r.status || 'AVAILABLE'} />,
    },
    {
      key: 'odometer',
      header: 'Odometer',
      render: (r) => (
        <span className="text-secondary">
          {r.currentOdometer != null
            ? `${Number(r.currentOdometer).toLocaleString()} km`
            : '—'}
        </span>
      ),
    },
    {
      key: 'campus',
      header: 'Campus',
      render: (r) => (
        <span className="text-secondary">{r.campus?.name || r.campusName || '—'}</span>
      ),
    },
    {
      key: 'actions',
      header: '',
      cellClassName: 'w-12',
      render: (r) => (
        <ActionMenu
          items={[
            { label: 'View', icon: Eye, onClick: () => setSelected(r) },
            canUpdate && {
              label: 'Change Status',
              icon: Wrench,
              onClick: () => {
                setStatusTarget(r);
                setNewStatus(r.status || 'AVAILABLE');
              },
            },
            canUpdate && {
              label: 'Edit',
              icon: Pencil,
              onClick: () => openEdit(r),
            },
            canDelete && { divider: true },
            canDelete && {
              label: 'Delete',
              icon: Trash2,
              danger: true,
              onClick: () => setDeleteTarget(r),
            },
          ].filter(Boolean)}
        />
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Bikes"
        description="Manage RideOn fleet"
        actions={
          canCreate ? (
            <Button size="md" variant="primary" onClick={openCreate}>
              <Plus size={16} /> Add Bike
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-5">
        {bikeStats.map((s) => {
          const Icon = s.icon;
          return (
            <button
              key={s.label}
              type="button"
              onClick={s.onClick}
              aria-label={`Show ${s.label.toLowerCase()}`}
              className="group flex min-w-0 flex-col rounded-xl border border-token bg-surface p-4 text-left shadow-card transition-colors cursor-pointer hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-primary-soft)]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/50"
            >
              <div className="flex w-full items-center justify-between gap-3">
                <p className="min-w-0 truncate text-sm font-medium text-secondary">{s.label}</p>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${s.iconWrap}`}>
                  <Icon size={18} strokeWidth={2} />
                </div>
              </div>
              <div className="mt-3 flex w-full items-end justify-between gap-3">
                <p className={`text-2xl font-bold leading-none tracking-tight tabular-nums ${s.valueClass}`}>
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
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearch(searchInput.trim());
              setPage(1);
            }}
            className="flex-1 flex gap-2"
          >
            <div className="relative flex-1 max-w-sm">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <Input
                className="pl-9"
                placeholder="Search name or registration…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
              />
            </div>
            <Button type="submit" variant="secondary" size="md">
              Search
            </Button>
          </form>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="IN_USE">In Use</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="DISABLED">Disabled</option>
            <option value="RETIRED">Retired</option>
          </Select>
        </div>

        {isLoading ? <MobileListSkeleton /> : null}
        <MobileList>
        {rows.map((r) => (
          <MobileCard key={r.id} onClick={() => setSelected(r)}>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-primary-token">{r.bikeNumber || r.name || '—'}</span>
              <StatusBadge status={r.status || 'AVAILABLE'} />
            </div>
            <p className="text-sm text-secondary truncate">{r.name || [r.brand, r.model].filter(Boolean).join(' ')}</p>
            <p className="text-xs text-muted">{r.registrationNumber || '—'}</p>
          </MobileCard>
        ))}
        {!isLoading && rows.length === 0 && (
          <p className="text-sm text-muted text-center py-8">No bikes found</p>
        )}
      </MobileList>
      <div className="md:hidden">
        <Pagination
          page={page}
          limit={limit}
          total={total}
          totalPages={totalPages}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
        />
      </div>
      <div className="hidden md:block">
      <DataTable
          columns={columns}
          rows={rows}
          loading={isLoading}
          error={error?.message}
          onRetry={refetch}
          emptyTitle="No bikes found"
          emptyDescription="Add your first RideOn bike to get started."
          emptyIcon={Bike}
          page={page}
          limit={limit}
          totalPages={totalPages}
          total={total}
          onPageChange={setPage}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
          onRowClick={(row) => setSelected(row)}
        />
      </div>
      </Card>

      <Drawer
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.name || 'Bike details'}
        description={selected?.registrationNumber}
        footer={
          selected && (
            <>
              {canUpdate && (
                <Button
                  size="md"
                  variant="secondary"
                  onClick={() => {
                    setStatusTarget(selected);
                    setNewStatus(selected.status || 'AVAILABLE');
                  }}
                >
                  <Wrench size={14} /> Status
                </Button>
              )}
              {canUpdate && (
                <Button
                  size="md"
                  variant="secondary"
                  onClick={() => {
                    openEdit(selected);
                    setSelected(null);
                  }}
                >
                  <Pencil size={14} /> Edit
                </Button>
              )}
              {canDelete && (
                <Button
                  size="md"
                  variant="danger"
                  onClick={() => setDeleteTarget(selected)}
                >
                  <Trash2 size={14} /> Delete
                </Button>
              )}
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-3 text-sm">
            <div className="mb-2">
              <StatusBadge status={selected.status || 'AVAILABLE'} />
            </div>
            {[
              ['Name', selected.name],
              ['Bike Number', selected.bikeNumber],
              ['Registration', selected.registrationNumber],
              ['Brand', selected.brand],
              ['Model', selected.model],
              ['Year', selected.year],
              ['Color', selected.color],
              [
                'Odometer',
                selected.currentOdometer != null
                  ? `${Number(selected.currentOdometer).toLocaleString()} km`
                  : null,
              ],
              ['Campus', selected.campus?.name || selected.campusName],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex justify-between gap-4 border-b border-token pb-2.5"
              >
                <span className="text-muted">{label}</span>
                <span className="font-medium text-primary-token text-right">
                  {value ?? '—'}
                </span>
              </div>
            ))}
          </div>
        )}
      </Drawer>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit bike' : 'Add bike'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && <p className="text-sm text-red-500">{formError}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
            {!editing && (
              <>
                <div>
                  <label className="block text-sm font-medium text-secondary mb-1.5">
                    Campus <span className="text-danger">*</span>
                  </label>
                  <Select
                    value={form.campusId}
                    onChange={(e) => setForm({ ...form, campusId: e.target.value })}
                    required
                    className="w-full"
                  >
                    <option value="">Select campus</option>
                    {CAMPUSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}{c.location ? ` — ${c.location}` : ''}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-secondary mb-1.5">
                    Registration number <span className="text-danger">*</span>
                  </label>
                  <Input
                    value={form.registrationNumber}
                    onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                    placeholder="e.g. KL-02-AB-1234"
                    required
                  />
                </div>
              </>
            )}
            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Bike number</label>
              <Input
                value={form.bikeNumber}
                onChange={(e) => setForm({ ...form, bikeNumber: e.target.value })}
                placeholder="Internal bike number"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Name</label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Display name"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Brand</label>
              <Input
                value={form.brand}
                onChange={(e) => setForm({ ...form, brand: e.target.value })}
                placeholder="e.g. Honda"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Model</label>
              <Input
                value={form.model}
                onChange={(e) => setForm({ ...form, model: e.target.value })}
                placeholder="e.g. Activa"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Year</label>
              <Input
                type="number"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                placeholder="e.g. 2024"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Color</label>
              <Input
                value={form.color}
                onChange={(e) => setForm({ ...form, color: e.target.value })}
                placeholder="e.g. Black"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-secondary mb-1.5">Odometer</label>
              <Input
                type="number"
                value={form.currentOdometer}
                onChange={(e) => setForm({ ...form, currentOdometer: e.target.value })}
                placeholder="km"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-secondary mb-1.5">Image URLs (comma-separated)</label>
              <Input
                value={form.imageUrls}
                onChange={(e) => setForm({ ...form, imageUrls: e.target.value })}
                placeholder="https://..., https://..."
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={saveMut.isPending}>{saveMut.isPending ? 'Saving…' : 'Save'}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!statusTarget} onClose={() => setStatusTarget(null)} title="Change status">
        <div className="space-y-3">
          <Select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
            <option value="AVAILABLE">Available</option>
            <option value="IN_USE">In Use</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="DISABLED">Disabled</option>
            <option value="RETIRED">Retired</option>
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setStatusTarget(null)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={statusMut.isPending}
              onClick={() => statusMut.mutate({ id: statusTarget.id, status: newStatus })}
            >
              Update
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMut.mutate(deleteTarget.id)}
        title="Delete bike?"
        description={`Delete ${deleteTarget?.name || deleteTarget?.registrationNumber}? This will soft-delete the bike (isActive = false).`}
        confirmLabel="Delete Bike"
        loading={deleteMut.isPending}
      />
    </div>
  );
}
