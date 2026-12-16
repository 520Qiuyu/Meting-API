import { useEffect, useState, type FormEvent } from 'react';
import { PLATFORMS, PLATFORM_ORDER } from '../../config/platforms';
import type { CookieRecord, PlatformKey } from '../../types';
import { Switch } from '../ui/Switch';
import { Modal, ModalHeader } from '../ui/Modal';
import { useToast } from '../ui/ToastProvider';

export interface CookieFormValues {
  platform: PlatformKey;
  raw: string;
  note: string;
  active: boolean;
  skipValidation: boolean;
}

interface CookieFormModalProps {
  open: boolean;
  cookie: CookieRecord | null;
  onClose: () => void;
  onSubmit: (values: CookieFormValues) => void;
}

export function CookieFormModal({ open, cookie, onClose, onSubmit }: CookieFormModalProps) {
  const { showToast } = useToast();
  const [platform, setPlatform] = useState<PlatformKey>('netease');
  const [raw, setRaw] = useState('');
  const [note, setNote] = useState('');
  const [active, setActive] = useState(true);
  const [skipValidation, setSkipValidation] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (cookie) {
      setPlatform(cookie.platform);
      setRaw(cookie.raw || cookie.preview || '');
      setNote(cookie.note || '');
      setActive(Boolean(cookie.active));
    } else {
      setPlatform('netease');
      setRaw('');
      setNote('');
      setActive(true);
    }
    setSkipValidation(false);
  }, [open, cookie]);

  const editing = Boolean(cookie);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!raw.trim()) {
      showToast('请粘贴 Cookie 数据', 'error');
      return;
    }
    onSubmit({
      platform,
      raw: raw.trim(),
      note: note.trim(),
      active,
      skipValidation,
    });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      id="cookieModal"
      labelledBy="cookieModalTitle"
      cardClassName="modal-md"
    >
      <ModalHeader
        titleId="cookieModalTitle"
        kicker="凭证"
        title={editing ? '编辑 Cookie' : '添加 Cookie'}
        onClose={onClose}
      />
      <form className="modal-form" onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          <div className="field">
            <span className="field-label" id="cookiePlatformLabel">
              平台
            </span>
            <div
              className="platform-picker"
              role="radiogroup"
              aria-labelledby="cookiePlatformLabel"
            >
              {PLATFORM_ORDER.map((key) => {
                const meta = PLATFORMS[key];
                return (
                  <label key={key}>
                    <input
                      className="sr-only"
                      type="radio"
                      name="cookiePlatform"
                      value={key}
                      checked={platform === key}
                      onChange={() => setPlatform(key)}
                    />
                    <span className={`app-icon ${meta.className}`}>{meta.glyph}</span>
                    <span>{meta.short}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="field">
            <span className="field-label">Cookie 数据</span>
            <textarea
              className="textarea mono"
              rows={4}
              placeholder="请粘贴完整的 Cookie 数据"
              spellCheck={false}
              value={raw}
              onChange={(event) => setRaw(event.target.value)}
              required
            />
            <span className="field-hint">
              凭证仅保存在本机数据目录中，接口返回时不会展示完整内容。
            </span>
          </label>

          <label className="field">
            <span className="field-label">备注</span>
            <input
              className="input"
              type="text"
              placeholder="例如：主力 · 黑胶 VIP"
              autoComplete="off"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>

          <div className="switch-row">
            <div>
              <p className="row-title">跳过在线验证</p>
              <p className="row-sub">仅保存凭证，稍后再验证（不推荐）。</p>
            </div>
            <Switch checked={skipValidation} onChange={setSkipValidation} label="跳过在线验证" />
          </div>

          <div className="switch-row switch-row-plain">
            <div>
              <p className="row-title">启用此 Cookie</p>
              <p className="row-sub">关闭后不会参与接口轮询与自动选用。</p>
            </div>
            <Switch checked={active} onChange={setActive} label="启用此 Cookie" />
          </div>

          <details className="help-details">
            <summary>
              <span>如何获取 Cookie？</span>
              <svg className="icon" aria-hidden="true">
                <use href="#i-chevron-down" />
              </svg>
            </summary>
            <div className="help-body">
              <div className="help-item">
                <h3>网易云音乐</h3>
                <ol>
                  <li>登录 music.163.com，打开开发者工具的 Network（网络）面板。</li>
                  <li>刷新页面并选择任意请求，在 Headers 中找到 Cookie。</li>
                  <li>
                    复制完整值，至少包含 <code>MUSIC_U</code> 与 <code>__csrf</code>。
                  </li>
                </ol>
              </div>
              <div className="help-item">
                <h3>QQ 音乐</h3>
                <ol>
                  <li>登录 y.qq.com，打开开发者工具的 Application（应用）面板。</li>
                  <li>
                    在 Cookies 下找到 <code>y.qq.com</code>。
                  </li>
                  <li>
                    复制 <code>uin</code> 与 <code>qqmusic_key</code>，格式为{' '}
                    <code>uin=…; qqmusic_key=…</code>。
                  </li>
                </ol>
              </div>
              <div className="help-item">
                <h3>汽水音乐</h3>
                <ol>
                  <li>登录汽水音乐网页版，或使用本控制台的扫码登录。</li>
                  <li>
                    在 Application → Cookies → <code>qishui.com</code> 中复制完整 Cookie。
                  </li>
                  <li>
                    至少包含 <code>sessionid</code>、<code>sessionid_ss</code>、
                    <code>sid_guard</code> 或 <code>uid_tt</code> 之一。
                  </li>
                </ol>
              </div>
              <div className="help-item">
                <h3>酷狗音乐</h3>
                <ol>
                  <li>从已登录的酷狗客户端或可信接口响应中获取凭证。</li>
                  <li>
                    Cookie 必须包含 <code>token</code> 与 <code>userid</code>，建议保留{' '}
                    <code>vip_token</code>、<code>vip_type</code>、<code>dfid</code> 与{' '}
                    <code>KUGOU_API_MID</code>。
                  </li>
                  <li>SVIP 音质会单独校验，需要额外的会员凭证。</li>
                </ol>
              </div>
            </div>
          </details>
        </div>
        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            取消
          </button>
          <button type="submit" className="btn btn-primary">
            {editing ? '保存修改' : '保存并验证'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
