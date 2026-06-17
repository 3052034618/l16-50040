import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { userApi } from '../services/api';

export const HomePage: React.FC = () => {
  const { isAuthenticated, user } = useAuthStore();
  const [protectedData, setProtectedData] = useState<string | null>(null);
  const [adminData, setAdminData] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchProtectedData = async () => {
    setLoading(true);
    try {
      const response = await userApi.getProtectedData();
      if (response.data.success) {
        setProtectedData(JSON.stringify(response.data.data, null, 2));
      }
    } catch {
      setProtectedData('访问被拒绝');
    } finally {
      setLoading(false);
    }
  };

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const response = await userApi.getAdminData();
      if (response.data.success) {
        setAdminData(JSON.stringify(response.data.data, null, 2));
      }
    } catch {
      setAdminData('需要管理员权限');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setProtectedData(null);
    setAdminData(null);
  }, [isAuthenticated]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          用户认证与账号安全系统
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          支持邮箱注册、邮件验证、双Token认证、设备指纹识别、会话管理等企业级安全功能
        </p>
      </div>

      {!isAuthenticated ? (
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <h2 className="text-2xl font-bold text-gray-900">欢迎使用</h2>
              <p className="text-gray-600 mt-2">请登录或注册以继续</p>
            </div>
            <div className="space-y-4">
              <Link
                to="/login"
                className="block w-full py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 text-center transition-colors"
              >
                登录
              </Link>
              <Link
                to="/register"
                className="block w-full py-3 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 text-center transition-colors"
              >
                注册新账号
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">账号信息</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500">姓名</p>
                <p className="text-lg font-medium text-gray-900">{user?.name}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500">邮箱</p>
                <p className="text-lg font-medium text-gray-900">{user?.email}</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500">角色</p>
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                  user?.role === 'admin'
                    ? 'bg-purple-100 text-purple-700'
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {user?.role === 'admin' ? '管理员' : '普通用户'}
                </span>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-500">邮箱状态</p>
                <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                  user?.isVerified
                    ? 'bg-green-100 text-green-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {user?.isVerified ? '已验证' : '未验证'}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">测试受保护接口</h3>
              <p className="text-sm text-gray-600 mb-4">验证普通用户权限</p>
              <button
                onClick={fetchProtectedData}
                disabled={loading}
                className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {loading ? '加载中...' : '请求受保护数据'}
              </button>
              {protectedData && (
                <pre className="mt-4 p-4 bg-gray-900 text-green-400 rounded-lg text-sm overflow-x-auto">
                  {protectedData}
                </pre>
              )}
            </div>

            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">测试管理员接口</h3>
              <p className="text-sm text-gray-600 mb-4">验证管理员权限</p>
              <button
                onClick={fetchAdminData}
                disabled={loading || user?.role !== 'admin'}
                className="w-full py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? '加载中...' : '请求管理员数据'}
              </button>
              {adminData && (
                <pre className="mt-4 p-4 bg-gray-900 text-green-400 rounded-lg text-sm overflow-x-auto">
                  {adminData}
                </pre>
              )}
              {user?.role !== 'admin' && (
                <p className="mt-4 text-sm text-gray-500">只有管理员账号才能访问此接口</p>
              )}
            </div>
          </div>

          <div className="bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">快速导航</h3>
            <div className="flex flex-wrap gap-4">
              <Link
                to="/account"
                className="inline-flex items-center px-4 py-2 bg-white rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                账号管理
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className="inline-flex items-center px-4 py-2 bg-white rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                  管理员面板
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
