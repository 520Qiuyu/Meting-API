import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppData } from '../store/AppProvider';
import { wait } from '../lib/format';
import { useToast } from '../components/ui/ToastProvider';
import { BrandMark, Icon } from '../components/ui/Icon';

interface LoginLocationState {
  from?: { pathname: string; search: string; hash: string };
}

export function LoginPage() {
  const { state, dispatch } = useAppData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const codeRef = useRef<HTMLInputElement>(null);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'credentials' | 'two-factor'>('credentials');
  const [busy, setBusy] = useState(false);
  const [pendingUsername, setPendingUsername] = useState('');

  useEffect(() => {
    document.title = '登录 · Meting 控制台';
    usernameRef.current?.focus();
  }, []);

  useEffect(() => {
    if (step === 'two-factor') {
      const frame = window.requestAnimationFrame(() => codeRef.current?.focus());
      return () => window.cancelAnimationFrame(frame);
    }
    return undefined;
  }, [step]);

  const finishLogin = (name: string) => {
    dispatch({ type: 'auth/login', username: name });
    const from = (location.state as LoginLocationState | null)?.from;
    const target = from ? `${from.pathname}${from.search}${from.hash}` : '/dashboard';
    navigate(target, { replace: true });
    showToast(`欢迎回来，${name}`, 'success');
  };

  const submitCredentials = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = username.trim();
    if (!name) {
      showToast('请输入用户名', 'error');
      usernameRef.current?.focus();
      return;
    }
    if (!password) {
      showToast('请输入密码', 'error');
      passwordRef.current?.focus();
      return;
    }
    if (busy) return;
    setBusy(true);
    await wait(520);
    setBusy(false);
    if (state.twoFactorEnabled) {
      setPendingUsername(name);
      setCode('');
      setStep('two-factor');
    } else {
      finishLogin(name);
    }
  };

  const submitTwoFactor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      showToast('请输入 6 位数字验证码', 'error');
      codeRef.current?.focus();
      return;
    }
    if (busy) return;
    setBusy(true);
    await wait(420);
    setBusy(false);
    finishLogin(pendingUsername || username.trim() || state.account.username);
  };

  const backToCredentials = () => {
    setStep('credentials');
    setCode('');
    window.setTimeout(() => usernameRef.current?.focus(), 50);
  };

  return (
    <div className="login-view" id="loginView">
      <section className="login-hero">
        <div className="login-brand">
          <BrandMark large />
          <span className="brand-copy">
            <span className="brand-name">Meting</span>
            <span className="brand-sub">音乐接口控制台</span>
          </span>
        </div>
        <div className="login-hero-copy">
          <p className="eyebrow">Meting Console</p>
          <h1>
            <span className="hero-line">让音乐服务的每一份凭证，</span>
            <span className="gradient-text">都井井有条。</span>
          </h1>
          <p className="login-lead">
            统一管理网易云、QQ 音乐、汽水与酷狗的登录状态，让接口持续稳定运行。
          </p>
        </div>
        <ul className="login-highlights">
          <li>
            <span className="icon-tile tone-blue">
              <Icon name="cookie" />
            </span>
            <div>
              <strong>四个平台，一个视图</strong>
              <span>凭证验证、扫码登录与 FM 优先一屏完成。</span>
            </div>
          </li>
          <li>
            <span className="icon-tile tone-green">
              <Icon name="bell" />
            </span>
            <div>
              <strong>异常主动通知</strong>
              <span>定时检查 Cookie 与会员状态，通过 Webhook 推送变化。</span>
            </div>
          </li>
          <li>
            <span className="icon-tile tone-purple">
              <Icon name="key" />
            </span>
            <div>
              <strong>为自动化而设计</strong>
              <span>使用 API Token 安全接入脚本与部署流程。</span>
            </div>
          </li>
        </ul>
        <p className="login-footnote">Meting Console · 管理后台</p>
      </section>

      <section className="login-panel" aria-label="登录">
        {step === 'credentials' ? (
          <div className="login-card">
            <span className="brand-mark login-card-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path
                  d="M9.5 18.2V7l9-1.8v10.4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <ellipse cx="6.8" cy="18.2" rx="2.9" ry="2.2" fill="currentColor" />
                <ellipse cx="15.8" cy="15.6" rx="2.9" ry="2.2" fill="currentColor" />
              </svg>
            </span>
            <h2>欢迎回来</h2>
            <p className="login-card-lead">登录以管理 Cookie、监测与 API Token。</p>
            <form className="form-stack" onSubmit={submitCredentials} noValidate>
              <label className="field">
                <span className="field-label">用户名</span>
                <input
                  ref={usernameRef}
                  className="input"
                  type="text"
                  placeholder="请输入用户名"
                  autoComplete="username"
                  value={username}
                  onChange={(event) => setUsername(event.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">密码</span>
                <input
                  ref={passwordRef}
                  className="input"
                  type="password"
                  placeholder="请输入密码"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className={`btn btn-primary btn-lg btn-full${busy ? ' is-busy' : ''}`}
                disabled={busy}
              >
                登录
              </button>
            </form>
            <p className="login-demo">演示环境 · 任意账号与密码均可登录</p>
          </div>
        ) : (
          <div className="login-card">
            <button type="button" className="btn btn-ghost btn-sm login-back" onClick={backToCredentials}>
              <span aria-hidden="true">←</span> 返回账号登录
            </button>
            <span className="icon-tile tone-green login-card-mark">
              <Icon name="shield" />
            </span>
            <h2>双因素验证</h2>
            <p className="login-card-lead">输入验证器应用中的 6 位验证码以继续。</p>
            <form className="form-stack" onSubmit={submitTwoFactor} noValidate>
              <label className="field">
                <span className="field-label">验证码</span>
                <input
                  ref={codeRef}
                  className="input code-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="000000"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </label>
              <button
                type="submit"
                className={`btn btn-primary btn-lg btn-full${busy ? ' is-busy' : ''}`}
                disabled={busy}
              >
                验证并进入
              </button>
            </form>
            <p className="login-demo">演示环境 · 输入任意 6 位数字即可</p>
          </div>
        )}
      </section>
    </div>
  );
}
