import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

const SIZE_CLASSES: Record<NonNullable<ModalProps['size']>, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  size = 'lg',
  children,
  footer,
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />
      <div
        className={`relative z-10 flex w-full ${SIZE_CLASSES[size]} max-h-[90vh] flex-col rounded-xl border border-[#E5E0F5] bg-white shadow-xl dark:border-[#2A263D] dark:bg-[#16141F]`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E5E0F5] px-6 py-4 dark:border-[#2A263D]">
          <div>
            <h2 className="text-lg font-semibold text-[#1F2937] dark:text-[#F1EFFA]">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-[#6B7280] dark:text-[#9E97B8]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-lg p-1.5 text-[#6B7280] transition-colors hover:bg-[#EDE7FF] hover:text-[#7C3AED] dark:text-[#9E97B8] dark:hover:bg-[#241F35] dark:hover:text-[#C4B5FD]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E5E0F5] px-6 py-4 dark:border-[#2A263D]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
