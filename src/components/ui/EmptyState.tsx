import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ icon, title, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8D0F0] px-6 py-14 text-center dark:border-[#2E2944]">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EDE7FF] text-[#7C3AED] dark:bg-[#241F35] dark:text-[#C4B5FD]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-[#1F2937] dark:text-[#F1EFFA]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-[#6B7280] dark:text-[#9E97B8]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#6D28D9] whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
