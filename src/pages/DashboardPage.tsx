import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CalendarClock,
  CreditCard,
  FileCheck2,
  FileText,
  IndianRupee,
  Plus,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { StatusLabel } from '../components/ui/StatusLabel';
import { formatDate, formatINR, formatINRCompact } from '../utils/format';

const CATEGORY_COLORS = ['#7C3AED', '#9F67FF', '#5B21B6', '#C4B5FD', '#4C1D95', '#A78BFA'];

export function DashboardPage() {
  const {
    currentUser,
    visibleHolders,
    visiblePolicies,
    visiblePayments,
    visibleRenewals,
    visibleClaims,
    canAccess,
    navigate,
    data,
  } = useApp();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const stats = useMemo(() => {
    const activePolicies = visiblePolicies.filter((p) => p.status === 'Active').length;
    const totalCollected = visiblePayments
      .filter((p) => p.status === 'Paid')
      .reduce((sum, p) => sum + p.amount, 0);
    const pendingPremium =
      visiblePayments
        .filter((p) => p.status === 'Pending')
        .reduce((sum, p) => sum + p.amount, 0) +
      visibleRenewals
        .filter((r) => r.status !== 'Renewed')
        .reduce((sum, r) => sum + r.premiumDue, 0);
    const renewalsDue = visibleRenewals.filter((r) => r.status !== 'Renewed').length;
    const claimsPending = visibleClaims.filter(
      (c) => c.status === 'Submitted' || c.status === 'Under Review'
    ).length;

    return {
      totalHolders: visibleHolders.length,
      activePolicies,
      totalCollected,
      pendingPremium,
      renewalsDue,
      claimsPending,
    };
  }, [visibleHolders, visiblePolicies, visiblePayments, visibleRenewals, visibleClaims]);

  // Premium collection trend across last 6 months (computed from real payments)
  const monthlyPremiumData = useMemo(() => {
    const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const map: Record<string, number> = {
      Jul: 0,
      Aug: 0,
      Sep: 0,
      Oct: 0,
      Nov: 0,
      Dec: 0,
    };
    for (const p of visiblePayments) {
      if (p.status !== 'Paid') continue;
      const d = new Date(`${p.paymentDate}T00:00:00`);
      const m = d.toLocaleString('en-IN', { month: 'short' });
      if (m in map) {
        map[m] += p.amount;
      }
    }
    return months.map((month) => ({ month, collected: map[month] }));
  }, [visiblePayments]);

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of visiblePolicies) {
      counts[p.policyType] = (counts[p.policyType] ?? 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [visiblePolicies]);

  const renewalOverviewData = useMemo(() => {
    const buckets: Record<string, { month: string; renewed: number; due: number; overdue: number }> = {
      Jul: { month: 'Jul', renewed: 0, due: 0, overdue: 0 },
      Aug: { month: 'Aug', renewed: 0, due: 0, overdue: 0 },
      Sep: { month: 'Sep', renewed: 0, due: 0, overdue: 0 },
      Nov: { month: 'Nov', renewed: 0, due: 0, overdue: 0 },
      Dec: { month: 'Dec', renewed: 0, due: 0, overdue: 0 },
      Jan: { month: 'Jan', renewed: 0, due: 0, overdue: 0 },
    };
    for (const r of visibleRenewals) {
      const m = new Date(`${r.renewalDate}T00:00:00`).toLocaleString('en-IN', { month: 'short' });
      if (!buckets[m]) continue;
      if (r.status === 'Renewed') buckets[m].renewed += 1;
      else if (r.status === 'Overdue') buckets[m].overdue += 1;
      else buckets[m].due += 1;
    }
    return Object.values(buckets);
  }, [visibleRenewals]);

  const recentHolders = useMemo(
    () =>
      [...visibleHolders]
        .sort((a, b) => b.registrationDate.localeCompare(a.registrationDate))
        .slice(0, 5),
    [visibleHolders]
  );

  const policyCountByHolder = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of visiblePolicies) {
      map[p.holderId] = (map[p.holderId] ?? 0) + 1;
    }
    return map;
  }, [visiblePolicies]);

  const axisColor = isDark ? '#9E97B8' : '#6B7280';
  const gridColor = isDark ? '#2A263D' : '#EDE9F7';
  const tooltipStyle = {
    backgroundColor: isDark ? '#16141F' : '#FFFFFF',
    border: `1px solid ${isDark ? '#2A263D' : '#E5E0F5'}`,
    borderRadius: '10px',
    color: isDark ? '#F1EFFA' : '#1F2937',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#1F2937] dark:text-[#F1EFFA]">
            Welcome back, {currentUser?.name.split(' ')[0]}
          </h2>
          <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9E97B8]">
            {currentUser?.role} workspace · {currentUser?.branch} ·{' '}
            {currentUser?.role === 'Agent'
              ? 'Showing your assigned policy holders'
              : 'Company-wide portfolio summary'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('policies')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#D8D0F0] bg-white px-4 py-2 text-sm font-medium text-[#374151] transition-colors hover:bg-[#EDE7FF] hover:text-[#6D28D9] whitespace-nowrap shrink-0 dark:border-[#2E2944] dark:bg-[#16141F] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]"
          >
            <FileText className="h-4 w-4" />
            Issue Policy
          </button>
          <button
            type="button"
            onClick={() => navigate('holders')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#6D28D9] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            New Policy Holder
          </button>
        </div>
      </div>

      {/* 6 KPI Metric Grid (Single-Elevation) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard
          label="Policy Holders"
          value={String(stats.totalHolders)}
          sub="Registered accounts"
          icon={<Users className="h-4 w-4" />}
          onClick={() => navigate('holders')}
        />
        <KpiCard
          label="Active Policies"
          value={String(stats.activePolicies)}
          sub={`of ${visiblePolicies.length} total`}
          icon={<FileText className="h-4 w-4" />}
          onClick={() => navigate('policies')}
        />
        <KpiCard
          label="Premium Collected"
          value={formatINRCompact(stats.totalCollected)}
          sub={formatINR(stats.totalCollected)}
          icon={<IndianRupee className="h-4 w-4" />}
          onClick={() => navigate('premiums')}
        />
        <KpiCard
          label="Pending Premium"
          value={formatINRCompact(stats.pendingPremium)}
          sub="Due & clearing"
          icon={<CreditCard className="h-4 w-4" />}
          onClick={() => navigate('premiums')}
        />
        <KpiCard
          label="Renewals Due"
          value={String(stats.renewalsDue)}
          sub="Upcoming & overdue"
          icon={<CalendarClock className="h-4 w-4" />}
          onClick={() => navigate('renewals')}
        />
        <KpiCard
          label="Claims Pending"
          value={String(stats.claimsPending)}
          sub="Submitted & review"
          icon={<FileCheck2 className="h-4 w-4" />}
          onClick={canAccess('claims') ? () => navigate('claims') : undefined}
        />
      </div>

      {/* Charts Row 1: Premium Collection + Category Distribution */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 lg:col-span-8 dark:border-[#2A263D] dark:bg-[#16141F]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
                Premium Collection Trend
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
                Paid premiums recorded by month (INR, simulated)
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('premiums')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#7C3AED] hover:text-[#6D28D9] whitespace-nowrap dark:text-[#C4B5FD]"
            >
              View ledger <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyPremiumData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="premiumGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis
                  stroke={axisColor}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [formatINR(Number(value ?? 0)), 'Collected']}
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  stroke="#7C3AED"
                  strokeWidth={2.5}
                  fill="url(#premiumGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 lg:col-span-4 dark:border-[#2A263D] dark:bg-[#16141F]">
          <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
            Policy Category Mix
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
            Distribution across {visiblePolicies.length} policies
          </p>
          <div className="mt-2 h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={2}
                >
                  {categoryData.map((entry, idx) => (
                    <Cell key={entry.name} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5">
            {categoryData.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-[#4B5563] dark:text-[#BDB6D3]">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: CATEGORY_COLORS[idx % CATEGORY_COLORS.length] }}
                  />
                  {item.name}
                </span>
                <span className="font-mono font-medium text-[#1F2937] tabular-nums dark:text-[#F1EFFA]">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Charts Row 2: Renewal Overview + Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 lg:col-span-7 dark:border-[#2A263D] dark:bg-[#16141F]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
                Monthly Renewal Overview
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
                Renewed, upcoming, and overdue cycles
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('renewals')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#7C3AED] hover:text-[#6D28D9] whitespace-nowrap dark:text-[#C4B5FD]"
            >
              Manage renewals <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={renewalOverviewData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="month" stroke={axisColor} fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke={axisColor} fontSize={12} allowDecimals={false} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="renewed" name="Renewed" fill="#7C3AED" radius={[4, 4, 0, 0]} />
                <Bar dataKey="due" name="Upcoming" fill="#C4B5FD" radius={[4, 4, 0, 0]} />
                <Bar dataKey="overdue" name="Overdue" fill="#DC2626" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-[#E5E0F5] bg-white p-5 lg:col-span-5 dark:border-[#2A263D] dark:bg-[#16141F]">
          <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
            Recent Activity
          </h3>
          <p className="mb-4 text-xs text-[#6B7280] dark:text-[#9E97B8]">
            Latest updates recorded in this workspace
          </p>
          <div className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
            {data.notifications.slice(0, 5).map((item) => (
              <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-medium text-[#1F2937] dark:text-[#F1EFFA]">
                  {item.title}
                </p>
                <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#9E97B8]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Recent Policy Holders Table */}
      <section className="overflow-hidden rounded-xl border border-[#E5E0F5] bg-white dark:border-[#2A263D] dark:bg-[#16141F]">
        <div className="flex items-center justify-between border-b border-[#E5E0F5] px-5 py-4 dark:border-[#2A263D]">
          <div>
            <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
              Recent Policy Holders
            </h3>
            <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">
              Newest registered customer profiles
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('holders')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#7C3AED] hover:text-[#6D28D9] whitespace-nowrap dark:text-[#C4B5FD]"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#F0ECF9] text-xs font-medium text-[#6B7280] dark:border-[#242038] dark:text-[#9E97B8]">
                <th className="px-5 py-3">Holder ID</th>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">City</th>
                <th className="px-5 py-3 text-right">Policies</th>
                <th className="px-5 py-3">Registered</th>
                <th className="px-5 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECF9] dark:divide-[#242038]">
              {recentHolders.map((h) => (
                <tr
                  key={h.id}
                  onClick={() => navigate('holder-detail', h.id)}
                  className="cursor-pointer transition-colors hover:bg-[#F8F7FC] dark:hover:bg-[#1E1B2B]"
                >
                  <td className="px-5 py-3 font-mono text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                    {h.id}
                  </td>
                  <td className="px-5 py-3 font-medium text-[#1F2937] dark:text-[#F1EFFA]">
                    {h.fullName}
                  </td>
                  <td className="px-5 py-3 text-[#4B5563] dark:text-[#BDB6D3]">{h.city}</td>
                  <td className="px-5 py-3 text-right font-mono tabular-nums text-[#1F2937] dark:text-[#F1EFFA]">
                    {policyCountByHolder[h.id] ?? 0}
                  </td>
                  <td className="px-5 py-3 text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                    {formatDate(h.registrationDate)}
                  </td>
                  <td className="px-5 py-3">
                    <StatusLabel status={h.status} />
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

function KpiCard({
  label,
  value,
  sub,
  icon,
  onClick,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  onClick?: () => void;
}) {
  const Component = onClick ? 'button' : 'div';
  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`rounded-xl border border-[#E5E0F5] bg-white p-4 text-left transition-colors dark:border-[#2A263D] dark:bg-[#16141F] ${
        onClick ? 'hover:border-[#C4B5FD] dark:hover:border-[#4C3F78]' : ''
      }`}
    >
      <div className="flex items-center justify-between text-[#6B7280] dark:text-[#9E97B8]">
        <span className="text-xs font-medium">{label}</span>
        <span className="text-[#7C3AED] dark:text-[#C4B5FD]">{icon}</span>
      </div>
      <p className="mt-2 font-display text-2xl font-bold tracking-tight text-[#1F2937] tabular-nums dark:text-[#F1EFFA]">
        {value}
      </p>
      <p className="mt-1 truncate text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">{sub}</p>
    </Component>
  );
}
