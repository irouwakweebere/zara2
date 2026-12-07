import { getCmsUser } from "@/lib/auth";
import { cmsSupabase } from "@/lib/supabase";

export async function PATCH(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin) return Response.json({ error: "Request could not be verified." }, { status: 403 });
  if (!(await getCmsUser())) return Response.json({ error: "Sign in to the CMS first." }, { status: 401 });
  let body: unknown;
  try { body = await request.json(); } catch { return Response.json({ error: "Choose a product and review decision." }, { status: 400 }); }
  if (!body || typeof body !== "object" || !("id" in body) || typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id) || !("status" in body) || (body.status !== "approved" && body.status !== "rejected")) {
    return Response.json({ error: "Choose a valid product and review decision." }, { status: 400 });
  }
  const supabase = cmsSupabase();
  if (!supabase) return Response.json({ error: "CMS database access is not configured." }, { status: 503 });
  const { data, error } = await supabase.from("vendor_products").update({ review_status: body.status }).eq("id", body.id).eq("review_status", "pending").select("id").maybeSingle();
  if (error) return Response.json({ error: "The product listing could not be updated." }, { status: 503 });
  if (!data) return Response.json({ error: "That listing was already reviewed or no longer exists." }, { status: 409 });
  return Response.json({ reviewed: true });
}
