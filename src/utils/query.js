export const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const getPagination = ({ page = 1, limit = 10 } = {}) => {
  const currentPage = Number(page);
  const perPage = Number(limit);
  return {
    page: currentPage,
    limit: perPage,
    skip: (currentPage - 1) * perPage
  };
};

export const paginatedResponse = ({ items, totalItems, page, limit }) => ({
  items,
  pagination: {
    totalItems,
    totalPages: Math.ceil(totalItems / limit) || 1,
    currentPage: page,
    limit
  }
});

export const normalizeSort = (sort, allowed = []) => {
  const raw = sort || '-createdAt';
  const field = raw.startsWith('-') ? raw.slice(1) : raw;
  if (!allowed.includes(field)) return '-createdAt';
  return raw;
};
