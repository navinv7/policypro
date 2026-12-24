import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { exportToCsv } from '../utils/csv';
import { formatINR, formatINRCompact } from '../utils/format';

const COLORS = ['#7C3AED', '#9F67FF', '#5B21B6', '#C4B5FD', '#4C1D95', '#A78BFA'];

export function ReportsPage() {
  const { visibleHolders, visiblePolicies, visiblePayments, visibleRenewals, visibleClaims } = useApp();
  const { theme } = useTheme();
  const { showToast } = useToast();
  const isDark = theme === 'dark';

  const [fromDate, setFromDate] = useState('2025-07-01');
  const [toDate, setToDate] = useState('2027-01-31');

  const filteredPayments = useMemo(
    () => visiblePayments.filter((p) => p.paymentDate >= fromDate && p.paymentDate <= toDate),
    [visiblePayments, fromDate, toDate]
  );

  const filteredClaims = useMemo(
    () => visibleClaims.filter((c) => c.claimDate >= fromDate && c.claimDate <= toDate),
    [visibleClaims, fromDate, toDate]
  );

  const growthData = useMemo(() => {
    const months = ['2025-07', '2025-08', '2025-09', '2025-10', '2025-11', '2025-12', '2026-01', '2026-02', '2026-03'];
    let cumulative = 0;
    return months.map((ym) => {
      const added = visibleHolders.filter((h) => h.registrationDate.startsWith(ym)).length;
      cumulative += added;
      const d = new Date(`${ym}-01T00:00:00`);
      return {
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        holders: cumulative,
      };
    });
  }, [visibleHolders]);

  const methodBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of filteredPayments) {
      if (p.status !== 'Paid') continue;
      map[p.paymentMethod] = (map[p.paymentMethod] ?? 0) + p.amount;
    }
    return Object.entries(map).map(([name, amount]) => ({ name, amount }));
  }, [filteredPayments]);

  const policyTypeData = useMemo(() => {
    const map: Record<string, { name: string; count: number; premium: number }> = {};
    for (const p of visiblePolicies) {
      if (!map[p.policyType]) {
        map[p.policyType] = { name: p.policyType, count: 0, premium: 0 };
      }
      map[p.policyType].count += 1;
      map[p.policyType].premium += p.premiumAmount;
    }
    return Object.values(map).sort((a, b) => b.premium - a.premium);
  }, [visiblePolicies]);

  const claimsOverview = useMemo(() => {
    const map: Record<string, number> = {};
    for (const c of filteredClaims) {
      map[c.status] = (map[c.status] ?? 0) + 1;
    }
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [filteredClaims]);

  const renewalPerformance = useMemo(() => {
    const renewed = visibleRenewals.filter((r) => r.status === 'Renewed').length;
    const upcoming = visibleRenewals.filter((r) => r.status === 'Upcoming').length;
    const overdue = visibleRenewals.filter((r) => r.status === 'Overdue').length;
    return [
      { name: 'Renewed', value: renewed },
      { name: 'Upcoming', value: upcoming },
      { name: 'Overdue', value: overdue },
    ];
  }, [visibleRenewals]);

  const totalCollected = filteredPayments
    .filter((p) => p.status === 'Paid')
    .reduce((s, p) => s + p.amount, 0);
  const totalClaimsAmount = filteredClaims.reduce((s, c) => s + c.claimAmount, 0);
  const renewalRate = visibleRenewals.length
    ? Math.round((visibleRenewals.filter((r) => r.status === 'Renewed').length / visibleRenewals.length) * 100)
    : 0;

  const axisColor = isDark ? '#9E97B8' : '#6B7280';
  const gridColor = isDark ? '#2A263D' : '#EDE9F7';
  const tooltipStyle = {
    backgroundColor: isDark ? '#16141F' : '#FFFFFF',
    border: `1px solid ${isDark ? '#2A263D' : '#E5E0F5'}`,
    borderRadius: '10px',
    color: isDark ? '#F1EFFA' : '#1F2937',
    fontSize: '12px',
  };

  const exportPaymentReport = () => {
    const rows = filteredPayments.map((p) => ({
      receiptNumber: p.receiptNumber,
      policyId: p.policyId,
      holderId: p.holderId,
      amount: p.amount,
      paymentDate: p.paymentDate,
      method: p.paymentMethod,
      status: p.status,
    }));
    const ok = exportToCsv('policypro_payment_report.csv', rows);
    showToast(ok ? 'Report CSV downloaded' : 'No data in selected range', ok ? 'success' : 'warning');
  };

  const exportPolicySummary = () => {
    const rows = policyTypeData.map((d) => ({
      policyType: d.name,
      policyCount: d.count,
      totalInstallmentPremium: d.premium,
    }));
    exportToCsv('policypro_policy_summary.csv', rows);
    showToast('Policy summary CSV downloaded', 'success');
  };

  return (
    <div className="space-y-6 print-surface">
      <div className="flex flex-wrap items-end justify-between gap-4 no-print">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2937] dark:text-[#F1EFFA]">
            Reports & Analytics
          </h2>
          <p className="text-sm text-[#6B7280] dark:text-[#9E97B8]">
            Portfolio growth, premium collections, renewal rate, and claims overview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="h-9 rounded-lg border border-[#D8D0F0] bg-white px-2.5 text-xs dark:border-[#2E2944] dark:bg-[#16141F]"
          />
          <span className="text-xs text-[#6B7280]">to</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            className="h-9 rounded-lg border border-[#D8D0F0] bg-white px-2.5 text-xs dark:border-[#2E2944] dark:bg-[#16141F]"
          />
          <button
            type="button"
            onClick={exportPaymentReport}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D8D0F0] bg-white px-3 text-xs font-medium text-[#374151] hover:bg-[#EDE7FF] hover:text-[#6D28D9] dark:border-[#2E2944] dark:bg-[#16141F] dark:text-[#D1CBE3]"
          >
            <Download className="h-3.5 w-3.5" />
            Payments CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3.5 text-xs font-medium text-white hover:bg-[#6D28D9]"
          >
            <Printer className="h-3.5 w-3.5" />
            Print Report
          </button>
        </div>
      </div>

      {/* Print-only header */}
      <div className="hidden print-only border-b border-slate-300 pb-4">
        <h1 className="text-xl font-bold text-[#7C3AED]">PolicyPro — Portfolio Analytics Report</h1>
        <p className="text-xs text-slate-600">
          Data Alcott Systems · Task WD-LIC-002 · Date Range: {fromDate} to {toDate}
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryBox label="Total Policy Holders" value={String(visibleHolders.length)} />
        <SummaryBox
          label="Premium Collected (Range)"
          value={formatINRCompact(totalCollected)}
          sub={formatINR(totalCollected)}
        />
        <SummaryBox label="Renewal Completion Rate" value={`${renewalRate}%`} sub={`${visibleRenewals.length} tracked cycles`} />
        <SummaryBox
          label="Total Claims Value (Range)"
          value={formatINRCompact(totalClaimsAmount)}
          sub={`${filteredClaims.length} claims`}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 dark:border-[#2A263D] dark:bg-[#16141F]">
          <h3 className="text-base font-semibold">Policy Holder Growth</h3>
          <p className="mb-4 text-xs text-[#6B7280] dark:text-[#9E97B8]">
            Cumulative registered holders over time
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={growthData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="label" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor} fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Line type="monotone" dataKey="holders" stroke="#7C3AED" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 dark:border-[#2A263D] dark:bg-[#16141F]">
          <h3 className="text-base font-semibold">Collections by Payment Method</h3>
          <p className="mb-4 text-xs text-[#6B7280] dark:text-[#9E97B8]">
            Paid premiums grouped by method (INR)
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={methodBreakdown} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke={axisColor}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v) => [formatINR(Number(v ?? 0)), 'Collected']}
                />
                <Bar dataKey="amount" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 dark:border-[#2A263D] dark:bg-[#16141F]">
          <h3 className="text-base font-semibold">Renewal Performance</h3>
          <p className="mb-3 text-xs text-[#6B7280] dark:text-[#9E97B8]">
            Current breakdown across renewal cycles
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={renewalPerformance} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={44} outerRadius={74}>
                  <Cell fill="#7C3AED" />
                  <Cell fill="#C4B5FD" />
                  <Cell fill="#DC2626" />
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-5 text-xs">
            {renewalPerformance.map((r, i) => (
              <span key={r.name} className="inline-flex items-center gap-1.5 tabular-nums">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: i === 0 ? '#7C3AED' : i === 1 ? '#C4B5FD' : '#DC2626' }}
                />
                {r.name}: {r.value}
              </span>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 dark:border-[#2A263D] dark:bg-[#16141F]">
          <h3 className="text-base font-semibold">Claims Overview</h3>
          <p className="mb-4 text-xs text-[#6B7280] dark:text-[#9E97B8]">
            Claim counts by workflow stage
          </p>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={claimsOverview} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="name" stroke={axisColor} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor} fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {claimsOverview.map((entry, idx) => (
                    <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Policy Category Summary Table */}
      <section className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
        <div className="flex items-center justify-between border-b border-[#E5E0F5] px-5 py-4 dark:border-[#2A263D]">
          <h3 className="text-base font-semibold">Policy Type Summary</h3>
          <button
            type="button"
            onClick={exportPolicySummary}
            className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-[#7C3AED] hover:text-[#6D28D9] dark:text-[#C4B5FD]"
          >
            <Download className="h-3.5 w-3.5" />
            Export Summary CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#F0ECF9] text-xs font-medium text-[#6B7280] dark:border-[#242038] dark:text-[#9E97B8]">
                <th className="px-5 py-3">Policy Category</th>
                <th className="px-5 py-3 text-right">Policy Count</th>
                <th className="px-5 py-3 text-right">Total Installment Premium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
              {policyTypeData.map((row) => (
                <tr key={row.name}>
                  <td className="px-5 py-3 font-medium">{row.name}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">{row.count}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums">
                    {formatINR(row.premium)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function SummaryBox({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-[#E5E0F5] bg-white p-4 dark:border-[#2A263D] dark:bg-[#16141F]">
      <p className="text-xs font-medium text-[#6B7280] dark:text-[#9E97B8]">{label}</p>
      <p className="mt-1.5 font-display text-2xl font-bold tabular-nums text-[#1F2937] dark:text-[#F1EFFA]">
        {value}
      </p>
      {sub && <p className="mt-0.5 text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">{sub}</p>}
    </div>
  );
}
