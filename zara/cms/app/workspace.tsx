"use client";

import { useState, type FormEvent } from "react";

type Consultation = { id: string; name: string; email: string; goal: string; concerns: string; status: string; created_at: string };
type Reply = { id: string; consultation_id: string; admin_email: string; message: string; delivery_status: string; created_at: string };
type Vendor = { id: string; email: string; phone_number: string; business_registration: string; status: string; created_at: string; store: null | { slug: string; store_name: string; description: string } };
type Product = { id: string; vendor_id: string; name: string; description: string; category: string; price_ngn: number; stock_count: number; image_url: string; active: boolean; review_status: string; created_at: string };
type Assessment = { id: string; full_name: string; email: string; phone_number: string; answers: Record<string, string | string[]>; photo_paths: string[]; created_at: string; photos: string[] };
type Props = { consultations: Consultation[]; replies: Reply[]; vendors: Vendor[]; products: Product[]; assessments: Assessment[] };

const sections = ["Consultations", "Vendor applications", "Product review", "Assessments"] as const;
type Section = typeof sections[number];

export default function CmsWorkspace(initial: Props) {
  const [section, setSection] = useState<Section>("Consultations");
  const [consultations, setConsultations] = useState(initial.consultations);
  const [replies, setReplies] = useState(initial.replies);
  const [vendors, setVendors] = useState(initial.vendors);
  const [products, setProducts] = useState(initial.products);
  const [notice, setNotice] = useState("");

  async function review(endpoint: "/api/vendors" | "/api/products", id: string, status: "approved" | "rejected") {
    setNotice("");
    try {
      const response = await fetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
      const result = await response.json();
      if (!response.ok) { setNotice(result.error ?? "Could not save the review decision."); return; }
      if (endpoint === "/api/vendors") setVendors((all) => all.map((item) => item.id === id ? { ...item, status } : item));
      else setProducts((all) => all.map((item) => item.id === id ? { ...item, review_status: status } : item));
      setNotice(result.emailSent === false ? "Decision saved, but the email was not sent. Check the CMS email settings and contact the vendor directly." : `Decision saved: ${status}.`);
    } catch { setNotice("Could not reach the CMS. Please try again."); }
  }

  async function reply(event: FormEvent<HTMLFormElement>, request: Consultation) {
    event.preventDefault();
    setNotice("");
    const form = event.currentTarget;
    const message = String(new FormData(form).get("message") ?? "").trim();
    const button = form.querySelector<HTMLButtonElement>("button[type=submit]");
    if (button) button.disabled = true;
    try {
      const response = await fetch("/api/reply", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: request.id, message }) });
      const result = await response.json();
      if (!response.ok) { setNotice(result.error ?? "Reply could not be sent."); return; }
      setReplies((all) => [...all, { id: crypto.randomUUID(), consultation_id: request.id, admin_email: "CMS Admin", message, delivery_status: "sent", created_at: new Date().toISOString() }]);
      setConsultations((all) => all.map((item) => item.id === request.id ? { ...item, status: "replied" } : item));
      form.reset();
      setNotice(`Reply sent to ${request.email}.`);
    } catch { setNotice("Could not reach the email service. Please try again."); }
    finally { if (button) button.disabled = false; }
  }

  const counts = [consultations.filter((item) => item.status === "new").length, vendors.filter((item) => item.status === "pending").length, products.filter((item) => item.review_status === "pending").length, initial.assessments.length];
  return <>
    <section className="summary-grid" aria-label="CMS overview">
      {sections.map((title, index) => <button key={title} className={`summary-card${section === title ? " selected" : ""}`} onClick={() => setSection(title)} type="button"><span>{title}</span><strong>{counts[index]}</strong><small>{index === 0 ? "new client requests" : index === 1 ? "awaiting decision" : index === 2 ? "awaiting moderation" : "private records"}</small></button>)}
    </section>
    <nav className="tabs" aria-label="CMS sections">{sections.map((title) => <button aria-current={section === title ? "page" : undefined} className={section === title ? "active" : ""} key={title} onClick={() => { setSection(title); setNotice(""); }} type="button">{title}</button>)}</nav>
    {notice && <p className="notice" role="status">{notice}</p>}
    {section === "Consultations" && <section className="records"><div className="section-title"><div><p className="eyebrow">CLIENT INBOX</p><h2>Consultation requests</h2></div><span>{consultations.length} total</span></div>
      {consultations.length === 0 ? <p className="empty">No consultations yet. New submissions will appear here.</p> : consultations.map((request) => <article className="record" key={request.id}>
        <div className="record-head"><div><h3>{request.name}</h3><a href={`mailto:${request.email}`}>{request.email}</a></div><span className={`status ${request.status}`}>{request.status.replace("_", " ")}</span></div>
        <p className="meta">{new Date(request.created_at).toLocaleString()} · {request.goal}</p>
        <p className="message">{request.concerns || "No additional note provided."}</p>
        <details className="reply-history"><summary>Conversation history ({replies.filter((item) => item.consultation_id === request.id).length} replies)</summary>
          {replies.filter((item) => item.consultation_id === request.id).map((item) => <div className="history-item" key={item.id}><small>{item.admin_email} · {new Date(item.created_at).toLocaleString()}</small><p>{item.message}</p></div>)}
        </details>
        <form className="reply-form" onSubmit={(event) => void reply(event, request)}><label htmlFor={`reply-${request.id}`}>Reply to client</label><textarea id={`reply-${request.id}`} name="message" maxLength={12000} placeholder="Write a thoughtful reply…" required rows={3} /><button type="submit">Send reply</button></form>
      </article>)}
    </section>}
    {section === "Vendor applications" && <section className="records"><div className="section-title"><div><p className="eyebrow">VENDOR ONBOARDING</p><h2>Applications</h2></div><span>{vendors.length} total</span></div>
      {vendors.length === 0 ? <p className="empty">No vendor applications yet.</p> : vendors.map((item) => <article className="record" key={item.id}><div className="record-head"><div><h3>{item.store?.store_name ?? "Store application"}</h3><a href={`mailto:${item.email}`}>{item.email}</a></div><span className={`status ${item.status}`}>{item.status}</span></div><p>{item.store?.description || "No store introduction provided."}</p><p className="meta">Applied {new Date(item.created_at).toLocaleString()} · {item.phone_number} · Registration: {item.business_registration} · /shops/{item.store?.slug}</p>{item.status === "pending" && <div className="actions"><button onClick={() => void review("/api/vendors", item.id, "approved")} type="button">Approve vendor</button><button className="secondary" onClick={() => void review("/api/vendors", item.id, "rejected")} type="button">Reject</button></div>}</article>)}
    </section>}
    {section === "Product review" && <section className="records"><div className="section-title"><div><p className="eyebrow">SHOP MODERATION</p><h2>Vendor product listings</h2></div><span>{products.length} total</span></div>
      {products.length === 0 ? <p className="empty">No product listings yet.</p> : products.map((item) => <article className="record product" key={item.id}><div className="record-head"><div><h3>{item.name}</h3><p>{item.category} · ₦{Number(item.price_ngn).toLocaleString("en-NG")} · Stock {item.stock_count}</p></div><span className={`status ${item.review_status}`}>{item.review_status}</span></div>{item.image_url && <a href={item.image_url} rel="noreferrer" target="_blank">Open product image ↗</a>}<p>{item.description}</p><p className="meta">Submitted {new Date(item.created_at).toLocaleString()} · Vendor {item.vendor_id}</p>{item.review_status === "pending" && <div className="actions"><button onClick={() => void review("/api/products", item.id, "approved")} type="button">Approve listing</button><button className="secondary" onClick={() => void review("/api/products", item.id, "rejected")} type="button">Reject listing</button></div>}</article>)}
    </section>}
    {section === "Assessments" && <section className="records"><div className="section-title"><div><p className="eyebrow">PRIVATE CLIENT RECORDS</p><h2>Skin assessments</h2></div><span>{initial.assessments.length} total</span></div>
      {initial.assessments.length === 0 ? <p className="empty">No assessments yet.</p> : initial.assessments.map((item) => <article className="record" key={item.id}><div className="record-head"><div><h3>{item.full_name}</h3><a href={`mailto:${item.email}`}>{item.email}</a></div><span className="status new">private</span></div><p className="meta">{new Date(item.created_at).toLocaleString()} · {item.phone_number}</p><details><summary>View assessment answers</summary><dl className="answer-list">{Object.entries(item.answers).map(([key, value]) => <div key={key}><dt>{key.replace(/([A-Z])/g, " $1").replaceAll("_", " ")}</dt><dd>{Array.isArray(value) ? value.join(", ") : value || "—"}</dd></div>)}</dl></details>{item.photos.length > 0 && <div className="photo-links"><strong>Private uploaded photos</strong>{item.photos.map((url, index) => <a href={url} key={url} rel="noreferrer" target="_blank">Open photo {index + 1} ↗</a>)}</div>}</article>)}
    </section>}
  </>;
}
