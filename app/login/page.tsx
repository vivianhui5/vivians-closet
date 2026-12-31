import { safeNext } from "@/lib/auth";

export const metadata = { title: "Vivian's Closet" };

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  return (
    <main className="login">
      <form method="post" action="/api/login">
        <div className="logo">VIVIAN&apos;S CLOSET</div>
        <input type="hidden" name="next" value={safeNext(next)} />
        <label className="field">
          <input type="password" name="password" placeholder="Password" autoFocus autoComplete="current-password" required />
        </label>
        {error && <span className="err">That&apos;s not it. Try again.</span>}
        <button className="btn" type="submit">
          Enter
        </button>
      </form>
    </main>
  );
}
