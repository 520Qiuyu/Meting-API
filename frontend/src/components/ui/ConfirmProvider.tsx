import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Icon } from './Icon';
import { Modal } from './Modal';

interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: 'danger' | 'primary';
}

interface ConfirmRequest extends ConfirmOptions {
  resolve: (confirmed: boolean) => void;
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const requestRef = useRef<ConfirmRequest | null>(null);

  const settle = useCallback((confirmed: boolean) => {
    const current = requestRef.current;
    requestRef.current = null;
    setRequest(null);
    current?.resolve(confirmed);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    if (requestRef.current) requestRef.current.resolve(false);
    return new Promise<boolean>((resolve) => {
      const next = { ...options, resolve };
      requestRef.current = next;
      setRequest(next);
    });
  }, []);

  const value = useMemo(() => ({ confirm }), [confirm]);
  const danger = request?.tone !== 'primary';

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Modal
        open={Boolean(request)}
        onClose={() => settle(false)}
        id="confirmModal"
        role="alertdialog"
        labelledBy="confirmTitle"
        describedBy="confirmMessage"
        cardClassName="modal-xs"
      >
        <div className="modal-head">
          <span className={`icon-tile ${danger ? 'tone-red' : 'tone-blue'}`}>
            <Icon name={danger ? 'warning' : 'info'} />
          </span>
          <button type="button" className="icon-btn" onClick={() => settle(false)} aria-label="关闭">
            <Icon name="x" />
          </button>
        </div>
        <div className="modal-body confirm-body">
          <h2 id="confirmTitle">{request?.title}</h2>
          <p id="confirmMessage" className="modal-text">
            {request?.message}
          </p>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={() => settle(false)} data-autofocus>
            取消
          </button>
          <button
            type="button"
            className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
            onClick={() => settle(true)}
          >
            {request?.confirmLabel ?? '确认'}
          </button>
        </div>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue['confirm'] {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm 必须在 ConfirmProvider 内使用');
  return context.confirm;
}
