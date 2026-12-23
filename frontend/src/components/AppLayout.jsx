/**
 * Main layout after login: side navigation (by role), top bar and page content.
 */
import { useEffect, useMemo, useState, Suspense } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import PageLoader from './PageLoader';
import { App as AntApp, Badge, Button, Drawer, Dropdown, Grid, Layout, Menu, Space, Typography } from 'antd';
import {
  BarChartOutlined, DashboardOutlined, FlagOutlined, GlobalOutlined, LogoutOutlined,
  MenuOutlined, MessageOutlined, SearchOutlined, TeamOutlined, UserOutlined,
} from '@ant-design/icons';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';
import useLiveCounts from '../hooks/useLiveCounts';

const USER_MENU = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/discover', icon: <SearchOutlined />, label: 'Find partners' },
  { key: '/connections', icon: <TeamOutlined />, label: 'Connections' },
  { key: '/messages', icon: <MessageOutlined />, label: 'Messages' },
  { key: '/profile', icon: <UserOutlined />, label: 'My profile' },
];

const ADMIN_MENU = [
  { key: '/admin', icon: <BarChartOutlined />, label: 'Overview' },
  { key: '/admin/users', icon: <TeamOutlined />, label: 'Users' },
  { key: '/admin/languages', icon: <GlobalOutlined />, label: 'Languages' },
  { key: '/admin/reports', icon: <FlagOutlined />, label: 'Reports' },
];

function Logo() {
  return (
    <Link to="/" className="logo">
      <img src="/logo.svg" alt="" width={32} height={32} />
      <span>LinguaLink</span>
    </Link>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { message, notification } = AntApp.useApp();
  const screens = Grid.useBreakpoint();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isLearner = user.role === 'user';
  const live = useLiveCounts(isLearner, {
    onNewMessages: (total) => {
      if (location.pathname.startsWith('/messages')) return; // the chat already shows it
      notification.info({
        key: 'new-message',
        message: 'New message',
        description: `You have ${total} unread message${total === 1 ? '' : 's'}.`,
        icon: <MessageOutlined style={{ color: '#4f46e5' }} />,
        btn: <Button type="primary" size="small" onClick={() => { notification.destroy('new-message'); navigate('/messages'); }}>Open messages</Button>,
        placement: 'bottomRight',
      });
    },
    onNewRequests: () => {
      notification.info({
        key: 'new-request',
        message: 'New partner request',
        description: 'Someone wants to practise with you.',
        icon: <TeamOutlined style={{ color: '#0ea5e9' }} />,
        btn: <Button size="small" onClick={() => { notification.destroy('new-request'); navigate('/connections'); }}>See requests</Button>,
        placement: 'bottomRight',
      });
    },
  });

  // Unread messages are shown in the browser tab title, e.g. "(2) LinguaLink"
  useEffect(() => {
    const base = 'LinguaLink - Language Exchange';
    document.title = isLearner && live.unreadMessages > 0 ? `(${live.unreadMessages}) ${base}` : base;
    return () => { document.title = base; };
  }, [isLearner, live.unreadMessages]);

  const menuItems = useMemo(() => {
    if (!isLearner) return ADMIN_MENU;
    const withBadge = (label, count) => (
      <span className="menu-label">{label}{count > 0 && <Badge count={count} size="small" className="menu-badge" />}</span>
    );
    return USER_MENU.map((item) => {
      if (item.key === '/messages') return { ...item, label: withBadge(item.label, live.unreadMessages) };
      if (item.key === '/connections') return { ...item, label: withBadge(item.label, live.pendingReceived) };
      return item;
    });
  }, [isLearner, live.unreadMessages, live.pendingReceived]);
  // Highlight the longest menu key that prefixes the current path
  const selectedKey = menuItems
    .map((item) => item.key)
    .filter((key) => location.pathname === key || location.pathname.startsWith(`${key}/`))
    .sort((a, b) => b.length - a.length)[0];

  const handleLogout = async () => {
    await logout().catch(() => null);
    message.success('You have been logged out');
    navigate('/login');
  };

  const menu = (
    <Menu
      mode="inline"
      selectedKeys={selectedKey ? [selectedKey] : []}
      items={menuItems}
      onClick={({ key }) => { navigate(key); setDrawerOpen(false); }}
      style={{ borderInlineEnd: 'none' }}
    />
  );
  const isDesktop = screens.lg;

  return (
    <Layout className="app-layout">
      {isDesktop && (
        <Layout.Sider width={230} theme="light" className="app-sider">
          <Logo />
          {menu}
        </Layout.Sider>
      )}
      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} placement="left" width={250} title={<Logo />}>
        {menu}
      </Drawer>
      <Layout>
        <Layout.Header className="app-header">
          {!isDesktop && <Button type="text" icon={<MenuOutlined />} onClick={() => setDrawerOpen(true)} aria-label="Open menu" />}
          <div style={{ flex: 1 }} />
          <Dropdown
            menu={{
              items: [
                ...(user.role === 'user' ? [{ key: 'profile', icon: <UserOutlined />, label: 'My profile' }] : []),
                { key: 'logout', icon: <LogoutOutlined />, label: 'Log out', danger: true },
              ],
              onClick: ({ key }) => (key === 'logout' ? handleLogout() : navigate('/profile')),
            }}
          >
            <Space className="user-chip" data-testid="user-menu">
              <UserAvatar id={user.id} name={user.displayName} size={32} />
              <span className="user-chip-text">
                <Typography.Text strong>{user.displayName}</Typography.Text>
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {user.role === 'admin' ? 'Administrator' : 'Learner'}
                </Typography.Text>
              </span>
            </Space>
          </Dropdown>
        </Layout.Header>
        <Layout.Content className="app-content">
          <Suspense fallback={<PageLoader />}>
            <Outlet context={{ live }} />
          </Suspense>
        </Layout.Content>
      </Layout>
    </Layout>
  );
}
