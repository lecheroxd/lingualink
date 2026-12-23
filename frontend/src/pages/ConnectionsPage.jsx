/**
 * Partner requests (received / sent) and current exchange partners.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { App as AntApp, Badge, Button, Card, Empty, List, Popconfirm, Space, Tabs, Tag, Typography } from 'antd';
import { CheckOutlined, CloseOutlined, MessageOutlined } from '@ant-design/icons';
import { connectionApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { fromNow } from '../utils/format';
import UserAvatar from '../components/UserAvatar';
import PageError from '../components/PageError';

const TAB_KEYS = ['received', 'sent', 'partners'];

function PartnerLine({ connection }) {
  const { partner } = connection;
  return (
    <List.Item.Meta
      avatar={<UserAvatar id={partner.id} name={partner.displayName} />}
      title={<Link to={`/users/${partner.id}`}>{partner.displayName}</Link>}
      description={
        <Space direction="vertical" size={2}>
          <span>
            {partner.country || 'Unknown country'} · speaks {partner.nativeLanguages.join(', ') || '-'} · learning {partner.learningLanguages.join(', ') || '-'}
          </span>
          {connection.introMessage && <Typography.Text italic>“{connection.introMessage}”</Typography.Text>}
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>{fromNow(connection.createdAt)}</Typography.Text>
        </Space>
      }
    />
  );
}

export default function ConnectionsPage() {
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  // The open tab is kept in the address (/connections?tab=sent), so the dashboard can link to one tab
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TAB_KEYS.includes(searchParams.get('tab')) ? searchParams.get('tab') : 'received';
  const [connections, setConnections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setIsLoading(true);
    setError(null);
    connectionApi.list()
      .then((result) => setConnections(result.connections))
      .catch((requestError) => setError(getErrorMessage(requestError)))
      .finally(() => setIsLoading(false));
  }, []);
  useEffect(load, [load]);

  const runAction = async (id, action, successText) => {
    setBusyId(id);
    try {
      await action();
      message.success(successText);
      load();
    } catch (requestError) {
      message.error(getErrorMessage(requestError));
    } finally {
      setBusyId(null);
    }
  };

  const received = connections.filter((c) => c.status === 'pending' && c.direction === 'received');
  const sent = connections.filter((c) => c.direction === 'sent' && c.status !== 'accepted');
  const partners = connections.filter((c) => c.status === 'accepted');

  const renderList = (items, renderActions, emptyText) => (
    <List
      loading={isLoading}
      dataSource={items}
      locale={{ emptyText: <Empty description={emptyText} /> }}
      renderItem={(connection) => (
        <List.Item actions={renderActions(connection)} data-testid="connection-item">
          <PartnerLine connection={connection} />
        </List.Item>
      )}
    />
  );

  const tabs = [
    {
      key: 'received',
      label: <Badge count={received.length} offset={[10, 0]} size="small">Requests received</Badge>,
      children: renderList(received, (connection) => [
        <Button key="accept" type="primary" icon={<CheckOutlined />} loading={busyId === connection.id}
          onClick={() => runAction(connection.id, () => connectionApi.respond(connection.id, 'accepted'), `You are now partners with ${connection.partner.displayName}`)}>
          Accept
        </Button>,
        <Button key="decline" icon={<CloseOutlined />} disabled={busyId === connection.id}
          onClick={() => runAction(connection.id, () => connectionApi.respond(connection.id, 'declined'), 'Request declined')}>
          Decline
        </Button>,
      ], 'No request is waiting for your answer'),
    },
    {
      key: 'sent',
      label: `Requests sent (${sent.length})`,
      children: renderList(sent, (connection) => [
        connection.status === 'declined' ? <Tag key="status">Declined</Tag> : <Tag key="status" color="gold">Waiting</Tag>,
        <Popconfirm key="cancel" title={connection.status === 'declined' ? 'Remove this request?' : 'Cancel this request?'}
          onConfirm={() => runAction(connection.id, () => connectionApi.remove(connection.id), 'Request removed')}>
          <Button danger loading={busyId === connection.id}>{connection.status === 'declined' ? 'Remove' : 'Cancel'}</Button>
        </Popconfirm>,
      ], 'You have not sent any pending request'),
    },
    {
      key: 'partners',
      label: `Partners (${partners.length})`,
      children: renderList(partners, (connection) => [
        <Button key="chat" type="primary" icon={<MessageOutlined />} onClick={() => navigate(`/messages/${connection.id}`)}>Message</Button>,
        <Popconfirm key="remove" title="Remove this partner? Your conversation will be deleted."
          onConfirm={() => runAction(connection.id, () => connectionApi.remove(connection.id), 'Partner removed')}>
          <Button danger loading={busyId === connection.id}>Remove</Button>
        </Popconfirm>,
      ], 'No partner yet. Find one on the "Find partners" page.'),
    },
  ];

  return (
    <div className="page">
      <div className="page-title">
        <Typography.Title level={3}>Connections</Typography.Title>
      </div>
      {error && <PageError message={error} onRetry={load} />}
      <Card>
        <Tabs items={tabs} activeKey={activeTab} onChange={(key) => setSearchParams({ tab: key }, { replace: true })} />
      </Card>
    </div>
  );
}
