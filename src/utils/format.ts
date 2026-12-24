export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function formatINRCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}₹${abs}`;
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.length === 10 ? `${dateStr}T00:00:00` : dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addYearsToISO(startISO: string, years: number): string {
  const d = new Date(`${startISO}T00:00:00`);
  if (Number.isNaN(d.getTime())) return startISO;
  d.setFullYear(d.getFullYear() + Math.max(1, years));
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function addMonthsToISO(startISO: string, months: number): string {
  const d = new Date(`${startISO}T00:00:00`);
  if (Number.isNaN(d.getTime())) return startISO;
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export function getFrequencyMonths(frequency: string): number {
  switch (frequency) {
    case 'Monthly':
      return 1;
    case 'Quarterly':
      return 3;
    case 'Half-Yearly':
      return 6;
    case 'Yearly':
    default:
      return 12;
  }
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || 'PP';
}

export function daysUntil(dateISO: string): number {
  const target = new Date(`${dateISO.slice(0, 10)}T00:00:00`).getTime();
  const today = new Date(`${todayISO()}T00:00:00`).getTime();
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function isSameMonthYear(dateISO: string, year: number, monthIndex: number): boolean {
  const d = new Date(dateISO.length === 10 ? `${dateISO}T00:00:00` : dateISO);
  return d.getFullYear() === year && d.getMonth() === monthIndex;
}
