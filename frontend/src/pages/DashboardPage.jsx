import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Button, Card, Col, Empty, Row, Skeleton, Statistic, Typography } from 'antd';
import { BulbOutlined, ClockCircleOutlined, MailOutlined, SendOutlined, TeamOutlined } from '@ant-design/icons';
import { EXCHANGE_TIPS, timeOfDayGreeting, tipOfTheDay } from '../utils/tips';
import { GREETINGS } from '../utils/greetings';
import { useAuth } from '../context/AuthContext';
import { partnerApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import PageError from '../components/PageError';
import PartnerCard from '../components/PartnerCard';
import LanguageTags from '../components/LanguageTags';

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState(null);
  const [tipIndex, setTipIndex] = useState(tipOfTheDay);

  const load = useCallback(() => {
    setError(null);
    partnerApi.dashboard().then(setDashboard).catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);
  useEffect(load, [load]);

  // Reload the cards when the layout's live polling sees new messages or requests
  const live = useOutletContext()?.live;
  const liveKey = live ? `${live.unreadMessages}/${live.pendingReceived}` : '';
  const firstLiveKey = useRef(null);
  useEffect(() => {
    if (!liveKey) return;
    if (firstLiveKey.current === null) { firstLiveKey.current = liveKey; return; }
    partnerApi.dashboard().then(setDashboard).catch(() => null);
  }, [liveKey]);

  const native = user.languages.filter((language) => language.type === 'native');
  const learning = user.languages.filter((language) => language.type === 'learning');

  // "Hello" in each language the learner is studying (only the languages we have a greeting for)
  const learningGreetings = learning
    .map((language) => GREETINGS.find((greeting) => language.name.toLowerCase().startsWith(greeting.language.toLowerCase())))
    .filter(Boolean);

  const statCards = dashboard && [
    { title: 'Exchange partners', value: dashboard.stats.partners, icon: <TeamOutlined />, link: '/connections?tab=partners' },
    { title: 'Requests to answer', value: dashboard.stats.pendingReceived, icon: <ClockCircleOutlined />, link: '/connections?tab=received' },
    { title: 'Requests sent', value: dashboard.stats.pendingSent, icon: <SendOutlined />, link: '/connections?tab=sent' },
    { title: 'Unread messages', value: dashboard.stats.unreadMessages, icon: <MailOutlined />, link: '/messages' },
  ];

  return (
    <div className="page">
      <div className="page-title">
        <div>
          <Typography.Title level={3}>{timeOfDayGreeting()}, {user.displayName.split(' ')[0]} 👋</Typography.Title>
          <Typography.Text type="secondary">Here is what is happening with your language exchanges.</Typography.Text>
        </div>
        <Link to="/discover"><Button type="primary">Find partners</Button></Link>
      </div>

      {error && <PageError message={error} onRetry={load} />}

      <Row gutter={[16, 16]}>
        {(statCards || Array.from({ length: 4 }, () => null)).map((card, index) => (
          <Col xs={12} lg={6} key={card?.title || index}>
            <Card className="stat-card">
              {card ? (
                <Link to={card.link}>
                  <Statistic title={card.title} value={card.value} prefix={card.icon} />
                </Link>
              ) : <Skeleton active paragraph={false} />}
            </Card>
          </Col>
        ))}
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={8}>
          <Card title="My languages" extra={<Link to="/profile">Edit</Link>}>
            <LanguageTags native={native} learning={learning} />
            {learningGreetings.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 6 }}>Say hello in the languages you learn:</Typography.Text>
                {learningGreetings.map((greeting) => (
                  <span className="greeting-chip" key={greeting.language} dir={greeting.dir} title={greeting.language}>{greeting.text}</span>
                ))}
              </div>
            )}
          </Card>
          <Card
            className="tip-card"
            style={{ marginTop: 16 }}
            title={<span><BulbOutlined style={{ color: '#f59e0b' }} /> Exchange tip</span>}
            extra={<Button type="link" size="small" onClick={() => setTipIndex((index) => (index + 1) % EXCHANGE_TIPS.length)}>Next tip</Button>}
          >
            <div className="tip-text" key={tipIndex} data-testid="exchange-tip">{EXCHANGE_TIPS[tipIndex]}</div>
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card title="Suggested partners" extra={<Link to="/discover">See all</Link>}>
            {!dashboard && !error && <Skeleton active />}
            {dashboard && dashboard.suggestions.length === 0 && (
              <Empty description="No new suggestions. Try adding another language to your profile." />
            )}
            <Row gutter={[12, 12]}>
              {dashboard?.suggestions.map((partner) => (
                <Col xs={24} md={12} key={partner.id}>
                  <PartnerCard partner={partner} onConnectionChange={load} />
                </Col>
              ))}
            </Row>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
