// A single shared password (APP_PASSWORD, "password" by default). Logging in stores a cookie
// holding a hash of it for a year, so you stay signed in. Simple on purpose: one person, one password.
export const COOKIE = "closet_session";
export const ONE_YEAR = 60 * 60 * 24 * 365;

export const appPassword = () => process.env.APP_PASSWORD || "password";

export async function sessionToken(password = appPassword()) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`vivians-closet:${password}`));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Only send people back to paths on this site.
export const safeNext = (next: unknown) =>
  typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/";
