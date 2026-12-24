import React, { useState } from 'react';
import loginImage from '../assets/images/policypro_login_editorial_1798037811245.jpg';
import { Eye, EyeOff, Info, Moon, Shield, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  { role: 'Admin', email: 'admin@policypro.com', pass: 'Admin123', access: 'Full system & backup access' },
  { role: 'Manager', email: 'manager@policypro.com', pass: 'Manager123', access: 'Operations, claims & reports' },
  { role: 'Agent', email: 'agent@policypro.com', pass: 'Agent123', access: 'Assigned holders & issuance' },
];

export function LoginPage() {
  const { login } = useApp();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const [email, setEmail] = useState('admin@policypro.com');
  const [password, setPassword] = useState('Admin123');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [imgFailed, setImgFailed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }
    const result = login(email, password);
    if (!result.ok) {
      setError(result.error ?? 'Sign in failed.');
      return;
    }
    showToast(`Welcome back, ${result.user?.name}`, 'success', `Signed in as ${result.user?.role} (Simulated)`);
  };

  const quickFill = (acct: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(acct.email);
    setPassword(acct.pass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-[#F8F7FC] text-[#1F2937] lg:grid lg:grid-cols-12 dark:bg-[#0E0D14] dark:text-[#F1EFFA]">
      {/* Left Form Panel */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-12 lg:col-span-6 lg:px-16 xl:col-span-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#7C3AED] text-white">
              <Shield className="h-5 w-5" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight">PolicyPro</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E0F5] text-[#4B5563] transition-colors hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:border-[#2A263D] dark:text-[#BDB6D3] dark:hover:bg-[#241F35]"
          >
            {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>
        </div>

        <div className="mx-auto my-12 w-full max-w-md">
          <p className="text-xs font-medium text-[#7C3AED] dark:text-[#C4B5FD]">
            Data Alcott Systems · Task WD-LIC-002
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#1F2937] dark:text-[#F1EFFA]">
            Sign in to PolicyPro
          </h1>
          <p className="mt-2 text-sm text-[#6B7280] dark:text-[#9E97B8]">
            Manage policy holders, issuance, premiums, renewals, and claims from one unified workspace.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="mb-1.5 block text-sm font-medium text-[#374151] dark:text-[#D1CBE3]"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@policypro.com"
                className="h-11 w-full rounded-lg border border-[#D8D0F0] bg-white px-3.5 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#16141F] dark:text-[#F1EFFA] dark:focus:border-[#9F67FF]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="mb-1.5 block text-sm font-medium text-[#374151] dark:text-[#D1CBE3]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="h-11 w-full rounded-lg border border-[#D8D0F0] bg-white px-3.5 pr-10 text-sm text-[#1F2937] outline-none transition-colors focus:border-[#7C3AED] dark:border-[#2E2944] dark:bg-[#16141F] dark:text-[#F1EFFA] dark:focus:border-[#9F67FF]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((s) => !s)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#6B7280] hover:text-[#7C3AED] dark:text-[#9E97B8]"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="h-11 w-full rounded-lg bg-[#7C3AED] text-sm font-semibold text-white transition-colors hover:bg-[#6D28D9]"
            >
              Sign in
            </button>
          </form>

          {/* Demo Account Selector */}
          <div className="mt-8 border-t border-[#E5E0F5] pt-6 dark:border-[#2A263D]">
            <p className="text-xs font-medium text-[#4B5563] dark:text-[#BDB6D3]">
              Demo accounts (click to fill)
            </p>
            <div className="mt-3 space-y-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.role}
                  type="button"
                  onClick={() => quickFill(acct)}
                  className={`flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                    email === acct.email
                      ? 'border-[#7C3AED] bg-[#EDE7FF]/60 dark:border-[#9F67FF] dark:bg-[#241F35]'
                      : 'border-[#E5E0F5] bg-white hover:border-[#C4B5FD] dark:border-[#2A263D] dark:bg-[#16141F] dark:hover:border-[#4C3F78]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
                      {acct.role} · <span className="font-mono text-xs font-normal text-[#6B7280] dark:text-[#9E97B8]">{acct.email}</span>
                    </p>
                    <p className="text-xs text-[#6B7280] dark:text-[#9E97B8]">{acct.access}</p>
                  </div>
                  <span className="font-mono text-xs text-[#7C3AED] dark:text-[#C4B5FD]">
                    {acct.pass}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2.5 rounded-lg border border-[#E5E0F5] bg-white p-3 text-xs text-[#6B7280] dark:border-[#2A263D] dark:bg-[#16141F] dark:text-[#9E97B8]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED] dark:text-[#C4B5FD]" />
            <span>
              <strong>Educational Demo Notice:</strong> Authentication, payments, emails, and notifications are simulated client-side using browser LocalStorage. Not intended for production security or real financial data.
            </span>
          </div>
        </div>

        <p className="text-xs text-[#6B7280] dark:text-[#8E86AB]">
          Student Code: <span className="font-mono">DAS-LIC-002</span> · Policy Holder Management Insurance
        </p>
      </div>

      {/* Right Architectural Showcase Panel */}
      <div className="relative hidden lg:col-span-6 lg:block xl:col-span-7">
        <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#EDE7FF] via-[#D8CCFF] to-[#5B21B6]">
          {!imgFailed && (
            <img
              src={loginImage}
              alt="Modern sunlit glass financial headquarters atrium with subtle violet architectural reflections"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E1338]/85 via-[#1E1338]/35 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-12 text-white">
            <p className="text-xs font-medium tracking-wide text-[#DDD6FE]">
              Insurance Operations Suite
            </p>
            <h2 className="mt-2 max-w-xl font-display text-3xl font-semibold leading-tight text-white">
              Structured oversight for every policy, renewal, premium receipt, and claim.
            </h2>
            <div className="mt-6 flex flex-wrap gap-8 border-t border-white/20 pt-5 text-sm text-[#EDE7FF]">
              <div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums">6</p>
                <p className="text-xs text-[#DDD6FE]">Insurance Plan Categories</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums">3</p>
                <p className="text-xs text-[#DDD6FE]">Role-Based Access Levels</p>
              </div>
              <div>
                <p className="font-mono text-xl font-semibold text-white tabular-nums">100%</p>
                <p className="text-xs text-[#DDD6FE]">LocalStorage Persistent</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
