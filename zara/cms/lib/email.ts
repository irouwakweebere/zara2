import "server-only";
import emailjs from "@emailjs/nodejs";
import nodemailer from "nodemailer";

function getSmtpConfig() {
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASS?.replace(/\s/g, "");
  if (!user && !password) return null;
  if (!user || !password) throw new Error("Set both SMTP_USER and SMTP_PASS to enable SMTP email.");

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT?.trim() || "465");
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid port number.");
  }
  return { host, port, user, password };
}

export function cmsEmailConfigured() {
  const hasSmtpSettings = Boolean(process.env.SMTP_USER?.trim() || process.env.SMTP_PASS?.trim());
  if (hasSmtpSettings) return Boolean(process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim());
  return Boolean(process.env.EMAILJS_PRIVATE_KEY?.trim());
}

export async function sendCmsEmail(params: Record<string, string>) {
  const smtp = getSmtpConfig();
  if (smtp) {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.port === 465,
      auth: { user: smtp.user, pass: smtp.password },
    });
    const message = [
      `Hello ${params.name || "there"},`,
      "",
      params.message || "",
      "",
      "Warm regards,",
      "Skindrug Gist",
    ].join("\n");

    return transporter.sendMail({
      from: { name: "Skindrug Gist", address: smtp.user },
      to: params.to_email,
      replyTo: params.reply_to,
      subject: params.subject,
      text: message,
    });
  }

  const serviceId = process.env.EMAILJS_SERVICE_ID?.trim() || "service_ouu4rhs";
  const templateId = process.env.EMAILJS_TEMPLATE_ID?.trim() || "template_xcteawy";
  const publicKey = process.env.EMAILJS_PUBLIC_KEY?.trim() || "N6KZUy9sucpkKc9Bv";
  const privateKey = process.env.EMAILJS_PRIVATE_KEY?.trim();
  if (!privateKey) throw new Error("EMAILJS_PRIVATE_KEY is not configured.");
  return emailjs.send(serviceId, templateId, params, { publicKey, privateKey });
}
