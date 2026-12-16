import { useMemo, useState } from 'react';
import { useAppData } from '../store/AppProvider';
import { formatDateTime, formatNumber } from '../lib/format';
import { Avatar } from '../components/ui/Avatar';
import { Icon } from '../components/ui/Icon';

export function OperationLogsPage() {
  const { state } = useAppData();
  const [search, setSearch] = useState('');

  const filteredLogs = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    if (!keyword) return state.logs;
    return state.logs.filter((log) =>
      `${log.action} ${log.details} ${log.username}`.toLowerCase().includes(keyword),
    );
  }, [state.logs, search]);

  const countText = search.trim()
    ? `找到 ${filteredLogs.length} 条匹配记录`
    : `共 ${formatNumber(state.operationTotal)} 条，显示最近 ${state.logs.length} 条`;

  return (
    <section aria-labelledby="logsTitle">
      <div className="view-head">
        <div className="view-heading">
          <p className="eyebrow">审计</p>
          <h1 id="logsTitle">操作日志</h1>
          <p className="view-desc">记录后台中每一次凭证与配置变更。</p>
        </div>
      </div>

      <section className="card" aria-labelledby="operationLogListTitle">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="operationLogListTitle">
              全部记录
            </h2>
            <p className="card-sub">{countText}</p>
          </div>
        </div>
        <div className="card-toolbar">
          <label className="search-field">
            <Icon name="search" />
            <span className="sr-only">搜索操作日志</span>
            <input
              type="search"
              placeholder="搜索操作、详情或操作人"
              autoComplete="off"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">时间</th>
                <th scope="col">操作</th>
                <th scope="col">详情</th>
                <th scope="col">操作人</th>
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
                      <Icon name="search" />
                      <span>没有匹配的日志</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
