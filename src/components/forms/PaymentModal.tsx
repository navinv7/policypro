import React, { useEffect, useMemo, useState } from 'react';
import { Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { PaymentMethod, PaymentStatus, PremiumPayment } from '../../types';
import { todayISO } from '../../utils/format';
import { generateTransactionId } from '../../utils/id';
import { Modal } from '../ui/Modal';

interface PaymentModalProps {
  open: boolean;
  onClose: () => void;
  defaultHolderId?: string;
  defaultPolicyId?: string;
  linkedRenewalId?: string;
  onPaymentRecorded?: (payment: PremiumPayment) => void;
}

const METHODS: PaymentMethod[] = ['UPI', 'Bank Transfer', 'Card', 'Cash'];
const STATUSES: PaymentStatus[] = ['Paid', 'Pending', 'Failed'];

export function PaymentModal({
  open,
  onClose,
  defaultHolderId,
  defaultPolicyId,
  linkedRenewalId,
  onPaymentRecorded,
}: PaymentModalProps) {
  const { visibleHolders, visiblePolicies, recordPayment } = useApp();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    holderId: '',
    policyId: '',
    amount: '',
    paymentDate: todayISO(),
    paymentMethod: 'UPI' as PaymentMethod,
    transactionId: '',
    status: 'Paid' as PaymentStatus,
    notes: '',
  });
  const [error, setError] = useState('');

  const holderPolicies = useMemo(
    () => visiblePolicies.filter((p) => p.holderId === form.holderId),
    [visiblePolicies, form.holderId]
  );

  useEffect(() => {
    if (!open) return;
    setError('');
    const initHolder =
      defaultHolderId ||
      (defaultPolicyId
        ? visiblePolicies.find((p) => p.id === defaultPolicyId)?.holderId
        : undefined) ||
      visibleHolders[0]?.id ||
      '';
    const matchingPolicies = visiblePolicies.filter((p) => p.holderId === initHolder);
    const initPolicy =
      matchingPolicies.find((p) => p.id === defaultPolicyId) ?? matchingPolicies[0];

    setForm({
      holderId: initHolder,
      policyId: initPolicy?.id ?? '',
      amount: initPolicy ? String(initPolicy.premiumAmount) : '',
      paymentDate: todayISO(),
      paymentMethod: 'UPI',
      transactionId: generateTransactionId('UPI'),
      status: 'Paid',
      notes: linkedRenewalId ? 'Renewal premium payment (simulated)' : '',
    });
  }, [open, defaultHolderId, defaultPolicyId, linkedRenewalId, visibleHolders, visiblePolicies]);

  const handleHolderChange = (holderId: string) => {
    const policies = visiblePolicies.filter((p) => p.holderId === holderId);
    const first = policies[0];
    setForm((prev) => ({
      ...prev,
      holderId,
      policyId: first?.id ?? '',
      amount: first ? String(first.premiumAmount) : '',
    }));
  };

  const handlePolicyChange = (policyId: string) => {
    const policy = visiblePolicies.find((p) => p.id === policyId);
    setForm((prev) => ({
      ...prev,
      policyId,
      amount: policy ? String(policy.premiumAmount) : prev.amount,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.holderId || !form.policyId) {
      setError('Select both a policy holder and a policy.');
      return;
    }
    const amt = Number(form.amount);
    if (!amt || amt <= 0) {
      setError('Enter a valid premium amount greater than 0.');
      return;
    }
    const saved = recordPayment(
      {
        holderId: form.holderId,
        policyId: form.policyId,
        amount: amt,
        paymentDate: form.paymentDate,
        paymentMethod: form.paymentMethod,
        transactionId: form.transactionId,
        status: form.status,
        notes: form.notes.trim(),
      },
      linkedRenewalId
    );
    showToast(
      'Premium payment recorded (Simulated)',
      'success',
      `Receipt ${saved.receiptNumber} generated.`
    );
    onPaymentRecorded?.(saved);
    onClose();
  };

  const cls =
    'h-10 w-full rounded-lg border border-[#D8D0F0] bg-white px-3 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA] dark:focus:border-[#9F67FF]';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Record Premium Payment"
      subtitle="Receipt number is generated automatically upon recording."
      size="lg"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E0F5] px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#F8F7FC] dark:border-[#2A263D] dark:text-[#D1CBE3] dark:hover:bg-[#1E1B2B]"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="payment-form"
            className="rounded-lg bg-[#7C3AED] px-5 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
          >
            Record Payment
          </button>
        </>
      }
    >
      <form id="payment-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-start gap-2.5 rounded-lg bg-[#EDE7FF]/70 p-3 text-xs text-[#5B21B6] dark:bg-[#241F35] dark:text-[#D8B4FE]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Payments are simulated for educational demonstration. No real payment gateway is charged.
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Policy Holder *
            </label>
            <select
              value={form.holderId}
              onChange={(e) => handleHolderChange(e.target.value)}
              className={cls}
            >
              <option value="">Select holder...</option>
              {visibleHolders.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.fullName} ({h.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Policy *
            </label>
            <select
              value={form.policyId}
              onChange={(e) => handlePolicyChange(e.target.value)}
              disabled={holderPolicies.length === 0}
              className={cls}
            >
              {holderPolicies.length === 0 ? (
                <option value="">No policies for this holder</option>
              ) : (
                holderPolicies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {p.policyType}
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Premium Amount (₹) *
            </label>
            <input
              type="number"
              min="1"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className={`${cls} tabular-nums`}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Payment Date
            </label>
            <input
              type="date"
              value={form.paymentDate}
              onChange={(e) => setForm({ ...form, paymentDate: e.target.value })}
              className={cls}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Payment Method
            </label>
            <select
              value={form.paymentMethod}
              onChange={(e) => {
                const m = e.target.value as PaymentMethod;
                setForm({ ...form, paymentMethod: m, transactionId: generateTransactionId(m) });
              }}
              className={cls}
            >
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Transaction ID (Simulated)
            </label>
            <input
              type="text"
              value={form.transactionId}
              onChange={(e) => setForm({ ...form, transactionId: e.target.value })}
              className={`${cls} font-mono`}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Payment Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as PaymentStatus })}
              className={cls}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Remarks / Notes
            </label>
            <input
              type="text"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="e.g. Annual installment FY 2026-27"
              className={cls}
            />
          </div>
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}
