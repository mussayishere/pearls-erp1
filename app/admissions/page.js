"use client";

import { useRef, useState, useEffect } from "react";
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
    level: "KG – Matriculation",
    color: "#3BB4E5",
    logo: "/logos/allied.png",
    desc: "From Kindergarten to Matric — a Project of Punjab Group of Colleges delivering academic excellence since 1985.",
    requirements: ["Birth Certificate", "Previous School Report Card", "CNIC Copy (Parent)", "2 Passport Photos"],
  },
  {
    slug: "college",
    name: "Pearls International College",
    sub: "Intermediate & A‑Levels",
    level: "FSc · ICS · I.Com · A‑Levels",
    color: "#2E7D5B",
    logo: "/logos/college.png",
    desc: "Premier higher secondary institution connecting students to top universities in Pakistan and around the world.",
    requirements: ["Matric Certificate / Result", "CNIC / Form-B", "Character Certificate", "4 Passport Photos"],
  },
  {
    slug: "montessori",
    name: "Pearls Montessori",
    sub: "Early Years Education",
    level: "Playgroup – Prep (Age 2–6)",
    color: "#E8743D",
    logo: "/logos/montessori.png",
    desc: "A warm Montessori environment where the youngest learners discover independence, creativity, and the joy of learning.",
    requirements: ["Birth Certificate", "Vaccination Record", "CNIC Copy (Parent)", "1 Passport Photo"],
  },
  {
    slug: "uniglobal",
    name: "Pearls UniGlobal",
    sub: "Study Abroad & Visa Consultancy",
    level: "International Students",
    color: "#B87333",
    logo: "/logos/uniglobal.png",
    desc: "Expert guidance for university selection, visa applications, and international student placement worldwide.",
    requirements: ["Academic Transcripts", "Passport Copy", "IELTS / English Score (if available)", "Financial Documents"],
  },
];

const STEPS = [
  { step: "01", title: "Choose Institution", desc: "Select the institution that matches your educational stage and goals." },
  { step: "02", title: "Fill Application", desc: "Complete the online application form with accurate information and documents." },
  { step: "03", title: "Entry Test / Interview", desc: "Attend any required assessment. We'll guide you through every step." },
  { step: "04", title: "Enrol & Begin", desc: "Receive your admission offer and officially join the Pearls family." },
];

export default function AdmissionsPage() {
  usePageTitle("Admissions");
  const [expanded, setExpanded] = useState(null);

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full opacity-[0.06]"
          style={{ background: "radial-gradient(circle, #D4AF37, transparent 70%)", filter: "blur(80px)" }}/>
        <div className="absolute bottom-[15%] left-[-8%] w-[500px] h-[500px] rounded-full opacity-[0.04]"
          style={{ background: "radial-gradient(circle, #2E7D5B, transparent 70%)", filter: "blur(80px)" }}/>
      </div>

      {/* Hero */}
      <section className="relative pt-32 pb-16 text-center overflow-hidden">
        <div className="absolute inset-0"
          style={{ background: "linear-gradient(135deg, rgba(212,175,55,0.06) 0%, transparent 60%)" }}/>
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/8 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-pulse"/>
            <span className="text-[#D4AF37] text-sm font-medium">Admissions Open 2025–26</span>
          </div>
          <h1 className="text-5xl sm:text-6xl xl:text-7xl font-bold leading-tight mb-6">
            Begin Your{" "}
            <span style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37,#B8941F)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Journey
            </span>
          </h1>
          <p className="text-white/50 text-xl leading-relaxed mb-10 max-w-2xl mx-auto">
            Choose your institution below and take the first step toward an exceptional education
            at Pearls Education City, Bhowana.
          </p>
          <div className="flex flex-wrap gap-4 justify-center text-sm text-white/40">
            {["Fast Online Application", "Dedicated Admissions Team", "Clear Entry Requirements"].map((t, i) => (
              <span key={i} className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]/60"/>
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Institution cards */}
      <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid sm:grid-cols-2 gap-6">
          {INSTITUTIONS.map((inst, i) => (
            <Reveal key={inst.slug} delay={i * 80}>
              <div className="group rounded-3xl border border-white/8 overflow-hidden transition-all duration-300 cursor-pointer"
                style={{ background: "rgba(255,255,255,0.02)" }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = `${inst.color}40`; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}>

                {/* Top color bar */}
                <div className="h-1" style={{ background: `linear-gradient(90deg, ${inst.color}, ${inst.color}50)` }}/>

                <div className="p-7">
                  <div className="flex items-start gap-5 mb-5">
                    <img src={inst.logo} alt={inst.name}
                      className="h-16 w-auto object-contain shrink-0 transition-transform duration-300 group-hover:scale-105"/>
                    <div className="min-w-0">
                      <h3 className="text-xl font-bold text-white leading-tight">{inst.name}</h3>
                      <p className="text-white/40 text-sm mt-0.5">{inst.sub}</p>
                      <span className="inline-block mt-2 text-xs font-semibold px-3 py-1 rounded-full"
                        style={{ background: `${inst.color}18`, color: inst.color }}>
                        {inst.level}
                      </span>
                    </div>
                  </div>

                  <p className="text-white/50 text-sm leading-relaxed mb-6">{inst.desc}</p>

                  {/* Requirements accordion */}
                  <button
                    onClick={() => setExpanded(expanded === inst.slug ? null : inst.slug)}
                    className="flex items-center justify-between w-full text-sm font-medium mb-3 transition-colors"
                    style={{ color: inst.color }}>
                    <span>Required Documents</span>
                    <svg className={`w-4 h-4 transition-transform duration-200 ${expanded === inst.slug ? "rotate-180" : ""}`}
                      fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
                    </svg>
                  </button>

                  {expanded === inst.slug && (
                    <ul className="space-y-2 mb-5">
                      {inst.requirements.map((r, j) => (
                        <li key={j} className="flex items-center gap-3 text-sm text-white/55">
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: inst.color }}/>
                          {r}
                        </li>
                      ))}
                    </ul>
                  )}

                  <Link href={`/admissions/${inst.slug}`}
                    className="inline-flex items-center gap-2 w-full justify-center py-3 rounded-2xl font-semibold text-sm transition-all duration-200 border"
                    style={{ borderColor: `${inst.color}40`, color: inst.color, background: `${inst.color}0C` }}
                    onMouseEnter={e => { e.currentTarget.style.background = `${inst.color}1A`; }}
                    onMouseLeave={e => { e.currentTarget.style.background = `${inst.color}0C`; }}>
                    Apply to {inst.name}
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3"/>
                    </svg>
                  </Link>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* How to Apply */}
      <section className="py-24 border-t border-white/5">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="text-center mb-16">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#D4AF37] mb-3">Simple Process</p>
              <h2 className="text-4xl font-bold text-white mb-4">How to Apply</h2>
              <p className="text-white/45 max-w-xl mx-auto">
                Our admissions process is designed to be straightforward and transparent
              </p>
            </div>
          </Reveal>

          <div className="relative">
            {/* Connecting line */}
            <div className="absolute top-7 left-7 right-7 h-px hidden md:block"
              style={{ background: "linear-gradient(90deg, transparent, rgba(212,175,55,0.3), rgba(212,175,55,0.3), transparent)" }}/>

            <div className="grid md:grid-cols-4 gap-8">
              {STEPS.map((s, i) => (
                <Reveal key={i} delay={i * 100}>
                  <div className="relative text-center">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-sm font-bold font-mono mx-auto mb-5 relative z-10"
                      style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)", color: "#050816" }}>
                      {s.step}
                    </div>
                    <h3 className="text-white font-semibold mb-2">{s.title}</h3>
                    <p className="text-white/40 text-sm leading-relaxed">{s.desc}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 border-t border-white/5">
        <Reveal>
          <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
            <div className="rounded-3xl p-12 border border-[#D4AF37]/15 relative overflow-hidden"
              style={{ background: "rgba(212,175,55,0.04)" }}>
              <div className="absolute inset-0 rounded-3xl"
                style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(212,175,55,0.06), transparent 60%)" }}/>
              <div className="relative z-10">
                <h2 className="text-3xl font-bold text-white mb-4">Need Help With Your Application?</h2>
                <p className="text-white/50 text-lg mb-8">
                  Our admissions team is here to guide you. Reach out and we'll answer every question.
                </p>
                <div className="flex flex-wrap gap-4 justify-center">
                  <Link href="/contact"
                    className="px-8 py-4 rounded-2xl font-semibold text-[#050816] transition-all hover:opacity-90 hover:shadow-[0_0_32px_rgba(212,175,55,0.4)]"
                    style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
                    Contact Admissions Team
                  </Link>
                  <a href="https://wa.me/923000000000" target="_blank" rel="noreferrer"
                    className="px-8 py-4 rounded-2xl font-semibold border border-white/15 text-white/80 hover:text-white hover:bg-white/5 transition-all">
                    WhatsApp Us
                  </a>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
