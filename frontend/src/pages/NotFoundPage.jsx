import { Link } from 'react-router-dom';
import { Button, Result } from 'antd';

export default function NotFoundPage() {
  return (
    <div className="center-screen">
      <Result status="404" title="Page not found" subTitle="The page you are looking for does not exist."
        extra={<Link to="/"><Button type="primary">Back to home</Button></Link>} />
    </div>
  );
}
