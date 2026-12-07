import { NextResponse } from "next/server";
import { cmsCookie, cmsIsConfigured, createCmsToken, verifyCmsLogin } from "@/lib/auth";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your CMS email and password." }, { status: 400 }); }
  if (!body || typeof body !== "object" || !("email" in body) || typeof body.email !== "string" || !("password" in body) || typeof body.password !== "string") {
    return NextResponse.json({ error: "Enter your CMS email and password." }, { status: 400 });
  }
  if (!cmsIsConfigured()) return NextResponse.json({ error: "CMS access isn't configured. Set CMS_ADMIN_EMAIL, CMS_ADMIN_PASSWORD, and CMS_SESSION_SECRET on the CMS server." }, { status: 503 });
  if (!verifyCmsLogin(body.email, body.password)) return NextResponse.json({ error: "Sign-in details are incorrect." }, { status: 401 });
  const token = createCmsToken(body.email);
  if (!token) return NextResponse.json({ error: "CMS sign-in is not configured." }, { status: 503 });
  const response = NextResponse.json({ signedIn: true });
  response.cookies.set(cmsCookie.name, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: cmsCookie.ttl });
  return response;
}

export async function DELETE(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return NextResponse.json({ error: "Request could not be verified." }, { status: 403 });
  const response = NextResponse.json({ signedOut: true });
  response.cookies.set(cmsCookie.name, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
  return response;
}
