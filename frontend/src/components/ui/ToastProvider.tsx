import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { ToastKind } from '../../types';
import { Icon } from './Icon';

interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
  leaving: boolean;
}

interface ToastContextValue {
  showToast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
let toastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((message: string, kind: ToastKind = 'success') => {
    toastId += 1;
    const id = toastId;
    setToasts((previous) => [...previous, { id, message, kind, leaving: false }].slice(-4));
    window.setTimeout(() => {
      setToasts((previous) =>
        previous.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)),
      );
    }, 3200);
    window.setTimeout(() => {
      setToasts((previous) => previous.filter((toast) => toast.id !== id));
    }, 3520);
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-region" id="toastRegion" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => {
          const iconName = toast.kind === 'error' ? 'warning' : toast.kind === 'info' ? 'info' : 'check';
          return (
            <div
              key={toast.id}
              className={`toast toast-${toast.kind}${toast.leaving ? ' is-leaving' : ''}`}
              role={toast.kind === 'error' ? 'alert' : 'status'}
            >
              <Icon name={iconName} />
              <span>{toast.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast 必须在 ToastProvider 内使用');
  return context;
}
