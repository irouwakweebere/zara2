import "server-only";
import emailjs from "@emailjs/nodejs";

export function cmsEmailConfigured() {
  return Boolean(process.env.EMAILJS_PRIVATE_KEY?.trim());
}
export async function sendCmsEmail(params: Record<string, string>) {
  const serviceId = process.env.EMAILJS_SERVICE_ID?.trim() || "service_ouu4rhs";
  const templateId = process.env.EMAILJS_TEMPLATE_ID?.trim() || "template_xcteawy";
  const publicKey = process.env.EMAILJS_PUBLIC_KEY?.trim() || "N6KZUy9sucpkKc9Bv";
  const privateKey = process.env.EMAILJS_PRIVATE_KEY?.trim();
  if (!privateKey) throw new Error("EMAILJS_PRIVATE_KEY is not configured.");
  return emailjs.send(serviceId, templateId, params, { publicKey, privateKey });
}
