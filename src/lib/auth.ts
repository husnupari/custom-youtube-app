import { cookies } from "next/headers";

const SESSION_COOKIE = "admin_session";
// Simple token: HMAC would be better for production, but bcrypt is overkill for MVP.
// The session value is a constant secret — if the server restarts the session is still valid.
// For revocation, clear the cookie.
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET ?? "dev-session-secret";

function makeToken(): string {
  // Not cryptographically signed, but the secret is server-only — fine for MVP.
  return Buffer.from(`authenticated:${SESSION_SECRET}`).toString("base64");
}

function validToken(token: string): boolean {
  return token === makeToken();
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  return !!token && validToken(token);
}

export function getSessionToken(): string {
  return makeToken();
}

export const SESSION_COOKIE_NAME = SESSION_COOKIE;
