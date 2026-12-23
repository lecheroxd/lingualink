import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Form, Input } from 'antd';
import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/client';
import AuthShell from '../components/AuthShell';

export default function LoginPage() {
  const { user, login, sessionExpired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/dashboard'} replace />;
  }

  const handleSubmit = async ({ email, password }) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const loggedIn = await login(email, password);
      const home = loggedIn.role === 'admin' ? '/admin' : '/dashboard';
      navigate(loggedIn.role === 'user' && location.state?.from ? location.state.from : home, { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to continue practising with your partners.">
      {sessionExpired && !error && (
        <Alert type="warning" showIcon message="Your session has ended. Please log in again." style={{ marginBottom: 16 }} />
      )}
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} data-testid="login-error" />}
      <Form
        layout="vertical"
        onFinish={handleSubmit}
        // The old error disappears as soon as the user starts correcting the form
        onValuesChange={() => error && setError(null)}
        requiredMark={false}
        size="large"
      >
        <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Enter a valid email address' }]}>
          <Input prefix={<MailOutlined />} placeholder="you@example.com" autoComplete="email" autoFocus />
        </Form.Item>
        <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Enter your password' }]}>
          <Input.Password prefix={<LockOutlined />} placeholder="Your password" autoComplete="current-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={isSubmitting}>Log in</Button>
      </Form>
      <p className="auth-switch">New to LinguaLink? <Link to="/register">Create an account</Link></p>
    </AuthShell>
  );
}
