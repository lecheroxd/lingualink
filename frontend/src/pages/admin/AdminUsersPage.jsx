/**
 * User management for administrators: search, filter, block, change role, delete.
 */
import { useCallback, useEffect, useState } from 'react';
import { App as AntApp, Button, Card, Input, Popconfirm, Select, Space, Table, Tag, Typography } from 'antd';
import { adminApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/format';
import UserAvatar from '../../components/UserAvatar';
import PageError from '../../components/PageError';

const PAGE_SIZE = 8;

export default function AdminUsersPage() {
  const { user: currentAdmin } = useAuth();
  const { message } = AntApp.useApp();
  const [filters, setFilters] = useState({ q: '', role: undefined, status: undefined });
  const [page, setPage] = useState(1);
  const [result, setResult] = useState({ items: [], total: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    adminApi.users({ q: filters.q || undefined, role: filters.role, status: filters.status, page, pageSize: PAGE_SIZE })
      .then((data) => { setResult(data); setError(null); })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setIsLoading(false));
  }, [filters, page]);

  useEffect(() => {
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [load]);

  const updateFilter = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  };

  const run = async (action, successText) => {
    try {
      await action();
      message.success(successText);
      load();
    } catch (requestError) {
      message.error(getErrorMessage(requestError));
    }
  };

  const columns = [
    {
      title: 'User',
      key: 'user',
      render: (_, record) => (
        <Space>
          <UserAvatar id={record.id} name={record.displayName} size={34} />
          <div>
            <div><Typography.Text strong>{record.displayName}</Typography.Text></div>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>{record.email}</Typography.Text>
          </div>
        </Space>
      ),
    },
    { title: 'Country', dataIndex: 'country', render: (value) => value || '-' },
    {
      title: 'Languages',
      key: 'languages',
      render: (_, record) => record.languages.map((language) => (
        <Tag key={language.id} color={language.type === 'native' ? 'green' : 'blue'}>
          {language.code.toUpperCase()}{language.type === 'learning' ? ` ${language.level}` : ''}
        </Tag>
      )),
    },
    {
      title: 'Role',
      dataIndex: 'role',
      render: (role, record) => (
        <Select
          size="small"
          value={role}
          disabled={record.id === currentAdmin.id}
          style={{ width: 90 }}
          options={[{ value: 'user', label: 'User' }, { value: 'admin', label: 'Admin' }]}
          onChange={(value) => run(() => adminApi.updateUser(record.id, { role: value }), `Role changed to ${value}`)}
          aria-label={`Role of ${record.displayName}`}
        />
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      render: (status) => <Tag color={status === 'active' ? 'success' : 'error'}>{status}</Tag>,
    },
    { title: 'Joined', dataIndex: 'createdAt', render: formatDate },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, record) => (record.id === currentAdmin.id ? <Typography.Text type="secondary">You</Typography.Text> : (
        <Space>
          {record.status === 'active' ? (
            <Popconfirm title={`Block ${record.displayName}?`} description="The user will be logged out immediately."
              onConfirm={() => run(() => adminApi.updateUser(record.id, { status: 'blocked' }), 'User blocked')}>
              <Button size="small">Block</Button>
            </Popconfirm>
          ) : (
            <Button size="small" onClick={() => run(() => adminApi.updateUser(record.id, { status: 'active' }), 'User unblocked')}>Unblock</Button>
          )}
          <Popconfirm title={`Delete ${record.displayName}?`} description="All data of this user will be deleted."
            onConfirm={() => run(() => adminApi.deleteUser(record.id), 'User deleted')}>
            <Button size="small" danger>Delete</Button>
          </Popconfirm>
        </Space>
      )),
    },
  ];

  return (
    <div className="page">
      <div className="page-title"><Typography.Title level={3}>Users</Typography.Title></div>
      {error && <PageError message={error} onRetry={load} />}
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input.Search allowClear placeholder="Search name or email" style={{ width: 260 }} value={filters.q}
            onChange={(event) => updateFilter('q', event.target.value)} aria-label="Search users" />
          <Select allowClear placeholder="Role" style={{ width: 130 }} value={filters.role} onChange={(value) => updateFilter('role', value)}
            options={[{ value: 'user', label: 'User' }, { value: 'admin', label: 'Admin' }]} />
          <Select allowClear placeholder="Status" style={{ width: 130 }} value={filters.status} onChange={(value) => updateFilter('status', value)}
            options={[{ value: 'active', label: 'Active' }, { value: 'blocked', label: 'Blocked' }]} />
        </Space>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={result.items}
          loading={isLoading}
          scroll={{ x: 900 }}
          pagination={{
            current: page,
            pageSize: PAGE_SIZE,
            total: result.total,
            onChange: setPage,
            showSizeChanger: false,
            // total is the number of users matching the filters, not only this page
            showTotal: (total) => `${total} ${total === 1 ? 'user' : 'users'} found`,
          }}
        />
      </Card>
    </div>
  );
}
