import { useMemo, useState } from 'react';
import {
  CreditCard,
  Download,
  FileText,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { usePagination } from '../hooks/usePagination';
import { Policy } from '../types';
import { exportToCsv } from '../utils/csv';
import { formatDate, formatINR } from '../utils/format';
import { PaymentModal } from '../components/forms/PaymentModal';
import { PolicyModal } from '../components/forms/PolicyModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { StatusLabel } from '../components/ui/StatusLabel';

export function PoliciesPage() {
  const { visiblePolicies, getHolderById, deletePolicy, navigate } = useApp();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<Policy | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Policy | null>(null);
  const [payPolicy, setPayPolicy] = useState<Policy | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visiblePolicies.filter((p) => {
      if (typeFilter !== 'All' && p.policyType !== typeFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (!q) return true;
      const holderName = getHolderById(p.holderId)?.fullName.toLowerCase() ?? '';
      return (
        p.id.toLowerCase().includes(q) ||
        p.planName.toLowerCase().includes(q) ||
        p.policyType.toLowerCase().includes(q) ||
        p.agentName.toLowerCase().includes(q) ||
        holderName.includes(q)
      );
    });
  }, [visiblePolicies, query, typeFilter, statusFilter, getHolderById]);

  const pagination = usePagination(filtered, 8);

  const totalSumAssured = filtered.reduce((s, p) => s + p.sumAssured, 0);
  const activeCount = filtered.filter((p) => p.status === 'Active').length;

  const handleExport = () => {
    const rows = filtered.map((p) => ({
      policyId: p.id,
      holderId: p.holderId,
      holderName: getHolderById(p.holderId)?.fullName ?? p.holderId,
      policyType: p.policyType,
      planName: p.planName,
      premiumAmount: p.premiumAmount,
      sumAssured: p.sumAssured,
      frequency: p.paymentFrequency,
      termYears: p.policyTermYears,
      startDate: p.startDate,
      endDate: p.endDate,
      nextDueDate: p.nextDueDate,
      agentName: p.agentName,
      status: p.status,
    }));
    const ok = exportToCsv('policypro_policies.csv', rows);
    showToast(ok ? 'Policies CSV exported' : 'No policies to export', ok ? 'success' : 'warning');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937] dark:text-[#F1EFFA]">
            Policies & Issuance
          </h2>
          <p className="text-sm text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
            {activeCount} active · Total cover {formatINR(totalSumAssured)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0F0] bg-white px-3.5 py-2 text-sm font-medium text-[#374151] hover:bg-[#EDE7FF] hover:text-[#6D28D9] dark:border-[#2E2944] dark:bg-[#16141F] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingPolicy(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
          >
            <Plus className="h-4 w-4" />
            Issue Policy
          </button>
        </div>
      </div>

      {/* Filters */}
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
            placeholder="Search policy ID, plan, holder, or agent..."
            className="h-9 w-full rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] pl-9 pr-3 text-sm outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA]"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            pagination.setPage(1);
          }}
          className="h-9 rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] px-3 text-sm text-[#374151] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#D1CBE3]"
        >
          <option value="All">All categories</option>
          <option value="Endowment Plan">Endowment Plan</option>
          <option value="Health Insurance">Health Insurance</option>
          <option value="Money Back Plan">Money Back Plan</option>
          <option value="Child Plan">Child Plan</option>
          <option value="Pension Plan">Pension Plan</option>
          <option value="Term Insurance">Term Insurance</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            pagination.setPage(1);
          }}
          className="h-9 rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] px-3 text-sm text-[#374151] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#D1CBE3]"
        >
          <option value="All">All statuses</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
          <option value="Renewal Due">Renewal Due</option>
          <option value="Lapsed">Lapsed</option>
          <option value="Matured">Matured</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-6 w-6" />}
          title="No policies match your filters"
          description="Issue a new policy or clear filters to see existing records."
          actionLabel="Issue Policy"
          onAction={() => {
            setEditingPolicy(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                  <th className="px-4 py-3">Policy ID</th>
                  <th className="px-4 py-3">Policy Holder</th>
                  <th className="px-4 py-3">Plan & Category</th>
                  <th className="px-4 py-3 text-right">Premium</th>
                  <th className="px-4 py-3 text-right">Sum Assured</th>
                  <th className="px-4 py-3">Term Window</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                {pagination.paginatedItems.map((p) => {
                  const holder = getHolderById(p.holderId);
                  return (
                    <tr
                      key={p.id}
                      className="transition-colors hover:bg-[#F8F7FC] dark:hover:bg-[#1E1B2B]"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-[#6B7280] dark:text-[#9E97B8]">
                        {p.id}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => navigate('holder-detail', p.holderId)}
                          className="font-medium text-[#1F2937] hover:text-[#7C3AED] dark:text-[#F1EFFA] dark:hover:text-[#C4B5FD]"
                        >
                          {holder?.fullName ?? p.holderId}
                        </button>
                        <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
                          Agent: {p.agentName}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{p.planName}</p>
                        <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
                          {p.policyType} · {p.paymentFrequency}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {formatINR(p.premiumAmount)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {formatINR(p.sumAssured)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                        <div>{p.policyTermYears} years</div>
                        <div>{formatDate(p.startDate)} – {formatDate(p.endDate)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={p.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setPayPolicy(p)}
                            title="Record premium payment"
                            aria-label={`Record payment for ${p.id}`}
                            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:text-[#9E97B8] dark:hover:bg-[#241F35]"
                          >
                            <CreditCard className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPolicy(p);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit ${p.id}`}
                            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:text-[#9E97B8] dark:hover:bg-[#241F35]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            aria-label={`Delete ${p.id}`}
                            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-red-50 hover:text-red-600 dark:text-[#9E97B8] dark:hover:bg-red-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
      )}

      <PolicyModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingPolicy={editingPolicy}
      />
      <PaymentModal
        open={Boolean(payPolicy)}
        onClose={() => setPayPolicy(null)}
        defaultHolderId={payPolicy?.holderId}
        defaultPolicyId={payPolicy?.id}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Policy?"
        description={`Delete policy ${deleteTarget?.id} (${deleteTarget?.planName}) and its linked payment, renewal, and claim records?`}
        confirmLabel="Delete Policy"
        onConfirm={() => {
          if (deleteTarget) {
            deletePolicy(deleteTarget.id);
            showToast('Policy deleted', 'info', deleteTarget.id);
          }
        }}
      />
    </div>
  );
}
