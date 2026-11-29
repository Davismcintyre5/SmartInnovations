import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useQueryState<T extends string = string>(key: string, fallback: T | null = null) {
  const [params, setParams] = useSearchParams();
  const value = (params.get(key) as T) ?? fallback;

  const setValue = useCallback((next: T | null) => {
    setParams((prev) => {
      const copy = new URLSearchParams(prev);
      if (next === null || next === '') copy.delete(key);
      else copy.set(key, next);
      return copy;
    }, { replace: true });
  }, [key, setParams]);

  return [value, setValue] as const;
}