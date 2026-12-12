import crypto from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";

const scryptAsync = promisify(crypto.scrypt);

export type StaffRole = "teacher" | "ta";

export interface StaffSession {
  kind: "staff";
  userId: string;
  email: string;
  fullName: string;
  role: StaffRole;
  exp: number;
}

export interface StudentSession {
  kind: "student";
  studentId: string;
  classId: string;
  classSlug: string;
  fullName: string;
  exp: number;
}

export const STAFF_COOKIE_NAME = "yle_staff_session";
export const STUDENT_COOKIE_NAME = "yle_student_session";

declare global {
  var __yleEphemeralSecret: string | undefined;
}

function getSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 32) return envSecret;

  if (process.env.VERCEL === "1") {
    throw new Error("SESSION_SECRET (min 32 chars) must be configured in production deployment.");
  }

  // Generate an unguessable per-process secret rather than using a hardcoded string
  if (!globalThis.__yleEphemeralSecret) {
    globalThis.__yleEphemeralSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalThis.__yleEphemeralSecret;
}

function deriveDomainKey(domain: "staff" | "student"): Buffer {
  return crypto.createHmac("sha256", getSessionSecret()).update(`yle-domain:${domain}`).digest();
}

export function generateParentToken(): string {
  return crypto.randomBytes(16).toString("base64url").slice(0, 21);
}

export function hashSecret(plain: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plain, salt, 32).toString("hex");
  return `${salt}:${derived}`;
}

export function verifySecret(plain: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(plain, salt, 32);
  const expected = Buffer.from(keyHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export async function verifySecretAsync(plain: string, storedHash: string): Promise<boolean> {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = (await scryptAsync(plain, salt, 32)) as Buffer;
  const expected = Buffer.from(keyHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function signToken<T extends { kind: "staff" | "student"; exp: number }>(payload: T): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const key = deriveDomainKey(payload.kind);
  const sig = crypto.createHmac("sha256", key).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyToken<T extends { kind: "staff" | "student"; exp: number }>(
  token: string | undefined,
  expectedKind: T["kind"]
): T | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const key = deriveDomainKey(expectedKind);
  const expectedSig = crypto.createHmac("sha256", key).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as T;
    if (
      !parsed ||
      parsed.kind !== expectedKind ||
      typeof parsed.exp !== "number" ||
      Date.now() > parsed.exp
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function shouldUseSecureCookie(): boolean {
  if (process.env.COOKIE_SECURE === "false") return false;
  if (process.env.VERCEL === "1") return true;
  const url = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return url.startsWith("https://");
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const store = await cookies();
  const parsed = verifyToken<StaffSession>(store.get(STAFF_COOKIE_NAME)?.value, "staff");
  if (!parsed) return null;
  if (parsed.role !== "teacher" && parsed.role !== "ta") return null;
  if (typeof parsed.userId !== "string" || !parsed.userId) return null;
  return parsed;
}

export async function setStaffSession(session: Omit<StaffSession, "kind" | "exp">): Promise<void> {
  const store = await cookies();
  const full: StaffSession = {
    kind: "staff",
    ...session,
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  };
  store.set(STAFF_COOKIE_NAME, signToken(full), {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearStaffSession(): Promise<void> {
  const store = await cookies();
  store.delete(STAFF_COOKIE_NAME);
}

export async function getStudentSession(): Promise<StudentSession | null> {
  const store = await cookies();
  const parsed = verifyToken<StudentSession>(store.get(STUDENT_COOKIE_NAME)?.value, "student");
  if (!parsed || typeof parsed.studentId !== "string" || !parsed.studentId) return null;
  return parsed;
}

export async function setStudentSession(session: Omit<StudentSession, "kind" | "exp">): Promise<void> {
  const store = await cookies();
  const full: StudentSession = {
    kind: "student",
    ...session,
    exp: Date.now() + 1000 * 60 * 60 * 12,
  };
  store.set(STUDENT_COOKIE_NAME, signToken(full), {
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

export async function clearStudentSession(): Promise<void> {
  const store = await cookies();
  store.delete(STUDENT_COOKIE_NAME);
}

// === Bounded in-memory rate limiter for PIN & Staff Login ===
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const MAX_BUCKETS = 2000;

function checkBucket(key: string, maxAttempts: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.delete(key);
    return { allowed: true, retryAfterSec: 0 };
  }
  if (entry.count >= maxAttempts) {
    return { allowed: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }
  return { allowed: true, retryAfterSec: 0 };
}

function recordBucketFailure(key: string, windowMs: number): void {
  const now = Date.now();
  if (rateBuckets.size >= MAX_BUCKETS) {
    for (const [k, v] of rateBuckets.entries()) {
      if (now > v.resetAt) rateBuckets.delete(k);
    }
    if (rateBuckets.size >= MAX_BUCKETS) {
      const oldest = rateBuckets.keys().next().value;
      if (oldest) rateBuckets.delete(oldest);
    }
  }
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
  } else {
    entry.count += 1;
  }
}

export function checkPinRateLimit(studentId: string): { allowed: boolean; retryAfterSec: number } {
  return checkBucket(`pin:${studentId}`, 5);
}

export function recordPinFailure(studentId: string): void {
  recordBucketFailure(`pin:${studentId}`, 10 * 60 * 1000);
}

export function resetPinAttempts(studentId: string): void {
  rateBuckets.delete(`pin:${studentId}`);
}

export function checkStaffLoginRateLimit(emailKey: string): { allowed: boolean; retryAfterSec: number } {
  return checkBucket(`staff:${emailKey.toLowerCase().trim()}`, 6);
}

export function recordStaffLoginFailure(emailKey: string): void {
  recordBucketFailure(`staff:${emailKey.toLowerCase().trim()}`, 10 * 60 * 1000);
}

export function resetStaffLoginAttempts(emailKey: string): void {
  rateBuckets.delete(`staff:${emailKey.toLowerCase().trim()}`);
}
