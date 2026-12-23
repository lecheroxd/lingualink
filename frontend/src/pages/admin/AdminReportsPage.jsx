/**
 * Review of user reports: resolve or dismiss with a note, block the reported user, delete.
 */
import { useCallback, useEffect, useState } from 'react';
import { App as AntApp, Button, Card, Input, Modal, Popconfirm, Segmented, Space, Table, Tag, Typography } from 'antd';
import { adminApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import { REPORT_REASONS, formatDateTime } from '../../utils/format';
import PageError from '../../components/PageError';

const STATUS_COLORS = { open: 'gold', resolved: 'green', dismissed: 'default' };
const reasonLabel = (value) => REPORT_REASONS.find((reason) => reason.value === value)?.label || value;

export default function AdminReportsPage() {
  const { message } = AntApp.useApp();
  const [statusFilter, setStatusFilter] = useState('open');
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [closing, setClosing] = useState(null); // { report, status }
  const [note, setNote] = useState('');

  const load = useCallback(() => {
    setIsLoading(true);
    adminApi.reports(statusFilter === 'all' ? undefined : statusFilter)
      .then((result) => { setReports(result.reports); setError(null); })
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setIsLoading(false));
  }, [statusFilter]);
  useEffect(load, [load]);

  const run = async (action, successText) => {
    try {
      await action();
      message.success(successText);
      load();
      return true;
    } catch (requestError) {
      message.error(getErrorMessage(requestError));
      return false;
    }
  };

  const confirmClose = async () => {
    const done = await run(
      () => adminApi.updateReport(closing.report.id, { status: closing.status, adminNote: note || undefined }),
      `Report ${closing.status}`
    );
    if (done) { setClosing(null); setNote(''); }
  };

  const columns = [
    { title: 'Date', dataIndex: 'createdAt', render: formatDateTime, width: 170 },
    {
      title: 'Reported user',
      key: 'reported',
      render: (_, report) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{report.reportedUser.displayName}</Typography.Text>
          {report.reportedUser.status === 'blocked' && <Tag color="error">blocked</Tag>}
        </Space>
      ),
    },
    { title: 'Reported by', key: 'reporter', render: (_, report) => report.reporter.displayName },
    {
      title: 'Reason',
      key: 'reason',
      render: (_, report) => (
        <Space direction="vertical" size={0}>
          <Tag>{reasonLabel(report.reason)}</Tag>
          {report.details && <Typography.Text type="secondary" style={{ fontSize: 12 }}>{report.details}</Typography.Text>}
        </Space>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_, report) => (
        <Space direction="vertical" size={0}>
          <Tag color={STATUS_COLORS[report.status]}>{report.status}</Tag>
          {report.adminNote && <Typography.Text type="secondary" style={{ fontSize: 12 }}>Note: {report.adminNote}</Typography.Text>}
        </Space>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_, report) => (
        <Space wrap>
          {report.status === 'open' ? (
            <>
              <Button size="small" type="primary" onClick={() => setClosing({ report, status: 'resolved' })}>Resolve</Button>
              <Button size="small" onClick={() => setClosing({ report, status: 'dismissed' })}>Dismiss</Button>
            </>
          ) : (
            <Button size="small" onClick={() => run(() => adminApi.updateReport(report.id, { status: 'open' }), 'Report reopened')}>Reopen</Button>
          )}
          {report.reportedUser.status === 'active' && (
            <Popconfirm title={`Block ${report.reportedUser.displayName}?`}
              onConfirm={() => run(() => adminApi.updateUser(report.reportedUser.id, { status: 'blocked' }), 'User blocked')}>
              <Button size="small" danger>Block user</Button>
            </Popconfirm>
          )}
          <Popconfirm title="Delete this report?" onConfirm={() => run(() => adminApi.deleteReport(report.id), 'Report deleted')}>
            <Button size="small" type="text" danger>Delete</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="page">
      <div className="page-title"><Typography.Title level={3}>Reports</Typography.Title></div>
      {error && <PageError message={error} onRetry={load} />}
      <Card>
        <Segmented
          style={{ marginBottom: 16 }}
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'open', label: 'Open' },
            { value: 'resolved', label: 'Resolved' },
            { value: 'dismissed', label: 'Dismissed' },
            { value: 'all', label: 'All' },
          ]}
        />
        <Table rowKey="id" columns={columns} dataSource={reports} loading={isLoading} scroll={{ x: 900 }} />
      </Card>
      <Modal title={closing ? `Mark report as ${closing.status}` : ''} open={Boolean(closing)} onOk={confirmClose}
        onCancel={() => setClosing(null)} okText="Confirm">
        <p>Optional note for the record:</p>
        <Input.TextArea rows={3} maxLength={500} value={note} onChange={(event) => setNote(event.target.value)}
          placeholder="e.g. User warned by email" />
      </Modal>
    </div>
  );
}
