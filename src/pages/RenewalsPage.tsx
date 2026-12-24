import { useMemo, useState } from 'react';
import { Bell, CalendarClock, CheckCircle2, CreditCard, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { Renewal } from '../types';
import { daysUntil, formatDate, formatINR } from '../utils/format';
import { PaymentModal } from '../components/forms/PaymentModal';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusLabel } from '../components/ui/StatusLabel';

type RenewalTab = 'All' | 'Overdue' | 'Upcoming' | 'Renewed';

export function RenewalsPage() {
  const {
    visibleRenewals,
    getHolderById,
    markRenewalRenewed,
    sendRenewalReminder,
  } = useApp();
  const { showToast } = useToast();

  const [tab, setTab] = useState<RenewalTab>('All');
  const [query, setQuery] = useState('');
  const [payingRenewal, setPayingRenewal] = useState<Renewal | null>(null);

  const counts = useMemo(
    () => ({
      All: visibleRenewals.length,
      Overdue: visibleRenewals.filter((r) => r.status === 'Overdue').length,
      Upcoming: visibleRenewals.filter((r) => r.status === 'Upcoming').length,
      Renewed: visibleRenewals.filter((r) => r.status === 'Renewed').length,
    }),
    [visibleRenewals]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return visibleRenewals
      .filter((r) => {
        if (tab !== 'All' && r.status !== tab) return false;
        if (!q) return true;
        const holder = getHolderById(r.holderId)?.fullName.toLowerCase() ?? '';
        return (
          r.policyId.toLowerCase().includes(q) ||
          r.policyType.toLowerCase().includes(q) ||
          holder.includes(q)
        );
      })
      .sort((a, b) => a.renewalDate.localeCompare(b.renewalDate));
  }, [visibleRenewals, tab, query, getHolderById]);

  const outstandingAmount = visibleRenewals
    .filter((r) => r.status !== 'Renewed')
    .reduce((s, r) => s + r.premiumDue, 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937] dark:text-[#F1EFFA]">
            Renewal Management
          </h2>
          <p className="text-sm text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
            {counts.Overdue} overdue · {counts.Upcoming} upcoming · {formatINR(outstandingAmount)} due
          </p>
        </div>
      </div>

      {/* Segmented Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E0F5] bg-white p-3.5 dark:border-[#2A263D] dark:bg-[#16141F]">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F8F7FC] p-1 dark:bg-[#1E1B2B]">
          {(['All', 'Overdue', 'Upcoming', 'Renewed'] as RenewalTab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === t
                  ? 'bg-white text-[#6D28D9] shadow-sm dark:bg-[#2A2044] dark:text-[#D8B4FE]'
                  : 'text-[#6B7280] hover:text-[#1F2937] dark:text-[#9E97B8] dark:hover:text-[#F1EFFA]'
              }`}
            >
              {t} <span className="ml-1 font-mono opacity-75 tabular-nums">{counts[t]}</span>
            </button>
          ))}
        </div>

        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search policy ID or holder..."
            className="h-9 w-full rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] pl-9 pr-3 text-sm outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="h-6 w-6" />}
          title="No renewal records here"
          description="Try switching renewal tabs or clearing your search query."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left text-sm">
              <thead>
                <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                  <th className="px-4 py-3">Policy ID</th>
                  <th className="px-4 py-3">Policy Holder</th>
                  <th className="px-4 py-3">Policy Type</th>
                  <th className="px-4 py-3">Renewal Date</th>
                  <th className="px-4 py-3 text-right">Premium Due</th>
                  <th className="px-4 py-3">Reminders</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
                {filtered.map((r) => {
                  const holder = getHolderById(r.holderId);
                  const diff = daysUntil(r.renewalDate);
                  return (
                    <tr key={r.id} className="hover:bg-[#F8F7FC] dark:hover:bg-[#1E1B2B]">
                      <td className="px-4 py-3 font-mono text-xs text-[#6B7280] dark:text-[#9E97B8]">
                        {r.policyId}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {holder?.fullName ?? r.holderId}
                      </td>
                      <td className="px-4 py-3 text-[#4B5563] dark:text-[#BDB6D3]">
                        {r.policyType}
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        <div>{formatDate(r.renewalDate)}</div>
                        <div className="text-[#6B7280] dark:text-[#9E97B8]">
                          {r.status === 'Renewed'
                            ? `Renewed ${formatDate(r.renewedDate)}`
                            : diff < 0
                            ? `${Math.abs(diff)}d overdue`
                            : diff === 0
                            ? 'Due today'
                            : `In ${diff}d`}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-medium tabular-nums">
                        {formatINR(r.premiumDue)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                        {r.reminderSentCount} sent
                        {r.lastReminderDate ? ` · ${formatDate(r.lastReminderDate)}` : ''}
                      </td>
                      <td className="px-4 py-3">
                        <StatusLabel status={r.status} />
                      </td>
                      <td className="px-4 py-3">
                        {r.status === 'Renewed' ? (
                          <span className="block text-right text-xs text-[#6B7280] dark:text-[#9E97B8]">
                            Completed
                          </span>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                sendRenewalReminder(r.id);
                                showToast(
                                  'Reminder simulated',
                                  'info',
                                  `Logged email reminder for ${holder?.fullName ?? r.holderId}.`
                                );
                              }}
                              title="Send simulated reminder"
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#6B7280] hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:text-[#BDB6D3] dark:hover:bg-[#241F35]"
                            >
                              <Bell className="h-3.5 w-3.5" />
                              Remind
                            </button>
                            <button
                              type="button"
                              onClick={() => setPayingRenewal(r)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#7C3AED] hover:bg-[#EDE7FF] dark:text-[#C4B5FD] dark:hover:bg-[#241F35]"
                            >
                              <CreditCard className="h-3.5 w-3.5" />
                              Pay
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                markRenewalRenewed(r.id);
                                showToast('Marked as renewed', 'success', r.policyId);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Renew
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PaymentModal
        open={Boolean(payingRenewal)}
        onClose={() => setPayingRenewal(null)}
        defaultHolderId={payingRenewal?.holderId}
        defaultPolicyId={payingRenewal?.policyId}
        linkedRenewalId={payingRenewal?.id}
      />
    </div>
  );
}
