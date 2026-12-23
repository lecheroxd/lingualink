import { Alert, Button } from 'antd';

/** Error box with a retry button, used when a page cannot load its data. */
export default function PageError({ message, onRetry }) {
  return (
    <Alert
      type="error"
      showIcon
      message="Could not load data"
      description={message}
      action={onRetry && <Button size="small" onClick={onRetry}>Retry</Button>}
    />
  );
}
