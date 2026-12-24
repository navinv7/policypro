import { ShieldAlert } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface AccessDeniedProps {
  moduleName: string;
  requiredRoles: string;
}

export function AccessDenied({ moduleName, requiredRoles }: AccessDeniedProps) {
  const { currentUser, navigate } = useApp();

  return (
    <div className="mx-auto max-w-lg rounded-xl border border-[#E5E0F5] bg-white p-8 text-center dark:border-[#2A263D] dark:bg-[#16141F]">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#EDE7FF] text-[#7C3AED] dark:bg-[#241F35] dark:text-[#C4B5FD]">
        <ShieldAlert className="h-6 w-6" />
      </div>
      <h2 className="text-lg font-semibold text-[#1F2937] dark:text-[#F1EFFA]">
        Restricted Module
      </h2>
      <p className="mt-2 text-sm text-[#6B7280] dark:text-[#9E97B8]">
        Your simulated role ({currentUser?.role}) does not have permission to open{' '}
        <span className="font-medium text-[#1F2937] dark:text-[#F1EFFA]">{moduleName}</span>.
        Access requires: {requiredRoles}.
      </p>
      <button
        type="button"
        onClick={() => navigate('dashboard')}
        className="mt-6 rounded-lg bg-[#7C3AED] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#6D28D9]"
      >
        Return to Dashboard
      </button>
    </div>
  );
}
