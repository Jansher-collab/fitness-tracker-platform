import { useState } from 'react';

export function usePagination(initialPage: number = 1, initialLimit: number = 10) {
  const [page, setPage] = useState<number>(initialPage);
  const [limit, setLimit] = useState<number>(initialLimit);

  return {
    page,
    limit,
    setPage,
    setLimit,
    nextPage: () => setPage((p) => p + 1),
    prevPage: () => setPage((p) => Math.max(1, p - 1)),
  };
}
