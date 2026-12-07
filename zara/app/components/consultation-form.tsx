"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { updateGmailValidity } from "../lib/gmail-validation";

type ConsultationFormProps = {
  landingPlacement?: boolean;
  triggerClassName: string;
  triggerLabel: string;
};

export default function ConsultationForm({ landingPlacement = false, triggerClassName, triggerLabel }: ConsultationFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDocked, setIsDocked] = useState(false);
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const [status, setStatus] = useState<{ message: string; success: boolean } | null>(null);

  useEffect(() => {
    if (!landingPlacement) return;
    const slot = document.getElementById("header-cta-slot");
    const slotFrame = slot ? window.requestAnimationFrame(() => setHeaderSlot(slot)) : null;

    let lastY = window.scrollY;
    function handleScroll() {
      const currentY = window.scrollY;
      const delta = currentY - lastY;
      if (currentY < 120) setIsDocked(false);
      else if (delta < 0) setIsDocked(true);
      lastY = currentY;
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (slotFrame !== null) window.cancelAnimationFrame(slotFrame);
    };
  }, [landingPlacement]);

  useEffect(() => {
    if (!isOpen) return;

    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    function handleDialogKeys(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable.item(0);
      const last = focusable.item(focusable.length - 1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleDialogKeys);
    return () => {
      document.removeEventListener("keydown", handleDialogKeys);
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [isOpen]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const emailField = form.elements.namedItem("email");
    if (emailField instanceof HTMLInputElement) updateGmailValidity(emailField);
    if (!form.reportValidity()) return;

    setIsSubmitting(true);
    setStatus(null);
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    payload.consent = formData.has("consent") ? "true" : "false";

    try {
      const response = await fetch("/api/consultations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();

      if (!response.ok) {
        setStatus({ message: result.error ?? "We couldn't save your request. Please try again.", success: false });
        return;
      }

      if (result.emailSent === false) {
        setStatus({ message: "Your request was saved, but we couldn't email the team just now. Please email skindrug.gist@gmail.com directly.", success: false });
        return;
      }

      form.reset();
      setStatus({ message: "Your request has been sent. We’ll be in touch soon.", success: true });
    } catch {
      setStatus({ message: "We couldn't connect. Please check your connection and try again.", success: false });
    } finally {
      setIsSubmitting(false);
    }
  }

  const openForm = () => { setStatus(null); setIsOpen(true); };
  const headerTrigger = landingPlacement && headerSlot ? createPortal(
    <button
      aria-hidden={!isDocked}
      className={`header-cta consultation-header-trigger${isDocked ? " is-visible" : ""}`}
      onClick={openForm}
      tabIndex={isDocked ? 0 : -1}
      type="button"
    >
      {triggerLabel}
    </button>,
    headerSlot,
  ) : null;

  return (
    <>
      {landingPlacement ? (
        <div aria-hidden={isDocked} className={`hero-consultation-anchor${isDocked ? " is-docked" : ""}`}>
          <button className={triggerClassName} disabled={isDocked} onClick={openForm} type="button">{triggerLabel}</button>
        </div>
      ) : (
        <button className={triggerClassName} onClick={openForm} type="button">{triggerLabel}</button>
      )}
      {headerTrigger}
      {isOpen && (
        <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsOpen(false); }}>
          <section ref={dialogRef} className="consultation-dialog" role="dialog" aria-modal="true" aria-labelledby="consultation-title" aria-describedby="consultation-description">
            <button ref={closeRef} className="dialog-close" type="button" onClick={() => setIsOpen(false)} aria-label="Close consultation form">×</button>
            <p className="dialog-eyebrow">A GOOD FIRST STEP · ALWAYS FREE</p>
            <h2 id="consultation-title">Let’s talk skin.</h2>
            <p id="consultation-description" className="dialog-description">Tell us a little about yourself. A real person from our team will be in touch to find a time that works.</p>
            <p className="consultation-contact">Prefer email? <a href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=skindrug.gist%40gmail.com" target="_blank" rel="noopener noreferrer">skindrug.gist@gmail.com</a></p>
            <form className="consultation-form" onSubmit={handleSubmit}>
              <label>Your name<input autoComplete="name" maxLength={80} name="name" placeholder="How should we address you?" required /></label>
              <label>Email address<input aria-describedby="consultation-gmail-hint" autoComplete="email" maxLength={254} name="email" onInput={(event) => updateGmailValidity(event.currentTarget)} pattern="[A-Za-z0-9.+_-]+@gmail\.com" placeholder="you@gmail.com" required title="Enter a valid Gmail address ending in @gmail.com." type="email" /><small className="gmail-hint" id="consultation-gmail-hint">Use a valid Gmail address (name@gmail.com).</small></label>
              <label>What would you like help with?
                <select defaultValue="" name="goal" required>
                  <option disabled value="">Choose what feels closest</option>
                  <option value="Breakouts">Breakouts</option>
                  <option value="Dryness or sensitivity">Dryness or sensitivity</option>
                  <option value="Uneven tone or texture">Uneven tone or texture</option>
                  <option value="Building a routine">Building a routine</option>
                  <option value="Something else">Something else</option>
                </select>
              </label>
              <label>Anything else you’d like us to know? <span>(optional)</span><textarea maxLength={800} name="concerns" placeholder="Share only what you're comfortable sharing." rows={3} /></label>
              <label className="consent-label"><input name="consent" required type="checkbox" />I agree to be contacted about my consultation request and understand my details will be stored to arrange it.</label>
              <label className="honeypot" aria-hidden="true">Leave this field empty<input autoComplete="off" name="website" tabIndex={-1} /></label>
              {status && !status.success && <p className="form-status" role="alert">{status.message}</p>}
              <button className="submit-button" disabled={isSubmitting} type="submit">{isSubmitting ? "Sending..." : "Submit"}</button>
            </form>
            {status?.success && <div className="consultation-toast" role="status" aria-live="polite">{status.message}</div>}
            <p className="form-privacy">Your details are only used to follow up on this request. Please don’t include sensitive medical information.</p>
          </section>
        </div>
      )}
    </>
  );
}