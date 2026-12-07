import { getCmsUser } from "@/lib/auth";
import { sendCmsEmail } from "@/lib/email";
import { cmsSupabase } from "@/lib/supabase";

export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Request could not be verified." }, { status: 403 });
  if (!(await getCmsUser())) return Response.json({ error: "Sign in to the CMS first." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Choose an application and review decision." }, { status: 400 }); }
  if (!body || typeof body !== "object" || !("id" in body) || typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id) || !("status" in body) || (body.status !== "approved" && body.status !== "rejected")) {
    return Response.json({ error: "Choose a valid application and review decision." }, { status: 400 });
  }
  const supabase = cmsSupabase();
  if (!supabase) return Response.json({ error: "CMS database access is not configured." }, { status: 503 });
  const { data, error } = await supabase.from("vendor_profiles").update({ status: body.status }).eq("id", body.id).eq("status", "pending").select("id,email").maybeSingle();
  if (error) return Response.json({ error: "The vendor application could not be updated." }, { status: 503 });
  if (!data) return Response.json({ error: "That application was already reviewed or no longer exists." }, { status: 409 });
  let emailSent = false;
  try {
    await sendCmsEmail({
      to_email: data.email,
      name: data.email,
      email: "skindrug.gist@gmail.com",
      reply_to: "skindrug.gist@gmail.com",
      subject: body.status === "approved" ? "Your Skindrug Gist vendor application is approved" : "Update on your Skindrug Gist vendor application",
      submission_type: "Vendor application decision",
      goal: "",
      concerns: "",
      message: body.status === "approved" ? "Your vendor application has been approved. You can now sign in to the vendor portal, manage your store, and submit products for review." : "Thank you for applying to become a Skindrug Gist vendor. Your application was not approved at this time. Please contact skindrug.gist@gmail.com if you have questions.",
    });
    emailSent = true;
  } catch { /* approval state stays authoritative; admin can contact vendor if email delivery is down */ }
  return Response.json({ reviewed: true, emailSent });
}
