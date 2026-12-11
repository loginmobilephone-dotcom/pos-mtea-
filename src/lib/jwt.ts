// Web Crypto API compatible JWT implementation
// Works on Node.js (>=18) and Cloudflare Workers

const JWT_SECRET = process.env.JWT_SECRET || "m-tea-pos-secret-change-in-production";

async function getKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(JWT_SECRET);
  return crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signToken(payload: object): Promise<string> {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const payloadWithExp = { ...(payload as object), exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7 };
  const body = Buffer.from(JSON.stringify(payloadWithExp)).toString("base64url");
  const signingInput = `${header}.${body}`;

  const key = await getKey();
  const encoder = new TextEncoder();
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(signingInput));
  const sigB64 = Buffer.from(signature).toString("base64url");

  return `${signingInput}.${sigB64}`;
}

export async function verifyToken(token: string): Promise<object | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerB64, bodyB64, sigB64] = parts;
    const signingInput = `${headerB64}.${bodyB64}`;

    const key = await getKey();
    const encoder = new TextEncoder();
    const sigBuf = Buffer.from(sigB64, "base64url");
    const isValid = await crypto.subtle.verify("HMAC", key, sigBuf, encoder.encode(signingInput));

    if (!isValid) return null;

    const payload = JSON.parse(Buffer.from(bodyB64, "base64url").toString("utf8")) as { exp?: number };
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}