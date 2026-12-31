import { NextResponse } from "next/server";
import { appPassword, COOKIE, ONE_YEAR, safeNext, sessionToken } from "@/lib/auth";

export async function POST(req: Request) {
  const form = await req.formData();
  const next = safeNext(form.get("next"));
  if (form.get("password") !== appPassword()) {
    const back = new URL("/login", req.url);
    back.searchParams.set("error", "1");
    if (next !== "/") back.searchParams.set("next", next);
    return NextResponse.redirect(back, 303);
  }
  const res = NextResponse.redirect(new URL(next, req.url), 303);
  res.cookies.set(COOKIE, await sessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: ONE_YEAR,
    path: "/",
  });
  return res;
}
