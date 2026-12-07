import { createSupabaseAdminClient } from "@/app/lib/supabase/admin";
import { isValidGmailAddress } from "@/app/lib/gmail-validation";
import { sendEmailNotification } from "@/app/lib/emailjs-server";

const allowedGoals = new Set([
  "Breakouts",
  "Dryness or sensitivity",
  "Uneven tone or texture",
  "Building a routine",
  "Something else",
]);

function isString(value: unknown): value is string {
  return typeof value === "string";
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 12_000) {
    return Response.json({ error: "That request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Please send a valid consultation request." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Please send a valid consultation request." }, { status: 400 });
  }

  const values = body as Record<string, unknown>;
  const name = isString(values.name) ? values.name.trim() : "";
  const email = isString(values.email) ? values.email.trim().toLowerCase() : "";
  const goal = isString(values.goal) ? values.goal : "";
  const concerns = isString(values.concerns) ? values.concerns.trim() : "";

  if (isString(values.website) && values.website.trim()) {
    return Response.json({ received: true });
  }

  if (name.length < 2 || name.length > 80) {
    return Response.json({ error: "Please enter a name between 2 and 80 characters." }, { status: 400 });
  }
  if (email.length > 254 || !isValidGmailAddress(email)) {
    return Response.json({ error: "Please enter a valid Gmail address ending in @gmail.com." }, { status: 400 });
  }
  if (!allowedGoals.has(goal)) {
    return Response.json({ error: "Please choose what you would like help with." }, { status: 400 });
  }
  if (concerns.length > 800) {
    return Response.json({ error: "Please keep your note under 800 characters." }, { status: 400 });
  }
  if (values.consent !== "true" && values.consent !== true) {
    return Response.json({ error: "Please agree to be contacted about your request." }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  if (!supabase) {
    return Response.json({ error: "The consultation inbox isn't connected yet. Please try again later." }, { status: 503 });
  }

  const { data: saved, error: saveError } = await supabase
    .from("consultation_requests")
    .insert({ name, email, goal, concerns })
    .select("id")
    .single();
  if (saveError || !saved) {
    return Response.json({ error: "We couldn't save your request just now. Please try again shortly." }, { status: 500 });
  }

  let emailSent = true;
  try {
    await sendEmailNotification({
      to_email: "skindrug.gist@gmail.com",
      name,
      email,
      reply_to: email,
      subject: `Free consultation request — ${name}`,
      submission_type: "Free consultation",
      goal,
      concerns: concerns || "None provided",
      message: [`New free consultation request`, `Reference: ${saved.id}`, `Name: ${name}`, `Email: ${email}`, `Goal: ${goal}`, `Additional notes: ${concerns || "None provided"}`].join("\n"),
    });
  } catch {
    emailSent = false;
  }

  return Response.json({ received: true, emailSent, id: saved.id }, { status: 201 });
}