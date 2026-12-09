import "server-only";
import { createHmac, createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const cookieName = "skindrug_cms_session";
const ttl = 8 * 60 * 60;
type CmsUser = { email: string; password: string; secret: string };

function config(): CmsUser | null {
  const email = process.env.CMS_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.CMS_ADMIN_PASSWORD;
  const secret = process.env.CMS_SESSION_SECRET;
  return email && password && password.length >= 12 && secret && secret.length >= 32 ? { email, password, secret } : null;
}
export function isSameOriginRequest(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  let originUrl: URL;
  try { originUrl = new URL(origin); } catch { return false; }
  if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") return false;

  const requestUrl = new URL(request.url);
  const hostHeaders = [request.headers.get("x-forwarded-host"), request.headers.get("host")];
  const hosts = hostHeaders
    .flatMap((value) => value?.split(",") ?? [])
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (hosts.length === 0) hosts.push(requestUrl.host.toLowerCase());
  if (!hosts.includes(originUrl.host.toLowerCase())) return false;

  const forwardedProtocol = request.headers.get("x-forwarded-proto");
  const protocol = (forwardedProtocol?.split(",")[0] ?? requestUrl.protocol.slice(0, -1)).trim().toLowerCase();
  return originUrl.protocol === `${protocol}:` || request.headers.get("sec-fetch-site") === "same-origin";
}
function safeEqual(a: string, b: string) {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}
function signature(identity: string, exp: string, secret: string) {
  return createHmac("sha256", secret).update(`${identity}.${exp}`).digest("base64url");
}
export function cmsIsConfigured() { return config() !== null; }
export function verifyCmsLogin(email: string, password: string) {
  const values = config();
  return Boolean(values && safeEqual(email.trim().toLowerCase(), values.email) && safeEqual(password, values.password));
}
export function createCmsToken(email: string) {
  const values = config();
  if (!values) return null;
  const identity = Buffer.from(email.trim().toLowerCase()).toString("base64url");
  const exp = String(Math.floor(Date.now() / 1000) + ttl);
  return `${identity}.${exp}.${signature(identity, exp, values.secret)}`;
}
export async function getCmsUser(): Promise<{ email: string } | null> {
  const values = config();
  const token = (await cookies()).get(cookieName)?.value;
  if (!values || !token) return null;
  const [identity, exp, mac, extra] = token.split(".");
  if (!identity || !exp || !mac || extra || !/^\d+$/.test(exp) || Number(exp) <= Math.floor(Date.now() / 1000)) return null;
  let email = "";
  try { email = Buffer.from(identity, "base64url").toString("utf8"); } catch { return null; }
  if (email !== values.email || !safeEqual(mac, signature(identity, exp, values.secret))) return null;
  return { email };
}
export const cmsCookie = { name: cookieName, ttl };
