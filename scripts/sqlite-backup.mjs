import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { appendFile, link, lstat, mkdtemp, open, realpath, rename, rm, rmdir, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pipeline } from "node:stream/promises";
import { writeSqliteSnapshot } from "../src/lib/db/sqlite-snapshot.ts";

const magic = Buffer.from("YLEBK001");
const ivBytes = 12;
const tagBytes = 16;
const headerBytes = magic.length + ivBytes;

function readBackupKey() {
  const key = process.env.SQLITE_BACKUP_KEY?.trim();
  if (!key || !/^[a-f\d]{64}$/i.test(key)) {
    throw new Error("SQLITE_BACKUP_KEY phải gồm 64 ký tự thập lục phân ngẫu nhiên.");
  }
  return Buffer.from(key, "hex");
}

function sourcePath() {
  const configured = process.env.SQLITE_DB_PATH?.trim();
  if (!configured || configured === ":memory:") {
    throw new Error("Hãy đặt SQLITE_DB_PATH thành đường dẫn đến tệp SQLite đang dùng.");
  }
  return resolve(configured);
}

function verifySnapshot(path) {
  const db = new DatabaseSync(path, { readOnly: true });
  try {
    const tables = db.prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name IN ('staff_profiles', 'classes')").all();
    if (tables.length !== 2) throw new Error("Tệp SQLite không có cấu trúc cơ sở dữ liệu YLE Classroom.");
    const result = db.prepare("PRAGMA quick_check").all();
    if (result.length !== 1 || result[0].quick_check !== "ok") throw new Error("Tệp SQLite không qua kiểm tra toàn vẹn.");
  } finally {
    db.close();
  }
}

async function encryptSnapshot(source, destination, key) {
  const iv = randomBytes(ivBytes);
  const header = Buffer.concat([magic, iv]);
  const cipher = createCipheriv("aes-256-gcm", key, iv, { authTagLength: tagBytes });
  cipher.setAAD(header);
  await writeFile(destination, header, { flag: "wx", mode: 0o600 });
  await pipeline(createReadStream(source), cipher, createWriteStream(destination, { flags: "a" }));
  await appendFile(destination, cipher.getAuthTag(), { flush: true });
}

async function decryptSnapshot(source, destination, key) {
  const file = await open(source, "r");
  try {
    const snapshot = await file.stat();
    if (!snapshot.isFile() || snapshot.size <= headerBytes + tagBytes) {
      throw new Error("Tệp sao lưu không đủ dữ liệu.");
    }
    const header = Buffer.alloc(headerBytes);
    const tag = Buffer.alloc(tagBytes);
    const readHeader = await file.read(header, 0, header.length, 0);
    const readTag = await file.read(tag, 0, tag.length, snapshot.size - tagBytes);
    if (readHeader.bytesRead !== headerBytes || readTag.bytesRead !== tagBytes || !header.subarray(0, magic.length).equals(magic)) {
      throw new Error("Tệp sao lưu không đúng định dạng YLE Classroom.");
    }
    const decipher = createDecipheriv("aes-256-gcm", key, header.subarray(magic.length), { authTagLength: tagBytes });
    decipher.setAAD(header);
    decipher.setAuthTag(tag);
    const encrypted = file.createReadStream({ start: headerBytes, end: snapshot.size - tagBytes - 1, autoClose: false });
    await pipeline(encrypted, decipher, createWriteStream(destination, { flags: "wx", mode: 0o600, flush: true }));
  } finally {
    await file.close();
  }
}

async function backup(key) {
  const configured = process.env.SQLITE_BACKUP_DIR?.trim();
  if (!configured || !isAbsolute(configured)) throw new Error("Hãy đặt SQLITE_BACKUP_DIR thành đường dẫn tuyệt đối tới thư mục sao lưu hiện có.");
  const target = await realpath(configured);
  if (!(await stat(target)).isDirectory()) throw new Error("SQLITE_BACKUP_DIR phải trỏ tới một thư mục.");
  const source = await realpath(sourcePath());
  const location = relative(dirname(source), target);
  if (!location || (!isAbsolute(location) && !location.startsWith(`..${sep}`) && location !== "..")) {
    throw new Error("Hãy đặt thư mục sao lưu bên ngoài thư mục đang chứa cơ sở dữ liệu.");
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const destination = join(target, `yle-backup-${stamp}-${randomUUID()}.db.enc`);
  const scratch = await mkdtemp(join(tmpdir(), "yle-snapshot-"));
  const sourceSnapshot = join(scratch, "snapshot.db");
  const staged = join(target, `.${basename(destination)}.part`);

  try {
    const db = new DatabaseSync(source, { readOnly: true });
    try {
      db.exec("PRAGMA busy_timeout = 5000; PRAGMA synchronous = FULL;");
      writeSqliteSnapshot(db, sourceSnapshot);
    } finally {
      db.close();
    }
    verifySnapshot(sourceSnapshot);
    await encryptSnapshot(sourceSnapshot, staged, key);
    await rename(staged, destination);
    console.log(`[sqlite-backup] ${new Date().toISOString()} OK ${destination}`);
  } finally {
    await rm(staged, { force: true });
    await rm(sourceSnapshot, { force: true });
    await rmdir(scratch);
  }
}

async function assertUnusedPath(path) {
  try {
    await lstat(path);
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }
  throw new Error(`Đường dẫn đã tồn tại: ${path}`);
}

async function restore(source, destination, key) {
  const target = join(await realpath(dirname(resolve(destination))), basename(destination));
  for (const suffix of ["", "-wal", "-shm", "-journal"]) await assertUnusedPath(`${target}${suffix}`);
  const staged = join(dirname(target), `.yle-restore-${randomUUID()}.part`);
  try {
    await decryptSnapshot(source, staged, key);
    verifySnapshot(staged);
    // The destination must stay new, even if another task creates it during verification.
    await link(staged, target);
    console.log(`[sqlite-restore] ${new Date().toISOString()} OK ${target}`);
  } finally {
    await rm(staged, { force: true });
  }
}

try {
  const [mode, source, destination, ...extra] = process.argv.slice(2);
  if (mode === "backup" && !source) {
    await backup(readBackupKey());
  } else if (mode === "restore" && source && destination && extra.length === 0) {
    await restore(source, destination, readBackupKey());
  } else {
    throw new Error("Dùng npm run backup:sqlite hoặc npm run restore:sqlite -- <bản-sao.db.enc> <tệp-mới.db>.");
  }
} catch (error) {
  console.error(`[sqlite-backup] ${new Date().toISOString()} ERROR ${error.message}`);
  process.exitCode = 1;
}
