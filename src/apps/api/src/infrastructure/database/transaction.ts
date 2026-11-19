import { PostgresJsDatabase } from 'drizzle-orm/postgres-js';

export async function withTransaction<T>(
  db: PostgresJsDatabase,
  fn: (tx: PostgresJsDatabase) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => fn(tx as unknown as PostgresJsDatabase));
}
