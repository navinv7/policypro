import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  FileSearch,
  Paperclip,
  Plus,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { usePagination } from '../hooks/usePagination';
import { Claim } from '../types';
import { exportToCsv } from '../utils/csv';
import { formatDate, formatINR, todayISO } from '../utils/format';
import { ClaimModal } from '../components/forms/ClaimModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { StatusLabel } from '../components/ui/StatusLabel';

export function ClaimsPage() {
  const { visibleClaims, getHolderById, updateClaim, deleteClaim, currentUser } = useApp();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClaim, setEditingClaim] = useState<Claim | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Claim | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleClaims
      .filter((c) => {
        if (statusFilter !== 'All' && c.status !== statusFilter) return false;
        if (!q) return true;
        const holderName = getHolderById(c.holderId)?.fullName.toLowerCase() ?? '';
        return (
          c.id.toLowerCase().includes(q) ||
          c.policyId.toLowerCase().includes(q) ||
          c.claimType.toLowerCase().includes(q) ||
          holderName.includes(q)
        );
      })
      .sort((a, b) => b.claimDate.localeCompare(a.claimDate));
  }, [visibleClaims, query, statusFilter, getHolderById]);

  const pagination = usePagination(filtered, 8);

  const totalClaimed = filtered.reduce((s, c) => s + c.claimAmount, 0);
  const totalSettled = filtered
    .filter((c) => c.status === 'Settled' || c.status === 'Approved')
    .reduce((s, c) => s + (c.approvedAmount ?? c.claimAmount), 0);

  const quickStatus = (claim: Claim, status: Claim['status']) => {
    updateClaim(claim.id, {
      status,
      approvedAmount:
        status === 'Approved' || status === 'Settled'
          ? claim.approvedAmount ?? claim.claimAmount
          : claim.approvedAmount,
      reviewedBy: currentUser?.name,
      reviewedDate: todayISO(),
    });
    showToast(`Claim ${claim.id} marked ${status}`, 'success');
  };

  const handleExport = () => {
    const rows = filtered.map((c) => ({
      claimId: c.id,
      policyId: c.policyId,
      holderName: getHolderById(c.holderId)?.fullName ?? c.holderId,
      claimType: c.claimType,
      claimDate: c.claimDate,
      claimAmount: c.claimAmount,
      approvedAmount: c.approvedAmount ?? '',
      status: c.status,
      reviewedBy: c.reviewedBy ?? '',
      reviewerNotes: c.reviewerNotes ?? '',
    }));
    const ok = exportToCsv('policypro_claims.csv', rows);
    showToast(ok ? 'Claims CSV exported' : 'No claims to export', ok ? 'success' : 'warning');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937] dark:text-[#F1EFFA]">
            Claim Processing
          </h2>
          <p className="text-sm text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
            Claimed: {formatINR(totalClaimed)} · Approved/Settled: {formatINR(totalSettled)}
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
              setEditingClaim(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
          >
            <Plus className="h-4 w-4" />
            Register Claim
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
            placeholder="Search claim ID, policy ID, type, or holder..."
            className="h-9 w-full rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] pl-9 pr-3 text-sm outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            pagination.setPage(1);
          }}
          className="h-9 rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] px-3 text-sm text-[#374151] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#D1CBE3]"
        >
          <option value="All">All statuses</option>
          <option value="Submitted">Submitted</option>
          <option value="Under Review">Under Review</option>
          <option value="Approved">Approved</option>
          <option value="Rejected">Rejected</option>
          <option value="Settled">Settled</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="h-6 w-6" />}
          title="No claims found"
          description="Register a claim or adjust the status filter."
          actionLabel="Register Claim"
          onAction={() => {
            setEditingClaim(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                  <th className="px-4 py-3">Claim & Policy</th>
                  <th className="px-4 py-3">Holder</th>
                  <th className="px-4 py-3">Claim Type</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                {pagination.paginatedItems.map((c) => {
                  const holder = getHolderById(c.holderId);
                  return (
                    <tr key={c.id} className="hover:bg-[#F8F7FC] dark:hover:bg-[#1E1B2B]">
                      <td className="px-4 py-3">
                        <p className="font-mono text-xs font-semibold">{c.id}</p>
                        <p className="font-mono text-xs text-[#6B7280] dark:text-[#9E97B8]">
                          {c.policyId}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{holder?.fullName ?? c.holderId}</p>
                        {(c.documents?.length ?? 0) > 0 && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#7C3AED] dark:text-[#C4B5FD]">
                            <Paperclip className="h-3 w-3" />
                            {c.documents!.length} attachment
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <p>{c.claimType}</p>
                        <p className="max-w-xs truncate text-xs text-[#6B7280] dark:text-[#9E97B8]">
                          {c.description}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[#6B7280] dark:text-[#9E97B8]">
                        {formatDate(c.claimDate)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        <div className="font-medium">{formatINR(c.claimAmount)}</div>
                        {typeof c.approvedAmount === 'number' && (
                          <div className="text-[11px] text-emerald-700 dark:text-emerald-400">
                            Appr: {formatINR(c.approvedAmount)}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={c.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          {(c.status === 'Submitted' || c.status === 'Under Review') && (
                            <>
                              <button
                                type="button"
                                onClick={() => quickStatus(c, 'Approved')}
                                title="Approve claim"
                                aria-label={`Approve ${c.id}`}
                                className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => quickStatus(c, 'Rejected')}
                                title="Reject claim"
                                aria-label={`Reject ${c.id}`}
                                className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                              >
                                <XCircle className="h-4 w-4" />
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingClaim(c);
                              setModalOpen(true);
                            }}
                            title="Review & edit claim"
                            aria-label={`Review ${c.id}`}
                            className="rounded-lg p-1.5 text-[#7C3AED] hover:bg-[#EDE7FF] dark:text-[#C4B5FD] dark:hover:bg-[#241F35]"
                          >
                            <FileSearch className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            aria-label={`Delete ${c.id}`}
                            className="rounded-lg p-1.5 text-[#6B7280] hover:bg-red-50 hover:text-red-600 dark:text-[#9E97B8]"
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

      <ClaimModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingClaim={editingClaim}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Claim Record?"
        description={`Remove claim ${deleteTarget?.id} permanently from LocalStorage?`}
        confirmLabel="Delete Claim"
        onConfirm={() => {
          if (deleteTarget) {
            deleteClaim(deleteTarget.id);
            showToast('Claim deleted', 'info', deleteTarget.id);
          }
        }}
      />
    </div>
  );
}
