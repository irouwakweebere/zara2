import { getCmsUser } from "@/lib/auth";
import { sendCmsEmail } from "@/lib/email";
import { cmsSupabase } from "@/lib/supabase";

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Request could not be verified." }, { status: 403 });
  const admin = await getCmsUser();
  if (!admin) return Response.json({ error: "Sign in to the CMS first." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Enter a reply message." }, { status: 400 }); }
  if (!body || typeof body !== "object" || !("id" in body) || typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id) || !("message" in body) || typeof body.message !== "string") {
    return Response.json({ error: "Enter a valid consultation and reply." }, { status: 400 });
  }
  const message = body.message.trim();
  if (message.length < 1 || message.length > 12000) return Response.json({ error: "Replies must be 1 to 12,000 characters." }, { status: 400 });
  const supabase = cmsSupabase();
  if (!supabase) return Response.json({ error: "CMS database access is not configured." }, { status: 503 });
  const { data: consultation, error: fetchError } = await supabase.from("consultation_requests").select("id,name,email,goal").eq("id", body.id).maybeSingle();
  if (fetchError || !consultation) return Response.json({ error: "That consultation could not be found." }, { status: 404 });
  try {
    await sendCmsEmail({
      to_email: consultation.email,
      name: consultation.name,
      email: "skindrug.gist@gmail.com",
      reply_to: "skindrug.gist@gmail.com",
      subject: "A reply to your Skindrug Gist consultation request",
      submission_type: "Consultation response",
      goal: consultation.goal,
      concerns: "",
      message,
    });
  } catch {
    return Response.json({ error: "The reply email could not be sent. Check EmailJS server credentials and template settings." }, { status: 502 });
  }
  const { error: saveError } = await supabase.from("consultation_replies").insert({ consultation_id: consultation.id, admin_email: admin.email, message, delivery_status: "sent" });
  await supabase.from("consultation_requests").update({ status: "replied", updated_at: new Date().toISOString() }).eq("id", consultation.id);
  if (saveError) return Response.json({ error: "The reply was emailed, but its history could not be saved." }, { status: 503 });
  return Response.json({ sent: true });
}
