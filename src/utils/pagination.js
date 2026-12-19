const getPagination = (query = {}) => {
  const requested = query.page !== undefined || query.limit !== undefined;
  const page = Math.max(Number.parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(Number.parseInt(query.limit, 10) || 20, 1),
    100
  );

  return {
    requested,
    page,
    limit,
    skip: (page - 1) * limit,
  };
};

const buildPagination = (total, page, limit) => ({
  page,
  limit,
  total,
  pages: Math.max(Math.ceil(total / limit), 1),
  hasNextPage: page * limit < total,
  hasPreviousPage: page > 1,
});

const escapeRegex = (value = "") =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = {
  getPagination,
  buildPagination,
  escapeRegex,
};
