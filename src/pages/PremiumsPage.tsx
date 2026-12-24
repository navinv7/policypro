import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Download,
  Info,
  Plus,
  Receipt,
  Search,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { usePagination } from '../hooks/usePagination';
import { PremiumPayment } from '../types';
import { exportToCsv } from '../utils/csv';
import { formatDate, formatINR } from '../utils/format';
import { PaymentModal } from '../components/forms/PaymentModal';
import { ReceiptModal } from '../components/forms/ReceiptModal';
import { EmptyState } from '../components/ui/EmptyState';
import { Pagination } from '../components/ui/Pagination';
import { StatusLabel } from '../components/ui/StatusLabel';

export function PremiumsPage() {
  const { visiblePayments, getHolderById, getPolicyById, updatePaymentStatus } = useApp();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [payOpen, setPayOpen] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<PremiumPayment | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visiblePayments
      .filter((p) => {
        if (methodFilter !== 'All' && p.paymentMethod !== methodFilter) return false;
        if (statusFilter !== 'All' && p.status !== statusFilter) return false;
        if (!q) return true;
        const holderName = getHolderById(p.holderId)?.fullName.toLowerCase() ?? '';
        return (
          p.receiptNumber.toLowerCase().includes(q) ||
          p.transactionId.toLowerCase().includes(q) ||
          p.policyId.toLowerCase().includes(q) ||
          holderName.includes(q)
        );
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [visiblePayments, query, methodFilter, statusFilter, getHolderById]);

  const pagination = usePagination(filtered, 8);

  const paidTotal = filtered
    .filter((p) => p.status === 'Paid')
    .reduce((s, p) => s + p.amount, 0);
  const pendingTotal = filtered
    .filter((p) => p.status === 'Pending')
    .reduce((s, p) => s + p.amount, 0);

  const handleExport = () => {
    const rows = filtered.map((p) => ({
      receiptNumber: p.receiptNumber,
      transactionId: p.transactionId,
      holderName: getHolderById(p.holderId)?.fullName ?? p.holderId,
      holderId: p.holderId,
      policyId: p.policyId,
      amount: p.amount,
      paymentDate: p.paymentDate,
      paymentMethod: p.paymentMethod,
      status: p.status,
      recordedBy: p.recordedBy,
    }));
    const ok = exportToCsv('policypro_premium_payments.csv', rows);
    showToast(ok ? 'Payment ledger exported' : 'No payments to export', ok ? 'success' : 'warning');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937] dark:text-[#F1EFFA]">
            Premium Collection
          </h2>
          <p className="text-sm text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
            Collected: {formatINR(paidTotal)} · Pending: {formatINR(pendingTotal)}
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
            onClick={() => setPayOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
          >
            <Plus className="h-4 w-4" />
            Record Payment
          </button>
        </div>
      </div>

      {/* Simulation Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E0F5] bg-white px-4 py-3 text-xs text-[#6B7280] dark:border-[#2A263D] dark:bg-[#16141F] dark:text-[#9E97B8]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED] dark:text-[#C4B5FD]" />
        <span>
          <strong className="text-[#1F2937] dark:text-[#F1EFFA]">Simulated Payment Ledger:</strong> Recording a payment updates LocalStorage records and generates a printable/downloadable HTML receipt. No external payment gateway is connected.
        </span>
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
            placeholder="Search receipt, transaction ID, policy, or holder..."
            className="h-9 w-full rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] pl-9 pr-3 text-sm outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA]"
          />
        </div>
        <select
          value={methodFilter}
          onChange={(e) => {
            setMethodFilter(e.target.value);
            pagination.setPage(1);
          }}
          className="h-9 rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] px-3 text-sm text-[#374151] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#D1CBE3]"
        >
          <option value="All">All methods</option>
          <option value="UPI">UPI</option>
          <option value="Bank Transfer">Bank Transfer</option>
          <option value="Card">Card</option>
          <option value="Cash">Cash</option>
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
          <option value="Paid">Paid</option>
          <option value="Pending">Pending</option>
          <option value="Failed">Failed</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-6 w-6" />}
          title="No payments found"
          description="Record a simulated premium payment or adjust your filter criteria."
          actionLabel="Record Payment"
          onAction={() => setPayOpen(true)}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                  <th className="px-4 py-3">Receipt No.</th>
                  <th className="px-4 py-3">Policy Holder</th>
                  <th className="px-4 py-3">Policy ID</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Method & Ref</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                {pagination.paginatedItems.map((p) => {
                  const holder = getHolderById(p.holderId);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8F7FC] dark:hover:bg-[#1E1B2B]">
                      <td className="px-4 py-3 font-mono text-xs font-medium text-[#1F2937] dark:text-[#F1EFFA]">
                        {p.receiptNumber}
                      </td>
                      <td className="px-4 py-3 font-medium">{holder?.fullName ?? p.holderId}</td>
                      <td className="px-4 py-3 font-mono text-xs text-[#6B7280] dark:text-[#9E97B8]">
                        {p.policyId}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums text-[#6B7280] dark:text-[#9E97B8]">
                        {formatDate(p.paymentDate)}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{p.paymentMethod}</div>
                        <div className="font-mono text-[#6B7280] dark:text-[#9E97B8]">
                          {p.transactionId}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-medium tabular-nums">
                        {formatINR(p.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={p.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {p.status === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => {
                                updatePaymentStatus(p.id, 'Paid');
                                showToast('Payment marked Paid', 'success', p.receiptNumber);
                              }}
                              title="Mark as Paid"
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Confirm
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setReceiptPayment(p)}
                            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#7C3AED] hover:bg-[#EDE7FF] dark:text-[#C4B5FD] dark:hover:bg-[#241F35]"
                          >
                            <Receipt className="h-3.5 w-3.5" />
                            Receipt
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

      <PaymentModal
        open={payOpen}
        onClose={() => setPayOpen(false)}
        onPaymentRecorded={(payment) => setReceiptPayment(payment)}
      />
      <ReceiptModal
        open={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        payment={receiptPayment}
        holder={receiptPayment ? getHolderById(receiptPayment.holderId) : undefined}
        policy={receiptPayment ? getPolicyById(receiptPayment.policyId) : undefined}
      />
    </div>
  );
}
