import { useEffect, useRef, useState } from 'react';
import useRequestGuard from './useRequestGuard';

const DEFAULT_PAGE_SIZE = 10;

export default function usePagedList(
  fetchList,
  { pageSize = DEFAULT_PAGE_SIZE, initialFilters = {} } = {}
) {
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const guard = useRequestGuard();
  const fetchRef = useRef(fetchList);

  useEffect(() => {
    fetchRef.current = fetchList;
  });

  useEffect(() => {
    const token = guard.start();
    setLoading(true);
    setError('');
    fetchRef.current({ ...filters, page, size: pageSize })
      .then((response) => {
        if (guard.isCurrent(token)) setData(response.data);
      })
      .catch((err) => {
        if (guard.isCurrent(token)) {
          setData(null);
          setError(err.message);
        }
      })
      .finally(() => {
        if (guard.isCurrent(token)) setLoading(false);
      });
    return () => guard.invalidate();
  }, [filters, page, pageSize, version]);

  function setFilter(name, value) {
    setFilters((previous) => ({ ...previous, [name]: value }));
    setPage(0);
  }

  function refresh() {
    setVersion((v) => v + 1);
  }

  return { filters, page, data, loading, error, setFilter, setPage, refresh };
}