import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Modal, ModalHeader } from '../ui/Modal';
import { useToast } from '../ui/ToastProvider';

interface CreateTokenModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string) => void;
}

export function CreateTokenModal({ open, onClose, onCreate }: CreateTokenModalProps) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = name.trim();
    if (!value) {
      showToast('请输入 Token 名称', 'error');
      inputRef.current?.focus();
      return;
    }
    onCreate(value);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      id="tokenModal"
      labelledBy="tokenModalTitle"
      cardClassName="modal-sm"
      restoreFocus={false}
    >
      <ModalHeader titleId="tokenModalTitle" kicker="开发者" title="创建 API Token" onClose={onClose} />
      <form className="modal-form" onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <label className="field">
            <span className="field-label">Token 名称</span>
            <input
              ref={inputRef}
              className="input"
              type="text"
              placeholder="例如：自动化脚本"
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
            <span className="field-hint">使用用途明确的名称，便于日后识别与撤销。</span>
          </label>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="btn btn-primary">
            创建
          </button>
        </div>
      </form>
    </Modal>
  );
}
