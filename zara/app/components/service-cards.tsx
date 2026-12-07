"use client";

import { useState } from "react";
import type { SiteContent } from "../lib/site-content-model";

type ServiceCard = SiteContent["services"]["items"][number];

export default function ServiceCards({ items }: { items: ServiceCard[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeItem = items[activeIndex];
  const remainingItems = items.filter((_, index) => index !== activeIndex);

  return (
    <div className="service-showcase-grid" role="group" aria-label="Skindrug Gist services">
      {activeItem && (
        <article
          className="service-showcase-card is-featured"
          key={activeItem.title}
          aria-label={`${activeItem.title}, featured service`}
        >
          <span className="service-showcase-kicker">Featured service</span>
          <h2>{activeItem.title}</h2>
          <p>{activeItem.copy}</p>
        </article>
      )}
      {remainingItems.map((service) => {
        const originalIndex = items.indexOf(service);
        return (
          <button
            className="service-showcase-card is-compact"
            key={service.title}
            type="button"
            aria-pressed="false"
            aria-label={`Show ${service.title} as the featured service`}
            onClick={() => setActiveIndex(originalIndex)}
          >
            <span className="service-showcase-kicker">Choose this service</span>
            <h2>{service.title}</h2>
            <p>{service.copy}</p>
          </button>
        );
      })}
    </div>
  );
}
