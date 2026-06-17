import { useState, useEffect } from 'react';
import { Session } from '../types';
import { authApi, userApi } from '../services/api';
import { useAuthStore } from '../store/authStore';

export const AccountPage: React.FC = () => {
  const { user, setUser, clearAuth } = useAuthStore();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editName, setEditName] = useState(false);
  const [newName, setNewName] = useState(user?.name || '');

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    if (user) {
      setNewName(user.name);
    }
  }, [user]);

  const fetchSessions = async () => {
    try {
      const response = await authApi.getSessions();
      if (response.data.success && response.data.data?.sessions) {
        setSessions(response.data.data.sessions);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setActionLoading(sessionId);
    setMessage(null);
    try {
      const response = await authApi.revokeSession(sessionId);
      if (response.data.success) {
        setSessions(prev => prev.filter(s => s.sessionId !== sessionId));
        setMessage({ type: 'success', text: '会话已注销' });
      } else {
        setMessage({ type: 'error', text: response.data.message });
      }
    } catch {
      setMessage({ type: 'error', text: '操作失败，请稍后重试' });
    } finally {
      setActionLoading(null);
    }
  };

  const handleRevokeAllSessions = async () => {
    if (!window.confirm('确定要注销所有会话吗？这将包括当前会话，您需要重新登录。')) {
      return;
    }
    setActionLoading('all');
    setMessage(null);
    try {
      await authApi.revokeAllSessions();
      clearAuth();
    } catch {
      setMessage({ type: 'error', text: '操作失败，请稍后重试' });
      setActionLoading(null);
    }
  };

  const handleUpdateName = async () => {
    if (!newName.trim() || newName === user?.name) {
      setEditName(false);
      return;
    }
    setActionLoading('name');
    setMessage(null);
    try {
      const response = await userApi.updateProfile({ name: newName.trim() });
      if (response.data.success && response.data.data?.user) {
        setUser(response.data.data.user);
        setEditName(false);
        setMessage({ type: 'success', text: '姓名更新成功' });
      } else {
        setMessage({ type: 'error', text: response.data.message });
      }
    } catch {
      setMessage({ type: 'error', text: '更新失败，请稍后重试' });
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">账号管理</h1>

      {message && (
        <div className={`mb-6 p-4 rounded-lg ${
          message.type === 'success'
            ? 'bg-green-50 border border-green-200 text-green-700'
            : 'bg-red-50 border border-red-200 text-red-700'
        }`}>
          {message.text}
        </div>
      )}

      <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">个人信息</h2>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-500">姓名</p>
              {editName ? (
                <div className="flex items-center space-x-2 mt-1">
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="px-3 py-1 border border-gray-300 rounded-md text-gray-900 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
                  />
                  <button
                    onClick={handleUpdateName}
                    disabled={actionLoading === 'name'}
                    className="px-3 py-1 bg-indigo-600 text-white text-sm rounded-md hover:bg-indigo-700 disabled:opacity-50"
                  >
                    保存
                  </button>
                  <button
                    onClick={() => {
                      setEditName(false);
                      setNewName(user?.name || '');
                    }}
                    className="px-3 py-1 bg-gray-200 text-gray-700 text-sm rounded-md hover:bg-gray-300"
                  >
                    取消
                  </button>
                </div>
              ) : (
                <p className="text-lg font-medium text-gray-900">{user?.name}</p>
              )}
            </div>
            {!editName && (
              <button
                onClick={() => setEditName(true)}
                className="text-indigo-600 hover:text-indigo-500 text-sm font-medium"
              >
                编辑
              </button>
            )}
          </div>
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-500">邮箱</p>
              <p className="text-lg font-medium text-gray-900">{user?.email}</p>
            </div>
            <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
              user?.isVerified
                ? 'bg-green-100 text-green-700'
                : 'bg-yellow-100 text-yellow-700'
            }`}>
              {user?.isVerified ? '已验证' : '未验证'}
            </span>
          </div>
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-500">角色</p>
              <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                user?.role === 'admin'
                  ? 'bg-purple-100 text-purple-700'
                  : 'bg-blue-100 text-blue-700'
              }`}>
                {user?.role === 'admin' ? '管理员' : '普通用户'}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-500">注册时间</p>
              <p className="text-lg font-medium text-gray-900">
                {user?.createdAt ? formatDate(user.createdAt) : '-'}
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-500">上次登录</p>
              <p className="text-lg font-medium text-gray-900">
                {user?.lastLoginAt ? formatDate(user.lastLoginAt) : '-'}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">活跃会话</h2>
          <button
            onClick={handleRevokeAllSessions}
            disabled={actionLoading === 'all' || sessions.length === 0}
            className="px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {actionLoading === 'all' ? '处理中...' : '注销所有会话'}
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-center text-gray-500 py-8">暂无活跃会话</p>
        ) : (
          <div className="space-y-4">
            {sessions.map((session) => (
              <div
                key={session.sessionId}
                className={`p-4 border rounded-lg ${
                  session.isCurrent
                    ? 'border-indigo-300 bg-indigo-50'
                    : 'border-gray-200 bg-gray-50'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-4">
                    <div className="flex-shrink-0">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        session.isCurrent ? 'bg-indigo-200' : 'bg-gray-200'
                      }`}>
                        <svg className={`w-5 h-5 ${session.isCurrent ? 'text-indigo-600' : 'text-gray-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center space-x-2">
                        <p className="font-medium text-gray-900">
                          {session.browser} on {session.os}
                        </p>
                        {session.isCurrent && (
                          <span className="px-2 py-0.5 text-xs font-medium bg-indigo-100 text-indigo-700 rounded-full">
                            当前设备
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        IP: {session.ip}
                      </p>
                      <p className="text-sm text-gray-500">
                        最后活跃: {formatDate(session.lastAccessedAt)}
                      </p>
                      <p className="text-sm text-gray-500">
                        登录时间: {formatDate(session.createdAt)}
                      </p>
                    </div>
                  </div>
                  {!session.isCurrent && (
                    <button
                      onClick={() => handleRevokeSession(session.sessionId)}
                      disabled={actionLoading === session.sessionId}
                      className="px-3 py-1 text-sm text-red-600 hover:text-red-700 font-medium disabled:opacity-50"
                    >
                      {actionLoading === session.sessionId ? '处理中...' : '注销'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
