import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CreditCard,
  FileCheck2,
  FileText,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Receipt,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { PremiumPayment } from '../types';
import { formatDate, formatFileSize, formatINR, getInitials } from '../utils/format';
import { validateAndReadDocument } from '../utils/validation';
import { PaymentModal } from '../components/forms/PaymentModal';
import { PolicyHolderModal } from '../components/forms/PolicyHolderModal';
import { PolicyModal } from '../components/forms/PolicyModal';
import { ReceiptModal } from '../components/forms/ReceiptModal';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusLabel } from '../components/ui/StatusLabel';

type DetailTab = 'overview' | 'policies' | 'payments' | 'renewals' | 'claims' | 'timeline';

export function PolicyHolderDetailPage() {
  const {
    selectedHolderId,
    visibleHolders,
    visiblePolicies,
    visiblePayments,
    visibleRenewals,
    visibleClaims,
    visibleCommunications,
    navigate,
    addHolderDocument,
    canAccess,
  } = useApp();
  const { showToast } = useToast();

  const [tab, setTab] = useState<DetailTab>('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<PremiumPayment | null>(null);

  const holder = visibleHolders.find((h) => h.id === selectedHolderId);

  const holderPolicies = useMemo(
    () => (holder ? visiblePolicies.filter((p) => p.holderId === holder.id) : []),
    [holder, visiblePolicies]
  );
  const holderPayments = useMemo(
    () => (holder ? visiblePayments.filter((p) => p.holderId === holder.id) : []),
    [holder, visiblePayments]
  );
  const holderRenewals = useMemo(
    () => (holder ? visibleRenewals.filter((r) => r.holderId === holder.id) : []),
    [holder, visibleRenewals]
  );
  const holderClaims = useMemo(
    () => (holder ? visibleClaims.filter((c) => c.holderId === holder.id) : []),
    [holder, visibleClaims]
  );
  const holderComms = useMemo(
    () => (holder ? visibleCommunications.filter((c) => c.holderId === holder.id) : []),
    [holder, visibleCommunications]
  );

  const timeline = useMemo(() => {
    if (!holder) return [];
    const items: { date: string; title: string; detail: string; category: string }[] = [
      {
        date: holder.registrationDate,
        title: 'Profile Registered',
        detail: `Assigned to ${holder.assignedAgentName} (${holder.city}).`,
        category: 'Profile',
      },
      ...holderPolicies.map((p) => ({
        date: p.startDate,
        title: `Policy Issued: ${p.id}`,
        detail: `${p.policyType} · ${p.planName} · Sum assured ${formatINR(p.sumAssured)}`,
        category: 'Policy',
      })),
      ...holderPayments.map((p) => ({
        date: p.paymentDate,
        title: `Premium ${p.status}: ${p.receiptNumber}`,
        detail: `${formatINR(p.amount)} via ${p.paymentMethod} for ${p.policyId}`,
        category: 'Payment',
      })),
      ...holderClaims.map((c) => ({
        date: c.claimDate,
        title: `Claim ${c.status}: ${c.id}`,
        detail: `${c.claimType} · ${formatINR(c.claimAmount)} on ${c.policyId}`,
        category: 'Claim',
      })),
      ...holderComms.map((m) => ({
        date: m.sentAt.slice(0, 10),
        title: `${m.channel} Sent: ${m.category}`,
        detail: m.subject,
        category: 'Message',
      })),
    ];
    return items.sort((a, b) => b.date.localeCompare(a.date));
  }, [holder, holderPolicies, holderPayments, holderClaims, holderComms]);

  if (!holder) {
    return (
      <EmptyState
        icon={<UserCheck className="h-6 w-6" />}
        title="Policy holder not selected"
        description="Choose a policy holder from the directory to view their full profile, policies, and history."
        actionLabel="Browse Policy Holders"
        onAction={() => navigate('holders')}
      />
    );
  }

  const totalSumAssured = holderPolicies.reduce((s, p) => s + p.sumAssured, 0);
  const totalPaid = holderPayments
    .filter((p) => p.status === 'Paid')
    .reduce((s, p) => s + p.amount, 0);

  const handleUploadDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await validateAndReadDocument(file, 'KYC');
    if (res.error) {
      showToast('Upload rejected', 'error', res.error);
      return;
    }
    if (res.attachment) {
      addHolderDocument(holder.id, res.attachment);
      showToast('Document attached', 'success', res.attachment.name);
    }
    e.target.value = '';
  };

  const tabs: { id: DetailTab; label: string; count?: number }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'policies', label: 'Policies', count: holderPolicies.length },
    { id: 'payments', label: 'Payments', count: holderPayments.length },
    { id: 'renewals', label: 'Renewals', count: holderRenewals.length },
    ...(canAccess('claims')
      ? [{ id: 'claims' as DetailTab, label: 'Claims', count: holderClaims.length }]
      : []),
    { id: 'timeline', label: 'Activity Timeline', count: timeline.length },
  ];

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('holders')}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B7280] hover:text-[#7C3AED] dark:text-[#9E97B8] dark:hover:text-[#C4B5FD]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Policy Holders
      </button>

      {/* Profile Header */}
      <section className="rounded-xl border border-[#E5E0F5] bg-white p-6 dark:border-[#2A263D] dark:bg-[#16141F]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#EDE7FF] font-display text-xl font-bold text-[#6D28D9] dark:bg-[#281F42] dark:text-[#D8B4FE]">
              {getInitials(holder.fullName)}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="font-display text-2xl font-bold text-[#1F2937] dark:text-[#F1EFFA]">
                  {holder.fullName}
                </h2>
                <StatusLabel status={holder.status} />
              </div>
              <p className="mt-1 font-mono text-xs text-[#6B7280] dark:text-[#9E97B8]">
                {holder.id} · Registered {formatDate(holder.registrationDate)} · Advisor: {holder.assignedAgentName}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-[#4B5563] dark:text-[#BDB6D3]">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-[#7C3AED] dark:text-[#C4B5FD]" />
                  {holder.email}
                </span>
                <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
                  <Phone className="h-3.5 w-3.5 text-[#7C3AED] dark:text-[#C4B5FD]" />
                  +91 {holder.phone}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#7C3AED] dark:text-[#C4B5FD]" />
                  {holder.city}, {holder.state}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0F0] px-3.5 py-2 text-sm font-medium text-[#374151] hover:bg-[#EDE7FF] hover:text-[#6D28D9] dark:border-[#2E2944] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]"
            >
              <Pencil className="h-4 w-4" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => setPaymentOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8D0F0] px-3.5 py-2 text-sm font-medium text-[#374151] hover:bg-[#EDE7FF] hover:text-[#6D28D9] dark:border-[#2E2944] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]"
            >
              <CreditCard className="h-4 w-4" />
              Record Payment
            </button>
            <button
              type="button"
              onClick={() => setPolicyOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
            >
              <Plus className="h-4 w-4" />
              Issue Policy
            </button>
          </div>
        </div>

        {/* Summary Strip */}
        <div className="mt-6 grid gap-4 border-t border-[#F0ECF9] pt-5 sm:grid-cols-2 lg:grid-cols-4 dark:border-[#242038]">
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Total Policies</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums">{holderPolicies.length}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Total Sum Assured</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums">{formatINR(totalSumAssured)}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Premiums Paid</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums">{formatINR(totalPaid)}</p>
          </div>
          <div>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">Annual Income</p>
            <p className="mt-0.5 font-mono text-xl font-bold tabular-nums">{formatINR(holder.annualIncome)}</p>
          </div>
        </div>
      </section>

      {/* Tabs */}
      <div className="flex overflow-x-auto border-b border-[#E5E0F5] dark:border-[#2A263D]">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              tab === t.id
                ? 'border-[#7C3AED] text-[#6D28D9] dark:border-[#9F67FF] dark:text-[#D8B4FE]'
                : 'border-transparent text-[#6B7280] hover:text-[#1F2937] dark:text-[#9E97B8] dark:hover:text-[#F1EFFA]'
            }`}
          >
            {t.label}
            {typeof t.count === 'number' && (
              <span className="ml-1.5 font-mono text-xs opacity-75 tabular-nums">({t.count})</span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Body */}
      {tab === 'overview' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 dark:border-[#2A263D] dark:bg-[#16141F]">
            <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
              Personal & Contact Information
            </h3>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <InfoRow label="Date of Birth" value={formatDate(holder.dateOfBirth)} />
              <InfoRow label="Gender" value={holder.gender} />
              <InfoRow label="Occupation" value={holder.occupation} />
              <InfoRow label="Annual Income" value={formatINR(holder.annualIncome)} mono />
              <InfoRow
                label="Address"
                value={`${holder.address}, ${holder.city}, ${holder.state}`}
                span2
              />
            </dl>
          </section>

          <div className="space-y-6">
            <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 dark:border-[#2A263D] dark:bg-[#16141F]">
              <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
                Nominee Details
              </h3>
              <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
                <InfoRow label="Nominee Name" value={holder.nomineeName} />
                <InfoRow label="Relationship" value={holder.nomineeRelationship} />
              </dl>
            </section>

            <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 dark:border-[#2A263D] dark:bg-[#16141F]">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
                  Documents
                </h3>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D8D0F0] px-3 py-1.5 text-xs font-medium text-[#7C3AED] hover:bg-[#EDE7FF] dark:border-[#2E2944] dark:text-[#C4B5FD] dark:hover:bg-[#241F35]">
                  <Upload className="h-3.5 w-3.5" />
                  Upload KYC
                  <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={handleUploadDoc} className="hidden" />
                </label>
              </div>
              {(holder.documents ?? []).length === 0 ? (
                <p className="mt-3 text-xs text-[#6B7280] dark:text-[#9E97B8]">
                  No documents uploaded yet. Accepted: PDF, JPG, PNG, WEBP (max 2 MB).
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                  {(holder.documents ?? []).map((doc) => (
                    <li key={doc.id} className="flex items-center justify-between py-2.5 text-xs">
                      <span className="truncate font-medium text-[#1F2937] dark:text-[#F1EFFA]">
                        {doc.name}
                      </span>
                      <span className="ml-3 shrink-0 font-mono text-[#6B7280] dark:text-[#9E97B8]">
                        {formatFileSize(doc.size)} · {formatDate(doc.uploadedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'policies' &&
        (holderPolicies.length === 0 ? (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title="No policies issued yet"
            description="Issue an insurance policy for this policy holder to begin tracking premiums and renewals."
            actionLabel="Issue First Policy"
            onAction={() => setPolicyOpen(true)}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                    <th className="px-4 py-3">Policy ID</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3 text-right">Premium</th>
                    <th className="px-4 py-3 text-right">Sum Assured</th>
                    <th className="px-4 py-3">Term</th>
                    <th className="px-4 py-3">Next Due</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                  {holderPolicies.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs">{p.id}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{p.planName}</p>
                        <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
                          {p.policyType} · {p.paymentFrequency}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(p.premiumAmount)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(p.sumAssured)}</td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        {p.policyTermYears} yrs · Ends {formatDate(p.endDate)}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">{formatDate(p.nextDueDate)}</td>
                      <td className="px-4 py-3"><StatusLabel status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {tab === 'payments' &&
        (holderPayments.length === 0 ? (
          <EmptyState
            icon={<CreditCard className="h-6 w-6" />}
            title="No premium payments recorded"
            description="Record a simulated payment to generate a downloadable receipt."
            actionLabel="Record Payment"
            onAction={() => setPaymentOpen(true)}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                    <th className="px-4 py-3">Receipt</th>
                    <th className="px-4 py-3">Policy ID</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                  {holderPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3 font-mono text-xs">{p.receiptNumber}</td>
                      <td className="px-4 py-3 font-mono text-xs">{p.policyId}</td>
                      <td className="px-4 py-3 text-xs tabular-nums">{formatDate(p.paymentDate)}</td>
                      <td className="px-4 py-3 text-xs">{p.paymentMethod}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(p.amount)}</td>
                      <td className="px-4 py-3"><StatusLabel status={p.status} /></td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptPayment(p)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#7C3AED] hover:bg-[#EDE7FF] dark:text-[#C4B5FD] dark:hover:bg-[#241F35]"
                        >
                          <Receipt className="h-3.5 w-3.5" />
                          Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {tab === 'renewals' &&
        (holderRenewals.length === 0 ? (
          <EmptyState
            icon={<CalendarClock className="h-6 w-6" />}
            title="No renewal entries"
            description="Renewals appear automatically when policies are issued."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                    <th className="px-4 py-3">Policy ID</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Renewal Date</th>
                    <th className="px-4 py-3 text-right">Premium Due</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                  {holderRenewals.map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3 font-mono text-xs">{r.policyId}</td>
                      <td className="px-4 py-3">{r.policyType}</td>
                      <td className="px-4 py-3 text-xs tabular-nums">{formatDate(r.renewalDate)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(r.premiumDue)}</td>
                      <td className="px-4 py-3"><StatusLabel status={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {tab === 'claims' &&
        (holderClaims.length === 0 ? (
          <EmptyState
            icon={<FileCheck2 className="h-6 w-6" />}
            title="No claims filed"
            description="This policy holder has not submitted any insurance claims."
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[660px] text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                    <th className="px-4 py-3">Claim ID</th>
                    <th className="px-4 py-3">Policy ID</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                  {holderClaims.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-mono text-xs">{c.id}</td>
                      <td className="px-4 py-3 font-mono text-xs">{c.policyId}</td>
                      <td className="px-4 py-3">{c.claimType}</td>
                      <td className="px-4 py-3 text-xs tabular-nums">{formatDate(c.claimDate)}</td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">{formatINR(c.claimAmount)}</td>
                      <td className="px-4 py-3"><StatusLabel status={c.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {tab === 'timeline' && (
        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 dark:border-[#2A263D] dark:bg-[#16141F]">
          <div className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
            {timeline.map((item, idx) => (
              <div key={idx} className="flex flex-wrap items-start justify-between gap-2 py-3.5 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-[#1F2937] dark:text-[#F1EFFA]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9E97B8]">{item.detail}</p>
                </div>
                <span className="font-mono text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                  {item.category} · {formatDate(item.date)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      <PolicyHolderModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        editingHolder={holder}
      />
      <PolicyModal
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        defaultHolderId={holder.id}
      />
      <PaymentModal
        open={paymentOpen}
        onClose={() => setPaymentOpen(false)}
        defaultHolderId={holder.id}
      />
      <ReceiptModal
        open={Boolean(receiptPayment)}
        onClose={() => setReceiptPayment(null)}
        payment={receiptPayment}
        holder={holder}
        policy={
          receiptPayment
            ? visiblePolicies.find((p) => p.id === receiptPayment.policyId)
            : undefined
        }
      />
    </div>
  );
}

function InfoRow({
  label,
  value,
  mono,
  span2,
}: {
  label: string;
  value: string;
  mono?: boolean;
  span2?: boolean;
}) {
  return (
    <div className={span2 ? 'col-span-2' : ''}>
      <dt className="text-xs text-[#6B7280] dark:text-[#9E97B8]">{label}</dt>
      <dd
        className={`mt-0.5 font-medium text-[#1F2937] dark:text-[#F1EFFA] ${
          mono ? 'font-mono tabular-nums' : ''
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
