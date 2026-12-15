import usePagedHistory from '../hooks/usePagedHistory';
import { currentMonthKey } from '../utils/format';
import Input from './Input';
import Notice from './Notice';
import ErrorMessage from './ErrorMessage';
import Pagination from './Pagination';
import Tabs from './Tabs';
import DataTable from './DataTable';
import styles from './HistoryView.module.css';

function HistoryView({ fetchHistory, tabs, columns, rowKey, renderSummary, refreshKey = 0, pageSize }) {
  const { month, page, status, data, loading, error, setMonth, setPage, setStatus } =
    usePagedHistory(fetchHistory, { pageSize, refreshKey });
  const summary = data?.summary;
  const activeTab = tabs.find((tab) => tab.key === status);

  return (
    <div>
      <div className={styles.month}>
        <Input
          label="Month"
          name="history-month"
          type="month"
          value={month}
          max={currentMonthKey()}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
        />
      </div>

      {summary && renderSummary(summary)}

      <Tabs
        tabs={tabs.map((tab) => ({
          key: tab.key,
          label: `${tab.label}${summary && tab.count ? ` (${tab.count(summary)})` : ''}`,
        }))}
        active={status}
        onChange={setStatus}
        ariaLabel="Filter orders"
      />

      <ErrorMessage message={error} />

      {loading && !data && <p className={styles.loading}>Loading...</p>}
      {data && !loading && data.items.length === 0 && (
        <Notice>{activeTab?.empty ?? 'Nothing in this month.'}</Notice>
      )}
      {data && data.items.length > 0 && (
        <DataTable columns={columns} rows={data.items} rowKey={rowKey} />
      )}

      <Pagination page={page} totalPages={data?.totalPages ?? 0} onPageChange={setPage} disabled={loading} />
    </div>
  );
}

export default HistoryView;