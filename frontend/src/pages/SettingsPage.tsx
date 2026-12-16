import { useEffect, useState, type FormEvent } from 'react';
import { useAppData } from '../store/AppProvider';
import { useConfirm } from '../components/ui/ConfirmProvider';
import { Badge } from '../components/ui/Badges';
import { Icon } from '../components/ui/Icon';
import { useToast } from '../components/ui/ToastProvider';
import { TwoFactorSetupModal } from '../components/settings/TwoFactorSetupModal';

export function SettingsPage() {
  const { state, dispatch } = useAppData();
  const confirm = useConfirm();
  const { showToast } = useToast();

  const [newUsername, setNewUsername] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [adminPath, setAdminPath] = useState(state.adminPath);
  const [twoFactorOpen, setTwoFactorOpen] = useState(false);

  useEffect(() => {
    setAdminPath(state.adminPath);
  }, [state.adminPath]);

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextName = newUsername.trim();
    if (!nextName) {
      showToast('用户名未修改', 'info');
      return;
    }
    if (
      state.users.some(
        (user) => user.username === nextName && user.id !== state.account.id,
      )
    ) {
      showToast('该用户名已被使用', 'error');
      return;
    }
    dispatch({ type: 'settings/updateProfile', username: nextName });
    setNewUsername('');
    showToast('用户名已更新');
  };

  const savePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!oldPassword) {
      showToast('请输入当前密码', 'error');
      return;
    }
    if (newPassword.length < 8) {
      showToast('新密码至少需要 8 位', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('两次输入的新密码不一致', 'error');
      return;
    }
    setOldPassword('');
    setNewPassword('');
    setConfirmPassword('');
    dispatch({ type: 'settings/passwordChanged' });
    showToast('密码已更新（演示）');
  };

  const saveAdminPath = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = adminPath.trim().replace(/^\/+|\/+$/g, '');
    if (!value) {
      showToast('管理后台路径不能为空', 'error');
      return;
    }
    if (!/^[A-Za-z0-9._~/-]+$/.test(value)) {
      showToast('路径只能包含字母、数字、点、连字符、下划线与斜杠', 'error');
      return;
    }
    dispatch({ type: 'settings/updateAdminPath', path: value });
    setAdminPath(value);
    showToast('管理后台路径已保存，重启服务后生效');
  };

  const disableTwoFactor = async () => {
    const confirmed = await confirm({
      title: '禁用双因素认证？',
      message: '禁用后，登录只需要用户名与密码。你的账户将少一层保护。',
      confirmLabel: '确认禁用',
    });
    if (!confirmed) return;
    dispatch({ type: 'twoFactor/disable' });
    showToast('双因素认证已禁用');
  };

  return (
    <section aria-labelledby="settingsTitle">
      <div className="view-head">
        <div className="view-heading">
          <p className="eyebrow">系统</p>
          <h1 id="settingsTitle">设置</h1>
          <p className="view-desc">管理个人账户、安全选项与双因素认证。</p>
        </div>
      </div>

      <div className="grid-2">
        <form className="card form-card" onSubmit={saveProfile} noValidate>
          <div className="card-head">
            <div className="card-head-row">
              <span className="icon-tile tone-blue">
                <Icon name="user" />
              </span>
              <div>
                <h2 className="card-title">个人设置</h2>
                <p className="card-sub">更新登录时使用的用户名</p>
              </div>
            </div>
          </div>
          <div className="card-body form-stack">
            <label className="field">
              <span className="field-label">当前用户名</span>
              <input className="input" type="text" value={state.account.username} disabled readOnly />
            </label>
            <label className="field">
              <span className="field-label">新用户名</span>
              <input
                className="input"
                type="text"
                placeholder="留空则不修改"
                autoComplete="username"
                value={newUsername}
                onChange={(event) => setNewUsername(event.target.value)}
              />
            </label>
          </div>
          <div className="card-foot">
            <button type="submit" className="btn btn-primary">
              修改用户名
            </button>
          </div>
        </form>

        <form className="card form-card" onSubmit={savePassword} noValidate>
          <div className="card-head">
            <div className="card-head-row">
              <span className="icon-tile tone-orange">
                <Icon name="lock" />
              </span>
              <div>
                <h2 className="card-title">修改密码</h2>
                <p className="card-sub">新密码至少 8 位</p>
              </div>
            </div>
          </div>
          <div className="card-body form-stack">
            <label className="field">
              <span className="field-label">当前密码</span>
              <input
                className="input"
                type="password"
                autoComplete="current-password"
                value={oldPassword}
                onChange={(event) => setOldPassword(event.target.value)}
              />
            </label>
            <div className="form-grid">
              <label className="field">
                <span className="field-label">新密码</span>
                <input
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">确认新密码</span>
                <input
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </label>
            </div>
          </div>
          <div className="card-foot">
            <button type="submit" className="btn btn-primary">
              修改密码
            </button>
          </div>
        </form>

        <form className="card form-card" onSubmit={saveAdminPath} noValidate>
          <div className="card-head">
            <div className="card-head-row">
              <span className="icon-tile tone-indigo">
                <Icon name="shield" />
              </span>
              <div>
                <h2 className="card-title">安全设置</h2>
                <p className="card-sub">自定义管理后台路径</p>
              </div>
            </div>
          </div>
          <div className="card-body form-stack">
            <label className="field">
              <span className="field-label">管理后台路径</span>
              <input
                className="input mono"
                type="text"
                placeholder="例如：secret-admin"
                spellCheck={false}
                value={adminPath}
                onChange={(event) => setAdminPath(event.target.value)}
              />
              <span className="field-hint">修改后需要重启服务才能生效。</span>
            </label>
          </div>
          <div className="card-foot">
            <button type="submit" className="btn btn-primary">
              保存路径
            </button>
          </div>
        </form>

        <section className="card form-card" aria-labelledby="twoFactorTitle">
          <div className="card-head">
            <div className="card-head-row">
              <span className="icon-tile tone-green">
                <Icon name="shield" />
              </span>
              <div>
                <h2 className="card-title" id="twoFactorTitle">
                  双因素认证
                </h2>
                <p className="card-sub">使用 TOTP 应用保护登录</p>
              </div>
            </div>
          </div>
          <div className="card-body">
            {!state.twoFactorEnabled ? (
              <div>
                <p className="card-copy">
                  启用后，每次登录都需要额外输入认证器生成的 6 位验证码。
                </p>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setTwoFactorOpen(true)}
                >
                  启用双因素认证
                </button>
              </div>
            ) : (
              <div>
                <div className="enabled-row">
                  <Badge tone="success">已启用</Badge>
                  <span className="field-hint">账户已受到额外保护</span>
                </div>
                <p className="card-copy">
                  登录时会要求输入验证码。若更换了认证设备，请先禁用再重新设置。
                </p>
                <button
                  type="button"
                  className="btn btn-danger-soft"
                  onClick={() => void disableTwoFactor()}
                >
                  禁用双因素认证
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      <TwoFactorSetupModal
        open={twoFactorOpen}
        onClose={() => setTwoFactorOpen(false)}
        onEnabled={() => dispatch({ type: 'twoFactor/enable' })}
      />
    </section>
  );
}
