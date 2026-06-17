import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authApi } from '../services/api';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [resendEmail, setResendEmail] = useState('');
  const [showResendForm, setShowResendForm] = useState(false);
  const [resendStatus, setResendStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [resendMessage, setResendMessage] = useState('');

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setStatus('error');
        setMessage('验证链接无效');
        setShowResendForm(true);
        return;
      }

      try {
        const response = await authApi.verifyEmail(token);
        if (response.data.success) {
          setStatus('success');
          setMessage(response.data.message);
        } else {
          setStatus('error');
          setMessage(response.data.message);
          setShowResendForm(true);
        }
      } catch {
        setStatus('error');
        setMessage('验证失败，请稍后重试');
        setShowResendForm(true);
      }
    };

    verifyEmail();
  }, [token]);

  const handleResendVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setResendStatus('loading');
    setResendMessage('');

    try {
      const response = await authApi.resendVerification(resendEmail);
      if (response.data.success) {
        setResendStatus('success');
        setResendMessage('验证邮件已重新发送，请查收');
      } else {
        setResendStatus('error');
        setResendMessage(response.data.message);
      }
    } catch {
      setResendStatus('error');
      setResendMessage('发送失败，请稍后重试');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full text-center">
        {status === 'loading' && (
          <div>
            <div className="mx-auto h-16 w-16 flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
            </div>
            <h2 className="mt-6 text-2xl font-bold text-gray-900">正在验证邮箱...</h2>
          </div>
        )}

        {status === 'success' && (
          <div>
            <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-green-100">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="mt-6 text-3xl font-extrabold text-gray-900">邮箱验证成功！</h2>
            <p className="mt-4 text-lg text-gray-600">{message}</p>
            <div className="mt-8">
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 transition-colors"
              >
                立即登录
              </Link>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div>
            <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-red-100">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="mt-6 text-3xl font-extrabold text-gray-900">验证失败</h2>
            <p className="mt-4 text-lg text-gray-600">{message}</p>

            {showResendForm && (
              <div className="mt-8">
                <p className="text-sm text-gray-600 mb-4">请输入您的注册邮箱以重新发送验证邮件</p>
                <form onSubmit={handleResendVerification} className="space-y-4">
                  <input
                    type="email"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="请输入邮箱地址"
                    required
                    className="appearance-none relative block w-full px-3 py-3 border border-gray-300 placeholder-gray-500 text-gray-900 rounded-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={resendStatus === 'loading'}
                    className="w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                  >
                    {resendStatus === 'loading' ? '发送中...' : '重新发送验证邮件'}
                  </button>
                </form>
                {resendMessage && (
                  <p className={`mt-4 text-sm ${
                    resendStatus === 'success' ? 'text-green-600' : 'text-red-600'
                  }`}>
                    {resendMessage}
                  </p>
                )}
              </div>
            )}

            <div className="mt-8">
              <Link
                to="/"
                className="text-indigo-600 hover:text-indigo-500 font-medium"
              >
                返回首页
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
