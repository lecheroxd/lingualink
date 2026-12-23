/**
 * Spinner shown while a lazily loaded page is being downloaded.
 */
import { Spin } from 'antd';

export default function PageLoader() {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 64 }}>
      <Spin size="large" />
    </div>
  );
}
