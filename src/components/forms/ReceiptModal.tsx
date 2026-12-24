import { Download, Printer, Shield } from 'lucide-react';
import { Policy, PolicyHolder, PremiumPayment } from '../../types';
import { formatDate, formatINR } from '../../utils/format';
import { downloadReceiptHtml } from '../../utils/receipt';
import { Modal } from '../ui/Modal';

interface ReceiptModalProps {
  open: boolean;
  onClose: () => void;
  payment: PremiumPayment | null;
  holder?: PolicyHolder;
  policy?: Policy;
}

export function ReceiptModal({ open, onClose, payment, holder, policy }: ReceiptModalProps) {
  if (!payment) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Payment Receipt"
      subtitle={`Simulated receipt ${payment.receiptNumber}`}
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={() => downloadReceiptHtml(payment, holder, policy)}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0F0] px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#EDE7FF] hover:text-[#6D28D9] dark:border-[#2E2944] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]"
          >
            <Download className="h-4 w-4" />
            Download Receipt
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
          >
            <Printer className="h-4 w-4" />
            Print
          </button>
        </>
      }
    >
      <div className="print-surface rounded-xl border border-[#E5E0F5] bg-white p-6 text-[#1F2937] dark:border-[#2A263D] dark:bg-[#1E1B2B] dark:text-[#F1EFFA]">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E5E0F5] pb-5 dark:border-[#2E2944]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#7C3AED] text-white">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-lg font-bold text-[#7C3AED] dark:text-[#C4B5FD]">
                PolicyPro
              </p>
              <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
                Data Alcott Systems · WD-LIC-002
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right">
            <p className="font-mono text-sm font-semibold">{payment.receiptNumber}</p>
            <p className="text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
              Date: {formatDate(payment.paymentDate)}
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Policy Holder</p>
            <p className="font-semibold">{holder?.fullName ?? payment.holderId}</p>
            <p className="font-mono text-xs text-[#6B7280] dark:text-[#9E97B8]">{payment.holderId}</p>
            {holder?.email && (
              <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">{holder.email}</p>
            )}
          </div>
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Policy</p>
            <p className="font-mono font-semibold">{payment.policyId}</p>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
              {policy?.policyType ?? 'Insurance'} · {policy?.planName ?? ''}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Payment Method</p>
            <p className="font-medium">{payment.paymentMethod}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Transaction ID</p>
            <p className="font-mono font-medium">{payment.transactionId}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Status</p>
            <p className="font-medium">{payment.status}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Recorded By</p>
            <p className="font-medium">{payment.recordedBy}</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#EDE7FF] px-5 py-4 dark:bg-[#2A2044]">
          <div>
            <p className="text-xs font-medium text-[#5B21B6] dark:text-[#D8B4FE]">
              Total Premium Amount Received
            </p>
            <p className="text-xs text-[#6D28D9] dark:text-[#C4B5FD]">
              {payment.notes || 'Regular policy premium payment'}
            </p>
          </div>
          <p className="font-mono text-2xl font-bold text-[#4C1D95] tabular-nums dark:text-white">
            {formatINR(payment.amount, true)}
          </p>
        </div>

        <p className="mt-5 border-t border-[#E5E0F5] pt-4 text-[11px] leading-relaxed text-[#6B7280] dark:border-[#2E2944] dark:text-[#9E97B8]">
          Educational Demonstration Notice: This receipt is generated client-side by PolicyPro (DAS-LIC-002). Payment processing is simulated and no real financial transaction occurred.
        </p>
      </div>
    </Modal>
  );
}
