import { useEffect, useMemo, useRef, useState } from 'react';
import { FileCheck2, FileText, Search, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/format';

export function GlobalSearch() {
  const { visibleHolders, visiblePolicies, visibleClaims, canAccess, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { holders: [], policies: [], claims: [] };

    const holders = visibleHolders
      .filter(
        (h) =>
          h.fullName.toLowerCase().includes(q) ||
          h.id.toLowerCase().includes(q) ||
          h.email.toLowerCase().includes(q) ||
          h.phone.includes(q) ||
          h.city.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const policies = visiblePolicies
      .filter(
        (p) =>
          p.id.toLowerCase().includes(q) ||
          p.policyType.toLowerCase().includes(q) ||
          p.planName.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const claims = canAccess('claims')
      ? visibleClaims
          .filter(
            (c) =>
              c.id.toLowerCase().includes(q) ||
              c.policyId.toLowerCase().includes(q) ||
              c.claimType.toLowerCase().includes(q)
          )
          .slice(0, 3)
      : [];

    return { holders, policies, claims };
  }, [query, visibleHolders, visiblePolicies, visibleClaims, canAccess]);

  const totalCount =
    results.holders.length + results.policies.length + results.claims.length;

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280] dark:text-[#8E86AB]" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search holders, policy IDs, claims..."
          aria-label="Global search"
          className="h-9 w-full rounded-lg border border-[#E5E0F5] bg-[#F8F7FC] pl-9 pr-3 text-sm text-[#1F2937] placeholder-[#6B7280] outline-none transition-colors focus:border-[#7C3AED] focus:bg-white dark:border-[#2A263D] dark:bg-[#1E1B2B] dark:text-[#F1EFFA] dark:placeholder-[#8E86AB] dark:focus:border-[#9F67FF] dark:focus:bg-[#16141F]"
        />
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-11 z-40 max-h-96 overflow-y-auto rounded-xl border border-[#E5E0F5] bg-white p-2 shadow-lg dark:border-[#2A263D] dark:bg-[#16141F]">
          {totalCount === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-[#6B7280] dark:text-[#9E97B8]">
              No matches found for &ldquo;{query.trim()}&rdquo;
            </p>
          ) : (
            <div className="space-y-3">
              {results.holders.length > 0 && (
                <div>
                  <p className="px-2.5 pb-1 text-xs font-medium text-[#6B7280] dark:text-[#9E97B8]">
                    Policy Holders
                  </p>
                  {results.holders.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => {
                        navigate('holder-detail', h.id);
                        setOpen(false);
                        setQuery('');
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#EDE7FF]/70 dark:hover:bg-[#241F35]"
                    >
                      <User className="h-4 w-4 shrink-0 text-[#7C3AED] dark:text-[#C4B5FD]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#1F2937] dark:text-[#F1EFFA]">
                          {h.fullName}
                        </p>
                        <p className="truncate text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                          {h.id} · {h.city}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.policies.length > 0 && (
                <div>
                  <p className="px-2.5 pb-1 text-xs font-medium text-[#6B7280] dark:text-[#9E97B8]">
                    Policies
                  </p>
                  {results.policies.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        navigate('policies');
                        setOpen(false);
                        setQuery('');
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#EDE7FF]/70 dark:hover:bg-[#241F35]"
                    >
                      <FileText className="h-4 w-4 shrink-0 text-[#7C3AED] dark:text-[#C4B5FD]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#1F2937] dark:text-[#F1EFFA]">
                          {p.planName}
                        </p>
                        <p className="truncate text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                          {p.id} · {p.policyType} · {formatINR(p.premiumAmount)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}

              {results.claims.length > 0 && (
                <div>
                  <p className="px-2.5 pb-1 text-xs font-medium text-[#6B7280] dark:text-[#9E97B8]">
                    Claims
                  </p>
                  {results.claims.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        navigate('claims');
                        setOpen(false);
                        setQuery('');
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#EDE7FF]/70 dark:hover:bg-[#241F35]"
                    >
                      <FileCheck2 className="h-4 w-4 shrink-0 text-[#7C3AED] dark:text-[#C4B5FD]" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#1F2937] dark:text-[#F1EFFA]">
                          {c.id} · {c.claimType}
                        </p>
                        <p className="truncate text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
                          {c.policyId} · {formatINR(c.claimAmount)}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
