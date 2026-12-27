export function getPaginationOptions(query: { page?: number; limit?: number }) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.max(1, Math.min(500, Number(query.limit) || 50));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}
