import { copyText } from '../../lib/misc';
import { Icon } from '../ui/Icon';
import { Modal, ModalHeader } from '../ui/Modal';
import { useToast } from '../ui/ToastProvider';

interface TokenCreatedModalProps {
  open: boolean;
  token: string;
  onClose: () => void;
}

export function TokenCreatedModal({ open, token, onClose }: TokenCreatedModalProps) {
  const { showToast } = useToast();

  const copy = async () => {
    const copied = await copyText(token);
    if (copied) showToast('已复制到剪贴板');
    else showToast('复制失败，请手动选择文本复制', 'error');
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      id="tokenShowModal"
      labelledBy="tokenShowTitle"
      cardClassName="modal-md"
    >
      <ModalHeader
        titleId="tokenShowTitle"
        kicker="请妥善保存"
        title="Token 已创建"
        onClose={onClose}
      />
      <div className="modal-body">
        <p className="modal-text">请立即复制并妥善保存此 Token。关闭后将无法再次查看完整内容。</p>
        <div className="field">
          <span className="field-label">Token</span>
          <div className="input-row">
            <input
              className="input mono token-value"
              type="text"
              aria-label="新创建的 API Token"
              readOnly
              value={token}
              onFocus={(event) => event.currentTarget.select()}
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={() => void copy()}>
              <Icon name="copy" />
              复制
            </button>
          </div>
        </div>
        <div className="field">
          <span className="field-label">使用示例</span>
          <pre className="code-block">
            <code>curl -H "Authorization: Bearer &lt;token&gt;" http://localhost:5677/admin/cookies</code>
          </pre>
        </div>
      </div>
      <div className="modal-foot">
        <button type="button" className="btn btn-primary" onClick={onClose}>
          我已保存
        </button>
      </div>
    </Modal>
  );
}
