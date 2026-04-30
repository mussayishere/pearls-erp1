"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";import usePageTitle from "@/hooks/usePageTitle";

/* =====================================================
   FLOATING LOGOS
   ===================================================== */
function FloatingLogos() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouse = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 20;
      const y = (e.clientY / window.innerHeight - 0.5) * 20;
      setMousePos({ x, y });
    };
    window.addEventListener("mousemove", handleMouse);
    return () => window.removeEventListener("mousemove", handleMouse);
  }, []);

  const logoSources = [
    "/logos/pearls.png",
    "/logos/allied.png",
    "/logos/college.png",
    "/logos/montessori.png",
    "/logos/uniglobal.png",
  ];

  const books = logoSources.map((src, i) => ({
    src,
    left: `${10 + i * 20}%`,
    top: `${15 + (i % 2) * 35}%`,
    delay: `${i * 0.7}s`,
    size: 60 + i * 5,
    rot: i % 2 === 0 ? -12 - i * 2 : 12 + i * 2,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {books.map((b, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            left: b.left,
            top: b.top,
            width: b.size,
            height: b.size * 1.3,
            animation: `float-logo 6s ease-in-out ${b.delay} infinite`,
          }}
        >
          <div
            className="w-full h-full transition-transform duration-1000"
            style={{
              background: `url(${b.src}) center/contain no-repeat`,
              opacity: 0.1,
              filter: "drop-shadow(0 0 30px rgba(212,175,55,0.3))",
              transform: `rotate(${b.rot}deg) translateX(${mousePos.x * (i % 2 === 0 ? 0.25 : -0.2)}px) translateY(${mousePos.y * 0.15}px)`,
            }}
          />
        </div>
      ))}
    </div>
  );
}

/* =====================================================
   PARALLAX CARD
   ===================================================== */
function ParallaxCard({ children, className = "" }) {
  const cardRef = useRef(null);
  const [rotate, setRotate] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const rotateX = ((e.clientY - centerY) / rect.height) * 8;
    const rotateY = ((e.clientX - centerX) / rect.width) * 8;
    setRotate({ x: -rotateX, y: rotateY });
  };

  const handleMouseLeave = () => setRotate({ x: 0, y: 0 });

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`transition-transform duration-200 ${className}`}
      style={{
        transform: `perspective(800px) rotateX(${rotate.x}deg) rotateY(${rotate.y}deg)`,
      }}
    >
      {children}
    </div>
  );
}

/* =====================================================
   SCROLL REVEAL
   ===================================================== */
function Reveal({ children, className = "" }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.1 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-10"} ${className}`}
    >
      {children}
    </div>
  );
}

/* =====================================================
   MAIN GALLERY PAGE
   ===================================================== */
export default function GalleryPage() {
usePageTitle("Gallery")
  const institutions = [
    {
      slug: "allied",
      name: "Allied School",
      campus: "Anwar Jannat Campus",
      accent: "border-allied-sky",
      logo: "/logos/allied.png",
      text: "K–10 matric school · Project of PGC · Since 1985",
    },
    {
      slug: "college",
      name: "Pearls International College",
      campus: "Intermediate & A‑Levels",
      accent: "border-college-emerald",
      logo: "/logos/college.png",
      text: "FSc, ICS, FA · Globally connected, locally engaged",
    },
    {
      slug: "montessori",
      name: "Pearls Montessori",
      campus: "Early Years",
      accent: "border-montessori-orange",
      logo: "/logos/montessori.png",
      text: "Playgroup to KG · Where curiosity blooms",
    },
    {
      slug: "uniglobal",
      name: "Pearls UniGlobal",
      campus: "Study Abroad",
      accent: "border-uniglobal-bronze",
      logo: "/logos/uniglobal.png",
      text: "Visa & consultancy · Your global future starts here",
    },
  ];

  return (
    <main className="relative pt-24 pb-20 px-6 max-w-6xl mx-auto overflow-x-hidden">
      <FloatingLogos />

      <section className="relative z-10 text-center mb-16">
        <p className="text-gold-400 text-xs tracking-[0.2em] uppercase mb-4 font-semibold">
          Our Memories
        </p>
        <h1 className="gold-text text-4xl md:text-7xl font-bold font-[family-name:var(--font-display)]">
          Gallery
        </h1>
        <p className="text-gold-200/70 text-lg mt-4 max-w-xl mx-auto">
          Explore moments captured across our four institutions.
        </p>
      </section>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-6">
        {institutions.map((inst) => (
          <Reveal key={inst.slug}>
            <ParallaxCard>
              <Link
                href={`/gallery/${inst.slug}`}
                className={`group relative block bg-white/[0.03] backdrop-blur-md border border-white/[0.06] ${inst.accent} border-l-4 rounded-3xl p-8 md:p-10 hover:bg-white/[0.06] hover:border-gold-500/30 transition-all duration-500 overflow-hidden`}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-gold-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                <div className="relative flex flex-col h-full">
                  <div className="flex items-start gap-4 mb-6">
                    <img
                      src={inst.logo}
                      alt={inst.name}
                      className="h-20 w-auto object-contain shrink-0 group-hover:scale-105 transition-transform duration-500"
                    />
                    <div>
                      <h3 className="text-2xl font-semibold text-white font-[family-name:var(--font-display)]">
                        {inst.name}
                      </h3>
                      <p className="text-gold-400 text-xs tracking-widest uppercase font-semibold">
                        {inst.campus}
                      </p>
                    </div>
                  </div>
                  <p className="text-gold-200/60 text-sm leading-relaxed mb-6 flex-1">
                    {inst.text}
                  </p>
                  <span className="text-gold-400 text-sm font-semibold group-hover:text-gold-300 group-hover:translate-x-2 transition-all duration-300 inline-flex items-center gap-2">
                    View Gallery
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </span>
                </div>
              </Link>
            </ParallaxCard>
          </Reveal>
        ))}
      </div>

      <style jsx>{`
        @keyframes float-logo {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-25px); }
        }
      `}</style>
    </main>
  );
}