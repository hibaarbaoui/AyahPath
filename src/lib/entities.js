// A small Supabase-backed entity layer with a consistent list/filter/CRUD interface:
//   X.list({ sort, limit }) / X.filter(query, { sort, limit }) / X.get / X.create / X.update / X.delete / X.count
// It works with any Supabase client (browser client = RLS applies, server client = service role).

const TABLE_OVERRIDES = { User: "profiles" };

export const toTable = (name) =>
  TABLE_OVERRIDES[name] ?? name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();

const STATUS_BY_CODE = { "42501": 403, PGRST116: 404, "23505": 409, "23502": 400, "23514": 400, "42P01": 500 };

export const toError = (error) =>
  Object.assign(new Error(error.message || "Request failed"), {
    status: error.status ?? STATUS_BY_CODE[error.code] ?? 400,
    code: error.code,
    details: error.details,
  });

const unwrap = ({ data, error }) => {
  if (error) throw toError(error);
  return data;
};

// "-created_date" -> descending created_date
const parseSort = (sort) => {
  if (!sort || typeof sort !== "string") return null;
  const desc = sort.startsWith("-");
  return { column: desc ? sort.slice(1) : sort, ascending: !desc };
};

const OPS = { $in: "in", $ne: "neq", $gt: "gt", $gte: "gte", $lt: "lt", $lte: "lte" };

const applyFilters = (q, query = {}) => {
  for (const [key, val] of Object.entries(query || {})) {
    if (val && typeof val === "object" && !Array.isArray(val)) {
      for (const [op, v] of Object.entries(val)) {
        if (!OPS[op]) throw new Error(`Unsupported filter operator: ${op}`);
        q = q[OPS[op]](key, v);
      }
    } else if (val === null) {
      q = q.is(key, null);
    } else {
      q = q.eq(key, val);
    }
  }
  return q;
};

// Accepts { sort, limit, skip } or the older positional (sort, limit).
const options = (opts, legacyLimit) =>
  typeof opts === "string" ? { sort: opts, limit: legacyLimit } : { ...(opts || {}) };

export function makeEntity(supabase, name) {
  const table = toTable(name);
  const from = () => supabase.from(table);

  const run = async (query, opts) => {
    let q = applyFilters(from().select("*"), query);
    const sort = parseSort(opts.sort);
    if (sort) q = q.order(sort.column, { ascending: sort.ascending });
    if (opts.skip || opts.limit) {
      const start = opts.skip || 0;
      q = q.range(start, start + (opts.limit || 1000) - 1);
    }
    return unwrap(await q);
  };

  return {
    list: (opts, legacyLimit) => run({}, options(opts, legacyLimit)),
    filter: (query, opts, legacyLimit) => run(query, options(opts, legacyLimit)),
    get: async (id) => unwrap(await from().select("*").eq("id", id).single()),
    create: async (data) => unwrap(await from().insert(data).select().single()),
    bulkCreate: async (rows) => unwrap(await from().insert(rows).select()),
    update: async (id, data) => unwrap(await from().update(data).eq("id", id).select().single()),
    delete: async (id) => {
      unwrap(await from().delete().eq("id", id));
      return { success: true };
    },
    count: async (query = {}) => {
      const { count, error } = await applyFilters(from().select("*", { count: "exact", head: true }), query);
      if (error) throw toError(error);
      return count ?? 0;
    },
  };
}

// appClient.entities.Anything works without declaring each entity.
export const entitiesFor = (supabase, overrides = {}) =>
  new Proxy(
    {},
    {
      get: (_, name) => {
        if (typeof name !== "string") return undefined;
        return { ...makeEntity(supabase, name), ...(overrides[name] || {}) };
      },
    }
  );
