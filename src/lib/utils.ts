import { randomBytes } from "crypto";

/** Generate a URL-safe random token for transfer access */
export function generateAccessToken(length = 12): string {
  return randomBytes(length)
    .toString("base64url")
    .slice(0, length);
}

/** Generate a unique storage key for a file */
export function generateStorageKey(transferId: string, fileName: string): string {
  const timestamp = Date.now();
  const random = randomBytes(4).toString("hex");
  const sanitized = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `transfers/${transferId}/${timestamp}-${random}-${sanitized}`;
}

/** Maximum total upload size in bytes (200MB) */
export const MAX_TOTAL_SIZE = 200 * 1024 * 1024;

/** Maximum number of files per transfer */
export const MAX_FILES = 10;

/** Guest expiration in minutes */
export const GUEST_EXPIRY_MINUTES = 10;

/** Authenticated user expiration in hours */
export const USER_EXPIRY_HOURS = 24;

/** Calculate expiration date */
export function getExpiryDate(isGuest: boolean): Date {
  const now = new Date();
  if (isGuest) {
    return new Date(now.getTime() + GUEST_EXPIRY_MINUTES * 60 * 1000);
  }
  return new Date(now.getTime() + USER_EXPIRY_HOURS * 60 * 60 * 1000);
}

/** Format file size for display */
export function formatFileSize(bytes: number | bigint): string {
  const b = Number(bytes);
  if (b === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(b) / Math.log(k));
  return `${parseFloat((b / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/** Format remaining time */
export function formatTimeRemaining(expiresAt: Date): string {
  const now = new Date();
  const diff = new Date(expiresAt).getTime() - now.getTime();
  if (diff <= 0) return "Expired";

  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) return `${hours}h ${minutes % 60}m remaining`;
  return `${minutes}m remaining`;
}
