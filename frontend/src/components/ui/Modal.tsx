import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  id?: string;
  labelledBy: string;
  describedBy?: string;
  role?: 'dialog' | 'alertdialog';
  className?: string;
  cardClassName?: string;
  plainCard?: boolean;
  restoreFocus?: boolean;
  children: ReactNode;
}

let openModalCount = 0;

const getFocusable = (root: HTMLElement): HTMLElement[] =>
  Array.from(
    root.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.getClientRects().length > 0);

export function Modal({
  open,
  onClose,
  id,
  labelledBy,
  describedBy,
  role = 'dialog',
  className = '',
  cardClassName = '',
  plainCard = false,
  restoreFocus = true,
  children,
}: ModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const restoreTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  const restoreFocusRef = useRef(restoreFocus);

  useEffect(() => {
    onCloseRef.current = onClose;
    restoreFocusRef.current = restoreFocus;
  }, [onClose, restoreFocus]);

  useEffect(() => {
    if (!open) return undefined;

    if (restoreTimerRef.current) {
      window.clearTimeout(restoreTimerRef.current);
      restoreTimerRef.current = null;
    }

    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    openModalCount += 1;
    document.body.classList.add('modal-open');
    const appShell = document.getElementById('appShell');
    const loginView = document.getElementById('loginView');
    if (appShell) appShell.inert = true;
    if (loginView) loginView.inert = true;

    const focusFrame = window.requestAnimationFrame(() => {
      const card = cardRef.current;
      if (!card) return;
      const preferred =
        card.querySelector<HTMLElement>('[data-autofocus]') ||
        card.querySelector<HTMLElement>(
          'input[type="text"]:not([disabled]), input[type="url"]:not([disabled]), input[type="password"]:not([disabled]), input[type="search"]:not([disabled]), input[type="number"]:not([disabled]), textarea:not([disabled]), select:not([disabled])',
        ) ||
        getFocusable(card)[0] ||
        card;
      preferred.focus({ preventScroll: true });
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const card = cardRef.current;
      if (!card) return;
      const focusable = getFocusable(card);
      if (!focusable.length) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (!card.contains(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener('keydown', handleKeyDown);
      openModalCount = Math.max(0, openModalCount - 1);
      if (openModalCount === 0) {
        document.body.classList.remove('modal-open');
        if (appShell) appShell.inert = false;
        if (loginView) loginView.inert = false;
      }
      if (restoreFocusRef.current && opener && document.body.contains(opener)) {
        restoreTimerRef.current = window.setTimeout(() => {
          restoreTimerRef.current = null;
          opener.focus({ preventScroll: true });
        }, 30);
      }
    };
  }, [open]);

  if (!open) return null;

  const handleBackdrop = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) onCloseRef.current();
  };

  return createPortal(
    <div
      id={id}
      className={`modal is-open${className ? ` ${className}` : ''}`}
      role={role}
      aria-modal="true"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onMouseDown={handleBackdrop}
    >
      <div
        ref={cardRef}
        className={`${plainCard ? '' : 'modal-card'}${cardClassName ? ` ${cardClassName}` : ''}`}
        tabIndex={-1}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

interface ModalHeaderProps {
  titleId: string;
  kicker: string;
  title: string;
  onClose: () => void;
}

export function ModalHeader({ titleId, kicker, title, onClose }: ModalHeaderProps) {
  return (
    <div className="modal-head">
      <div>
        <p className="modal-kicker">{kicker}</p>
        <h2 id={titleId}>{title}</h2>
      </div>
      <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
        <svg className="icon" aria-hidden="true">
          <use href="#i-x" />
        </svg>
      </button>
    </div>
  );
}
