import { redirect } from "next/navigation";
import Link from "next/link";
import { getCmsUser } from "@/lib/auth";
import { cmsSupabase } from "@/lib/supabase";
import CmsWorkspace from "./workspace";
import SignOut from "./sign-out";

export const dynamic = "force-dynamic";

export default async function CmsHome() {
  const admin = await getCmsUser();
  if (!admin) redirect("/login");
  const supabase = cmsSupabase();
  if (!supabase) return <main className="setup-wrap"><section className="setup-card"><p className="eyebrow">CMS SETUP REQUIRED</p><h1>Connect the private database.</h1><p>Set <code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code> in this CMS deployment. Keep the service-role key server-side only. The CMS stays locked until both are configured.</p><SignOut /></section></main>;

  const [consultationsResult, repliesResult, vendorsResult, storesResult, productsResult, assessmentsResult] = await Promise.all([
    supabase.from("consultation_requests").select("id,name,email,goal,concerns,status,created_at,updated_at").order("created_at", { ascending: false }).limit(100),
    supabase.from("consultation_replies").select("id,consultation_id,admin_email,message,delivery_status,created_at").order("created_at", { ascending: true }).limit(500),
    supabase.from("vendor_profiles").select("id,email,phone_number,business_registration,status,created_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("vendor_stores").select("vendor_id,slug,store_name,description"),
    supabase.from("vendor_products").select("id,vendor_id,name,description,category,price_ngn,stock_count,image_url,active,review_status,created_at").order("created_at", { ascending: false }).limit(200),
    supabase.from("skin_assessments").select("id,full_name,email,phone_number,answers,photo_paths,created_at").order("created_at", { ascending: false }).limit(100),
  ]);

  const dataError = [consultationsResult.error, repliesResult.error, vendorsResult.error, storesResult.error, productsResult.error, assessmentsResult.error].some(Boolean);
  if (dataError) return <main className="setup-wrap"><section className="setup-card"><p className="eyebrow">DATABASE MIGRATION REQUIRED</p><h1>CMS inbox tables aren’t ready.</h1><p>Apply the CMS inbox and skin-assessment migration to the connected Supabase project, then reload. Keep the admin service-role key server-side.</p><SignOut /></section></main>;

  const storesByVendor = new Map((storesResult.data ?? []).map((store) => [store.vendor_id, store]));
  const vendors = (vendorsResult.data ?? []).map((vendor) => ({ ...vendor, store: storesByVendor.get(vendor.id) ?? null }));
  const assessments = await Promise.all((assessmentsResult.data ?? []).map(async (assessment) => {
    const photos = await Promise.all((assessment.photo_paths as string[]).map(async (photoPath: string) => {
      const { data } = await supabase.storage.from("skin-assessment-photos").createSignedUrl(photoPath, 60 * 30);
      return data?.signedUrl ?? null;
    }));
    return { ...assessment, photos: photos.filter((url): url is string => Boolean(url)) };
  }));

  return <main className="cms-shell">
    <header className="topbar"><Link className="brand" href="/">SDG <span>CMS</span></Link><div><span className="signed-in">{admin.email}</span><SignOut /></div></header>
    <div className="page-heading"><div><p className="eyebrow">PRIVATE ADMIN WORKSPACE</p><h1>Operations, in one place.</h1><p>Client inbox, vendor approvals, product review, and secure assessment records.</p></div><span className="secure-badge">● PRIVATE</span></div>
    <CmsWorkspace consultations={consultationsResult.data ?? []} replies={repliesResult.data ?? []} vendors={vendors} products={productsResult.data ?? []} assessments={assessments} />
    <footer>Skindrug Gist · Admin CMS <span>Client records are private</span></footer>
  </main>;
}
