import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, Col, Row, Skeleton, Statistic, Typography } from 'antd';
import { CommentOutlined, FlagOutlined, GlobalOutlined, StopOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { adminApi } from '../../api/services';
import { getErrorMessage } from '../../api/client';
import PageError from '../../components/PageError';
import LanguageBarChart from '../../components/LanguageBarChart';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(() => {
    setError(null);
    adminApi.stats().then(setStats).catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);
  useEffect(load, [load]);

  const cards = stats && [
    { title: 'Registered learners', value: stats.totals.users, icon: <UserOutlined />, link: '/admin/users' },
    { title: 'Blocked accounts', value: stats.totals.blockedUsers, icon: <StopOutlined />, link: '/admin/users' },
    { title: 'Active partnerships', value: stats.totals.acceptedConnections, icon: <TeamOutlined /> },
    { title: 'Pending requests', value: stats.totals.pendingConnections, icon: <TeamOutlined /> },
    { title: 'Messages sent', value: stats.totals.messages, icon: <CommentOutlined /> },
    { title: 'Open reports', value: stats.totals.openReports, icon: <FlagOutlined />, link: '/admin/reports' },
  ];

  return (
    <div className="page">
      <div className="page-title">
        <div>
          <Typography.Title level={3}>Platform overview</Typography.Title>
          <Typography.Text type="secondary">Key numbers about LinguaLink users and activity.</Typography.Text>
        </div>
      </div>
      {error && <PageError message={error} onRetry={load} />}
      <Row gutter={[16, 16]}>
        {(cards || Array.from({ length: 6 }, () => null)).map((card, index) => (
          <Col xs={12} md={8} xl={4} key={card?.title || index}>
            <Card className="stat-card">
              {card ? (
                card.link
                  ? <Link to={card.link}><Statistic title={card.title} value={card.value} prefix={card.icon} /></Link>
                  : <Statistic title={card.title} value={card.value} prefix={card.icon} />
              ) : <Skeleton active paragraph={false} />}
            </Card>
          </Col>
        ))}
      </Row>
      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} xl={16}>
          <Card title="Most popular languages">
            {stats ? <LanguageBarChart data={stats.languagePopularity} /> : <Skeleton active />}
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title="Language catalogue" extra={<Link to="/admin/languages">Manage</Link>}>
            {stats ? (
              <Statistic value={stats.totals.languages} suffix="languages available" prefix={<GlobalOutlined />} />
            ) : <Skeleton active paragraph={false} />}
          </Card>
        </Col>
      </Row>
    </div>
  );
}
