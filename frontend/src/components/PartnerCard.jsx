/**
 * Card summarising a potential partner and why they match.
 */
import { Link } from 'react-router-dom';
import { Button, Card, Progress, Space, Tag, Tooltip, Typography } from 'antd';
import { EnvironmentOutlined } from '@ant-design/icons';
import { MATCH_LABELS } from '../utils/format';
import LanguageTags from './LanguageTags';
import UserAvatar from './UserAvatar';
import ConnectButton from './ConnectButton';

export default function PartnerCard({ partner, onConnectionChange }) {
  const label = MATCH_LABELS[partner.match.matchType];
  return (
    <Card className="partner-card" data-testid="partner-card">
      <div className="partner-card-head">
        <UserAvatar id={partner.id} name={partner.displayName} size={52} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <Link to={`/users/${partner.id}`} className="partner-name">{partner.displayName}</Link>
          <div className="muted"><EnvironmentOutlined /> {partner.country || 'Unknown country'}</div>
        </div>
        {/* The circle only shows a number, so the tooltip says what it means */}
        <Tooltip title={`Match score: ${partner.match.score}/100`}>
          <Progress
            type="circle"
            percent={partner.match.score}
            size={48}
            format={(value) => `${value}`}
            aria-label={`Match score ${partner.match.score} out of 100`}
          />
        </Tooltip>
      </div>
      {/* label is undefined when matchType is null: show no tag instead of crashing the page */}
      {label && <Tag color={label.color} style={{ marginBottom: 8 }}>{label.text}</Tag>}
      <LanguageTags native={partner.native} learning={partner.learning} />
      <Typography.Paragraph type="secondary" ellipsis={{ rows: 2 }} className="partner-bio">
        {partner.bio || 'No introduction yet.'}
      </Typography.Paragraph>
      <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
        <Link to={`/users/${partner.id}`}><Button>View profile</Button></Link>
        <ConnectButton partner={partner} connection={partner.connection} onChange={(connection) => onConnectionChange?.(partner.id, connection)} />
      </Space>
    </Card>
  );
}
