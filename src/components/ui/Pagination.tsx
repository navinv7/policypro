import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  totalPages,
  startIndex,
  endIndex,
  totalItems,
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E0F5] px-4 py-3 text-sm dark:border-[#2A263D]">
      <span className="text-xs text-[#6B7280] tabular-nums dark:text-[#9E97B8]">
        Showing {startIndex}–{endIndex} of {totalItems}
      </span>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E0F5] px-2.5 text-xs font-medium text-[#374151] transition-colors hover:bg-[#EDE7FF] hover:text-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 dark:border-[#2A263D] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>
        <span className="px-2 text-xs font-medium text-[#374151] tabular-nums dark:text-[#D1CBE3]">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E5E0F5] px-2.5 text-xs font-medium text-[#374151] transition-colors hover:bg-[#EDE7FF] hover:text-[#7C3AED] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 dark:border-[#2A263D] dark:text-[#D1CBE3] dark:hover:bg-[#241F35]"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
