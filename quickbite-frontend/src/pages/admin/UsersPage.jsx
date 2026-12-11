import usePagedList from '../../hooks/usePagedList';
import { getAdminUsers } from '../../api/userService';
import { formatDateTime } from '../../utils/format';
import SearchForm from '../../components/SearchForm';
import DataTable from '../../components/DataTable';
import Notice from '../../components/Notice';
import ErrorMessage from '../../components/ErrorMessage';
import Pagination from '../../components/Pagination';
import Tabs from '../../components/Tabs';
import Badge from '../../components/Badge';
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

const COLUMNS = [
  { header: 'Name', render: (u) => u.fullName },
  { header: 'Email', render: (u) => u.email },
  { header: 'Phone', render: (u) => u.phone || '-' },
  { header: 'Role', render: (u) => (
    <Badge variant={ROLE_VARIANT[u.role] ?? 'neutral'}>{ROLE_LABEL[u.role] ?? u.role}</Badge>
  ) },
  { header: 'Joined', render: (u) => formatDateTime(u.createdAt) },
];

function UsersPage() {
  const { filters, page, data, loading, error, setFilter, setPage } = usePagedList(
    getAdminUsers,
    { pageSize: 10, initialFilters: { role: '', q: '' } }
  );

  const emptyText = filters.q
    ? `No users match "${filters.q}".`
    : 'No users in this role.';

  return (
    <div>
      <h1>Users</h1>

      <SearchForm
        label="Search name or email"
        name="user-search"
        activeQuery={filters.q}
        onSearch={(q) => setFilter('q', q)}
        disabled={loading}
      />

      <Tabs tabs={ROLE_TABS} active={filters.role} onChange={(role) => setFilter('role', role)} ariaLabel="Filter by role" />

      <ErrorMessage message={error} />

      {loading && !data && <p>Loading users...</p>}
      {data && !loading && data.items.length === 0 && <Notice>{emptyText}</Notice>}

      {data && data.items.length > 0 && (
        <>
          <p>{data.totalElements} user{data.totalElements === 1 ? '' : 's'}</p>
          <DataTable columns={COLUMNS} rows={data.items} rowKey={(u) => u.id} />
        </>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 0} onPageChange={setPage} disabled={loading} />
    </div>
  );
}

export default UsersPage;