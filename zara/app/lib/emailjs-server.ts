import "server-only";
import emailjs from "@emailjs/nodejs";

const serviceId = process.env.EMAILJS_SERVICE_ID ?? "service_ouu4rhs";
const templateId = process.env.EMAILJS_TEMPLATE_ID ?? "template_xcteawy";
const publicKey = process.env.EMAILJS_PUBLIC_KEY ?? "N6KZUy9sucpkKc9Bv";

export type EmailNotification = {
  to_email: string;
  name: string;
  email: string;
  reply_to: string;
  subject: string;
  submission_type: string;
  message: string;
  goal?: string;
  concerns?: string;
};

export async function sendEmailNotification(params: EmailNotification) {
  const privateKey = process.env.EMAILJS_PRIVATE_KEY?.trim();
  if (!privateKey) throw new Error("EmailJS server private key is not configured.");
  return emailjs.send(serviceId, templateId, params, { publicKey, privateKey });
}
