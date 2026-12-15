import { sql } from "./db";

export const DAILY_QUERIES_PER_VIEWER = 200;
export const DAILY_QUERIES_APP_WIDE = 500;

export class BudgetExhausted extends Error {
  constructor() {
    super("daily search budget used");
  }
}

/** Counts one paid search query against a per-viewer and an app-wide daily limit kept in the database. */
export async function spendSearchQuery(viewer: string): Promise<void> {
  const mine = await sql<{ queries: number }>(
    `insert into search_usage (day, viewer, queries) values (current_date, $1, 1)
     on conflict (day, viewer) do update set queries = search_usage.queries + 1
     returning queries`,
    [viewer],
  );
  if (Number(mine[0]?.queries ?? 0) > DAILY_QUERIES_PER_VIEWER) throw new BudgetExhausted();

  const total = await sql<{ total: number | string | null }>(
    "select coalesce(sum(queries), 0) as total from search_usage where day = current_date",
  );
  if (Number(total[0]?.total ?? 0) > DAILY_QUERIES_APP_WIDE) throw new BudgetExhausted();
}

export function withBudget<T extends (query: string) => Promise<unknown>>(
  search: T,
  viewer: string,
): { search: T; exhausted: () => boolean } {
  let exhausted = false;
  const wrapped = (async (query: string) => {
    try {
      await spendSearchQuery(viewer);
    } catch (error) {
      if (error instanceof BudgetExhausted) exhausted = true;
      throw error;
    }
    return search(query);
  }) as T;
  return { search: wrapped, exhausted: () => exhausted };
}
