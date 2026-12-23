import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Alert, App as AntApp, Button, Col, Form, Input, Row, Select } from 'antd';
import { useAuth } from '../context/AuthContext';
import { languageApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { CEFR_LEVELS } from '../utils/format';
import AuthShell from '../components/AuthShell';

const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

export default function RegisterPage() {
  const { user, register } = useAuth();
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  const [languages, setLanguages] = useState([]);
  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    languageApi.list()
      .then((result) => setLanguages(result.languages))
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);

  if (user) return <Navigate to="/dashboard" replace />;

  const languageOptions = languages.map((language) => ({ value: language.id, label: language.name }));

  const handleSubmit = async (values) => {
    setError(null);
    setIsSubmitting(true);
    try {
      const { confirmPassword, ...payload } = values; // confirmPassword is only checked in the form
      await register(payload);
      message.success('Welcome to LinguaLink! Here are your first matches.');
      navigate('/dashboard');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell title="Create your account" subtitle="Tell us which language you speak and which one you want to learn.">
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} data-testid="register-error" />}
      <Form form={form} layout="vertical" onFinish={handleSubmit} requiredMark={false}>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="displayName" label="Display name" rules={[{ required: true, min: 2, max: 50, message: 'Enter 2 to 50 characters' }]}>
              <Input placeholder="e.g. Amina Benali" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="country" label="Country" rules={[{ max: 60 }]}>
              <Input placeholder="e.g. Morocco" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Enter a valid email address' }]}>
          <Input placeholder="you@example.com" autoComplete="email" />
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, pattern: PASSWORD_RULE, message: 'At least 8 characters, with a letter and a digit' }]}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item
              name="confirmPassword"
              label="Confirm password"
              dependencies={['password']}
              rules={[
                { required: true, message: 'Confirm your password' },
                ({ getFieldValue }) => ({
                  validator: (_, value) => (!value || getFieldValue('password') === value
                    ? Promise.resolve()
                    : Promise.reject(new Error('Passwords do not match'))),
                }),
              ]}
            >
              <Input.Password autoComplete="new-password" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="nativeLanguageId" label="I speak natively" rules={[{ required: true, message: 'Select your native language' }]}>
          <Select showSearch optionFilterProp="label" options={languageOptions} placeholder="Select a language" />
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} sm={14}>
            <Form.Item
              name="learningLanguageId"
              label="I want to learn"
              dependencies={['nativeLanguageId']}
              rules={[
                { required: true, message: 'Select a language to learn' },
                ({ getFieldValue }) => ({
                  validator: (_, value) => (!value || value !== getFieldValue('nativeLanguageId')
                    ? Promise.resolve()
                    : Promise.reject(new Error('Choose a language different from your native one'))),
                }),
              ]}
            >
              <Select showSearch optionFilterProp="label" options={languageOptions} placeholder="Select a language" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={10}>
            <Form.Item name="learningLevel" label="My current level" rules={[{ required: true, message: 'Select your level' }]}>
              <Select options={CEFR_LEVELS} placeholder="Level" />
            </Form.Item>
          </Col>
        </Row>
        <Button type="primary" htmlType="submit" block size="large" loading={isSubmitting}>Create account</Button>
      </Form>
      <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
    </AuthShell>
  );
}
