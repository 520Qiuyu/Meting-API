import { useState } from 'react';
import { useAppData } from '../store/AppProvider';
import { formatDateTime, relativeTime } from '../lib/format';
import type { UserRecord } from '../types';
import { Avatar } from '../components/ui/Avatar';
import { Badge } from '../components/ui/Badges';
import { useConfirm } from '../components/ui/ConfirmProvider';
import { Icon } from '../components/ui/Icon';
import { useToast } from '../components/ui/ToastProvider';
import { UserFormModal, type UserFormValues } from '../components/users/UserFormModal';

export function UsersPage() {
  const { state, dispatch } = useAppData();
  const confirm = useConfirm();
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);

  const openAdd = () => {
    setEditingUser(null);
    setModalOpen(true);
  };

  const openEdit = (user: UserRecord) => {
    setEditingUser(user);
    setModalOpen(true);
  };

  const submitUser = (values: UserFormValues) => {
    if (editingUser) {
      dispatch({
        type: 'user/update',
        id: editingUser.id,
        username: values.username,
        role: values.role,
      });
      showToast('用户信息已更新');
    } else {
      dispatch({
        type: 'user/add',
        username: values.username,
        role: values.role,
        password: values.password,
      });
      showToast('用户已添加');
    }
    setModalOpen(false);
  };

  const deleteUser = async (user: UserRecord) => {
    if (user.id === state.account.id) {
      showToast('当前登录账户不可删除', 'error');
      return;
    }
    const confirmed = await confirm({
      title: '删除这位用户？',
      message: `用户「${user.username}」将无法再次登录后台。`,
      confirmLabel: '删除用户',
    });
    if (!confirmed) return;
    dispatch({ type: 'user/delete', id: user.id });
    showToast('用户已删除');
  };

  return (
    <section aria-labelledby="usersTitle">
      <div className="view-head">
        <div className="view-heading">
          <p className="eyebrow">系统</p>
          <h1 id="usersTitle">用户管理</h1>
          <p className="view-desc">为团队分配管理员与普通用户角色。</p>
        </div>
        <div className="view-actions">
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <Icon name="plus" />
            添加用户
          </button>
        </div>
      </div>

      <section className="card" aria-labelledby="userListTitle">
        <div className="card-head">
          <div>
            <h2 className="card-title" id="userListTitle">
              团队成员
            </h2>
            <p className="card-sub">共 {state.users.length} 位用户</p>
          </div>
        </div>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">用户</th>
                <th scope="col">角色</th>
                <th scope="col">创建时间</th>
                <th scope="col">最后登录</th>
                <th scope="col" className="col-actions">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {state.users.length ? (
                state.users.map((user) => {
                  const isSelf = user.id === state.account.id;
                  return (
                    <tr key={user.id}>
                      <td>
                        <div className="cell-identity">
                          <Avatar name={user.username} />
                          <div>
                            <div className="cell-title">{user.username}</div>
                            <div className="cell-meta">{isSelf ? '当前登录账户' : user.id}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {user.role === 'admin' ? (
                          <Badge tone="info" dot={false}>
                            管理员
                          </Badge>
                        ) : (
                          <Badge tone="neutral" dot={false}>
                            普通用户
                          </Badge>
                        )}
                      </td>
                      <td>
                        <span className="cell-time">
                          {formatDateTime(user.createdAt)}
                          <small>{relativeTime(user.createdAt)}</small>
                        </span>
                      </td>
                      <td>
                        {user.lastLoginAt ? (
                          <span className="cell-time">
                            {formatDateTime(user.lastLoginAt)}
                            <small>{relativeTime(user.lastLoginAt)}</small>
                          </span>
                        ) : (
                          <span className="cell-time">从未登录</span>
                        )}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="icon-btn"
                            title="编辑用户"
                            aria-label={`编辑用户 ${user.username}`}
                            onClick={() => openEdit(user)}
                          >
                            <Icon name="pencil" />
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              className="icon-btn is-danger"
                              title="删除用户"
                              aria-label={`删除用户 ${user.username}`}
                              onClick={() => void deleteUser(user)}
                            >
                              <Icon name="trash" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="empty-cell">
                    <div className="empty-state">
                      <Icon name="users" />
                      <span>暂无用户</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <UserFormModal
        open={modalOpen}
        user={editingUser}
        takenNames={state.users.map((user) => user.username)}
        onClose={() => setModalOpen(false)}
        onSubmit={submitUser}
      />
    </section>
  );
}
