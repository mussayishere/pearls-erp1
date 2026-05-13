// app/gallery/page.js
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import usePageTitle from "@/hooks/usePageTitle";

function useReveal(threshold = 0.12) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold }
    );
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

function Reveal({ children, delay = 0, className = "" }) {
  const [ref, visible] = useReveal();
  return (
    <div ref={ref}
      className={`transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

const INSTITUTIONS = [
  {
    slug: "allied",
    name: "Allied School",
    sub: "Anwar Jannat Campus",
    color: "#3BB4E5",
    logo: "/logos/allied.png",
    text: "Academic events, sports days, and campus life at Allied School.",
  },
  {
    slug: "college",
    name: "Pearls International College",
    sub: "Intermediate & A‑Levels",
    color: "#2E7D5B",
    logo: "/logos/college.png",
    text: "College life, laboratory sessions, and student achievements.",
  },
  {
    slug: "montessori",
    name: "Pearls Montessori",
    sub: "Early Years Education",
    color: "#E8743D",
    logo: "/logos/montessori.png",
    text: "Joyful moments of discovery and creativity in early years.",
  },
  {
    slug: "uniglobal",
    name: "Pearls UniGlobal",
    sub: "Study Abroad & Visa Consultancy",
    color: "#B87333",
    logo: "/logos/uniglobal.png",
    text: "Success stories and milestones from our global students.",
  },
];

export default function GalleryPage() {
  usePageTitle("Gallery");
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);

  if (!hydrated) {
    // Skeleton for hydration
    return (
      <div className="min-h-screen bg-[#050816] text-white">
        <div className="pt-32 pb-16 text-center">
          <div className="w-32 h-8 bg-white/5 rounded-full mx-auto mb-8 animate-pulse" />
          <div className="w-64 h-12 bg-white/5 rounded-xl mx-auto" />
        </div>
        <div className="max-w-6xl mx-auto px-4 grid sm:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-64 bg-white/5 rounded-3xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div className="absolute top-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full opacity-[0.05]"
          style={{ background: "radial-gradient(circle, #D4AF37, transparent 70%)", filter: "blur(80px)" }}/>
        <div className="absolute bottom-[5%] right-[-8%] w-[500px] h-[500px] rounded-full opacity-[0.04]"
          style={{ background: "radial-gradient(circle, #3BB4E5, transparent 70%)", filter: "blur(80px)" }}/>
      </div>

      {/* Hero */}
      <section className="relative pt-32 pb-16 text-center overflow-hidden">
        <div className="absolute inset-0"
          style={{ background: "linear-gradient(135deg, rgba(212,175,55,0.06) 0%, transparent 60%)" }}/>
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/8 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"/>
            <span className="text-[#D4AF37] text-sm font-medium">Our Memories</span>
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold mb-5">
            Campus{" "}
            <span style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Gallery
            </span>
          </h1>
          <p className="text-white/50 text-lg leading-relaxed">
            Explore memorable moments captured across our four institutions — from academic achievements to campus life.
          </p>
        </div>
      </section>

      {/* Institution cards */}
      <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid sm:grid-cols-2 gap-6">
          {INSTITUTIONS.map((inst, i) => (
            <Reveal key={inst.slug} delay={i * 80}>
              <Link href={`/gallery/${inst.slug}`}
                className="group relative block rounded-3xl border border-white/8 overflow-hidden transition-all duration-300 h-full"
                style={{ background: "rgba(255,255,255,0.02)" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = `${inst.color}40`; e.currentTarget.style.background = `${inst.color}05`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}>

                {/* Top color bar */}
                <div className="h-1" style={{ background: `linear-gradient(90deg, ${inst.color}, ${inst.color}50)` }}/>

                <div className="p-8 md:p-10">
                  <div className="flex items-start gap-5 mb-5">
                    <img src={inst.logo} alt={inst.name}
                      className="h-20 w-auto object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"/>
                    <div>
                      <h3 className="text-2xl font-bold text-white leading-tight">{inst.name}</h3>
                      <p className="text-white/40 text-xs tracking-widest uppercase font-semibold mt-1">{inst.sub}</p>
                    </div>
                  </div>

                  <p className="text-white/50 text-sm leading-relaxed mb-7">{inst.text}</p>

                  <span className="inline-flex items-center gap-2 text-sm font-semibold transition-all duration-300 group-hover:gap-3"
                    style={{ color: inst.color }}>
                    View Gallery
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3"/>
                    </svg>
                  </span>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}