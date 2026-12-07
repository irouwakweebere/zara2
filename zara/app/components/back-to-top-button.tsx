"use client";

export default function BackToTopButton() {
  return (
    <button
      className="footer-back-to-top"
      type="button"
      onClick={() => window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      })}
    >
      Back to top <span aria-hidden="true">↑</span>
    </button>
  );
}
