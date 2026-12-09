"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Slide = {
  label: string;
  name: string;
  description: string;
  image: string;
  cutout: string;
  ratio: number;
  artHeight: number;
};

type Phase = "showing" | "disintegrating" | "entering";

// The originals remain under product-scenes; these photo-derived cutouts let only the product change over the matching fixed set.
const slides: Slide[] = [
  {
    // https://res.cloudinary.com/e1rriqqj/image/upload/v1796047299/Gemini_Generated_Image_nt81arnt81arnt81.jpg
    label: "01 / SERUM",
    name: "Face Facts Hyaluronic Acid Serum",
    description: "A hydrating serum to layer into a simple daily routine.",
    image: "/images/product-scenes/product-1.jpg",
    cutout: "/images/product-cutouts/product-1.png",
    ratio: 389 / 551,
    artHeight: 551,
  },
  {
    // https://res.cloudinary.com/e1rriqqj/image/upload/v1796047298/Gemini_Generated_Image_r9rwpsr9rwpsr9rw.jpg
    label: "02 / MOISTURIZE",
    name: "Aveeno Daily Moisturizing Lotion",
    description: "An everyday lotion for soft, comfortable-feeling skin.",
    image: "/images/product-scenes/product-2.jpg",
    cutout: "/images/product-cutouts/product-2.png",
    ratio: 220 / 540,
    artHeight: 540,
  },
  {
    // https://res.cloudinary.com/e1rriqqj/image/upload/v1796047292/Gemini_Generated_Image_au7zcmau7zcmau7z.jpg
    label: "03 / PROTECT",
    name: "Vaseline Original Petroleum Jelly",
    description: "A classic multipurpose skin protectant for dry-feeling areas.",
    image: "/images/product-scenes/product-3.jpg",
    cutout: "/images/product-cutouts/product-3.png",
    ratio: 369 / 427,
    artHeight: 427,
  },
  {
    // https://res.cloudinary.com/e1rriqqj/image/upload/v1796047291/Gemini_Generated_Image_6wujy76wujy76wuj.jpg
    label: "04 / NOURISH",
    name: "NIVEA Creme",
    description: "A rich, classic cream for dry-feeling skin.",
    image: "/images/product-scenes/product-4.jpg",
    cutout: "/images/product-cutouts/product-4.png",
    ratio: 310 / 342,
    artHeight: 342,
  },
  {
    // https://res.cloudinary.com/e1rriqqj/image/upload/v1796047291/Gemini_Generated_Image_551iln551iln551i.jpg
    label: "05 / CLEANSE",
    name: "sebamed Liquid Face & Body Wash",
    description: "A face and body wash for an uncomplicated cleansing step.",
    image: "/images/product-scenes/product-5.jpg",
    cutout: "/images/product-cutouts/product-5.png",
    ratio: 290 / 470,
    artHeight: 470,
  },
  {
    // https://res.cloudinary.com/e1rriqqj/image/upload/v1796047289/Gemini_Generated_Image_3k4ddc3k4ddc3k4d.jpg
    label: "06 / SERUM",
    name: "Dr. Rashel Vitamin C Serum",
    description: "A vitamin C serum option for a considered routine.",
    image: "/images/product-scenes/product-6.jpg",
    cutout: "/images/product-cutouts/product-6.png",
    ratio: 398 / 552,
    artHeight: 552,
  },
  {
    // https://res.cloudinary.com/e1rriqqj/image/upload/v1796047263/Gemini_Generated_Image_xvrdl8xvrdl8xvrd.jpg
    label: "07 / MOISTURIZE",
    name: "Eucerin Advanced Repair Lotion",
    description: "A moisturizing lotion for dry, rough-feeling skin.",
    image: "/images/product-scenes/product-7.jpg",
    cutout: "/images/product-cutouts/product-7.png",
    ratio: 205 / 540,
    artHeight: 540,
  },
  {
    // https://res.cloudinary.com/e1rriqqj/image/upload/v1796047263/Gemini_Generated_Image_y78boiy78boiy78b.jpg
    label: "08 / NOURISH",
    name: "La Roche-Posay Lipikar AP+M Balm",
    description: "A rich balm made for very dry skin.",
    image: "/images/product-scenes/product-8.jpg",
    cutout: "/images/product-cutouts/product-8.png",
    ratio: 177 / 540,
    artHeight: 540,
  },
  {
    // https://res.cloudinary.com/e1rriqqj/image/upload/v1796047262/Gemini_Generated_Image_e95sbge95sbge95s.jpg
    label: "09 / CLEANSE",
    name: "CeraVe Foaming Facial Cleanser",
    description: "A foaming cleanser for a straightforward daily wash.",
    image: "/images/product-scenes/product-9.jpg",
    cutout: "/images/product-cutouts/product-9.png",
    ratio: 257 / 550,
    artHeight: 550,
  },
];

export default function HeroProductRotator() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("entering");
  const [previousIndex, setPreviousIndex] = useState<number | null>(null);
  const activeRef = useRef(0);
  const timers = useRef<number[]>([]);
  const activeProduct = slides[activeIndex];

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
  }, []);

  const transitionTo = useCallback((requestedIndex?: number) => {
    if (slides.length < 2 || phase !== "showing") return;
    const nextIndex = requestedIndex ?? (activeRef.current + 1) % slides.length;
    if (nextIndex === activeRef.current) return;
    clearTimers();
    setPhase("disintegrating");
    timers.current.push(window.setTimeout(() => {
      setPreviousIndex(activeRef.current);
      activeRef.current = nextIndex;
      setActiveIndex(nextIndex);
      setPhase("entering");
    }, 560));
  }, [clearTimers, phase]);

  useEffect(() => {
    if (phase !== "entering") return;
    const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1050;
    const timer = window.setTimeout(() => setPhase("showing"), delay);
    return () => window.clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "showing" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => transitionTo(), 5000);
    return () => window.clearTimeout(timer);
  }, [phase, transitionTo]);

  useEffect(() => {
    if (previousIndex === null) return;
    const timer = window.setTimeout(() => setPreviousIndex(null), 720);
    return () => window.clearTimeout(timer);
  }, [previousIndex]);

  useEffect(() => {
    slides.forEach((slide) => {
      const preload = new window.Image();
      preload.src = slide.image;
    });
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const noteVisible = phase === "showing";

  return (
    <section className="hero-product-showcase" aria-label="Featured skincare products">
      <div className="showcase-scene-layer" aria-hidden="true">
        {previousIndex !== null && (
          <Image
            className="showcase-scene-previous"
            src={slides[previousIndex].image}
            alt=""
            fill
            sizes="100vw"
            unoptimized
          />
        )}
        <Image
          className={`showcase-scene-current${previousIndex !== null ? " is-entering" : ""}`}
          src={activeProduct.image}
          alt=""
          fill
          sizes="100vw"
          priority={activeIndex === 0}
          unoptimized
        />
        {previousIndex !== null && (
          <Image
            className="showcase-mobile-product is-leaving"
            src={slides[previousIndex].cutout}
            alt=""
            width={Math.round(slides[previousIndex].ratio * 1000)}
            height={1000}
            unoptimized
            aria-hidden="true"
          />
        )}
        <Image
          className={`showcase-mobile-product${previousIndex !== null ? " is-entering" : ""}`}
          src={activeProduct.cutout}
          alt=""
          width={Math.round(activeProduct.ratio * 1000)}
          height={1000}
          unoptimized
          aria-hidden="true"
        />
      </div>
      <div className="showcase-brand-lockup">
        <Image
          className="showcase-brand-mark"
          src="/skindrug-gist-mark-light.png"
          alt="Skindrug Gist"
          width={110}
          height={74}
          priority
          unoptimized
        />
      </div>
      <div className={`showcase-glass-note${noteVisible ? " is-visible" : ""}`} aria-atomic="true">
        <span className="showcase-note-kicker">{activeProduct.label}</span>
        <strong>{activeProduct.name}</strong>
        <p>{activeProduct.description}</p>
        <div className="showcase-note-bottom">
          <span>SKINCARE, CONSIDERED</span>
          <Link href="/shops" aria-label="Explore skincare products">Explore <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </section>
  );
}
