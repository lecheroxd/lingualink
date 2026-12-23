/**
 * Form used to report a user to the administrators.
 */
import { useState } from 'react';
import { App as AntApp, Form, Input, Modal, Select } from 'antd';
import { reportApi } from '../api/services';
import { getErrorMessage } from '../api/client';
import { REPORT_REASONS } from '../utils/format';

export default function ReportUserModal({ user, open, onClose }) {
  const { message } = AntApp.useApp();
  const [form] = Form.useForm();
  const [isSending, setIsSending] = useState(false);

  const submit = async () => {
    const values = await form.validateFields();
    setIsSending(true);
    try {
      await reportApi.create({ reportedUserId: user.id, ...values });
      message.success('Thank you. An administrator will review your report.');
      form.resetFields();
      onClose();
    } catch (error) {
      message.error(getErrorMessage(error));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Modal title={`Report ${user.displayName}`} open={open} onOk={submit} onCancel={onClose} okText="Send report" okButtonProps={{ danger: true }} confirmLoading={isSending}>
      <Form form={form} layout="vertical">
        <Form.Item name="reason" label="Reason" rules={[{ required: true, message: 'Select a reason' }]}>
          <Select options={REPORT_REASONS} placeholder="Select a reason" />
        </Form.Item>
        <Form.Item name="details" label="Details" rules={[{ max: 500 }]}>
          <Input.TextArea rows={3} placeholder="Describe what happened (optional)" />
        </Form.Item>
      </Form>
    </Modal>
  );
}
