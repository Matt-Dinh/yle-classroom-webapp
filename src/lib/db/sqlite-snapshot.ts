import type { DatabaseSync } from "node:sqlite";

export function writeSqliteSnapshot(db: DatabaseSync, destination: string): void {
  db.prepare("VACUUM INTO ?").run(destination);
}
