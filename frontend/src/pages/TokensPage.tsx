import { useState } from 'react';
import { useAppData } from '../store/AppProvider';
import { formatDateTime, formatNumber, relativeTime } from '../lib/format';
import { randomString } from '../lib/misc';
import { useConfirm } from '../components/ui/ConfirmProvider';
import { Icon } from '../components/ui/Icon';
import { useToast } from '../components/ui/ToastProvider';
import { CreateTokenModal } from '../components/tokens/CreateTokenModal';
import { TokenCreatedModal } from '../components/tokens/TokenCreatedModal';

export function TokensPage() {
  const { state, dispatch } = useAppData();
  const confirm = useConfirm();
  const { showToast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [createdToken, setCreatedToken] = useState('');
  const [createdOpen, setCreatedOpen] = useState(false);

  const createToken = (name: string) => {
    const id = `tk_${randomString(16)}`;
    const value = `mtk_${randomString(36)}`;
    dispatch({ type: 'token/add', id, value, name });
    setCreateOpen(false);
    setCreatedToken(value);
    setCreatedOpen(true);
    showToast('Token 已创建，请立即保存');
  };

  const deleteToken = async (id: string, name: string) => {
    const confirmed = await confirm({
      title: '删除这个 Token？',
      message: `删除「${name}」后，使用该 Token 的应用将无法再访问 API。`,
      confirmLabel: '删除 Token',
    });
    if (!confirmed) return;
    dispatch({ type: 'token/delete', id });
    showToast('Token 已删除');
  };

  return (
    <section aria-labelledby="tokensTitle">
      <div className="view-head">
        <div className="view-heading">
          <p className="eyebrow">开发者</p>
          <h1 id="tokensTitle">API Token</h1>
          <p className="view-desc">为脚本与集成创建访问凭证，通过 Bearer 令牌调用管理接口。</p>
        </div>
        <div className="view-actions">
          <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
            <Icon name="plus" />
            创建 Token
          </button>
        </div>
      </div>

      <div className="stack">
        <div className="info-strip">
          <span className="icon-tile tone-blue">
            <Icon name="shield" />
          </span>
          <div>
            <p className="row-title">使用 Authorization 请求头认证</p>
            <p className="row-sub">
              在请求头中携带 <code>Authorization: Bearer &lt;token&gt;</code>，请像保管密码一样保管令牌。
            </p>
          </div>
        </div>

        <section className="card" aria-labelledby="tokenListTitle">
          <div className="card-head">
            <div>
              <h2 className="card-title" id="tokenListTitle">
                访问令牌
              </h2>
              <p className="card-sub">共 {state.tokens.length} 个有效令牌</p>
            </div>
          </div>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">名称</th>
                  <th scope="col">Token</th>
                  <th scope="col">创建时间</th>
                  <th scope="col">最后使用</th>
                  <th scope="col">使用次数</th>
                  <th scope="col" className="col-actions">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody>
                {state.tokens.length ? (
                  state.tokens.map((token) => {
                    const preview = token.id.length > 12 ? `${token.id.slice(0, 12)}…` : token.id;
                    return (
                      <tr key={token.id}>
                        <td>
                          <span className="cell-title">{token.name}</span>
                        </td>
                        <td>
                          <span className="token-chip" title={token.id}>
                            {preview}
                          </span>
                        </td>
                        <td>
                          <span className="cell-time">
                            {formatDateTime(token.createdAt)}
                            <small>{relativeTime(token.createdAt)}</small>
                          </span>
                        </td>
                        <td>
                          {token.lastUsedAt ? (
                            <span className="cell-time">
                              {formatDateTime(token.lastUsedAt)}
                              <small>{relativeTime(token.lastUsedAt)}</small>
                            </span>
                          ) : (
                            <span className="cell-time">从未使用</span>
                          )}
                        </td>
                        <td>
                          <span className="cell-title">{formatNumber(token.usageCount)}</span>
                        </td>
                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="icon-btn is-danger"
                              title="删除 Token"
                              aria-label={`删除 Token ${token.name}`}
                              onClick={() => void deleteToken(token.id, token.name)}
                            >
                              <Icon name="trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={6} className="empty-cell">
                      <div className="empty-state">
                        <Icon name="key" />
                        <span>暂无 API Token</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <CreateTokenModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={createToken}
      />
      <TokenCreatedModal open={createdOpen} token={createdToken} onClose={() => setCreatedOpen(false)} />
    </section>
  );
}
