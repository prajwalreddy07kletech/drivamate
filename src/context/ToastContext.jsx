import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', title = '') => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, message, type, title }]);
      setTimeout(() => removeToast(id), 4200);
    },
    [removeToast]
  );

  const toast = {
    success: (message, title = 'Success') => showToast(message, 'success', title),
    error: (message, title = 'Action Required') => showToast(message, 'error', title),
    info: (message, title = 'Notice') => showToast(message, 'info', title),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0">
        {toasts.map((item) => {
          const styles =
            item.type === 'success'
              ? 'border-[#16A36A]/30 bg-white text-[#1B2430]'
              : item.type === 'error'
              ? 'border-[#E34D59]/30 bg-white text-[#1B2430]'
              : 'border-[#101B35]/20 bg-white text-[#1B2430]';

          const Icon =
            item.type === 'success'
              ? CheckCircle2
              : item.type === 'error'
              ? AlertCircle
              : Info;

          const iconColor =
            item.type === 'success'
              ? 'text-[#16A36A]'
              : item.type === 'error'
              ? 'text-[#E34D59]'
              : 'text-[#FF8A3D]';

          return (
            <div
              key={item.id}
              className={`pointer-events-auto animate-fade-in flex items-start gap-3 rounded-2xl border p-4 shadow-lg shadow-[#101B35]/10 ${styles}`}
            >
              <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${iconColor}`} />
              <div className="flex-1 min-w-0">
                {item.title && <p className="text-sm font-semibold text-[#101B35]">{item.title}</p>}
                <p className="text-xs text-[#778196] mt-0.5 leading-relaxed">{item.message}</p>
              </div>
              <button
                onClick={() => removeToast(item.id)}
                className="text-[#778196] hover:text-[#101B35] transition-colors p-0.5"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
