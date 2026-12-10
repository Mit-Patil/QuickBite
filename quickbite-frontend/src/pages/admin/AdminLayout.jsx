import AppShell from '../../components/AppShell';

const LINKS = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: '📊' },
  { to: '/admin/rider-history', label: 'Rider history', icon: '🏍️' },
  { to: '/admin/users', label: 'Users', icon: '👥' },
  { to: '/admin/restaurants', label: 'Restaurants', icon: '🍽️' }
];

function AdminLayout() {
  return <AppShell links={LINKS} roleLabel="Admin" />;
}

export default AdminLayout;