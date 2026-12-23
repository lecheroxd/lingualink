/**
 * Chat between accepted partners. New messages are fetched every 4 seconds
 * (polling); there is no WebSocket in this version.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { App as AntApp, Badge, Button, Card, Dropdown, Empty, Grid, Input, List, Spin, Typography } from 'antd';
import { ArrowLeftOutlined, MoreOutlined, SendOutlined } from '@ant-design/icons';
import { connectionApi, messageApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, fromNow } from '../utils/format';
import UserAvatar from '../components/UserAvatar';
import PageError from '../components/PageError';

const POLL_INTERVAL_MS = 4000;

function ConversationList({ conversations, activeId, onSelect }) {
  return (
    <List
      dataSource={conversations}
      locale={{ emptyText: <Empty description={<span>No partner yet. <Link to="/discover">Find one</Link></span>} /> }}
      renderItem={(conversation) => (
        <List.Item
          className={`conversation ${conversation.id === activeId ? 'conversation-active' : ''}`}
          onClick={() => onSelect(conversation.id)}
        >
          <List.Item.Meta
            avatar={<Badge count={conversation.unreadCount} size="small"><UserAvatar id={conversation.partner.id} name={conversation.partner.displayName} /></Badge>}
            title={conversation.partner.displayName}
            description={<Typography.Text type="secondary" ellipsis style={{ maxWidth: 180 }}>{conversation.lastMessage?.content || 'Say hello!'}</Typography.Text>}
          />
          <Typography.Text type="secondary" style={{ fontSize: 11 }}>{fromNow(conversation.lastMessage?.createdAt)}</Typography.Text>
        </List.Item>
      )}
    />
  );
}

function ChatWindow({ conversation, onBack, onMessagesChanged }) {
  const { user } = useAuth();
  const { message, modal } = AntApp.useApp();
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  const loadMessages = useCallback(async (showLoading) => {
    if (showLoading) setIsLoading(true);
    try {
      const result = await messageApi.list(conversation.id);
      setMessages(result.messages);
      setError(null);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setIsLoading(false);
    }
  }, [conversation.id]);

  useEffect(() => {
    loadMessages(true).then(onMessagesChanged);
    const timer = setInterval(() => loadMessages(false), POLL_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [loadMessages, onMessagesChanged]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  const submit = async () => {
    const content = draft.trim();
    if (!content) return;
    setIsSending(true);
    try {
      if (editingId) {
        await messageApi.edit(editingId, content);
        setEditingId(null);
      } else {
        await messageApi.send(conversation.id, content);
      }
      setDraft('');
      await loadMessages(false);
      onMessagesChanged();
    } catch (requestError) {
      message.error(getErrorMessage(requestError));
    } finally {
      setIsSending(false);
    }
  };

  const startEditing = (chatMessage) => {
    setEditingId(chatMessage.id);
    setDraft(chatMessage.content);
  };

  const deleteMessage = (chatMessage) => {
    modal.confirm({
      title: 'Delete this message?',
      okText: 'Delete',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await messageApi.remove(chatMessage.id);
          await loadMessages(false);
          onMessagesChanged();
        } catch (requestError) {
          message.error(getErrorMessage(requestError));
        }
      },
    });
  };

  return (
    <div className="chat">
      <div className="chat-header">
        {onBack && <Button type="text" icon={<ArrowLeftOutlined />} onClick={onBack} aria-label="Back to conversations" />}
        <UserAvatar id={conversation.partner.id} name={conversation.partner.displayName} />
        <div>
          <Link to={`/users/${conversation.partner.id}`}><Typography.Text strong>{conversation.partner.displayName}</Typography.Text></Link>
          <div className="muted" style={{ fontSize: 12 }}>
            speaks {conversation.partner.nativeLanguages.join(', ')} · learning {conversation.partner.learningLanguages.join(', ')}
          </div>
        </div>
      </div>
      <div className="chat-body" data-testid="chat-body">
        {isLoading && <div className="center-box"><Spin /></div>}
        {error && <PageError message={error} onRetry={() => loadMessages(true)} />}
        {!isLoading && messages.length === 0 && <Empty description="No messages yet. Introduce yourself!" />}
        {messages.map((chatMessage) => {
          const isMine = chatMessage.senderId === user.id;
          return (
            <div key={chatMessage.id} className={`bubble-row ${isMine ? 'mine' : ''}`}>
              <div className="bubble" data-testid="chat-message">
                <div>{chatMessage.content}</div>
                <div className="bubble-meta">
                  {formatDateTime(chatMessage.createdAt)}{chatMessage.isEdited ? ' · edited' : ''}
                </div>
              </div>
              {isMine && (
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: [{ key: 'edit', label: 'Edit' }, { key: 'delete', label: 'Delete', danger: true }],
                    onClick: ({ key }) => (key === 'edit' ? startEditing(chatMessage) : deleteMessage(chatMessage)),
                  }}
                >
                  <Button type="text" size="small" icon={<MoreOutlined />} aria-label="Message options" />
                </Dropdown>
              )}
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <div className="chat-input">
        {editingId && (
          <div className="editing-banner">
            Editing message · <Button type="link" size="small" onClick={() => { setEditingId(null); setDraft(''); }}>Cancel</Button>
          </div>
        )}
        <div style={{ display: 'flex', gap: 8 }}>
          <Input.TextArea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onPressEnter={(event) => { if (!event.shiftKey) { event.preventDefault(); submit(); } }}
            autoSize={{ minRows: 1, maxRows: 4 }}
            maxLength={1000}
            placeholder="Write a message… (Enter to send, Shift+Enter for a new line)"
            aria-label="Message"
          />
          <Button type="primary" icon={<SendOutlined />} onClick={submit} loading={isSending} disabled={!draft.trim()}>
            {editingId ? 'Save' : 'Send'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  const { connectionId } = useParams();
  const navigate = useNavigate();
  const screens = Grid.useBreakpoint();
  const [conversations, setConversations] = useState(null);
  const [error, setError] = useState(null);

  const loadConversations = useCallback(() => {
    connectionApi.list({ status: 'accepted' })
      .then((result) => { setConversations(result.connections); setError(null); })
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);
  useEffect(loadConversations, [loadConversations]);

  const activeId = Number(connectionId) || null;
  const active = conversations?.find((conversation) => conversation.id === activeId);
  const isNarrow = !screens.md;

  if (error && !conversations) return <div className="page"><PageError message={error} onRetry={loadConversations} /></div>;
  if (!conversations) return <div className="page center-box"><Spin size="large" /></div>;

  const showList = !isNarrow || !active;
  const showChat = !isNarrow || active;

  return (
    <div className="page">
      <div className="page-title"><Typography.Title level={3}>Messages</Typography.Title></div>
      <Card className="messages-card" styles={{ body: { padding: 0 } }}>
        <div className="messages-layout">
          {showList && (
            <div className="conversation-list">
              <ConversationList conversations={conversations} activeId={activeId} onSelect={(id) => navigate(`/messages/${id}`)} />
            </div>
          )}
          {showChat && (
            <div className="chat-panel">
              {active ? (
                <ChatWindow
                  key={active.id}
                  conversation={active}
                  onBack={isNarrow ? () => navigate('/messages') : null}
                  onMessagesChanged={loadConversations}
                />
              ) : (
                <div className="center-box"><Empty description={activeId ? 'Conversation not found' : 'Select a conversation'} /></div>
              )}
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
