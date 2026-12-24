import React, { useState } from 'react';
import { Download, Info, RotateCcw, Upload } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useToast } from '../context/ToastContext';
import { exportToJson } from '../utils/csv';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

export function SettingsPage() {
  const { currentUser, data, exportBackupPayload, importBackupPayload, resetDemoData } = useApp();
  const { showToast } = useToast();
  const [resetOpen, setResetOpen] = useState(false);

  const handleExportBackup = () => {
    const payload = exportBackupPayload();
    exportToJson(`policypro_backup_${new Date().toISOString().slice(0, 10)}.json`, payload);
    showToast('Backup JSON exported', 'success', 'All LocalStorage collections saved.');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const res = importBackupPayload(parsed);
        if (!res.ok) {
          showToast('Restore failed', 'error', res.error);
          return;
        }
        showToast('Backup restored', 'success', 'Application data updated from JSON file.');
      } catch {
        showToast('Invalid JSON file', 'error', 'Could not parse the selected backup.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="font-display text-xl font-bold text-[#1F2937] dark:text-[#F1EFFA]">
          Settings & Data Management
        </h2>
        <p className="text-sm text-[#6B7280] dark:text-[#9E97B8]">
          Backup/restore LocalStorage JSON snapshots and inspect simulated role access.
        </p>
      </div>

      {/* Backup & Restore */}
      <section className="rounded-xl border border-[#E5E0F5] bg-white p-6 dark:border-[#2A263D] dark:bg-[#16141F]">
        <h3 className="text-base font-semibold">LocalStorage Backup & Restore</h3>
        <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9E97B8]">
          Export all {data.holders.length} holders, {data.policies.length} policies,{' '}
          {data.payments.length} payments, {data.renewals.length} renewals, and{' '}
          {data.claims.length} claims as a single JSON snapshot.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white hover:bg-[#6D28D9]"
          >
            <Download className="h-4 w-4" />
            Export JSON Backup
          </button>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#D8D0F0] px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#EDE7FF] hover:text-[#6D28D9] dark:border-[#2E2944] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]">
            <Upload className="h-4 w-4" />
            Import JSON Backup
            <input type="file" accept=".json,application/json" onChange={handleImportBackup} className="hidden" />
          </label>

          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/30"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Sample Data
          </button>
        </div>
      </section>

      {/* Account & Role Matrix */}
      <section className="rounded-xl border border-[#E5E0F5] bg-white p-6 dark:border-[#2A263D] dark:bg-[#16141F]">
        <h3 className="text-base font-semibold">Current Session & Role Matrix</h3>
        <p className="mt-1 text-sm text-[#6B7280] dark:text-[#9E97B8]">
          Signed in as <strong className="text-[#1F2937] dark:text-[#F1EFFA]">{currentUser?.name}</strong> ({currentUser?.role}) · {currentUser?.email}
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E5E0F5] text-xs font-medium text-[#6B7280] dark:border-[#2A263D] dark:text-[#9E97B8]">
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Demo Email</th>
                <th className="py-2.5 pr-4">Scope</th>
                <th className="py-2.5">Modules Allowed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECF9] text-xs dark:divide-[#242038]">
              <tr>
                <td className="py-3 pr-4 font-semibold">Admin</td>
                <td className="py-3 pr-4 font-mono">admin@policypro.com</td>
                <td className="py-3 pr-4">All records</td>
                <td className="py-3">Full access including Settings & Backup</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">Manager</td>
                <td className="py-3 pr-4 font-mono">manager@policypro.com</td>
                <td className="py-3 pr-4">All records</td>
                <td className="py-3">Holders, Policies, Premiums, Renewals, Claims, Comms, Reports</td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold">Agent</td>
                <td className="py-3 pr-4 font-mono">agent@policypro.com</td>
                <td className="py-3 pr-4">Assigned customers only</td>
                <td className="py-3">Dashboard, Holders, Policies, Premiums, Renewals, Comms</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Project Disclaimer */}
      <section className="flex items-start gap-3 rounded-xl border border-[#E5E0F5] bg-white p-5 text-xs text-[#6B7280] dark:border-[#2A263D] dark:bg-[#16141F] dark:text-[#9E97B8]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED] dark:text-[#C4B5FD]" />
        <div className="space-y-1">
          <p className="font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
            PolicyPro — Data Alcott Systems (Task WD-LIC-002 · Student Code DAS-LIC-002)
          </p>
          <p className="leading-relaxed">
            This is an educational frontend demonstration built with React 19, TypeScript, Tailwind CSS, Recharts, and browser LocalStorage. Authentication, payment processing, receipt generation, email/SMS delivery, and notifications are simulated client-side. It is not a real insurance system or production-secure platform.
          </p>
        </div>
      </section>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset All Data to Sample Defaults?"
        description="This will replace all current records in LocalStorage with the initial Indian demo dataset. Export a JSON backup first if you want to keep your changes."
        confirmLabel="Reset Data"
        onConfirm={() => {
          resetDemoData();
          showToast('Demo data restored', 'success', 'LocalStorage reset to sample records.');
        }}
      />
    </div>
  );
}
