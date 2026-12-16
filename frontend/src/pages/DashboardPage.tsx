import { Link } from 'react-router-dom';
import { useAppData } from '../store/AppProvider';
import { formatDateTime, formatNumber, relativeTime } from '../lib/format';
import type { IconName } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badges';
import { Icon } from '../components/ui/Icon';

interface StatusRow {
  icon: IconName;
  name: string;
  detail: string;
  on: boolean;
  onLabel: string;
  offLabel: string;
}

export function DashboardPage() {
  const { state } = useAppData();
  const { cookies, users, logs, monitor, webhook, twoFactorEnabled } = state;

  const total = cookies.length;
  const validCount = cookies.filter((cookie) => cookie.valid === true).length;
  const platformCount = new Set(cookies.map((cookie) => cookie.platform)).size;
  const adminCount = users.filter((user) => user.role === 'admin').length;
  const userCount = users.length;
  const recent24h = logs.filter((log) => Date.now() - new Date(log.timestamp).getTime() < 86400000).length;

  const hour = new Date().getHours();
  const salutation = hour < 5 ? '夜深了' : hour < 12 ? '上午好' : hour < 18 ? '下午好' : '晚上好';
  const description = validCount
    ? `这是 Meting 服务今天的运行概览。${validCount} 个 Cookie 正在正常提供服务。`
    : '这是 Meting 服务今天的运行概览。目前还没有可用的 Cookie。';

  let webhookDetail = '未配置通知地址';
  if (webhook.url) {
    try {
      webhookDetail = `POST ${new URL(webhook.url).host}`;
    } catch {
      webhookDetail = webhook.url;
    }
  }
  const webhookOn = webhook.enabled && Boolean(webhook.url);

  const statusRows: StatusRow[] = [
    {
      icon: 'globe',
      name: 'API 服务',
      detail: 'http://localhost:5677 · 本地服务',
      on: true,
      onLabel: '运行中',
      offLabel: '未启用',
    },
    {
      icon: 'bell',
      name: 'Cookie 监测',
      detail: monitor.enabled ? `每 ${monitor.interval} 分钟自动检查` : '定时监测已关闭',
      on: monitor.enabled,
      onLabel: '运行中',
      offLabel: '已暂停',
    },
    {
      icon: 'sliders',
      name: 'Webhook 通知',
      detail: webhook.enabled ? webhookDetail : '通知已关闭',
      on: webhookOn,
      onLabel: '已启用',
      offLabel: '未启用',
    },
    {
      icon: 'shield',
      name: '双因素认证',
      detail: twoFactorEnabled ? 'TOTP 验证器已绑定' : '登录仅需用户名与密码',
      on: twoFactorEnabled,
      onLabel: '已启用',
      offLabel: '未启用',
    },
  ];

  const recentLogs = logs.slice(0, 5);

  return (
    <section aria-labelledby="dashboardGreeting">
      <div className="view-head">
        <div className="view-heading">
          <p className="eyebrow">概览</p>
          <h1 className="greeting" id="dashboardGreeting">
            {salutation}，{state.account.username}
          </h1>
          <p className="view-desc">{description}</p>
        </div>
      </div>

      <div className="stat-grid" aria-label="核心指标">
        <article className="card stat-card">
          <div className="stat-head">
            <span className="icon-tile tone-blue">
              <Icon name="cookie" />
            </span>
            <span className="stat-label">Cookie 总数</span>
          </div>
          <div className="stat-value">{formatNumber(total)}</div>
          <p className="stat-meta">覆盖 {platformCount} 个音乐平台</p>
        </article>
        <article className="card stat-card">
          <div className="stat-head">
            <span className="icon-tile tone-green">
              <Icon name="check" />
            </span>
            <span className="stat-label">有效 Cookie</span>
          </div>
          <div className="stat-value">{formatNumber(validCount)}</div>
          <p className="stat-meta">
            {total ? `${validCount} / ${total} 正在提供服务` : '暂无 Cookie 凭证'}
          </p>
        </article>
        <article className="card stat-card">
          <div className="stat-head">
            <span className="icon-tile tone-purple">
              <Icon name="users" />
            </span>
            <span className="stat-label">用户总数</span>
          </div>
          <div className="stat-value">{formatNumber(userCount)}</div>
          <p className="stat-meta">
            {adminCount} 位管理员 · {userCount - adminCount} 位普通用户
          </p>
        </article>
        <article className="card stat-card">
          <div className="stat-head">
            <span className="icon-tile tone-orange">
              <Icon name="list" />
            </span>
            <span className="stat-label">操作记录</span>
          </div>
          <div className="stat-value">{formatNumber(state.operationTotal)}</div>
          <p className="stat-meta">
            {recent24h ? `最近 24 小时有 ${recent24h} 条新记录` : '今天暂无新增记录'}
          </p>
        </article>
      </div>

      <div className="dash-grid">
        <section className="card recent-card" aria-labelledby="recentTitle">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="recentTitle">
                最近操作
              </h2>
              <p className="card-sub">最近 5 条后台活动</p>
            </div>
            <Link to="/logs" className="btn btn-ghost btn-sm">
              查看全部 <Icon name="chevron-right" />
            </Link>
          </div>
          <div className="table-scroll">
            <table className="data-table recent-table">
              <thead>
                <tr>
                  <th scope="col">时间</th>
                  <th scope="col">操作</th>
                  <th scope="col">详情</th>
                  <th scope="col">操作人</th>
                </tr>
              </thead>
              <tbody>
                {recentLogs.length ? (
                  recentLogs.map((log) => (
                    <tr key={log.id}>
                      <td>
                        <span className="cell-time">{formatDateTime(log.timestamp)}</span>
                      </td>
                      <td>
                        <div className="cell-identity">
                          <span className="status-icon">
                            <Icon name={log.icon || 'list'} />
                          </span>
                          <span className="cell-title">{log.action}</span>
                        </div>
                      </td>
                      <td>
                        <span className="cell-muted">{log.details}</span>
                      </td>
                      <td>
                        <div className="cell-identity">
                          <Avatar name={log.username} />
                          <span className="cell-title">{log.username}</span>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={4} className="empty-cell">
                      <div className="empty-state">
                        <Icon name="list" />
                        <span>暂无操作记录</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="card status-card" aria-labelledby="serviceTitle">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="serviceTitle">
                服务状态
              </h2>
              <p className="card-sub">实时运行概况</p>
            </div>
            <Badge tone="success">运行正常</Badge>
          </div>
          <div className="card-body status-body">
            <div className="status-list">
              {statusRows.map((row) => (
                <div className="status-row" key={row.name}>
                  <span className="status-icon">
                    <Icon name={row.icon} />
                  </span>
                  <div className="status-copy">
                    <div className="status-name">{row.name}</div>
                    <div className="status-detail" title={row.detail}>
                      {row.detail}
                    </div>
                  </div>
                  <Badge tone={row.on ? 'success' : 'neutral'}>{row.on ? row.onLabel : row.offLabel}</Badge>
                </div>
              ))}
            </div>
          </div>
          <div className="status-foot">
            <span>上次检查 {relativeTime(monitor.lastCheckAt)}</span>
            <span>{formatNumber(monitor.checkCount)} 次检查</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
