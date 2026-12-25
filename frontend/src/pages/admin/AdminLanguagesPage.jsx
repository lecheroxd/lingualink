/**
 * Language catalogue management (CRUD) for administrators.
 */
import { useCallback, useEffect, useState } from 'react';
import { App as AntApp, Button, Card, Form, Input, Modal, Popconfirm, Space, Table, Tooltip, Typography } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { languageApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import PageError from '../../components/PageError';

export default function AdminLanguagesPage() {
  const { message } = AntApp.useApp();
  const [form] = Form.useForm();
  const [languages, setLanguages] = useState([]);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, language = edit
  const [isSaving, setIsSaving] = useState(false);

  const load = useCallback(() => {
    setIsLoading(true);
    languageApi.list(search || undefined)
      .then((result) => { setLanguages(result.languages); setError(null); })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setIsLoading(false));
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const openEditor = (language) => {
    setEditing(language);
    form.setFieldsValue({ code: language.code || '', name: language.name || '' });
  };

  const save = async () => {
    const values = await form.validateFields();
    setIsSaving(true);
    try {
      if (editing.id) {
        await languageApi.update(editing.id, values);
        message.success('Language updated');
      } else {
        await languageApi.create(values);
        message.success('Language added');
      }
      setEditing(null);
      load();
    } catch (requestError) {
      message.error(getErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  };

  const remove = async (language) => {
    try {
      await languageApi.remove(language.id);
      message.success(`${language.name} deleted`);
      load();
    } catch (requestError) {
      message.error(getErrorMessage(requestError));
    }
  };

  const columns = [
    // Sorting happens in the browser on the list that is already loaded
    { title: 'Code', dataIndex: 'code', width: 100, sorter: (a, b) => a.code.localeCompare(b.code) },
    { title: 'Name', dataIndex: 'name', sorter: (a, b) => a.name.localeCompare(b.name) },
    { title: 'Used in profiles', dataIndex: 'usageCount', width: 160, sorter: (a, b) => a.usageCount - b.usageCount },
    {
      title: 'Actions',
      key: 'actions',
      width: 180,
      render: (_, language) => (
        <Space>
          <Button size="small" onClick={() => openEditor(language)}>Edit</Button>
          {language.usageCount > 0 ? (
            // The server refuses to delete a language used in profiles, so the button is disabled
            <Tooltip title={`Used in ${language.usageCount} profile(s), it cannot be deleted`}>
              <Button size="small" danger disabled>Delete</Button>
            </Tooltip>
          ) : (
            <Popconfirm title={`Delete ${language.name}?`} onConfirm={() => remove(language)}>
              <Button size="small" danger>Delete</Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="page">
      <div className="page-title">
        <Typography.Title level={3}>Languages</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor({})}>Add language</Button>
      </div>
      {error && <PageError message={error} onRetry={load} />}
      <Card>
        <Input.Search allowClear placeholder="Search by name or code" style={{ width: 260, marginBottom: 16 }}
          value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search languages" />
        <Table rowKey="id" columns={columns} dataSource={languages} loading={isLoading} pagination={{ pageSize: 10 }} />
      </Card>
      <Modal title={editing?.id ? `Edit ${editing.name}` : 'Add a language'} open={Boolean(editing)}
        onOk={save} onCancel={() => setEditing(null)} confirmLoading={isSaving} okText="Save">
        <Form form={form} layout="vertical">
          <Form.Item name="code" label="ISO code" rules={[{ required: true, pattern: /^[a-z]{2,3}(-[A-Za-z]{2,4})?$/, message: 'Use an ISO code such as "nl" or "pt-BR"' }]}>
            <Input placeholder="nl" />
          </Form.Item>
          <Form.Item name="name" label="Name" rules={[{ required: true, min: 2, max: 50 }]}>
            <Input placeholder="Dutch" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
