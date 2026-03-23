import { scryptSync, timingSafeEqual } from "node:crypto";
import { getEnv } from "@/lib/env";

function verifyPasswordHash(password: string, configuredHash: string) {
  const [algorithm, salt, storedHash] = configuredHash.split(":");

  if (algorithm !== "scrypt" || !salt || !storedHash) {
    return false;
  }

  const derivedKey = scryptSync(password, salt, 64);
  const expectedKey = Buffer.from(storedHash, "hex");

  if (derivedKey.byteLength !== expectedKey.byteLength) {
    return false;
  }

  return timingSafeEqual(derivedKey, expectedKey);
}

export function isAdminUsername(username: string) {
  return username === getEnv().ADMIN_USERNAME;
}

export function isDisplayUsername(username: string) {
  return username === getEnv().DISPLAY_USERNAME;
}

export async function verifyAdminPassword(password: string) {
  return verifyPasswordHash(password, getEnv().ADMIN_PASSWORD_HASH);
}

export async function verifyDisplayPassword(password: string) {
  return verifyPasswordHash(password, getEnv().DISPLAY_PASSWORD_HASH);
}
