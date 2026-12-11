import usePagedList from '../../hooks/usePagedList';
import useUserNames from '../../hooks/useUserNames';
import { getAdminRestaurants } from '../../api/orderService';
import { formatDateTime } from '../../utils/format';
import SearchForm from '../../components/SearchForm';
import DataTable from '../../components/DataTable';
import Notice from '../../components/Notice';
import ErrorMessage from '../../components/ErrorMessage';
import Pagination from '../../components/Pagination';
import Badge from '../../components/Badge';
import styles from './Admin.module.css';

const TYPE_LABEL = { RESTAURANT: 'Restaurant', CLOUD_KITCHEN: 'Cloud kitchen' };

function statusLabel(r) {
  if (!r.active) return 'Inactive';
  return r.open ? 'Open' : 'Closed';
}

const STATUS_VARIANT = { Open: 'success', Closed: 'warning', Inactive: 'danger' };

function RestaurantsPage() {
  const { filters, page, data, loading, error, setFilter, setPage } = usePagedList(
    getAdminRestaurants,
    { pageSize: 10, initialFilters: { q: '' } }
  );

  const ownerIds = [...new Set((data?.items ?? []).map((r) => r.ownerId))];
  const ownerNames = useUserNames(ownerIds);

  const columns = [
    { header: 'Restaurant', render: (r) => r.name },
    { header: 'Owner', render: (r) => ownerNames[r.ownerId] ?? '-' },
    { header: 'City', render: (r) => r.city },
    { header: 'Cuisine', render: (r) => r.cuisineType || '-' },
    { header: 'Type', render: (r) => TYPE_LABEL[r.restaurantType] ?? r.restaurantType },
    { header: 'Status', render: (r) => {
      const label = statusLabel(r);
      return <Badge variant={STATUS_VARIANT[label]}>{label}</Badge>;
    } },
    { header: 'Orders', render: (r) => r.orders },
    { header: 'Delivered', render: (r) => r.delivered },
    { header: 'Added', render: (r) => formatDateTime(r.createdAt) },
  ];

  const emptyText = filters.q
    ? `No restaurants match "${filters.q}".`
    : 'No restaurants yet.';

  return (
    <div>
      <h1>Restaurants</h1>

      <SearchForm
        label="Search name or city"
        name="restaurant-search"
        activeQuery={filters.q}
        onSearch={(q) => setFilter('q', q)}
        disabled={loading}
      />

      <ErrorMessage message={error} />

      {loading && !data && <p>Loading restaurants...</p>}
      {data && !loading && data.items.length === 0 && <Notice>{emptyText}</Notice>}

      {data && data.items.length > 0 && (
        <>
          <p>{data.totalElements} restaurant{data.totalElements === 1 ? '' : 's'}</p>
          <DataTable columns={columns} rows={data.items} rowKey={(r) => r.id} />
        </>
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 0} onPageChange={setPage} disabled={loading} />
    </div>
  );
}

export default RestaurantsPage;