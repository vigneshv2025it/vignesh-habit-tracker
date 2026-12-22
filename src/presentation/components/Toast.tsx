import React from 'react';
import { X } from 'lucide-react';
import { ToastMessage } from '../hooks/useHabitStore';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  return (
    <div
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md animate-sheet"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-[#111827] dark:bg-[#F3F4F6] text-white dark:text-[#111827] shadow-lg">
        <span className="text-sm font-medium truncate">{toast.message}</span>
        <div className="flex items-center gap-2 shrink-0">
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                onDismiss();
              }}
              className="text-xs font-semibold underline underline-offset-2 text-[#5EEAD4] dark:text-[#0F766E] hover:opacity-80 whitespace-nowrap"
            >
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="p-1 -mr-1 rounded-md opacity-70 hover:opacity-100 transition-opacity"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
