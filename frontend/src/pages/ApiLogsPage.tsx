import { useMemo, useState } from 'react';
import { platformInfo } from '../config/platforms';
import { useAppData } from '../store/AppProvider';
import { formatDateTime, formatNumber, wait } from '../lib/format';
import type { ApiLogRecord } from '../types';
import { Icon } from '../components/ui/Icon';
import { LevelBadge, statusCodeClass } from '../components/ui/Badges';
import { ApiLogDrawer } from '../components/logs/ApiLogDrawer';
import { useToast } from '../components/ui/ToastProvider';

type ApiFilter = 'all' | 'error' | 'warning';

const FILTERS: Array<{ value: ApiFilter; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'error', label: '错误' },
  { value: 'warning', label: '警告' },
];

export function ApiLogsPage() {
  const { state } = useAppData();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<ApiFilter>('all');
  const [refreshing, setRefreshing] = useState(false);
  const [selectedLog, setSelectedLog] = useState<ApiLogRecord | null>(null);

  const filteredLogs = useMemo(() => {
    if (filter === 'all') return state.apiLogs;
    return state.apiLogs.filter((log) => log.level === filter);
  }, [state.apiLogs, filter]);

  const refresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    await wait(450);
    setRefreshing(false);
    showToast('接口日志已刷新', 'info');
  };

  const total = state.apiLogs.length;
  const countText =
    filteredLogs.length === total
      ? `共 ${total} 条接口日志`
      : `显示 ${filteredLogs.length} / ${total} 条接口日志`;

  return (
    <section aria-labelledby="apiLogsTitle">
      <div className="view-head">
        <div className="view-heading">
          <p className="eyebrow">审计</p>
          <h1 id="apiLogsTitle">接口日志</h1>
          <p className="view-desc">追踪每一次接口请求的状态、耗时与返回内容。</p>
        </div>
        <div className="view-actions">
          <button
            type="button"
            className={`btn btn-secondary${refreshing ? ' is-busy' : ''}`}
            onClick={() => void refresh()}
            disabled={refreshing}
          >
            <Icon name="refresh" />
            刷新
          </button>
        </div>
      </div>

      <section className="card" aria-labelledby="apiLogListTitle">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="apiLogListTitle">
              请求记录
            </h2>
            <p className="card-sub">{countText}</p>
          </div>
        </div>
        <div className="card-toolbar">
          <div className="segmented" role="group" aria-label="按日志级别筛选">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-pressed={filter === item.value}
                onClick={() => setFilter(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table api-table">
            <thead>
              <tr>
                <th scope="col">时间</th>
                <th scope="col">级别</th>
                <th scope="col">请求</th>
                <th scope="col">状态</th>
                <th scope="col">耗时</th>
                <th scope="col">平台</th>
                <th scope="col">来源 IP</th>
                <th scope="col" className="col-actions">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredLogs.length ? (
                filteredLogs.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <span className="cell-time">{formatDateTime(log.timestamp)}</span>
                    </td>
                    <td>
                      <LevelBadge level={log.level} />
                    </td>
                    <td>
                      <div className="request-cell">
                        <div className="request-line">
                          <span className={`method method-${log.method.toLowerCase()}`}>{log.method}</span>
                          <span className="request-path" title={log.path}>
                            {log.path}
                          </span>
                        </div>
                        {log.query && (
                          <div className="request-query" title={log.query}>
                            ?{log.query}
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`status-code ${statusCodeClass(log.status)}`}>{log.status}</span>
                    </td>
                    <td>
                      <span className={`duration${log.durationMs > 800 ? ' is-slow' : ''}`}>
                        {formatNumber(log.durationMs)} ms
                      </span>
                    </td>
                    <td>
                      <div className="cell-title">
                        {log.platform ? platformInfo(log.platform).name : '—'}
                      </div>
                      <div className="cell-meta">{log.cookieId || '—'}</div>
                    </td>
                    <td>
                      <span className="token-chip">{log.ip || '—'}</span>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => setSelectedLog(log)}
                        >
                          详情
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="empty-cell">
                    <div className="empty-state">
                      <Icon name="globe" />
                      <span>没有匹配的接口日志</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ApiLogDrawer log={selectedLog} onClose={() => setSelectedLog(null)} />
    </section>
  );
}
