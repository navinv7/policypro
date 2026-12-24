import React, { useEffect, useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import {
  DocumentAttachment,
  PaymentFrequency,
  Policy,
  PolicyStatus,
  PolicyType,
} from '../../types';
import {
  addMonthsToISO,
  addYearsToISO,
  formatDate,
  formatFileSize,
  formatINR,
  getFrequencyMonths,
  todayISO,
} from '../../utils/format';
import { validateAndReadDocument } from '../../utils/validation';
import { Modal } from '../ui/Modal';

interface PolicyModalProps {
  open: boolean;
  onClose: () => void;
  editingPolicy?: Policy | null;
  defaultHolderId?: string;
}

const POLICY_TYPES: PolicyType[] = [
  'Endowment Plan',
  'Health Insurance',
  'Money Back Plan',
  'Child Plan',
  'Pension Plan',
  'Term Insurance',
];

const PLAN_SUGGESTIONS: Record<PolicyType, string> = {
  'Endowment Plan': 'Jeevan Anand Plus',
  'Health Insurance': 'Arogya Shield Family',
  'Money Back Plan': 'Prosperity 20 Money Back',
  'Child Plan': 'Future Scholar Plan',
  'Pension Plan': 'Golden Years Pension',
  'Term Insurance': 'Tech Term Protect',
};

const FREQUENCIES: PaymentFrequency[] = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'];
const STATUSES: PolicyStatus[] = ['Active', 'Pending', 'Matured', 'Lapsed', 'Renewal Due'];

export function PolicyModal({
  open,
  onClose,
  editingPolicy,
  defaultHolderId,
}: PolicyModalProps) {
  const { visibleHolders, data, currentUser, addPolicy, updatePolicy } = useApp();
  const { showToast } = useToast();
  const agents = data.users.filter((u) => u.role === 'Agent' || u.role === 'Manager' || u.role === 'Admin');

  const [form, setForm] = useState({
    holderId: '',
    policyType: 'Endowment Plan' as PolicyType,
    planName: PLAN_SUGGESTIONS['Endowment Plan'],
    premiumAmount: '25000',
    sumAssured: '1000000',
    policyTermYears: '15',
    startDate: todayISO(),
    paymentFrequency: 'Yearly' as PaymentFrequency,
    agentId: currentUser?.id ?? 'USR-003',
    status: 'Active' as PolicyStatus,
  });
  const [attachment, setAttachment] = useState<DocumentAttachment | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setAttachment(null);
    if (editingPolicy) {
      setForm({
        holderId: editingPolicy.holderId,
        policyType: editingPolicy.policyType,
        planName: editingPolicy.planName,
        premiumAmount: String(editingPolicy.premiumAmount),
        sumAssured: String(editingPolicy.sumAssured),
        policyTermYears: String(editingPolicy.policyTermYears),
        startDate: editingPolicy.startDate,
        paymentFrequency: editingPolicy.paymentFrequency,
        agentId: editingPolicy.agentId,
        status: editingPolicy.status,
      });
    } else {
      setForm({
        holderId: defaultHolderId || visibleHolders[0]?.id || '',
        policyType: 'Endowment Plan',
        planName: PLAN_SUGGESTIONS['Endowment Plan'],
        premiumAmount: '25000',
        sumAssured: '1000000',
        policyTermYears: '15',
        startDate: todayISO(),
        paymentFrequency: 'Yearly',
        agentId: currentUser?.id ?? 'USR-003',
        status: 'Active',
      });
    }
  }, [open, editingPolicy, defaultHolderId, visibleHolders, currentUser]);

  const computedEndDate = useMemo(
    () => addYearsToISO(form.startDate, Number(form.policyTermYears) || 1),
    [form.startDate, form.policyTermYears]
  );

  const computedNextDueDate = useMemo(
    () => addMonthsToISO(form.startDate, getFrequencyMonths(form.paymentFrequency)),
    [form.startDate, form.paymentFrequency]
  );

  const annualEquivalent = useMemo(() => {
    const p = Number(form.premiumAmount) || 0;
    switch (form.paymentFrequency) {
      case 'Monthly':
        return p * 12;
      case 'Quarterly':
        return p * 4;
      case 'Half-Yearly':
        return p * 2;
      default:
        return p;
    }
  }, [form.premiumAmount, form.paymentFrequency]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await validateAndReadDocument(file, 'Policy');
    if (res.error) {
      setErrors((prev) => ({ ...prev, file: res.error! }));
      return;
    }
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.file;
      return copy;
    });
    if (res.attachment) setAttachment(res.attachment);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.holderId) next.holderId = 'Select a policy holder.';
    if (!form.planName.trim()) next.planName = 'Plan name is required.';
    if (!form.premiumAmount || Number(form.premiumAmount) <= 0) {
      next.premiumAmount = 'Enter a valid premium amount.';
    }
    if (!form.sumAssured || Number(form.sumAssured) <= 0) {
      next.sumAssured = 'Enter a valid sum assured.';
    }
    if (!form.policyTermYears || Number(form.policyTermYears) < 1 || Number(form.policyTermYears) > 50) {
      next.policyTermYears = 'Policy term must be between 1 and 50 years.';
    }
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    const agent = data.users.find((u) => u.id === form.agentId);
    const payload = {
      holderId: form.holderId,
      policyType: form.policyType,
      planName: form.planName.trim(),
      premiumAmount: Number(form.premiumAmount),
      sumAssured: Number(form.sumAssured),
      policyTermYears: Number(form.policyTermYears),
      startDate: form.startDate,
      endDate: computedEndDate,
      nextDueDate: editingPolicy ? editingPolicy.nextDueDate : computedNextDueDate,
      paymentFrequency: form.paymentFrequency,
      agentId: form.agentId,
      agentName: agent?.name ?? currentUser?.name ?? 'Advisor',
      status: form.status,
      documents: editingPolicy
        ? attachment
          ? [attachment, ...(editingPolicy.documents ?? [])]
          : editingPolicy.documents
        : attachment
        ? [attachment]
        : [],
    };

    if (editingPolicy) {
      updatePolicy(editingPolicy.id, payload);
      showToast('Policy updated', 'success', `${editingPolicy.id} · ${payload.planName}`);
    } else {
      const created = addPolicy(payload);
      showToast('Policy issued successfully', 'success', `Policy ID: ${created.id}`);
    }
    onClose();
  };

  const cls = (key: string) =>
    `h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#7C3AED] dark:bg-[#1E1B2B] dark:text-[#F1EFFA] dark:focus:border-[#9F67FF] ${
      errors[key] ? 'border-red-500' : 'border-[#D8D0F0] dark:border-[#2E2944]'
    }`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingPolicy ? `Edit Policy (${editingPolicy.id})` : 'Issue New Policy'}
      subtitle="Policy end date and renewal schedule are calculated automatically."
      size="xl"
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
            form="policy-form"
            className="rounded-lg bg-[#7C3AED] px-5 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
          >
            {editingPolicy ? 'Save Policy' : 'Issue Policy'}
          </button>
        </>
      }
    >
      <form id="policy-form" onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Policy Holder *
            </label>
            <select
              value={form.holderId}
              onChange={(e) => setForm({ ...form, holderId: e.target.value })}
              className={cls('holderId')}
            >
              <option value="">Select holder...</option>
              {visibleHolders.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.fullName} ({h.id})
                </option>
              ))}
            </select>
            {errors.holderId && <p className="mt-1 text-xs text-red-600">{errors.holderId}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Policy Type *
            </label>
            <select
              value={form.policyType}
              onChange={(e) => {
                const t = e.target.value as PolicyType;
                setForm({
                  ...form,
                  policyType: t,
                  planName: editingPolicy ? form.planName : PLAN_SUGGESTIONS[t],
                });
              }}
              className={cls('policyType')}
            >
              {POLICY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Plan Name *
            </label>
            <input
              type="text"
              value={form.planName}
              onChange={(e) => setForm({ ...form, planName: e.target.value })}
              className={cls('planName')}
            />
            {errors.planName && <p className="mt-1 text-xs text-red-600">{errors.planName}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Assigned Agent
            </label>
            <select
              value={form.agentId}
              onChange={(e) => setForm({ ...form, agentId: e.target.value })}
              className={cls('agentId')}
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.role})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Premium Amount (₹ per installment) *
            </label>
            <input
              type="number"
              min="1"
              value={form.premiumAmount}
              onChange={(e) => setForm({ ...form, premiumAmount: e.target.value })}
              className={`${cls('premiumAmount')} tabular-nums`}
            />
            {errors.premiumAmount && <p className="mt-1 text-xs text-red-600">{errors.premiumAmount}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Sum Assured (₹) *
            </label>
            <input
              type="number"
              min="1"
              value={form.sumAssured}
              onChange={(e) => setForm({ ...form, sumAssured: e.target.value })}
              className={`${cls('sumAssured')} tabular-nums`}
            />
            {errors.sumAssured && <p className="mt-1 text-xs text-red-600">{errors.sumAssured}</p>}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Payment Frequency
            </label>
            <select
              value={form.paymentFrequency}
              onChange={(e) => setForm({ ...form, paymentFrequency: e.target.value as PaymentFrequency })}
              className={cls('paymentFrequency')}
            >
              {FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Policy Term (Years) *
            </label>
            <input
              type="number"
              min="1"
              max="50"
              value={form.policyTermYears}
              onChange={(e) => setForm({ ...form, policyTermYears: e.target.value })}
              className={`${cls('policyTermYears')} tabular-nums`}
            />
            {errors.policyTermYears && (
              <p className="mt-1 text-xs text-red-600">{errors.policyTermYears}</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Start Date
            </label>
            <input
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              className={cls('startDate')}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Policy Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as PolicyStatus })}
              className={cls('status')}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Policy Summary Preview */}
        <div className="rounded-xl bg-[#EDE7FF]/70 p-4 dark:bg-[#241F35]">
          <p className="text-xs font-semibold text-[#5B21B6] dark:text-[#D8B4FE]">
            Calculated Policy Summary
          </p>
          <div className="mt-2.5 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-xs text-[#6B7280] dark:text-[#A9A2C2]">Maturity / End Date</p>
              <p className="font-mono font-semibold text-[#1F2937] tabular-nums dark:text-[#F1EFFA]">
                {formatDate(computedEndDate)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B7280] dark:text-[#A9A2C2]">Annualized Premium</p>
              <p className="font-mono font-semibold text-[#1F2937] tabular-nums dark:text-[#F1EFFA]">
                {formatINR(annualEquivalent)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#6B7280] dark:text-[#A9A2C2]">First Renewal Due</p>
              <p className="font-mono font-semibold text-[#1F2937] tabular-nums dark:text-[#F1EFFA]">
                {formatDate(editingPolicy ? editingPolicy.nextDueDate : computedNextDueDate)}
              </p>
            </div>
          </div>
        </div>

        {/* Document Upload */}
        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
            Attach Policy Document (Optional · PDF/JPG/PNG/WEBP, max 2 MB)
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-[#C4B5FD] bg-[#F8F7FC] px-4 py-3 text-sm transition-colors hover:bg-[#EDE7FF]/50 dark:border-[#4C3F78] dark:bg-[#1E1B2B] dark:hover:bg-[#241F35]">
            <span className="flex items-center gap-2 text-[#4B5563] dark:text-[#D1CBE3]">
              <Upload className="h-4 w-4 text-[#7C3AED] dark:text-[#C4B5FD]" />
              {attachment
                ? `${attachment.name} (${formatFileSize(attachment.size)})`
                : 'Choose policy schedule or proposal scan'}
            </span>
            <span className="text-xs font-medium text-[#7C3AED] dark:text-[#C4B5FD]">Browse</span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleFileChange} className="hidden" />
          </label>
          {errors.file && <p className="mt-1 text-xs text-red-600">{errors.file}</p>}
        </div>
      </form>
    </Modal>
  );
}
