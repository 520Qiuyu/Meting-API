import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { UserRecord } from '../../types';
import { Modal, ModalHeader } from '../ui/Modal';
import { useToast } from '../ui/ToastProvider';

export interface UserFormValues {
  username: string;
  role: 'admin' | 'user';
  password: string;
}

interface UserFormModalProps {
  open: boolean;
  user: UserRecord | null;
  takenNames: string[];
  onClose: () => void;
  onSubmit: (values: UserFormValues) => void;
}

export function UserFormModal({ open, user, takenNames, onClose, onSubmit }: UserFormModalProps) {
  const { showToast } = useToast();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'user'>('user');
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setUsername(user?.username ?? '');
    setRole(user?.role ?? 'user');
    setPassword('');
  }, [open, user]);

  const editing = Boolean(user);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = username.trim();
    if (!value) {
      showToast('请输入用户名', 'error');
      usernameRef.current?.focus();
      return;
    }
    if (takenNames.some((name) => name === value && !(editing && user?.username === value))) {
      showToast('该用户名已被使用', 'error');
      usernameRef.current?.focus();
      return;
    }
    if (!editing && password.length < 8) {
      showToast('新用户的密码至少需要 8 位', 'error');
      passwordRef.current?.focus();
      return;
    }
    if (editing && password && password.length < 8) {
      showToast('新密码至少需要 8 位', 'error');
      passwordRef.current?.focus();
      return;
    }
    onSubmit({ username: value, role, password });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      id="userModal"
      labelledBy="userModalTitle"
      cardClassName="modal-sm"
    >
      <ModalHeader
        titleId="userModalTitle"
        kicker="团队"
        title={editing ? '编辑用户' : '添加用户'}
        onClose={onClose}
      />
      <form className="modal-form" onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <label className="field">
            <span className="field-label">用户名</span>
            <input
              ref={usernameRef}
              className="input"
              type="text"
              autoComplete="off"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </label>
          {!editing && (
            <label className="field">
              <span className="field-label">密码</span>
              <input
                ref={passwordRef}
                className="input"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <span className="field-hint">至少 8 位。编辑已有用户时留空即可保持原密码。</span>
            </label>
          )}
          <label className="field">
            <span className="field-label">角色</span>
            <select
              className="select"
              value={role}
              onChange={(event) => setRole(event.target.value === 'admin' ? 'admin' : 'user')}
            >
              <option value="user">普通用户</option>
              <option value="admin">管理员</option>
            </select>
          </label>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="btn btn-primary">
            {editing ? '保存修改' : '保存'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
