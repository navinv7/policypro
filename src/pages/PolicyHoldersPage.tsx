import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { usePagination } from '../hooks/usePagination';
import { PolicyHolder } from '../types';
import { exportToCsv } from '../utils/csv';
import { formatDate, formatINR, getInitials } from '../utils/format';
import { PolicyHolderModal } from '../components/forms/PolicyHolderModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { StatusLabel } from '../components/ui/StatusLabel';

type SortField = 'fullName' | 'registrationDate' | 'policies';

export function PolicyHoldersPage() {
  const { visibleHolders, visiblePolicies, navigate, deleteHolder } = useApp();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [cityFilter, setCityFilter] = useState<string>('All');
  const [sortField, setSortField] = useState<SortField>('registrationDate');
  const [sortAsc, setSortAsc] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHolder, setEditingHolder] = useState<PolicyHolder | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PolicyHolder | null>(null);

  const policyCountMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of visiblePolicies) {
      map[p.holderId] = (map[p.holderId] ?? 0) + 1;
    }
    return map;
  }, [visiblePolicies]);

  const cities = useMemo(
    () => Array.from(new Set(visibleHolders.map((h) => h.city))).sort(),
    [visibleHolders]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleHolders
      .filter((h) => {
        if (statusFilter !== 'All' && h.status !== statusFilter) return false;
        if (cityFilter !== 'All' && h.city !== cityFilter) return false;
        if (!q) return true;
        return (
          h.fullName.toLowerCase().includes(q) ||
          h.id.toLowerCase().includes(q) ||
          h.email.toLowerCase().includes(q) ||
          h.phone.includes(q) ||
          h.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortField === 'fullName') cmp = a.fullName.localeCompare(b.fullName);
        else if (sortField === 'policies') {
          cmp = (policyCountMap[a.id] ?? 0) - (policyCountMap[b.id] ?? 0);
        } else {
          cmp = a.registrationDate.localeCompare(b.registrationDate);
        }
        return sortAsc ? cmp : -cmp;
      });
  }, [visibleHolders, query, statusFilter, cityFilter, sortField, sortAsc, policyCountMap]);

  const pagination = usePagination(filtered, 8);

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortAsc((a) => !a);
    else {
      setSortField(field);
      setSortAsc(field === 'fullName');
    }
  };

  const handleExport = () => {
    const rows = filtered.map((h) => ({
      id: h.id,
      fullName: h.fullName,
      email: h.email,
      phone: h.phone,
      city: h.city,
      state: h.state,
      occupation: h.occupation,
      annualIncome: h.annualIncome,
      nomineeName: h.nomineeName,
      nomineeRelationship: h.nomineeRelationship,
      totalPolicies: policyCountMap[h.id] ?? 0,
      registrationDate: h.registrationDate,
      status: h.status,
      assignedAgent: h.assignedAgentName,
    }));
    const ok = exportToCsv('policypro_holders.csv', rows);
    showToast(ok ? 'CSV exported' : 'No data to export', ok ? 'success' : 'warning');
  };

  return (
    <div className="space-y-5">
      {/* Toolbar Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937] dark:text-[#F1EFFA]">
            Policy Holder Directory
          </h2>
          <p className="text-sm text-[#6B7280] dark:text-[#9E97B8]">
            {filtered.length} matching records · Register, inspect, or export customer profiles.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0F0] bg-white px-3.5 py-2 text-sm font-medium text-[#374151] hover:bg-[#EDE7FF] hover:text-[#6D28D9] whitespace-nowrap shrink-0 dark:border-[#2E2944] dark:bg-[#16141F] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingHolder(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Register Holder
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5E0F5] bg-white p-3.5 dark:border-[#2A263D] dark:bg-[#16141F]">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              pagination.setPage(1);
            }}
            placeholder="Search by name, ID, email, phone, or city..."
            className="h-9 w-full rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] pl-9 pr-3 text-sm outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            pagination.setPage(1);
          }}
          aria-label="Filter by status"
          className="h-9 rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] px-3 text-sm text-[#374151] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#D1CBE3]"
        >
          <option value="All">All statuses</option>
          <option value="Active">Active</option>
          <option value="Pending KYC">Pending KYC</option>
          <option value="Inactive">Inactive</option>
        </select>

        <select
          value={cityFilter}
          onChange={(e) => {
            setCityFilter(e.target.value);
            pagination.setPage(1);
          }}
          aria-label="Filter by city"
          className="h-9 rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] px-3 text-sm text-[#374151] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#D1CBE3]"
        >
          <option value="All">All cities</option>
          {cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <div className="flex items-center rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] p-0.5 dark:border-[#2E2944] dark:bg-[#1E1B2B]">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            aria-label="Table view"
            className={`rounded-md p-1.5 transition-colors ${
              viewMode === 'table'
                ? 'bg-white text-[#7C3AED] shadow-sm dark:bg-[#2A2044] dark:text-[#D8B4FE]'
                : 'text-[#6B7280] hover:text-[#1F2937] dark:text-[#9E97B8]'
            }`}
          >
            <List className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            aria-label="Grid view"
            className={`rounded-md p-1.5 transition-colors ${
              viewMode === 'grid'
                ? 'bg-white text-[#7C3AED] shadow-sm dark:bg-[#2A2044] dark:text-[#D8B4FE]'
                : 'text-[#6B7280] hover:text-[#1F2937] dark:text-[#9E97B8]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No policy holders found"
          description="Try clearing your search filters or register a new policy holder."
          actionLabel="Register Policy Holder"
          onAction={() => {
            setEditingHolder(null);
            setModalOpen(true);
          }}
        />
      ) : viewMode === 'table' ? (
        <div className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                  <th className="px-4 py-3">Holder ID</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('fullName')}
                      className="inline-flex items-center gap-1 hover:text-[#7C3AED]"
                    >
                      Name <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Email & Phone</th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('policies')}
                      className="inline-flex items-center gap-1 hover:text-[#7C3AED]"
                    >
                      Policies <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('registrationDate')}
                      className="inline-flex items-center gap-1 hover:text-[#7C3AED]"
                    >
                      Registered <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                {pagination.paginatedItems.map((h) => (
                  <tr
                    key={h.id}
                    className="transition-colors hover:bg-[#F8F7FC] dark:hover:bg-[#1E1B2B]"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                      {h.id}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => navigate('holder-detail', h.id)}
                        className="text-left font-medium text-[#1F2937] hover:text-[#7C3AED] dark:text-[#F1EFFA] dark:hover:text-[#C4B5FD]"
                      >
                        {h.fullName}
                      </button>
                      <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
                        {h.city} · {h.occupation}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4B5563] dark:text-[#BDB6D3]">
                      <div>{h.email}</div>
                      <div className="font-mono text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                        +91 {h.phone}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-medium tabular-nums">
                      {policyCountMap[h.id] ?? 0}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                      {formatDate(h.registrationDate)}
                    </td>
                    <td className="px-4 py-3">
                      <StatusLabel status={h.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => navigate('holder-detail', h.id)}
                          aria-label={`View ${h.fullName}`}
                          className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:text-[#9E97B8] dark:hover:bg-[#241F35]"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingHolder(h);
                            setModalOpen(true);
                          }}
                          aria-label={`Edit ${h.fullName}`}
                          className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:text-[#9E97B8] dark:hover:bg-[#241F35]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(h)}
                          aria-label={`Delete ${h.fullName}`}
                          className="rounded-lg p-1.5 text-[#6B7280] hover:bg-red-50 hover:text-red-600 dark:text-[#9E97B8] dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            startIndex={pagination.startIndex}
            endIndex={pagination.endIndex}
            totalItems={pagination.totalItems}
            onPageChange={pagination.setPage}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {pagination.paginatedItems.map((h) => (
              <div
                key={h.id}
                className="flex flex-col rounded-xl border border-[#E5E0F5] bg-white p-5 transition-colors hover:border-[#C4B5FD] dark:border-[#2A263D] dark:bg-[#16141F] dark:hover:border-[#4C3F78]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EDE7FF] font-display text-sm font-bold text-[#6D28D9] dark:bg-[#281F42] dark:text-[#D8B4FE]">
                      {getInitials(h.fullName)}
                    </div>
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => navigate('holder-detail', h.id)}
                        className="truncate text-left text-sm font-semibold text-[#1F2937] hover:text-[#7C3AED] dark:text-[#F1EFFA]"
                      >
                        {h.fullName}
                      </button>
                      <p className="font-mono text-xs text-[#6B7280] dark:text-[#9E97B8]">{h.id}</p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 space-y-1 text-xs text-[#6B7280] dark:text-[#9E97B8]">
                  <p className="truncate">{h.email}</p>
                  <p className="font-mono tabular-nums">+91 {h.phone} · {h.city}</p>
                  <p className="tabular-nums">
                    Income: {formatINR(h.annualIncome)} · {policyCountMap[h.id] ?? 0} policies
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#F0ECF9] pt-3 dark:border-[#242038]">
                  <StatusLabel status={h.status} />
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => navigate('holder-detail', h.id)}
                      className="rounded p-1 text-[#7C3AED] hover:bg-[#EDE7FF] dark:text-[#C4B5FD] dark:hover:bg-[#241F35]"
                      aria-label="View profile"
                    >
                      <Eye className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHolder(h);
                        setModalOpen(true);
                      }}
                      className="rounded p-1 text-[#6B7280] hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:text-[#9E97B8]"
                      aria-label="Edit holder"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(h)}
                      className="rounded p-1 text-[#6B7280] hover:bg-red-50 hover:text-red-600 dark:text-[#9E97B8]"
                      aria-label="Delete holder"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              startIndex={pagination.startIndex}
              endIndex={pagination.endIndex}
              totalItems={pagination.totalItems}
              onPageChange={pagination.setPage}
            />
          </div>
        </div>
      )}

      <PolicyHolderModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingHolder={editingHolder}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Policy Holder?"
        description={`Deleting ${deleteTarget?.fullName} (${deleteTarget?.id}) will also remove their associated policies, payments, renewals, claims, and communication history from LocalStorage.`}
        confirmLabel="Delete Holder"
        onConfirm={() => {
          if (deleteTarget) {
            deleteHolder(deleteTarget.id);
            showToast('Policy holder removed', 'info', deleteTarget.fullName);
          }
        }}
      />
    </div>
  );
}
