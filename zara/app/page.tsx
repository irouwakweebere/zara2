import ConsultationForm from "./components/consultation-form";
import BackToTopButton from "./components/back-to-top-button";
import ServiceCards from "./components/service-cards";
import HeroProductRotator from "./components/hero-product-rotator";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { defaultSiteContent } from "./lib/site-content-model";
import { getSiteContent } from "./lib/site-content";
function backgroundImage(url: string) {
  if (/^\/images\/[a-z0-9-]+\.(?:jpe?g|png|webp)$/i.test(url)) return `url("${url}")`;
  try {
    return `url("${new URL(url).href.replaceAll('"', "%22")}")`;
  } catch {
    return "none";
  }
}

export default async function Home() {
  await connection();
  let content = defaultSiteContent;
  try {
    content = await getSiteContent();
  } catch {
    content = defaultSiteContent;
  }

  return (
    <>
      <header className="site-header" id="home">
        <a className="brand-logo-link" href="#home" aria-label="Skindrug Gist">
          <Image className="brand-logo brand-logo-header" src="/skindrug-gist-mark.png" alt="Skindrug Gist" width={118} height={68} priority unoptimized />
        </a>
        <nav className="main-nav" aria-label="Main navigation">
          <a className="active" href="#home">{content.brand.navHome}</a>
          <a href="#services">{content.brand.navServices}</a>
          <a href="#learn">{content.brand.navLearn}</a>
          <Link href="/shops">{content.brand.navShop}</Link>
          <Link href="/assessment">Skin assessment</Link>
          <Link href="/vendors/login">Vendor portal</Link>
        </nav>
        <div className="header-cta-slot" id="header-cta-slot" />
      </header>

      <main>
        <section className="hero" aria-label="Featured skincare products">
          <HeroProductRotator />
          <ConsultationForm landingPlacement triggerClassName="landing-consultation-trigger" triggerLabel={content.closing.ctaText} />
        </section>

        <section className="guidance-section" id="services" aria-labelledby="hero-title">
          <div className="guidance-inner">
            <div className="guidance-intro">
              <p className="eyebrow"><span className="eyebrow-dot" /> {content.hero.eyebrow}</p>
              <h1 id="hero-title">{content.hero.heading} <em>{content.hero.emphasis}</em></h1>
              <p>{content.hero.description}</p>
            </div>

            <ServiceCards items={content.services.items} />

            <div className="guidance-footer">
              <div className="guidance-proof">
                <div className="proof-avatars" aria-hidden="true"><span>J</span><span>M</span><span>A</span></div>
                <p><strong>{content.hero.proofTitle}</strong><span>{content.hero.proofDescription}</span></p>
              </div>
              <div className="guidance-actions">
                <Link className="primary-button guidance-assessment-button" href="/assessment">Start skin assessment</Link>
              </div>
            </div>
          </div>
        </section>

        <section className="discover-bento-section" id="learn" aria-label="Learn and shop skincare">
          <div className="discover-bento-grid">
            <div className="discover-bento-photo" role="img" aria-label={content.learn.imageAlt} style={{ backgroundImage: backgroundImage(content.learn.imageUrl) }}>
              <span className="discover-photo-note">{content.learn.imageNoteFirst}<br />{content.learn.imageNoteSecond}</span>
            </div>

            <article className="discover-learn-card">
              <p className="eyebrow">{content.learn.eyebrow}</p>
              <h2>{content.learn.heading} <em>{content.learn.emphasis}</em></h2>
              <p className="discover-learn-intro">{content.learn.description}</p>
              <div className="discover-notes-list" aria-label="Featured skincare guides">
                {content.learn.items.map((note) => (
                  <div className="discover-note-row" key={note.title}>
                    <span className="discover-note-text"><small>{note.tag}</small><strong>{note.title}</strong></span>
                  </div>
                ))}
              </div>
              <a className="text-link discover-learn-link" href="#services">{content.learn.linkText}</a>
            </article>

            <article className="discover-shop-card" id="shop">
              <div className="discover-shop-heading">
                <div>
                  <p className="eyebrow">{content.shop.eyebrow}</p>
                  <h2>{content.shop.heading} <em>{content.shop.emphasis}</em></h2>
                  <p>{content.shop.description}</p>
                </div>
                <Link className="text-link" href="/shops">{content.shop.linkText}</Link>
              </div>
              <div className="discover-product-grid">
                {content.shop.items.map((product) => (
                  <article className="discover-product-card" key={product.label}>
                    <div className="discover-product-image" role="img" aria-label={product.imageAlt} style={{ backgroundImage: backgroundImage(product.imageUrl) }}>
                      <span>{product.label.replace(/^\s*\d+\s*\/\s*/, "")}</span>
                    </div>
                    <div className="discover-product-info">
                      <h3>{product.name}</h3>
                      <p>{product.description}</p>
                      <span>{product.price}</span>
                    </div>
                  </article>
                ))}
              </div>
            </article>
          </div>
        </section>

        <section className="closing-cta">
          <p className="eyebrow">{content.closing.eyebrow}</p>
          <h2>{content.closing.heading}<br />of <em>{content.closing.emphasis}</em></h2>
          <p>{content.closing.description}</p>
          <span className="closing-scribble" aria-hidden="true">{content.closing.signature}</span>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div className="footer-brand-column">
            <a className="brand-logo-link footer-brand-logo-link" href="#home" aria-label="Skindrug Gist">
              <Image className="brand-logo brand-logo-footer" src="/skindrug-gist-mark-light.png" alt="Skindrug Gist" width={120} height={70} unoptimized />
            </a>
            <p className="footer-brand-tagline">{content.brand.footerTagline}</p>
            <address className="footer-contact-details">
              <a href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=skindrug.gist%40gmail.com" target="_blank" rel="noopener noreferrer">{content.brand.contactEmail}</a>
              <a href="tel:+2348082884306">+234 808 288 4306</a>
            </address>
          </div>

          <nav className="footer-link-group" aria-label="Main navigation">
            <h2>Main navigation</h2>
            <a href="#home">{content.brand.navHome}</a>
            <a href="#services">{content.brand.navServices}</a>
            <a href="#learn">{content.brand.navLearn}</a>
            <Link href="/assessment">Skin assessment</Link>
          </nav>

          <nav className="footer-link-group" aria-label="Skin support">
            <h2>Skin support</h2>
            <a href="#home">Get free consultation</a>
            <Link href="/assessment">Start skin assessment</Link>
            <a href="#learn">Skincare guides</a>
            <Link href="/shops">Approved shops</Link>
          </nav>

          <nav className="footer-link-group" aria-label="Quick links">
            <h2>Quick links</h2>
            <Link href="/shops">Shop skincare</Link>
            <Link href="/vendors/apply">Become a vendor</Link>
            <Link href="/vendors/login">Vendor portal</Link>
            <a href="https://wa.me/2348082884306" target="_blank" rel="noopener noreferrer">WhatsApp us</a>
          </nav>
        </div>

        <div className="footer-social-row" aria-label="Contact Skindrug Gist">
          <a className="footer-social-link" href="https://wa.me/2348082884306" target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.1 11.9a8.1 8.1 0 0 1-12 7.1L3 20l1.1-4.9a8.1 8.1 0 1 1 16-3.2Z"/><path d="M8.7 8.4c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.7 1.7c.1.3.1.5-.1.7l-.6.7c-.2.2-.2.4 0 .7.5.8 1.2 1.5 2 1.9.3.2.5.2.7-.1l.8-.9c.2-.2.4-.3.7-.2l1.7.8c.3.1.4.3.4.5 0 .3-.2 1.2-.8 1.7-.5.5-1.3.8-2.1.6-1.2-.2-2.6-.9-4-2.2-1.2-1.1-2.1-2.5-2.4-3.6-.3-.9 0-1.7.4-2.2.3-.2.6-.4.8-.5Z"/></svg>
          </a>
          <a className="footer-social-link" href="https://mail.google.com/mail/?view=cm&amp;fs=1&amp;to=skindrug.gist%40gmail.com" target="_blank" rel="noopener noreferrer" aria-label="Email Skindrug Gist">
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>
          </a>
        </div>

        <div className="footer-bottom-bar">
          <span>{content.brand.copyright}</span>
          <BackToTopButton />
        </div>
      </footer>
    </>
  );
}