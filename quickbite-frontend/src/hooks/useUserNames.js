import { useEffect, useState } from 'react';
import { getAdminNames } from '../api/userService';

export default function useUserNames(ids) {
  const [names, setNames] = useState({});
  const key = [...ids].sort().join(',');

  useEffect(() => {
    if (!key) return;
    getAdminNames(key.split(','))
      .then((response) => setNames(response.data))
      .catch(() => setNames({}));
  }, [key]);

  return names;
}