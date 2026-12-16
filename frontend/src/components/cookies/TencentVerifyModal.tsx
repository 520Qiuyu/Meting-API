import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { CookieRecord } from '../../types';
import { formatNumber } from '../../lib/format';
import { Icon } from '../ui/Icon';
import { Modal, ModalHeader } from '../ui/Modal';
import { useToast } from '../ui/ToastProvider';

type SliderStatus = 'idle' | 'progress' | 'error' | 'success';

interface TencentVerifyModalProps {
  open: boolean;
  cookie: CookieRecord | null;
  onClose: () => void;
  onComplete: (id: string) => void;
}

export function TencentVerifyModal({ open, cookie, onClose, onComplete }: TencentVerifyModalProps) {
  const { showToast } = useToast();
  const trackRef = useRef<HTMLDivElement>(null);
  const snapTimer = useRef<number | null>(null);
  const [value, setValue] = useState(0);
  const [done, setDone] = useState(false);
  const [status, setStatus] = useState<SliderStatus>('idle');
  const [snapping, setSnapping] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);

  useEffect(() => {
    if (!open) return;
    setValue(0);
    setDone(false);
    setStatus('idle');
    setSnapping(false);

    const measure = () => {
      if (trackRef.current) setTrackWidth(trackRef.current.clientWidth);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (trackRef.current) observer.observe(trackRef.current);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      if (snapTimer.current) window.clearTimeout(snapTimer.current);
    };
  }, [open]);

  const triggerSnap = () => {
    setSnapping(true);
    if (snapTimer.current) window.clearTimeout(snapTimer.current);
    snapTimer.current = window.setTimeout(() => setSnapping(false), 520);
  };

  const succeed = () => {
    setDone(true);
    setValue(100);
    setStatus('success');
    triggerSnap();
  };

  const handleChange = (nextValue: number) => {
    if (done) return;
    if (nextValue >= 91) {
      succeed();
      return;
    }
    setValue(nextValue);
    setStatus('progress');
  };

  const handleCommit = () => {
    if (done) return;
    if (value < 91) {
      setValue(0);
      setStatus('error');
      triggerSnap();
    }
  };

  const complete = () => {
    if (!done) {
      showToast('请先完成滑块验证', 'error');
      return;
    }
    if (!cookie) {
      showToast('待处理账号已不存在', 'error');
      return;
    }
    onComplete(cookie.id);
  };

  const cooldown =
    cookie?.tencentCooldownUntil && new Date(cookie.tencentCooldownUntil).getTime() > Date.now()
      ? `剩余 ${Math.ceil((new Date(cookie.tencentCooldownUntil).getTime() - Date.now()) / 60000)} 分钟`
      : '未在冷却';

  const statusText =
    status === 'success'
      ? '验证通过，点击「完成并重试」继续。'
      : status === 'error'
        ? '滑块未对齐，请再向右拖动一点。'
        : status === 'progress'
          ? '继续向右拖动，使拼图与缺口对齐。'
          : '拖动滑块，使拼图与缺口对齐。';

  const maxTravel = Math.max(0, trackWidth - 56);
  const progress = value / 100;

  return (
    <Modal
      open={open}
      onClose={onClose}
      id="tencentVerifyModal"
      labelledBy="tencentModalTitle"
      cardClassName={`modal-captcha${snapping ? ' is-snapping' : ''}`}
    >
      <ModalHeader
        titleId="tencentModalTitle"
        kicker="安全验证"
        title="QQ 音乐滑块验证"
        onClose={onClose}
      />
      <div className="modal-body">
        <div className="verify-account">
          <span className="app-icon platform-tencent">QQ</span>
          <div>
            <p className="row-title">{cookie?.note || 'QQ 音乐'}</p>
            <p className="row-sub">待处理账号 · 记录 {cookie?.id || '—'}</p>
          </div>
        </div>
        <div className="verify-stats">
          <div>
            <span>URL 获取失败</span>
            <strong>{formatNumber(cookie?.urlErrorCount)} 次</strong>
          </div>
          <div>
            <span>累计滑块</span>
            <strong>{formatNumber(cookie?.sliderCount)} 次</strong>
          </div>
          <div>
            <span>冷却状态</span>
            <strong>{cooldown}</strong>
          </div>
        </div>

        <div className="captcha-stage" aria-hidden="true">
          <span className="captcha-tag">演示验证图</span>
          <span className="captcha-moon" />
          <span className="captcha-hill captcha-hill-a" />
          <span className="captcha-hill captcha-hill-b" />
          <span className="captcha-piece" style={{ left: `${12 + 50 * progress}%` }} />
        </div>

        <div
          className={`slider-wrap${done ? ' is-success' : ''}`}
          id="tencentSliderWrap"
          style={{ '--p': progress } as CSSProperties}
        >
          <div className="slider-track" ref={trackRef}>
            <div className="slider-fill" />
            <span className="slider-label">
              {done ? '验证通过' : '向右拖动滑块完成拼图'}
            </span>
            <span
              className="slider-thumb"
              aria-hidden="true"
              style={{ transform: `translateX(${(maxTravel * progress).toFixed(2)}px)` }}
            >
              <Icon name={done ? 'check' : 'chevron-right'} />
            </span>
          </div>
          <input
            className="slider-input"
            type="range"
            min="0"
            max="100"
            step="1"
            value={value}
            disabled={done}
            aria-label="向右拖动滑块完成拼图"
            onChange={(event) => handleChange(Number(event.target.value))}
            onPointerUp={handleCommit}
            onKeyUp={handleCommit}
            onTouchEnd={handleCommit}
          />
        </div>

        <p className={`verify-status${status === 'success' ? ' is-success' : status === 'error' ? ' is-error' : ''}`} role="status">
          {statusText}
        </p>
      </div>
      <div className="modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          关闭
        </button>
        <button type="button" className="btn btn-primary" onClick={complete}>
          完成并重试
        </button>
      </div>
    </Modal>
  );
}
