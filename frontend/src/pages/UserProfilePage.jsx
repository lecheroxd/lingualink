/**
 * Public profile of another user, with match details and actions.
 */
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button, Card, Col, Descriptions, Progress, Row, Skeleton, Space, Tag, Typography } from 'antd';
import { ArrowLeftOutlined, FlagOutlined } from '@ant-design/icons';
import { profileApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { MATCH_LABELS, formatDate } from '../utils/format';
import UserAvatar from '../components/UserAvatar';
import LanguageTags from '../components/LanguageTags';
import ConnectButton from '../components/ConnectButton';
import ReportUserModal from '../components/ReportUserModal';
import PageError from '../components/PageError';

export default function UserProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);
  const [isReportOpen, setIsReportOpen] = useState(false);

  const load = useCallback(() => {
    setError(null);
    profileApi.getUser(id).then(setProfile).catch((requestError) => setError(getErrorMessage(requestError)));
  }, [id]);
  useEffect(load, [load]);

  // location.key is 'default' when this profile is the first page opened in the app
  // (for example from a shared link): there is no page to go back to, so open Discover.
  const goBack = () => (location.key === 'default' ? navigate('/discover') : navigate(-1));

  if (error) return <div className="page"><PageError message={error} onRetry={load} /></div>;
  if (!profile) return <div className="page"><Card><Skeleton avatar active paragraph={{ rows: 4 }} /></Card></div>;

  const { user, match, connection } = profile;
  const native = user.languages.filter((language) => language.type === 'native');
  const learning = user.languages.filter((language) => language.type === 'learning');
  const label = MATCH_LABELS[match.matchType];

  return (
    <div className="page">
      <Button type="link" icon={<ArrowLeftOutlined />} onClick={goBack} style={{ paddingLeft: 0 }}>Back</Button>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={16}>
          <Card>
            <div className="profile-head">
              <UserAvatar id={user.id} name={user.displayName} size={80} />
              <div style={{ flex: 1 }}>
                <Typography.Title level={3} style={{ margin: 0 }}>{user.displayName}</Typography.Title>
                <Typography.Text type="secondary">{user.country || 'Unknown country'} · member since {formatDate(user.createdAt)}</Typography.Text>
              </div>
              <Space wrap>
                <ConnectButton partner={user} connection={connection} onChange={load} />
                <Button icon={<FlagOutlined />} danger onClick={() => setIsReportOpen(true)}>Report</Button>
              </Space>
            </div>
            <Typography.Title level={5} style={{ marginTop: 24 }}>About</Typography.Title>
            <Typography.Paragraph>{user.bio || 'This user has not written an introduction yet.'}</Typography.Paragraph>
            <Typography.Title level={5}>Languages</Typography.Title>
            <LanguageTags native={native} learning={learning} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card title="Compatibility with you">
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <Progress type="dashboard" percent={match.score} format={(value) => `${value}/100`} />
              <div>{label ? <Tag color={label.color}>{label.text}</Tag> : <Tag>No language overlap</Tag>}</div>
            </div>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="Can teach you">{match.canTeachYou.join(', ') || '-'}</Descriptions.Item>
              <Descriptions.Item label="Wants to learn your language">{match.wantsYourLanguage.join(', ') || '-'}</Descriptions.Item>
            </Descriptions>
          </Card>
        </Col>
      </Row>
      <ReportUserModal user={user} open={isReportOpen} onClose={() => setIsReportOpen(false)} />
    </div>
  );
}
