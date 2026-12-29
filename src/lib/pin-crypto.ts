/**
 * Salted SHA-256 PIN hashing using the browser's Web Crypto API.
 * Never stores plaintext PINs in Supabase or localStorage.
 */

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateSalt(): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  return Math.random().toString(36).slice(2, 14);
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest("SHA-256", data);
    return toHex(hash);
  }
  // Minimal deterministic fallback for non-HTTPS local preview
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export async function hashPin(pin: string): Promise<string> {
  const salt = generateSalt();
  const digest = await sha256Hex(`${salt}:${pin.trim()}`);
  return `v1:${salt}:${digest}`;
}

export async function verifyPin(
  pin: string,
  storedHash: string | null
): Promise<boolean> {
  if (!storedHash) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const [, salt, expected] = parts;
  const actual = await sha256Hex(`${salt}:${pin.trim()}`);
  return actual === expected;
}
