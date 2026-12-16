import { useEffect, useRef, useState } from 'react';
import { copyText } from '../../lib/misc';
import { Icon } from '../ui/Icon';
import { Modal, ModalHeader } from '../ui/Modal';
import { QrCode } from '../ui/QrCode';
import { useToast } from '../ui/ToastProvider';

const SECRET = 'JBSWY3DPEHPK3PXP';

interface TwoFactorSetupModalProps {
  open: boolean;
  onClose: () => void;
  onEnabled: () => void;
}

export function TwoFactorSetupModal({ open, onClose, onEnabled }: TwoFactorSetupModalProps) {
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [code, setCode] = useState('');
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setCode('');
  }, [open]);

  useEffect(() => {
    if (!open || step !== 2) return undefined;
    const timer = window.setTimeout(() => codeRef.current?.focus(), 50);
    return () => window.clearTimeout(timer);
  }, [open, step]);

  const copySecret = async () => {
    const copied = await copyText(SECRET);
    if (copied) showToast('已复制到剪贴板');
    else showToast('复制失败，请手动选择文本复制', 'error');
  };

  const next = () => {
    if (step === 1) {
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!/^\d{6}$/.test(code)) {
        showToast('请输入认证器中的 6 位数字验证码', 'error');
        codeRef.current?.focus();
        return;
      }
      onEnabled();
      setStep(3);
    }
  };

  const back = () => {
    if (step === 2) setStep(1);
  };

  const finish = () => {
    onClose();
    showToast('双因素认证已启用');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      id="twoFactorSetupModal"
      labelledBy="twoFactorSetupTitle"
      cardClassName="modal-sm"
    >
      <ModalHeader
        titleId="twoFactorSetupTitle"
        kicker="账户安全"
        title="设置双因素认证"
        onClose={onClose}
      />
      <div className="modal-body">
        <div className="step-dots" aria-hidden="true">
          <span className={step === 1 ? 'is-active' : step > 1 ? 'is-done' : ''} />
          <span className={step === 2 ? 'is-active' : step > 2 ? 'is-done' : ''} />
          <span className={step === 3 ? 'is-active' : ''} />
        </div>

        {step === 1 && (
          <div>
            <p className="modal-text">
              第 1 步 · 使用 Google Authenticator、Authy 或其他 TOTP 应用扫描二维码。
            </p>
            <div className="qrcode-wrap">
              <div className="qrcode" aria-label="双因素认证设置二维码">
                <QrCode seed={20261216} label="双因素认证设置二维码" />
              </div>
            </div>
            <div className="field">
              <span className="field-label">手动输入密钥</span>
              <div className="input-row">
                <input
                  className="input mono"
                  type="text"
                  value={SECRET}
                  aria-label="双因素认证密钥"
                  readOnly
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void copySecret()}
                >
                  <Icon name="copy" />
                  复制
                </button>
              </div>
              <span className="field-hint">演示环境使用固定密钥，不会连接认证服务。</span>
            </div>
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="modal-text">
              第 2 步 · 输入认证器应用中显示的 6 位验证码以完成设置。
            </p>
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
                onChange={(event) =>
                  setCode(event.target.value.replace(/\D/g, '').slice(0, 6))
                }
              />
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="success-block">
            <span className="success-ring">
              <Icon name="check" />
            </span>
            <h3>双因素认证已启用</h3>
            <p>下次登录时，需要额外输入认证器生成的 6 位验证码。</p>
          </div>
        )}
      </div>
      <div className="modal-foot">
        {step === 2 && (
          <button type="button" className="btn btn-secondary" onClick={back}>
            上一步
          </button>
        )}
        {step === 3 && (
          <button type="button" className="btn btn-secondary" onClick={finish}>
            完成
          </button>
        )}
        {step !== 3 && (
          <button type="button" className="btn btn-primary" onClick={next}>
            {step === 2 ? '完成设置' : '下一步'}
          </button>
        )}
      </div>
    </Modal>
  );
}
