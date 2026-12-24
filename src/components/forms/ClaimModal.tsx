import React, { useEffect, useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { Claim, ClaimStatus, ClaimType, DocumentAttachment } from '../../types';
import { formatFileSize, todayISO } from '../../utils/format';
import { validateAndReadDocument } from '../../utils/validation';
import { Modal } from '../ui/Modal';

interface ClaimModalProps {
  open: boolean;
  onClose: () => void;
  editingClaim?: Claim | null;
}

const CLAIM_TYPES: ClaimType[] = [
  'Hospitalization',
  'Critical Illness',
  'Accidental Benefit',
  'Maturity Claim',
  'Death Benefit',
  'Survival Benefit',
];

const CLAIM_STATUSES: ClaimStatus[] = [
  'Submitted',
  'Under Review',
  'Approved',
  'Rejected',
  'Settled',
];

export function ClaimModal({ open, onClose, editingClaim }: ClaimModalProps) {
  const { visibleHolders, visiblePolicies, currentUser, addClaim, updateClaim } = useApp();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    holderId: '',
    policyId: '',
    claimType: 'Hospitalization' as ClaimType,
    claimDate: todayISO(),
    claimAmount: '',
    approvedAmount: '',
    description: '',
    status: 'Submitted' as ClaimStatus,
    reviewerNotes: '',
  });
  const [attachment, setAttachment] = useState<DocumentAttachment | null>(null);
  const [error, setError] = useState('');

  const holderPolicies = useMemo(
    () => visiblePolicies.filter((p) => p.holderId === form.holderId),
    [visiblePolicies, form.holderId]
  );

  useEffect(() => {
    if (!open) return;
    setError('');
    setAttachment(null);
    if (editingClaim) {
      setForm({
        holderId: editingClaim.holderId,
        policyId: editingClaim.policyId,
        claimType: editingClaim.claimType,
        claimDate: editingClaim.claimDate,
        claimAmount: String(editingClaim.claimAmount),
        approvedAmount: editingClaim.approvedAmount ? String(editingClaim.approvedAmount) : '',
        description: editingClaim.description,
        status: editingClaim.status,
        reviewerNotes: editingClaim.reviewerNotes ?? '',
      });
    } else {
      const firstHolder = visibleHolders[0]?.id ?? '';
      const firstPolicy = visiblePolicies.find((p) => p.holderId === firstHolder)?.id ?? '';
      setForm({
        holderId: firstHolder,
        policyId: firstPolicy,
        claimType: 'Hospitalization',
        claimDate: todayISO(),
        claimAmount: '',
        approvedAmount: '',
        description: '',
        status: 'Submitted',
        reviewerNotes: '',
      });
    }
  }, [open, editingClaim, visibleHolders, visiblePolicies]);

  const handleHolderChange = (holderId: string) => {
    const first = visiblePolicies.find((p) => p.holderId === holderId);
    setForm((prev) => ({ ...prev, holderId, policyId: first?.id ?? '' }));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await validateAndReadDocument(file, 'Claim');
    if (res.error) {
      setError(res.error);
      return;
    }
    setError('');
    if (res.attachment) setAttachment(res.attachment);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.holderId || !form.policyId) {
      setError('Select a policy holder and policy.');
      return;
    }
    const amt = Number(form.claimAmount);
    if (!amt || amt <= 0) {
      setError('Enter a valid claim amount.');
      return;
    }
    if (!form.description.trim()) {
      setError('Provide a brief claim description.');
      return;
    }

    if (editingClaim) {
      updateClaim(editingClaim.id, {
        claimType: form.claimType,
        claimDate: form.claimDate,
        claimAmount: amt,
        approvedAmount: form.approvedAmount ? Number(form.approvedAmount) : undefined,
        description: form.description.trim(),
        status: form.status,
        reviewerNotes: form.reviewerNotes.trim() || undefined,
        reviewedBy: currentUser?.name,
        reviewedDate: todayISO(),
        documents: attachment
          ? [attachment, ...(editingClaim.documents ?? [])]
          : editingClaim.documents,
      });
      showToast(`Claim ${editingClaim.id} updated`, 'success', `Status: ${form.status}`);
    } else {
      const created = addClaim({
        holderId: form.holderId,
        policyId: form.policyId,
        claimType: form.claimType,
        claimDate: form.claimDate,
        claimAmount: amt,
        description: form.description.trim(),
        status: 'Submitted',
        documents: attachment ? [attachment] : [],
      });
      showToast('Claim registered', 'success', `Claim ID: ${created.id}`);
    }
    onClose();
  };

  const cls =
    'h-10 w-full rounded-lg border border-[#D8D0F0] bg-white px-3 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA] dark:focus:border-[#9F67FF]';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingClaim ? `Review Claim (${editingClaim.id})` : 'Register New Claim'}
      subtitle={
        editingClaim
          ? 'Update approval amount, decision status, and reviewer notes.'
          : 'Submit a new policy claim with optional supporting document.'
      }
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
            form="claim-form"
            className="rounded-lg bg-[#7C3AED] px-5 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
          >
            {editingClaim ? 'Save Review' : 'Submit Claim'}
          </button>
        </>
      }
    >
      <form id="claim-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Policy Holder *
            </label>
            <select
              value={form.holderId}
              disabled={Boolean(editingClaim)}
              onChange={(e) => handleHolderChange(e.target.value)}
              className={cls}
            >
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
              disabled={Boolean(editingClaim) || holderPolicies.length === 0}
              onChange={(e) => setForm({ ...form, policyId: e.target.value })}
              className={cls}
            >
              {holderPolicies.length === 0 ? (
                <option value="">No policies available</option>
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
              Claim Type
            </label>
            <select
              value={form.claimType}
              onChange={(e) => setForm({ ...form, claimType: e.target.value as ClaimType })}
              className={cls}
            >
              {CLAIM_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Claim Date
            </label>
            <input
              type="date"
              value={form.claimDate}
              onChange={(e) => setForm({ ...form, claimDate: e.target.value })}
              className={cls}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Claim Amount (₹) *
            </label>
            <input
              type="number"
              min="1"
              value={form.claimAmount}
              onChange={(e) => setForm({ ...form, claimAmount: e.target.value })}
              className={`${cls} tabular-nums`}
            />
          </div>
          {editingClaim && (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
                  Approved Amount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={form.approvedAmount}
                  onChange={(e) => setForm({ ...form, approvedAmount: e.target.value })}
                  placeholder="Optional"
                  className={`${cls} tabular-nums`}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
                  Claim Status
                </label>
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as ClaimStatus })}
                  className={cls}
                >
                  {CLAIM_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
            Description *
          </label>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Describe incident, hospitalization details, or benefit milestone..."
            className="w-full rounded-lg border border-[#D8D0F0] bg-white px-3 py-2 text-sm text-[#1F2937] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA] dark:focus:border-[#9F67FF]"
          />
        </div>

        {editingClaim && (
          <div>
            <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
              Reviewer Notes
            </label>
            <textarea
              rows={2}
              value={form.reviewerNotes}
              onChange={(e) => setForm({ ...form, reviewerNotes: e.target.value })}
              placeholder="Verification notes, deduction reasons, or settlement references..."
              className="w-full rounded-lg border border-[#D8D0F0] bg-white px-3 py-2 text-sm text-[#1F2937] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA] dark:focus:border-[#9F67FF]"
            />
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
            Supporting Document (Optional · PDF/JPG/PNG/WEBP, max 2 MB)
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-[#C4B5FD] bg-[#F8F7FC] px-4 py-2.5 text-sm hover:bg-[#EDE7FF]/50 dark:border-[#4C3F78] dark:bg-[#1E1B2B]">
            <span className="flex items-center gap-2 text-[#4B5563] dark:text-[#D1CBE3]">
              <Upload className="h-4 w-4 text-[#7C3AED] dark:text-[#C4B5FD]" />
              {attachment
                ? `${attachment.name} (${formatFileSize(attachment.size)})`
                : 'Attach hospital bill, discharge summary, or ID'}
            </span>
            <span className="text-xs font-medium text-[#7C3AED] dark:text-[#C4B5FD]">Browse</span>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        {error && <p className="text-xs text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}
