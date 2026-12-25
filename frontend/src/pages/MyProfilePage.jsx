/**
 * Own profile: personal details, language list (CRUD), password and account deletion.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App as AntApp, Button, Card, Col, Form, Input, Modal, Popconfirm, Row, Select, Space, Table, Tag, Tooltip, Typography } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import { languageApi, profileApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { CEFR_LEVELS } from '../utils/format';

const PASSWORD_RULE = /^(?=.*[A-Za-z])(?=.*\d).{8,64}$/;

function ProfileDetailsCard() {
  const { user, setUser } = useAuth();
  const { message } = AntApp.useApp();
  const [isSaving, setIsSaving] = useState(false);

  const save = async (values) => {
    setIsSaving(true);
    try {
      const result = await profileApi.update(values);
      setUser(result.user);
      message.success('Profile saved');
    } catch (error) {
      message.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card title="Personal details">
      <Form layout="vertical" initialValues={{ displayName: user.displayName, country: user.country, bio: user.bio }} onFinish={save}>
        <Form.Item label="Email"><Input value={user.email} disabled /></Form.Item>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="displayName" label="Display name" rules={[{ required: true, min: 2, max: 50 }]}><Input /></Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="country" label="Country" rules={[{ max: 60 }]}><Input /></Form.Item>
          </Col>
        </Row>
        <Form.Item name="bio" label="About me" rules={[{ max: 500 }]}>
          <Input.TextArea rows={4} showCount maxLength={500} placeholder="Your interests, goals and when you like to practise" />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={isSaving}>Save changes</Button>
      </Form>
    </Card>
  );
}

function LanguagesCard() {
  const { user, refreshUser } = useAuth();
  const { message } = AntApp.useApp();
  const [catalogue, setCatalogue] = useState([]);
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const selectedType = Form.useWatch('type', form);

  useEffect(() => {
    languageApi.list().then((result) => setCatalogue(result.languages)).catch(() => setCatalogue([]));
  }, []);

  const run = async (action, successText) => {
    setBusy(true);
    try {
      await action();
      await refreshUser();
      message.success(successText);
      return true;
    } catch (error) {
      message.error(getErrorMessage(error));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const addLanguage = async (values) => {
    const added = await run(() => profileApi.addLanguage(values), 'Language added');
    if (added) form.resetFields();
  };

  const usedIds = new Set(user.languages.map((language) => language.languageId));
  // The server requires at least one native and one learning language, so the
  // last language of a type cannot be removed: the button is disabled instead
  // of showing an error after the click.
  const countOfType = (type) => user.languages.filter((language) => language.type === type).length;
  const columns = [
    { title: 'Language', dataIndex: 'name' },
    {
      title: 'Type',
      dataIndex: 'type',
      render: (type) => (type === 'native' ? <Tag color="green">Native</Tag> : <Tag color="blue">Learning</Tag>),
    },
    {
      title: 'Level',
      dataIndex: 'level',
      render: (level, record) => (record.type === 'native' ? 'Native' : (
        <Select
          size="small"
          value={level}
          style={{ width: 90 }}
          options={CEFR_LEVELS.map((option) => ({ value: option.value, label: option.value }))}
          onChange={(value) => run(() => profileApi.updateLanguage(record.id, { level: value }), 'Level updated')}
          aria-label={`Level for ${record.name}`}
        />
      )),
    },
    {
      title: '',
      key: 'actions',
      align: 'right',
      render: (_, record) => (countOfType(record.type) === 1 ? (
        <Tooltip title={`You need at least one ${record.type} language`}>
          <Button type="text" danger disabled icon={<DeleteOutlined />} aria-label={`Remove ${record.name}`} />
        </Tooltip>
      ) : (
        <Popconfirm title={`Remove ${record.name}?`} onConfirm={() => run(() => profileApi.removeLanguage(record.id), 'Language removed')}>
          <Button type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${record.name}`} />
        </Popconfirm>
      )),
    },
  ];

  return (
    <Card title="My languages">
      <Table rowKey="id" columns={columns} dataSource={user.languages} pagination={false} size="middle" loading={busy} />
      <Typography.Title level={5} style={{ marginTop: 20 }}>Add a language</Typography.Title>
      <Form form={form} layout="inline" onFinish={addLanguage} initialValues={{ type: 'learning' }} className="add-language-form">
        <Form.Item name="languageId" rules={[{ required: true, message: 'Select a language' }]}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder="Language"
            style={{ width: 180 }}
            options={catalogue.filter((language) => !usedIds.has(language.id)).map((language) => ({ value: language.id, label: language.name }))}
          />
        </Form.Item>
        <Form.Item name="type">
          <Select style={{ width: 120 }} options={[{ value: 'learning', label: 'Learning' }, { value: 'native', label: 'Native' }]} />
        </Form.Item>
        {selectedType !== 'native' && (
          <Form.Item name="level" rules={[{ required: true, message: 'Select a level' }]}>
            <Select placeholder="Level" style={{ width: 200 }} options={CEFR_LEVELS} />
          </Form.Item>
        )}
        <Button type="primary" htmlType="submit" icon={<PlusOutlined />} loading={busy}>Add</Button>
      </Form>
    </Card>
  );
}

function SecurityCard() {
  const { clearSession } = useAuth();
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const [passwordForm] = Form.useForm();
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const changePassword = async ({ currentPassword, newPassword }) => {
    setIsSaving(true);
    try {
      await profileApi.changePassword({ currentPassword, newPassword });
      message.success('Password changed');
      passwordForm.resetFields();
    } catch (error) {
      message.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  // Closing the dialog also forgets the typed password, so it is not
  // still filled in when the dialog is opened again
  const closeDeleteDialog = () => {
    setIsDeleteOpen(false);
    setDeletePassword('');
  };

  const deleteAccount = async () => {
    setIsDeleting(true);
    try {
      await profileApi.deleteAccount(deletePassword);
      clearSession(); // the account no longer exists, so only the local session is cleared
      message.success('Your account has been deleted');
      navigate('/login');
    } catch (error) {
      message.error(getErrorMessage(error));
      setIsDeleting(false);
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Card title="Change password">
        <Form form={passwordForm} layout="vertical" onFinish={changePassword}>
          <Form.Item name="currentPassword" label="Current password" rules={[{ required: true }]}><Input.Password /></Form.Item>
          <Form.Item name="newPassword" label="New password" rules={[{ required: true, pattern: PASSWORD_RULE, message: 'At least 8 characters, with a letter and a digit' }]}>
            <Input.Password />
          </Form.Item>
          <Button htmlType="submit" loading={isSaving}>Update password</Button>
        </Form>
      </Card>
      <Card title="Delete account" className="danger-card">
        <Typography.Paragraph type="secondary">
          This permanently deletes your profile, partners and messages. It cannot be undone.
        </Typography.Paragraph>
        <Button danger onClick={() => setIsDeleteOpen(true)}>Delete my account</Button>
      </Card>
      <Modal
        title="Delete your account?"
        open={isDeleteOpen}
        okText="Delete permanently"
        okButtonProps={{ danger: true, disabled: !deletePassword }}
        confirmLoading={isDeleting}
        onOk={deleteAccount}
        onCancel={closeDeleteDialog}
      >
        <p>Enter your password to confirm.</p>
        <Input.Password value={deletePassword} onChange={(event) => setDeletePassword(event.target.value)} />
      </Modal>
    </Space>
  );
}

export default function MyProfilePage() {
  return (
    <div className="page">
      <div className="page-title"><Typography.Title level={3}>My profile</Typography.Title></div>
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={14}>
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <ProfileDetailsCard />
            <LanguagesCard />
          </Space>
        </Col>
        <Col xs={24} xl={10}>
          <SecurityCard />
        </Col>
      </Row>
    </div>
  );
}
