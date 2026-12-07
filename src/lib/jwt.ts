import crypto from "crypto";

const JWT_SECRET = process.env.JWT_SECRET || "m-tea-pos-secret-change-in-production";

export function signToken(payload: object): string {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signingInput = `${header}.${body}`;
  const signature = crypto
    .createHmac("sha256", JWT_SECRET)
    .update(signingInput)
    .digest("base64url");
  return `${signingInput}.${Buffer.from(signature).toString("base64url")}`;
}

export function verifyToken(token: string): object | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [headerB64, bodyB64, sigB64] = parts;
    const signingInput = `${headerB64}.${bodyB64}`;
    const expectedSig = crypto
      .createHmac("sha256", JWT_SECRET)
      .update(signingInput)
      .digest("base64url");
    if (sigB64 !== Buffer.from(expectedSig).toString("base64url")) return null;
    const payload = JSON.parse(Buffer.from(bodyB64, "base64url").toString("utf8"));
    return payload;
  } catch {
    return null;
  }
}
