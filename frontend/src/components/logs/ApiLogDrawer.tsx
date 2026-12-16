import type { ApiLogRecord } from '../../types';
import { platformInfo } from '../../config/platforms';
import { formatFullDateTime, formatNumber, prettyJson } from '../../lib/format';
import { copyText } from '../../lib/misc';
import { Icon } from '../ui/Icon';
import { LevelBadge, statusCodeClass } from '../ui/Badges';
import { Modal } from '../ui/Modal';
import { useToast } from '../ui/ToastProvider';

interface ApiLogDrawerProps {
  log: ApiLogRecord | null;
  onClose: () => void;
}

export function ApiLogDrawer({ log, onClose }: ApiLogDrawerProps) {
  const { showToast } = useToast();
  if (!log) return null;

  const platform = log.platform ? platformInfo(log.platform).name : '—';
  const query = log.query ? `?${log.query}` : '';
  const paramsText = prettyJson(log.params || {});
  const responseText = prettyJson(log.response || '');

  const copy = async (text: string) => {
    const copied = await copyText(text);
    if (copied) showToast('已复制到剪贴板');
    else showToast('复制失败，请手动选择文本复制', 'error');
  };

  const metaRows: Array<[string, string]> = [
    ['时间', formatFullDateTime(log.timestamp)],
    ['耗时', `${formatNumber(log.durationMs)} ms`],
    ['来源 IP', log.ip || '—'],
    ['IP 来源', log.ipSource || '—'],
    ['平台', platform],
    ['Cookie / 账号', log.cookieId || '—'],
    ['错误码', log.code || '—'],
    ['User-Agent', log.userAgent || '—'],
  ];

  return (
    <Modal
      open
      onClose={onClose}
      id="logDrawer"
      labelledBy="logDrawerTitle"
      className="drawer-modal"
      cardClassName="drawer-card"
      plainCard
    >
      <div className="drawer-head">
        <div>
          <p className="modal-kicker">接口日志</p>
          <h2 id="logDrawerTitle">请求详情</h2>
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭">
          <Icon name="x" />
        </button>
      </div>
      <div className="drawer-body">
        <div className="log-hero">
          <div className="log-request-line">
            <span className={`method method-${log.method.toLowerCase()}`}>{log.method}</span>
            <span className={`status-code ${statusCodeClass(log.status)}`}>{log.status}</span>
            <LevelBadge level={log.level} />
          </div>
          <div className="log-path">
            {log.path}
            {query}
          </div>
        </div>

        {log.error && (
          <div className="inline-note">
            <Icon name="warning" />
            <p>{log.error}</p>
          </div>
        )}

        <div className="log-meta-grid">
          {metaRows.map(([label, value]) => (
            <div className="log-meta" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>

        <div className="log-section">
          <div className="log-section-head">
            <span className="log-section-title">请求参数</span>
            <button
              type="button"
              className="icon-btn log-copy-btn"
              title="复制请求参数"
              aria-label="复制请求参数"
              onClick={() => void copy(paramsText || '{}')}
            >
              <Icon name="copy" />
            </button>
          </div>
          <pre className="code-block">{paramsText || '{}'}</pre>
        </div>

        <div className="log-section">
          <div className="log-section-head">
            <span className="log-section-title">响应内容</span>
            <button
              type="button"
              className="icon-btn log-copy-btn"
              title="复制响应内容"
              aria-label="复制响应内容"
              onClick={() => void copy(responseText || '—')}
            >
              <Icon name="copy" />
            </button>
          </div>
          <pre className="code-block">{responseText || '—'}</pre>
        </div>
      </div>
    </Modal>
  );
}
