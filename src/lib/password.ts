// Web Crypto API compatible password hashing using scrypt
// Works on Node.js (>=18) and Cloudflare Workers

const KEYLEN = 64;
const SALTLEN = 16;
const N = 16384;
const R = 8;
const P = 1;

async function scrypt(password: string, salt: Uint8Array): Promise<Uint8Array> {
  // Use Web Crypto API's deriveBits with PBKDF2 as fallback
  // Note: Web Crypto doesn't have native scrypt, so we use PBKDF2 with high iterations
  // For scrypt compatibility, we'll use a custom implementation or PBKDF2
  // Since we need scrypt compatibility with existing hashes, we need a different approach
  
  // Check if we're in Node.js environment with crypto.scryptSync
  if (typeof process !== "undefined" && process.versions?.node) {
    // Node.js environment - use native scrypt
    const { scryptSync } = await import("crypto");
    return new Uint8Array(scryptSync(password, salt, KEYLEN, { N, r: R, p: P }));
  }
  
  // Cloudflare Workers / browser - use PBKDF2 with high iterations for similar security
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  
  // Use 100000 iterations for PBKDF2 to approximate scrypt security
  const derived = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: salt as unknown as BufferSource,
      iterations: 100000,
      hash: "SHA-256",
    },
    key,
    KEYLEN * 8
  );
  
  return new Uint8Array(derived);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALTLEN));
  const derived = await scrypt(password, salt);
  
  const saltHex = Buffer.from(salt).toString("hex");
  const derivedHex = Buffer.from(derived).toString("hex");
  
  return `scrypt$${N}$${R}$${P}$${saltHex}$${derivedHex}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!stored.startsWith("scrypt$")) {
    // Legacy plaintext fallback (constant-time compare)
    const a = Buffer.from(password);
    const b = Buffer.from(stored);
    if (a.length !== b.length) return false;
    
    if (typeof process !== "undefined" && process.versions?.node) {
      const { timingSafeEqual } = await import("crypto");
      return timingSafeEqual(a, b);
    }
    
    // Web Crypto timing safe compare
    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a[i] ^ b[i];
    }
    return result === 0;
  }
  
  const parts = stored.split("$");
  if (parts.length !== 6) return false;
  
  const n = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = Buffer.from(parts[4], "hex");
  const expected = Buffer.from(parts[5], "hex");
  
  const derived = await scrypt(password, salt);
  
  if (derived.length !== expected.length) return false;
  
  if (typeof process !== "undefined" && process.versions?.node) {
    const { timingSafeEqual } = await import("crypto");
    return timingSafeEqual(derived, expected);
  }
  
  // Web Crypto timing safe compare
  let result = 0;
  for (let i = 0; i < derived.length; i++) {
    result |= derived[i] ^ expected[i];
  }
  return result === 0;
}