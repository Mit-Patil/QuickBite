import { useEffect, useState } from 'react';

// useState that survives a reload (and a logout/login) within the same browser tab
export default function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = sessionStorage.getItem(key);
      return stored === null ? initialValue : JSON.parse(stored);
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch {
      // storage unavailable (private mode): the value just is not remembered
    }
  }, [key, value]);

  return [value, setValue];
}