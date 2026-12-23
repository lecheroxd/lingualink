/**
 * Shows the connection state with a user, or a button that sends a partner
 * request with an optional introduction message.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App as AntApp, Button, Input, Modal, Tag } from 'antd';
import { MessageOutlined, UserAddOutlined } from '@ant-design/icons';
import { connectionApi } from '../api/services';
import { getErrorMessage } from '../api/client';

export default function ConnectButton({ partner, connection, onChange, block = false }) {
  const { message } = AntApp.useApp();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [introMessage, setIntroMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  if (connection?.status === 'accepted') {
    return (
      <Button icon={<MessageOutlined />} block={block} onClick={() => navigate(`/messages/${connection.id}`)}>
        Message
      </Button>
    );
  }
  if (connection?.status === 'pending') {
    return <Tag color="gold">{connection.direction === 'sent' ? 'Request sent' : 'Wants to connect'}</Tag>;
  }
  if (connection?.status === 'declined') {
    return <Tag>Declined</Tag>;
  }

  const sendRequest = async () => {
    setIsSending(true);
    try {
      const result = await connectionApi.send(partner.id, introMessage.trim() || undefined);
      message.success(`Request sent to ${partner.displayName}`);
      setIsOpen(false);
      setIntroMessage('');
      onChange?.(result.connection);
    } catch (error) {
      message.error(getErrorMessage(error));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <Button type="primary" icon={<UserAddOutlined />} block={block} onClick={() => setIsOpen(true)}>
        Connect
      </Button>
      <Modal
        title={`Send a request to ${partner.displayName}`}
        open={isOpen}
        okText="Send request"
        confirmLoading={isSending}
        onOk={sendRequest}
        onCancel={() => setIsOpen(false)}
      >
        <p>Introduce yourself and suggest how you would like to practise (optional).</p>
        <Input.TextArea
          rows={3}
          maxLength={300}
          showCount
          value={introMessage}
          onChange={(event) => setIntroMessage(event.target.value)}
          placeholder="Hi! I can help you with Arabic if you help me with English."
        />
      </Modal>
    </>
  );
}
