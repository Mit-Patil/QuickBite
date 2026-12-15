import usePagedList from '../../hooks/usePagedList';
import { getAdminUsers } from '../../api/userService';
import { changeUserStatus } from '../../api/adminActions';
import { useAuth } from '../../auth/AuthContext';
import { formatDateTime } from '../../utils/format';
import SearchForm from '../../components/SearchForm';
import Tabs from '../../components/Tabs';
import DataTable from '../../components/DataTable';
import Badge from '../../components/Badge';
import ConfirmButton from '../../components/ConfirmButton';
import Notice from '../../components/Notice';
import ErrorMessage from '../../components/ErrorMessage';
import Pagination from '../../components/Pagination';
import styles from './Admin.module.css';

const ROLE_TABS = [
  { key: '', label: 'All' },
  { key: 'CUSTOMER', label: 'Customers' },
  { key: 'RESTAURANT_OWNER', label: 'Restaurant owners' },
  { key: 'DELIVERY_PARTNER', label: 'Riders' },
  { key: 'ADMIN', label: 'Admins' },
];

const ROLE_LABEL = {
  CUSTOMER: 'Customer',
  RESTAURANT_OWNER: 'Restaurant owner',
  DELIVERY_PARTNER: 'Rider',
  ADMIN: 'Admin',
};

const ROLE_VARIANT = {
  ADMIN: 'accent',
  CUSTOMER: 'info',
  RESTAURANT_OWNER: 'warning',
  DELIVERY_PARTNER: 'success',
};

function statusMessage(u) {
  const owner = u.role === 'RESTAURANT_OWNER';
  if (u.active) {
    return `${u.fullName} will no longer be able to sign in.${owner ? ' All of their restaurants will be suspended and disappear from customer listings.' : ''}`;
  }
  return `${u.fullName} will be able to sign in again.${owner ? ' Their restaurants will be restored.' : ''}`;
}

function UsersPage() {
  const { user: me } = useAuth();
  const { filters, page, data, loading, error, setFilter, setPage, refresh } = usePagedList(
    getAdminUsers,
    { pageSize: 10, initialFilters: { role: '', q: '' } }
  );

  const canManage = (u) => u.role !== 'ADMIN' && u.email !== me?.email;

  const columns = [
    { header: 'Name', render: (u) => u.fullName },
    { header: 'Email', render: (u) => u.email },
    { header: 'Phone', render: (u) => u.phone || '-' },
    { header: 'Role', render: (u) => (
      <Badge variant={ROLE_VARIANT[u.role] ?? 'neutral'}>{ROLE_LABEL[u.role] ?? u.role}</Badge>
    ) },
    { header: 'Status', render: (u) => (
      <Badge variant={u.active ? 'success' : 'danger'}>{u.active ? 'Active' : 'Deactivated'}</Badge>
    ) },
    { header: 'Joined', render: (u) => formatDateTime(u.createdAt) },
    { header: 'Actions', render: (u) => (canManage(u) ? (
      <ConfirmButton
        label={u.active ? 'Deactivate' : 'Activate'}
        loadingText="Saving..."
        title={u.active ? 'Deactivate account?' : 'Activate account?'}
        confirmText={statusMessage(u)}
        danger={u.active}
        action={() => changeUserStatus(u, !u.active)}
        onDone={refresh}
      />
    ) : '—') },
  ];

  const emptyText = filters.q
    ? `No users match "${filters.q}".`
    : 'No users in this role.';

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Users</h1>

      <SearchForm
        label="Search name or email"
        name="user-search"
        activeQuery={filters.q}
        onSearch={(q) => setFilter('q', q)}
        disabled={loading}
      />

      <Tabs
        tabs={ROLE_TABS}
        active={filters.role}
        onChange={(role) => setFilter('role', role)}
        ariaLabel="Filter by role"
      />

      <ErrorMessage message={error} />

      {loading && !data && <p className={styles.meta}>Loading users...</p>}
      {data && !loading && data.items.length === 0 && <Notice>{emptyText}</Notice>}

      {data && data.items.length > 0 && (
        <>
          <p className={styles.meta}>{data.totalElements} user{data.totalElements === 1 ? '' : 's'}</p>
          <DataTable columns={columns} rows={data.items} rowKey={(u) => u.id} />
        </>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 0} onPageChange={setPage} disabled={loading} />
    </div>
  );
}

export default UsersPage;