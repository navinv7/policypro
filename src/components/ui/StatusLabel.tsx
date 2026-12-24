import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSearch,
  Send,
  XCircle,
} from 'lucide-react';

interface StatusLabelProps {
  status: string;
}

// Crisp semantic typography + affordance icon (zero rounded-pill candy capsules)
export function StatusLabel({ status }: StatusLabelProps) {
  const s = status.toLowerCase();

  let colorClass = 'text-[#4B5563] dark:text-[#BDB6D3]';
  let Icon = Clock;

  if (
    s === 'active' ||
    s === 'paid' ||
    s === 'renewed' ||
    s === 'approved' ||
    s === 'settled' ||
    s === 'read' ||
    s.startsWith('delivered')
  ) {
    colorClass = 'text-emerald-700 dark:text-emerald-400';
    Icon = CheckCircle2;
  } else if (
    s === 'renewal due' ||
    s === 'upcoming' ||
    s === 'pending' ||
    s === 'pending kyc' ||
    s.startsWith('queued')
  ) {
    colorClass = 'text-amber-700 dark:text-amber-400';
    Icon = Clock;
  } else if (s === 'under review') {
    colorClass = 'text-[#6D28D9] dark:text-[#C4B5FD]';
    Icon = FileSearch;
  } else if (s === 'submitted') {
    colorClass = 'text-blue-700 dark:text-blue-400';
    Icon = Send;
  } else if (s === 'overdue' || s === 'lapsed' || s === 'rejected' || s === 'failed') {
    colorClass = 'text-red-700 dark:text-red-400';
    Icon = s === 'rejected' || s === 'failed' ? XCircle : AlertCircle;
  } else if (s === 'matured') {
    colorClass = 'text-[#5B21B6] dark:text-[#C4B5FD]';
    Icon = CheckCircle2;
  } else if (s === 'inactive' || s === 'refunded') {
    colorClass = 'text-[#6B7280] dark:text-[#9E97B8]';
    Icon = AlertCircle;
  }

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
