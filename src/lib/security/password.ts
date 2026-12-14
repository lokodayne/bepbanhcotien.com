import crypto from "node:crypto";

type Argon2SyncFn = (
  algorithm: "argon2id",
  options: {
    message: string | Buffer;
    nonce: Buffer;
    parallelism: number;
    tagLength: number;
    memory: number;
    passes: number;
  }
) => Buffer;

const argon2Sync = (crypto as unknown as { argon2Sync: Argon2SyncFn }).argon2Sync;

const ARGON2_MEMORY = 19456;
const ARGON2_PASSES = 2;
const ARGON2_PARALLELISM = 1;
const ARGON2_TAG_LENGTH = 32;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const derived = argon2Sync("argon2id", {
    message: password,
    nonce: salt,
    parallelism: ARGON2_PARALLELISM,
    tagLength: ARGON2_TAG_LENGTH,
    memory: ARGON2_MEMORY,
    passes: ARGON2_PASSES,
  });
  return `$argon2id$v=19$m=${ARGON2_MEMORY},t=${ARGON2_PASSES},p=${ARGON2_PARALLELISM}$${salt.toString("base64")}$${derived.toString("base64")}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split("$");
    if (parts.length !== 6 || parts[1] !== "argon2id") {
      return false;
    }
    const paramsPart = parts[3];
    const salt = Buffer.from(parts[4], "base64");
    const expected = Buffer.from(parts[5], "base64");

    const params = Object.fromEntries(
      paramsPart.split(",").map((kv) => {
        const [k, v] = kv.split("=");
        return [k, Number(v)];
      })
    );

    const derived = argon2Sync("argon2id", {
      message: password,
      nonce: salt,
      parallelism: params.p || ARGON2_PARALLELISM,
      tagLength: expected.length,
      memory: params.m || ARGON2_MEMORY,
      passes: params.t || ARGON2_PASSES,
    });

    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("hex");
}

export function hashToken(rawToken: string): string {
  const secret = process.env.AUTH_SECRET || "bepbanh_fallback_dev_secret";
  return crypto.createHmac("sha256", secret).update(rawToken).digest("hex");
}
