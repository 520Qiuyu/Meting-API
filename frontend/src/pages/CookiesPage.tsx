import { useMemo, useState } from 'react';
import { platformInfo } from '../config/platforms';
import { useAppData } from '../store/AppProvider';
import { formatDateTime, formatNumber, relativeTime, wait } from '../lib/format';
import type { CookieRecord } from '../types';
import { useConfirm } from '../components/ui/ConfirmProvider';
import { useToast } from '../components/ui/ToastProvider';
import { Switch } from '../components/ui/Switch';
import { Icon } from '../components/ui/Icon';
import { CookieStatusBadge, VipLine } from '../components/ui/Badges';
import { CookieFormModal, type CookieFormValues } from '../components/cookies/CookieFormModal';
import { QrLoginModal } from '../components/cookies/QrLoginModal';
import { TencentVerifyModal } from '../components/cookies/TencentVerifyModal';

type CookieFilter = 'all' | 'valid' | 'invalid' | 'unverified';

const FILTERS: Array<{ value: CookieFilter; label: string }> = [
  { value: 'all', label: '全部' },
  { value: 'valid', label: '有效' },
  { value: 'invalid', label: '失效' },
  { value: 'unverified', label: '未验证' },
];

export function CookiesPage() {
  const { state, dispatch } = useAppData();
  const confirm = useConfirm();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<CookieFilter>('all');
  const [cookieModalOpen, setCookieModalOpen] = useState(false);
  const [editingCookie, setEditingCookie] = useState<CookieRecord | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [tencentOpen, setTencentOpen] = useState(false);
  const [busy, setBusy] = useState<{ id: string; action: 'verify' | 'refresh' } | null>(null);

  const pendingCookies = state.cookies.filter((cookie) => cookie.pendingTencent);
  const tencentCookie = pendingCookies[0] ?? null;

  const filteredCookies = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return state.cookies.filter((cookie) => {
      if (filter === 'valid' && cookie.valid !== true) return false;
      if (filter === 'invalid' && cookie.valid !== false) return false;
      if (filter === 'unverified' && (cookie.valid === true || cookie.valid === false)) return false;
      if (!keyword) return true;
      const platform = platformInfo(cookie.platform);
      const haystack =
        `${platform.name} ${platform.short} ${cookie.note} ${cookie.preview} ${cookie.id}`.toLowerCase();
      return haystack.includes(keyword);
    });
  }, [state.cookies, search, filter]);

  const total = state.cookies.length;

  const openAddModal = () => {
    setEditingCookie(null);
    setCookieModalOpen(true);
  };

  const openEditModal = (cookie: CookieRecord) => {
    setEditingCookie(cookie);
    setCookieModalOpen(true);
  };

  const closeCookieModal = () => setCookieModalOpen(false);

  const submitCookie = (values: CookieFormValues) => {
    if (editingCookie) {
      dispatch({
        type: 'cookie/update',
        id: editingCookie.id,
        ...values,
      });
      setCookieModalOpen(false);
      showToast('Cookie 已更新');
      return;
    }
    dispatch({ type: 'cookie/add', ...values });
    setCookieModalOpen(false);
    showToast(values.skipValidation ? 'Cookie 已保存，尚未验证' : 'Cookie 已添加并验证通过');
  };

  const verifyCookie = async (cookie: CookieRecord) => {
    if (busy) return;
    setBusy({ id: cookie.id, action: 'verify' });
    await wait(720);
    setBusy(null);
    if (cookie.id === 'ck_kugou_01' && cookie.valid === false) {
      showToast('验证失败：Cookie 已失效（token 已过期）', 'error');
      return;
    }
    dispatch({ type: 'cookie/verify', id: cookie.id });
    showToast(`${platformInfo(cookie.platform).name} Cookie 验证通过`);
  };

  const refreshCookie = async (cookie: CookieRecord) => {
    if (busy) return;
    setBusy({ id: cookie.id, action: 'refresh' });
    await wait(850);
    setBusy(null);
    dispatch({ type: 'cookie/refresh', id: cookie.id });
    showToast('QQ 音乐 Cookie 已刷新');
  };

  const toggleFm = (cookie: CookieRecord) => {
    const next = !cookie.fmPriority;
    dispatch({ type: 'cookie/toggleFm', id: cookie.id });
    showToast(next ? '已设为 FM 优先' : '已取消 FM 优先');
  };

  const setActive = (cookie: CookieRecord, active: boolean) => {
    dispatch({ type: 'cookie/setActive', id: cookie.id, active });
    showToast(active ? 'Cookie 已启用' : 'Cookie 已停用');
  };

  const deleteCookie = async (cookie: CookieRecord) => {
    const platform = platformInfo(cookie.platform);
    const confirmed = await confirm({
      title: '删除这个 Cookie？',
      message: `${platform.name} · ${cookie.note || '未备注'} 将被永久移除，使用它的接口请求可能马上失败。`,
      confirmLabel: '删除 Cookie',
    });
    if (!confirmed) return;
    dispatch({ type: 'cookie/delete', id: cookie.id });
    showToast('Cookie 已删除');
  };

  const openTencentModal = () => {
    if (!tencentCookie) {
      showToast('当前没有待处理的 QQ 音乐验证', 'info');
      return;
    }
    setTencentOpen(true);
  };

  const completeTencent = (id: string) => {
    dispatch({ type: 'cookie/completeTencent', id });
    setTencentOpen(false);
    showToast('QQ 音乐验证完成，已恢复自动选用');
  };

  return (
    <section aria-labelledby="cookiesTitle">
      <div className="view-head">
        <div className="view-heading">
          <p className="eyebrow">凭证管理</p>
          <h1 id="cookiesTitle">Cookie 管理</h1>
          <p className="view-desc">管理各音乐平台的登录状态，随时验证、切换与恢复可用凭证。</p>
        </div>
        <div className="view-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setQrOpen(true)}>
            <Icon name="qr" />
            扫码登录
          </button>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Icon name="plus" />
            添加 Cookie
          </button>
        </div>
      </div>

      {pendingCookies.length > 0 && (
        <div className="banner" id="tencentBanner">
          <span className="icon-tile tone-orange">
            <Icon name="warning" />
          </span>
          <div className="banner-copy">
            <p className="banner-title">QQ 音乐需要滑块验证</p>
            <p className="banner-desc">
              {pendingCookies.length} 个账号正在等待处理，完成后可恢复自动选用。
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={openTencentModal}>
            处理验证
          </button>
        </div>
      )}

      <section className="card" aria-labelledby="cookieListTitle">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="cookieListTitle">
              凭证列表
            </h2>
            <p className="card-sub">
              {filteredCookies.length === total
                ? `共 ${total} 个 Cookie`
                : `显示 ${filteredCookies.length} / ${total} 个 Cookie`}
            </p>
          </div>
        </div>

        <div className="card-toolbar">
          <label className="search-field">
            <Icon name="search" />
            <span className="sr-only">搜索 Cookie</span>
            <input
              type="search"
              placeholder="搜索平台、备注或 Cookie"
              autoComplete="off"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
          <div className="segmented" role="group" aria-label="按验证状态筛选">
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
          <table className="data-table cookie-table">
            <thead>
              <tr>
                <th scope="col">平台与备注</th>
                <th scope="col">Cookie 预览</th>
                <th scope="col">验证状态</th>
                <th scope="col">启用</th>
                <th scope="col">创建时间</th>
                <th scope="col" className="col-actions">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredCookies.length ? (
                filteredCookies.map((cookie) => {
                  const platform = platformInfo(cookie.platform);
                  const isVerifyBusy = busy?.id === cookie.id && busy.action === 'verify';
                  const isRefreshBusy = busy?.id === cookie.id && busy.action === 'refresh';
                  return (
                    <tr key={cookie.id}>
                      <td>
                        <div className="cell-identity">
                          <span className={`app-icon ${platform.className}`}>{platform.glyph}</span>
                          <div>
                            <div className="cell-title">{platform.name}</div>
                            <div className="cell-meta">{cookie.note || '未备注'}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="cookie-preview" title={cookie.preview}>
                          {cookie.preview}
                        </span>
                        <span className="cell-sub">
                          成功 {formatNumber(cookie.successCount)} · FM {formatNumber(cookie.fmCount)} · 失败{' '}
                          {formatNumber(cookie.urlErrorCount)}
                        </span>
                      </td>
                      <td>
                        <div className="validation-cell">
                          <CookieStatusBadge cookie={cookie} />
                          <VipLine cookie={cookie} />
                          {cookie.error && <span className="cell-sub">{cookie.error}</span>}
                        </div>
                      </td>
                      <td>
                        <Switch
                          checked={cookie.active}
                          onChange={(checked) => setActive(cookie, checked)}
                          label={`启用 ${platform.name} ${cookie.note || ''}`}
                        />
                      </td>
                      <td>
                        <span className="cell-time">
                          {formatDateTime(cookie.createdAt)}
                          <small>{relativeTime(cookie.createdAt)}</small>
                        </span>
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className={`icon-btn${isVerifyBusy ? ' is-busy' : ''}`}
                            title="验证 Cookie"
                            aria-label={`验证 ${platform.name} Cookie`}
                            onClick={() => void verifyCookie(cookie)}
                            disabled={isVerifyBusy}
                          >
                            <Icon name="check" />
                          </button>
                          <button
                            type="button"
                            className={`icon-btn${cookie.fmPriority ? ' is-active' : ''}`}
                            title={cookie.fmPriority ? '取消 FM 优先' : '设为 FM 优先'}
                            aria-label={cookie.fmPriority ? '取消 FM 优先' : '设为 FM 优先'}
                            onClick={() => toggleFm(cookie)}
                          >
                            <Icon name="star" />
                          </button>
                          {cookie.platform === 'tencent' && (
                            <button
                              type="button"
                              className={`icon-btn${isRefreshBusy ? ' is-busy' : ''}`}
                              title="刷新凭证"
                              aria-label={`刷新 ${platform.name} 凭证`}
                              onClick={() => void refreshCookie(cookie)}
                              disabled={isRefreshBusy}
                            >
                              <Icon name="refresh" />
                            </button>
                          )}
                          <button
                            type="button"
                            className="icon-btn"
                            title="编辑"
                            aria-label={`编辑 ${platform.name} Cookie`}
                            onClick={() => openEditModal(cookie)}
                          >
                            <Icon name="pencil" />
                          </button>
                          <button
                            type="button"
                            className="icon-btn is-danger"
                            title="删除"
                            aria-label={`删除 ${platform.name} Cookie`}
                            onClick={() => void deleteCookie(cookie)}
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
                      <Icon name={total === 0 ? 'cookie' : 'search'} />
                      <span>{total === 0 ? '暂无 Cookie，点击右上角添加' : '没有匹配的 Cookie'}</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <CookieFormModal
        open={cookieModalOpen}
        cookie={editingCookie}
        onClose={closeCookieModal}
        onSubmit={submitCookie}
      />
      <QrLoginModal open={qrOpen} onClose={() => setQrOpen(false)} />
      <TencentVerifyModal
        open={tencentOpen}
        cookie={tencentCookie}
        onClose={() => setTencentOpen(false)}
        onComplete={completeTencent}
      />
    </section>
  );
}
