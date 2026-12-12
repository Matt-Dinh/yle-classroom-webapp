import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";

it("snapshots live WAL data and restores only authenticated archives to new files", () => {
  const tempRoot = realpathSync(tmpdir());
  const fixture = mkdtempSync(join(tempRoot, "yle-test-backup-"));
  const dataDir = join(fixture, "live");
  const backupDir = join(fixture, "backup");
  const source = join(dataDir, "app.db");
  mkdirSync(dataDir);
  mkdirSync(backupDir);
  const active = new DatabaseSync(source);
  const key = "12".repeat(32);

  function run(args: string[], overrides: Record<string, string> = {}) {
    return spawnSync(process.execPath, ["scripts/sqlite-backup.mjs", ...args], {
      encoding: "utf8",
      timeout: 5000,
      env: { ...process.env, SQLITE_DB_PATH: source, SQLITE_BACKUP_DIR: backupDir, SQLITE_BACKUP_KEY: key, ...overrides },
    });
  }

  try {
    active.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA wal_autocheckpoint = 0;
      CREATE TABLE classes (name TEXT);
      CREATE TABLE staff_profiles (id TEXT);
      CREATE TABLE lesson_plans (title TEXT, worksheet_json TEXT);
      INSERT INTO classes VALUES ('Lớp mẫu');
      INSERT INTO lesson_plans VALUES ('Bài gốc', '{"answer":"Đáp án mẫu"}'), ('Bản nhân', '{}');
    `);

    const failure = run(["backup"], { SQLITE_BACKUP_DIR: join(fixture, "missing") });
    expect(failure.status).toBe(1);
    expect(failure.stderr).toMatch(/ERROR/);
    expect(readdirSync(backupDir)).toEqual([]);

    const backup = run(["backup"]);
    expect(backup.status, backup.stderr).toBe(0);
    const archives = readdirSync(backupDir);
    expect(archives).toEqual([expect.stringMatching(/\.db\.enc$/)]);
    const archive = join(backupDir, archives[0]);
    const encrypted = readFileSync(archive);
    expect(encrypted.includes(Buffer.from("Đáp án mẫu"))).toBe(false);

    const restoredPath = join(dataDir, "restored.db");
    const recovery = run(["restore", archive, restoredPath]);
    expect(recovery.status, recovery.stderr).toBe(0);
    const recovered = new DatabaseSync(restoredPath, { readOnly: true });
    try {
      expect(recovered.prepare("SELECT name FROM classes").get()?.name).toBe("Lớp mẫu");
      expect(recovered.prepare("SELECT title, worksheet_json FROM lesson_plans ORDER BY rowid").all())
        .toEqual(active.prepare("SELECT title, worksheet_json FROM lesson_plans ORDER BY rowid").all());
    } finally {
      recovered.close();
    }

    expect(run(["restore", archive, source]).status).toBe(1);
    const wrongKeyPath = join(dataDir, "wrong-key.db");
    expect(run(["restore", archive, wrongKeyPath], { SQLITE_BACKUP_KEY: "34".repeat(32) }).status).toBe(1);
    expect(existsSync(wrongKeyPath)).toBe(false);

    encrypted[encrypted.length - 1] ^= 1;
    const damaged = join(backupDir, "damaged.db.enc");
    writeFileSync(damaged, encrypted);
    const damagedPath = join(dataDir, "damaged.db");
    expect(run(["restore", damaged, damagedPath]).status).toBe(1);
    expect(existsSync(damagedPath)).toBe(false);
    expect(readdirSync(dataDir).some((name) => name.endsWith(".part"))).toBe(false);
  } finally {
    active.close();
    const checked = realpathSync(fixture);
    if (dirname(checked) === tempRoot && basename(checked).startsWith("yle-test-backup-")) rmSync(checked, { recursive: true, force: true });
  }
}, 20_000);
