import React, { useMemo, useState } from 'react';
import { Info, MessageSquare, Search, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { CommunicationCategory, CommunicationChannel } from '../types';
import { formatDateTime } from '../utils/format';
import { EmptyState } from '../components/ui/EmptyState';
import { StatusLabel } from '../components/ui/StatusLabel';

const TEMPLATES: Record<CommunicationCategory, { subject: string; body: string }> = {
  'Renewal Reminder': {
    subject: 'Upcoming Policy Renewal Reminder',
    body: 'Dear {name}, this is a reminder that your insurance policy renewal is approaching. Please complete your renewal payment to ensure uninterrupted coverage.',
  },
  'Premium Due': {
    subject: 'Premium Payment Due Notice',
    body: 'Dear {name}, your scheduled premium installment is due shortly. You may record your payment via UPI, Bank Transfer, Card, or Cash at your branch.',
  },
  'Claim Status': {
    subject: 'Update on Your Insurance Claim',
    body: 'Dear {name}, the review status of your submitted insurance claim has been updated. Please reach out to your assigned advisor for any clarification.',
  },
  'Policy Issued': {
    subject: 'Welcome to PolicyPro — Policy Issued',
    body: 'Dear {name}, your new insurance policy has been issued and registered in PolicyPro. Keep your policy ID handy for renewals and claim services.',
  },
  'General Notice': {
    subject: 'Important Update from Data Alcott Systems',
    body: 'Dear {name}, thank you for choosing PolicyPro. Please verify that your nominee and contact information remain up to date.',
  },
};

export function CommunicationsPage() {
  const { visibleHolders, visibleCommunications, sendCommunication, getHolderById } = useApp();
  const { showToast } = useToast();

  const [holderId, setHolderId] = useState(visibleHolders[0]?.id ?? '');
  const [channel, setChannel] = useState<CommunicationChannel>('Email');
  const [category, setCategory] = useState<CommunicationCategory>('Renewal Reminder');
  const [subject, setSubject] = useState(TEMPLATES['Renewal Reminder'].subject);
  const [message, setMessage] = useState(
    TEMPLATES['Renewal Reminder'].body.replace('{name}', visibleHolders[0]?.fullName ?? 'Policy Holder')
  );
  const [search, setSearch] = useState('');

  const selectedHolder = visibleHolders.find((h) => h.id === holderId);

  const applyTemplate = (cat: CommunicationCategory, targetHolderId = holderId) => {
    const h = visibleHolders.find((x) => x.id === targetHolderId);
    setCategory(cat);
    setSubject(TEMPLATES[cat].subject);
    setMessage(TEMPLATES[cat].body.replace('{name}', h?.fullName ?? 'Policy Holder'));
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHolder) {
      showToast('Select a policy holder first', 'error');
      return;
    }
    if (!subject.trim() || !message.trim()) {
      showToast('Subject and message are required', 'error');
      return;
    }
    sendCommunication({
      holderId: selectedHolder.id,
      recipientEmail: selectedHolder.email,
      recipientPhone: selectedHolder.phone,
      channel,
      category,
      subject: subject.trim(),
      message: message.trim(),
    });
    showToast(
      `${channel} notification simulated`,
      'success',
      `Saved to history for ${selectedHolder.fullName}.`
    );
  };

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return visibleCommunications;
    return visibleCommunications.filter((m) => {
      const name = getHolderById(m.holderId)?.fullName.toLowerCase() ?? '';
      return (
        name.includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.channel.toLowerCase().includes(q)
      );
    });
  }, [visibleCommunications, search, getHolderById]);

  const cls =
    'h-10 w-full rounded-lg border border-[#D8D0F0] bg-white px-3 text-sm text-[#1F2937] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA]';

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#1F2937] dark:text-[#F1EFFA]">
          Communication Center
        </h2>
        <p className="text-sm text-[#6B7280] dark:text-[#9E97B8]">
          Compose renewal reminders, premium notices, and claim updates.
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E0F5] bg-white px-4 py-3 text-xs text-[#6B7280] dark:border-[#2A263D] dark:bg-[#16141F] dark:text-[#9E97B8]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED] dark:text-[#C4B5FD]" />
        <span>
          <strong className="text-[#1F2937] dark:text-[#F1EFFA]">Simulated Messaging:</strong> No real emails or SMS messages are dispatched externally. Sent notifications are stored locally for demonstration.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Composer */}
        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 lg:col-span-5 dark:border-[#2A263D] dark:bg-[#16141F]">
          <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
            Send Simulated Notification
          </h3>
          <form onSubmit={handleSend} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
                Recipient Policy Holder
              </label>
              <select
                value={holderId}
                onChange={(e) => {
                  setHolderId(e.target.value);
                  applyTemplate(category, e.target.value);
                }}
                className={cls}
              >
                {visibleHolders.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.fullName} ({h.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
                  Channel
                </label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value as CommunicationChannel)}
                  className={cls}
                >
                  <option value="Email">Email</option>
                  <option value="SMS">SMS</option>
                  <option value="In-App">In-App</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
                  Template Category
                </label>
                <select
                  value={category}
                  onChange={(e) => applyTemplate(e.target.value as CommunicationCategory)}
                  className={cls}
                >
                  {(Object.keys(TEMPLATES) as CommunicationCategory[]).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
                Subject
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className={cls}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151] dark:text-[#D1CBE3]">
                Message Body
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg border border-[#D8D0F0] bg-white px-3 py-2 text-sm text-[#1F2937] outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA]"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#6D28D9]"
            >
              <Send className="h-4 w-4" />
              Send Notification (Simulated)
            </button>
          </form>
        </section>

        {/* History */}
        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 lg:col-span-7 dark:border-[#2A263D] dark:bg-[#16141F]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
              Communication History ({filteredHistory.length})
            </h3>
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter history..."
                className="h-9 w-full rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] pl-9 pr-3 text-sm outline-none focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#1E1B2B] dark:text-[#F1EFFA]"
              />
            </div>
          </div>

          {filteredHistory.length === 0 ? (
            <EmptyState
              icon={<MessageSquare className="h-6 w-6" />}
              title="No messages yet"
              description="Simulated reminders and notices sent to policy holders will appear here."
            />
          ) : (
            <div className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
              {filteredHistory.map((m) => {
                const holder = getHolderById(m.holderId);
                return (
                  <div key={m.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
                          {m.subject}
                        </p>
                        <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9E97B8]">
                          To: {holder?.fullName ?? m.holderId} · {m.channel} · {m.category}
                        </p>
                      </div>
                      <StatusLabel status={m.status} />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#4B5563] dark:text-[#BDB6D3]">
                      {m.message}
                    </p>
                    <p className="mt-2 font-mono text-[11px] text-[#8E86AB] tabular-nums">
                      {m.id} · Sent by {m.sentBy} · {formatDateTime(m.sentAt)}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
