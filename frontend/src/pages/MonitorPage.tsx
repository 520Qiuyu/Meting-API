import { useState, type FormEvent } from 'react';
import { useAppData } from '../store/AppProvider';
import { formatDateTime, formatNumber, relativeTime, wait } from '../lib/format';
import { isValidHttpUrl } from '../lib/misc';
import type { MonitorLogRecord, WebhookConfig } from '../types';
import { Badge } from '../components/ui/Badges';
import { Icon } from '../components/ui/Icon';
import { Switch } from '../components/ui/Switch';
import { useToast } from '../components/ui/ToastProvider';

const monitorTypeInfo = (
  type: MonitorLogRecord['type'],
  success: boolean | undefined,
): { label: string; tone: 'success' | 'error' | 'warning' | 'neutral' } => {
  switch (type) {
    case 'check_complete':
      return { label: '检查完成', tone: 'success' };
    case 'check_error':
      return { label: '检查错误', tone: 'error' };
    case 'cookie_invalid':
      return { label: 'Cookie 失效', tone: 'error' };
    case 'cookie_refreshed':
      return { label: 'Cookie 刷新', tone: 'success' };
    case 'vip_lost':
      return { label: 'VIP 丢失', tone: 'warning' };
    case 'vip_unavailable':
      return { label: '无 VIP', tone: 'warning' };
    case 'webhook_sent':
      return success === false
        ? { label: '通知失败', tone: 'error' }
        : { label: '通知发送', tone: 'success' };
    case 'webhook_error':
      return { label: '通知失败', tone: 'error' };
    default:
      return { label: String(type || '记录'), tone: 'neutral' };
  }
};

const monitorLogDetails = (log: MonitorLogRecord): string => {
  switch (log.type) {
    case 'check_complete':
      return `检查了 ${formatNumber(log.totalChecked)} 个 Cookie`;
    case 'cookie_invalid':
      return `${log.platformName} · ${log.note}：${log.reason}`;
    case 'cookie_refreshed':
      return `${log.platformName} · ${log.note}：${log.result}`;
    case 'vip_lost':
    case 'vip_unavailable':
      return `${log.platformName} · ${log.note}：${log.reason}`;
    case 'webhook_sent':
      return `状态码 ${log.statusCode}`;
    case 'webhook_error':
    case 'check_error':
      return log.error || '请求失败';
    default:
      return log.error || '';
  }
};

export function MonitorPage() {
  const { state, dispatch } = useAppData();
  const { showToast } = useToast();
  const { monitor, monitorLogs, cookies } = state;

  const [monitorEnabled, setMonitorEnabled] = useState(monitor.enabled);
  const [intervalValue, setIntervalValue] = useState(String(monitor.interval));
  const [signerUrl, setSignerUrl] = useState(state.qishuiSignerUrl);
  const [webhook, setWebhook] = useState<WebhookConfig>(state.webhook);
  const [checking, setChecking] = useState(false);
  const [webhookBusy, setWebhookBusy] = useState(false);

  const updateWebhook = <K extends keyof WebhookConfig,>(key: K, value: WebhookConfig[K]) => {
    setWebhook((previous) => ({ ...previous, [key]: value }));
  };

  const checkNow = async () => {
    if (checking) return;
    setChecking(true);
    await wait(850);
    setChecking(false);
    const valid = cookies.filter((cookie) => cookie.valid === true).length;
    const invalid = cookies.filter((cookie) => cookie.valid === false).length;
    dispatch({ type: 'monitor/checkNow' });
    showToast(`检查完成：${valid} 个有效，${invalid} 个失效`);
  };

  const saveMonitorSettings = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const interval = Number(intervalValue);
    if (!Number.isInteger(interval) || interval < 5 || interval > 1440) {
      showToast('检查间隔需为 5 至 1440 分钟之间的整数', 'error');
      return;
    }
    dispatch({ type: 'monitor/saveSettings', enabled: monitorEnabled, interval });
    showToast('监测设置已保存');
  };

  const saveQishuiSigner = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = signerUrl.trim();
    if (value && !isValidHttpUrl(value)) {
      showToast('签名接口地址需要是 http 或 https 的完整 URL', 'error');
      return;
    }
    setSignerUrl(value);
    dispatch({ type: 'monitor/saveSigner', url: value });
    showToast(value ? '签名地址已保存' : '已切换为本地签名模式');
  };

  const saveWebhook = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const url = webhook.url.trim();
    const headersText = webhook.headers.trim();
    const bodyTemplateText = webhook.bodyTemplate.trim();

    if (url && !isValidHttpUrl(url)) {
      showToast('Webhook URL 需要是 http 或 https 的完整地址', 'error');
      return;
    }
    if (webhook.enabled && !url) {
      showToast('启用 Webhook 时需要填写 URL', 'error');
      return;
    }
    if (headersText) {
      try {
        const parsed: unknown = JSON.parse(headersText);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('object required');
        }
      } catch {
        showToast('自定义 Headers 需要是合法的 JSON 对象', 'error');
        return;
      }
    }
    if (bodyTemplateText) {
      try {
        const parsed: unknown = JSON.parse(bodyTemplateText);
        if (!parsed || typeof parsed !== 'object') throw new Error('object required');
      } catch {
        showToast('Body 模板需要是合法的 JSON 对象', 'error');
        return;
      }
    }

    const next = {
      enabled: webhook.enabled,
      url,
      contentType: webhook.contentType,
      headers: headersText,
      bodyTemplate: bodyTemplateText,
    };
    setWebhook(next);
    dispatch({ type: 'monitor/saveWebhook', webhook: next });
    showToast('Webhook 配置已保存');
  };

  const testWebhook = async () => {
    if (!webhook.enabled || !webhook.url) {
      showToast('请先启用 Webhook 并填写 URL', 'error');
      return;
    }
    if (webhookBusy) return;
    setWebhookBusy(true);
    await wait(750);
    setWebhookBusy(false);
    dispatch({ type: 'monitor/addWebhookTest' });
    showToast('测试消息已发送');
  };

  return (
    <section aria-labelledby="monitorTitle">
      <div className="view-head">
        <div className="view-heading">
          <p className="eyebrow">自动化</p>
          <h1 id="monitorTitle">Cookie 监测</h1>
          <p className="view-desc">定时检查凭证有效性，并在异常时通过 Webhook 通知你。</p>
        </div>
        <div className="view-actions">
          <button
            type="button"
            className={`btn btn-primary${checking ? ' is-busy' : ''}`}
            onClick={() => void checkNow()}
            disabled={checking}
          >
            <Icon name="refresh" />
            立即检查
          </button>
        </div>
      </div>

      <div className="stack">
        <section className="card metric-card" aria-labelledby="monitorOverviewTitle">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="monitorOverviewTitle">
                运行概况
              </h2>
              <p className="card-sub">Cookie 监测服务</p>
            </div>
            <Badge tone={monitor.enabled ? 'success' : 'neutral'}>{monitor.enabled ? '运行中' : '已暂停'}</Badge>
          </div>
          <div className="metric-strip">
            <div className="metric">
              <span className="metric-label">当前状态</span>
              <span className={`metric-value${monitor.enabled ? ' is-success' : ''}`}>
                {monitor.enabled ? '运行中' : '已暂停'}
              </span>
              <span className="metric-sub">
                {monitor.enabled ? '自动监测已启用' : '自动监测已关闭'}
              </span>
            </div>
            <div className="metric">
              <span className="metric-label">检查间隔</span>
              <span className="metric-value">{monitor.interval} 分钟</span>
              <span className="metric-sub">最小 5 分钟</span>
            </div>
            <div className="metric">
              <span className="metric-label">检查次数</span>
              <span className="metric-value">{formatNumber(monitor.checkCount)}</span>
              <span className="metric-sub">自服务启动以来</span>
            </div>
            <div className="metric">
              <span className="metric-label">上次检查</span>
              <span className="metric-value metric-value-sm">{formatDateTime(monitor.lastCheckAt)}</span>
              <span className="metric-sub">{relativeTime(monitor.lastCheckAt)}</span>
            </div>
          </div>
        </section>

        <div className="grid-2">
          <form className="card form-card" onSubmit={saveMonitorSettings} noValidate>
            <div className="card-head">
              <div>
                <h2 className="card-title">定时监测</h2>
                <p className="card-sub">按固定间隔检查全部已启用的 Cookie</p>
              </div>
            </div>
            <div className="card-body form-stack">
              <div className="switch-row">
                <div>
                  <p className="row-title">启用定时监测</p>
                  <p className="row-sub">关闭后仅能通过“立即检查”手动执行。</p>
                </div>
                <Switch checked={monitorEnabled} onChange={setMonitorEnabled} label="启用定时监测" />
              </div>
              <label className="field">
                <span className="field-label">检查间隔（分钟）</span>
                <input
                  className="input"
                  type="number"
                  min="5"
                  max="1440"
                  inputMode="numeric"
                  value={intervalValue}
                  onChange={(event) => setIntervalValue(event.target.value)}
                />
                <span className="field-hint">可设置 5 至 1440 分钟，对应最短 5 分钟、最长 24 小时。</span>
              </label>
            </div>
            <div className="card-foot">
              <button type="submit" className="btn btn-primary">
                保存设置
              </button>
            </div>
          </form>

          <form className="card form-card" onSubmit={saveQishuiSigner} noValidate>
            <div className="card-head">
              <div>
                <h2 className="card-title">汽水音乐签名服务</h2>
                <p className="card-sub">连接独立的 qishui-signer 容器</p>
              </div>
            </div>
            <div className="card-body form-stack">
              <label className="field">
                <span className="field-label">签名接口地址</span>
                <input
                  className="input"
                  type="url"
                  placeholder="http://qishui-signer:8080/sign"
                  autoComplete="off"
                  value={signerUrl}
                  onChange={(event) => setSignerUrl(event.target.value)}
                />
                <span className="field-hint">
                  填写 qishui-signer 的 <code>/sign</code> 地址；留空时使用本地签名模式。
                </span>
              </label>
              <div className="inline-note">
                <Icon name="info" />
                <p>修改签名地址后，下一次音频请求会使用新的服务。</p>
              </div>
            </div>
            <div className="card-foot">
              <button type="submit" className="btn btn-primary">
                保存签名地址
              </button>
            </div>
          </form>
        </div>

        <form className="card form-card" onSubmit={saveWebhook} noValidate>
          <div className="card-head">
            <div>
              <h2 className="card-title">Webhook 通知</h2>
              <p className="card-sub">凭证失效、VIP 变化与检查异常时推送消息</p>
            </div>
          </div>
          <div className="card-body form-stack">
            <div className="switch-row">
              <div>
                <p className="row-title">启用 Webhook 通知</p>
                <p className="row-sub">关闭后仍保留当前配置，但不会发送请求。</p>
              </div>
              <Switch
                checked={webhook.enabled}
                onChange={(checked) => updateWebhook('enabled', checked)}
                label="启用 Webhook 通知"
              />
            </div>
            <div className="form-grid form-grid-3">
              <label className="field span-2">
                <span className="field-label">Webhook URL</span>
                <input
                  className="input"
                  type="url"
                  placeholder="https://example.com/webhook"
                  autoComplete="off"
                  value={webhook.url}
                  onChange={(event) => updateWebhook('url', event.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Content-Type</span>
                <select
                  className="select"
                  value={webhook.contentType}
                  onChange={(event) => updateWebhook('contentType', event.target.value)}
                >
                  <option value="application/json">application/json</option>
                  <option value="application/x-www-form-urlencoded">
                    application/x-www-form-urlencoded
                  </option>
                </select>
              </label>
            </div>
            <div className="form-grid">
              <label className="field">
                <span className="field-label">自定义 Headers（JSON）</span>
                <textarea
                  className="textarea mono"
                  rows={4}
                  spellCheck={false}
                  placeholder='{"Authorization": "Bearer <token>"}'
                  value={webhook.headers}
                  onChange={(event) => updateWebhook('headers', event.target.value)}
                />
                <span className="field-hint">可选，用于添加认证等自定义请求头。</span>
              </label>
              <label className="field">
                <span className="field-label">Body 模板（JSON，可选）</span>
                <textarea
                  className="textarea mono"
                  rows={4}
                  spellCheck={false}
                  placeholder={'{"msgtype":"markdown","markdown":{"title":"{{title}}","text":"{{message}}"}}'}
                  value={webhook.bodyTemplate}
                  onChange={(event) => updateWebhook('bodyTemplate', event.target.value)}
                />
                <span className="field-hint">
                  留空使用默认格式；支持 <code>{'{{title}}'}</code>、<code>{'{{message}}'}</code>、
                  <code>{'{{priority}}'}</code>、<code>{'{{event}}'}</code>、<code>{'{{time}}'}</code>。
                </span>
              </label>
            </div>
          </div>
          <div className="card-foot">
            <button
              type="button"
              className={`btn btn-secondary${webhookBusy ? ' is-busy' : ''}`}
              onClick={() => void testWebhook()}
              disabled={webhookBusy}
            >
              测试发送
            </button>
            <button type="submit" className="btn btn-primary">
              保存 Webhook
            </button>
          </div>
        </form>

        <section className="card" aria-labelledby="monitorHistoryTitle">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="monitorHistoryTitle">
                监测历史
              </h2>
              <p className="card-sub">最近 50 条监测与通知记录</p>
            </div>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">时间</th>
                  <th scope="col">类型</th>
                  <th scope="col">详情</th>
                </tr>
              </thead>
              <tbody>
                {monitorLogs.length ? (
                  monitorLogs.map((log) => {
                    const info = monitorTypeInfo(log.type, log.success);
                    return (
                      <tr key={log.id}>
                        <td>
                          <span className="cell-time">
                            {formatDateTime(log.timestamp)}
                            <small>{relativeTime(log.timestamp)}</small>
                          </span>
                        </td>
                        <td>
                          <Badge tone={info.tone}>{info.label}</Badge>
                        </td>
                        <td>
                          <span className="cell-muted">{monitorLogDetails(log)}</span>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={3} className="empty-cell">
                      <div className="empty-state">
                        <Icon name="bell" />
                        <span>暂无监测记录</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </section>
  );
}
