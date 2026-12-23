import { Avatar } from 'antd';
import { avatarColor, initials } from '../utils/format';

/** Coloured avatar with the user's initials. */
export default function UserAvatar({ id, name, size = 40 }) {
  return (
    <Avatar size={size} style={{ backgroundColor: avatarColor(id), flexShrink: 0 }}>
      {initials(name)}
    </Avatar>
  );
}
