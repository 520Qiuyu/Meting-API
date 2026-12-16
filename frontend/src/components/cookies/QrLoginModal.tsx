import { useEffect, useState } from 'react';
import { PLATFORMS, PLATFORM_ORDER, QR_PLATFORMS } from '../../config/platforms';
import type { PlatformKey } from '../../types';
import { Icon } from '../ui/Icon';
import { Modal, ModalHeader } from '../ui/Modal';
import { QrCode } from '../ui/QrCode';

interface QrLoginModalProps {
  open: boolean;
  onClose: () => void;
}

export function QrLoginModal({ open, onClose }: QrLoginModalProps) {
  const [platform, setPlatform] = useState<PlatformKey>('netease');
  const [seed, setSeed] = useState(0);
  const [refreshed, setRefreshed] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSeed((value) => value + 1);
    setRefreshed(false);
  }, [open]);

  const selectPlatform = (next: PlatformKey) => {
    setPlatform(next);
    setRefreshed(false);
  };

  const refresh = () => {
    setSeed((value) => value + 1);
    setRefreshed(true);
  };

  const config = QR_PLATFORMS[platform];
  const order = PLATFORM_ORDER.indexOf(platform) + 1;

  return (
    <Modal
      open={open}
      onClose={onClose}
      id="qrLoginModal"
      labelledBy="qrModalTitle"
      cardClassName="modal-qr"
    >
      <ModalHeader titleId="qrModalTitle" kicker="凭证" title="扫码登录" onClose={onClose} />
      <div className="modal-body">
        <div className="segmented segmented-full" role="group" aria-label="选择音乐平台">
          {PLATFORM_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={platform === key}
              onClick={() => selectPlatform(key)}
            >
              {PLATFORMS[key].short}
            </button>
          ))}
        </div>
        <div className="qr-panel">
          <div className="qr-frame">
            <div className="qr-image" aria-label="登录二维码">
              <QrCode seed={order * 1000 + seed} label="演示二维码" />
            </div>
            <span className="qr-caption">演示二维码</span>
          </div>
          <p className="qr-instruction">{config.instruction}</p>
          <p className="qr-status" role="status">
            {refreshed ? '二维码已刷新，请重新扫码' : config.waiting}
          </p>
          <p className="qr-hint">{config.hint}</p>
          <button type="button" className="btn btn-ghost btn-sm" onClick={refresh}>
            <Icon name="refresh" />
            刷新二维码
          </button>
        </div>
      </div>
      <div className="modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          关闭
        </button>
      </div>
    </Modal>
  );
}
