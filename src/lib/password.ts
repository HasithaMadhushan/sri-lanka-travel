import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const derive = promisify(scrypt);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const digest = await derive(password, salt, 64) as Buffer;
  return `${salt}:${digest.toString("hex")}`;
}

export async function verifyPassword(password: string, stored?: string) {
  const [salt, digest] = (stored || "").split(":");
  const valid = /^[0-9a-f]{32}$/.test(salt || "") && /^[0-9a-f]{128}$/.test(digest || "");
  const expected = valid ? Buffer.from(digest, "hex") : Buffer.alloc(64);
  const actual = await derive(password, valid ? salt : "00000000000000000000000000000000", 64) as Buffer;
  return timingSafeEqual(actual, expected) && valid;
}
