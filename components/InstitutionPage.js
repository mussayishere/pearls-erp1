"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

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
    <div ref={ref} className={`transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export default function InstitutionPage({ institution }) {
  const {
    slug, name, campus, logo, color = "#D4AF37",
    tagline, description, about,
    stats = [], programs = [], highlights = [], faculty = [],
  } = institution;

  const [dbClasses, setDbClasses] = useState([]);

  useEffect(() => {
    (async () => {
      const { data: inst } = await supabase.from("institutions").select("id").eq("slug", slug).single();
      if (!inst) return;
      const { data } = await supabase.from("classes").select("name, grade_level").eq("institution_id", inst.id).order("name");
      setDbClasses(data || []);
    })();
  }, [slug]);

  const displayPrograms = programs.length > 0 ? programs : dbClasses.map(c => ({ icon: "📖", name: c.name, desc: c.grade_level ? `Grade Level ${c.grade_level}` : "" }));

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Static background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div className="absolute top-[-15%] left-[-5%] w-[700px] h-[700px] rounded-full opacity-[0.07]"
          style={{ background: `radial-gradient(circle, ${color}, transparent 70%)`, filter: "blur(80px)" }}/>
        <div className="absolute bottom-[5%] right-[-10%] w-[500px] h-[500px] rounded-full opacity-[0.05]"
          style={{ background: "radial-gradient(circle, #D4AF37, transparent 70%)", filter: "blur(80px)" }}/>
      </div>

      {/* Hero */}
      <section className="relative min-h-[80vh] flex items-center overflow-hidden">
        <div className="absolute inset-0"
          style={{ background: `linear-gradient(135deg, ${color}12 0%, transparent 55%, rgba(212,175,55,0.04) 100%)` }}/>
        <div className="absolute bottom-0 left-0 right-0 h-48"
          style={{ background: "linear-gradient(to bottom, transparent, #050816)" }}/>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-24 pb-12 w-full">
          <Link href="/" className="inline-flex items-center gap-2 text-sm text-white/40 hover:text-white/80 transition-colors mb-12 group">
            <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform duration-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
            </svg>
            Pearls Education City
          </Link>

          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-sm font-medium mb-6"
                style={{ borderColor: `${color}40`, background: `${color}10`, color }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }}/>
                {campus}
              </div>

              <h1 className="text-5xl sm:text-6xl xl:text-7xl font-bold leading-[1.08] tracking-tight mb-6">
                {name}
              </h1>

              {tagline && (
                <p className="text-xl font-semibold mb-5" style={{ color }}>{tagline}</p>
              )}

              <p className="text-white/55 text-lg leading-relaxed mb-10 max-w-lg">{description}</p>

              <div className="flex flex-wrap gap-4">
                <Link href={`/admissions/${slug}`}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl font-semibold text-[#050816] transition-all hover:opacity-90 hover:shadow-[0_0_32px_rgba(212,175,55,0.4)]"
                  style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
                  Apply Now
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
                </Link>
                <Link href="/contact"
                  className="px-7 py-3.5 rounded-2xl font-semibold border border-white/15 text-white/80 hover:text-white hover:bg-white/5 transition-all">
                  Contact Us
                </Link>
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <div className="relative w-56 h-56 lg:w-72 lg:h-72 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full"
                  style={{ background: `radial-gradient(circle, ${color}18, transparent 70%)`, filter: "blur(24px)" }}/>
                <img src={logo} alt={name}
                  className="relative w-full h-full object-contain drop-shadow-2xl"
                  style={{ filter: `drop-shadow(0 0 48px ${color}30)` }}/>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      {stats.length > 0 && (
        <section className="py-14 border-y border-white/5" style={{ background: "rgba(255,255,255,0.015)" }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {stats.map((s, i) => (
              <Reveal key={i} delay={i * 80}>
                <p className="text-4xl font-bold tabular-nums"
                  style={{ background: `linear-gradient(135deg, ${color}, #D4AF37)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  {s.val}
                </p>
                <p className="text-white/45 text-sm mt-1.5 tracking-wide">{s.label}</p>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* About */}
      <section className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="grid lg:grid-cols-5 gap-12 items-start">
              <div className="lg:col-span-3">
                <p className="text-xs font-bold tracking-[0.2em] uppercase mb-3" style={{ color }}>Our Story</p>
                <h2 className="text-4xl font-bold text-white mb-6">About {name}</h2>
                <p className="text-white/55 leading-relaxed text-lg">{about}</p>
              </div>

              {highlights.length > 0 && (
                <div className="lg:col-span-2">
                  <div className="rounded-3xl p-7 border space-y-6"
                    style={{ background: `${color}06`, borderColor: `${color}20` }}>
                    {highlights.map((h, i) => (
                      <div key={i} className="flex gap-4">
                        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-lg"
                          style={{ background: `${color}18`, border: `1px solid ${color}25` }}>
                          {h.icon}
                        </div>
                        <div>
                          <h4 className="text-white font-semibold mb-0.5">{h.title}</h4>
                          <p className="text-white/45 text-sm leading-relaxed">{h.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Programs */}
      {displayPrograms.length > 0 && (
        <section className="py-24 border-t border-white/5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <Reveal>
              <div className="text-center mb-16">
                <p className="text-xs font-bold tracking-[0.2em] uppercase mb-3" style={{ color }}>Academics</p>
                <h2 className="text-4xl font-bold text-white mb-4">Programs Offered</h2>
                <p className="text-white/45 max-w-xl mx-auto">
                  Comprehensive curriculum designed for holistic development and academic excellence
                </p>
              </div>
            </Reveal>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {displayPrograms.map((p, i) => (
                <Reveal key={i} delay={i * 70}>
                  <div className="group rounded-2xl p-6 border border-white/8 hover:border-opacity-100 transition-all duration-300 cursor-default h-full"
                    style={{ background: "rgba(255,255,255,0.02)" }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = `${color}35`; e.currentTarget.style.background = `${color}04`; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}>
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl mb-5"
                      style={{ background: `${color}15`, border: `1px solid ${color}20` }}>
                      {p.icon || "📖"}
                    </div>
                    <h3 className="text-white font-semibold text-lg mb-2">{p.name}</h3>
                    {p.desc && <p className="text-white/45 text-sm leading-relaxed">{p.desc}</p>}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Faculty */}
      {faculty.length > 0 && (
        <section className="py-24 border-t border-white/5">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <Reveal>
              <div className="text-center mb-16">
                <p className="text-xs font-bold tracking-[0.2em] uppercase mb-3" style={{ color }}>Our Team</p>
                <h2 className="text-4xl font-bold text-white mb-4">Meet the Faculty</h2>
                <p className="text-white/45">Dedicated educators committed to student success</p>
              </div>
            </Reveal>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-6">
              {faculty.map((m, i) => (
                <Reveal key={i} delay={i * 80}>
                  <div className="text-center group">
                    <div className="w-20 h-20 rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl font-bold text-white transition-transform duration-300 group-hover:scale-105"
                      style={{ background: `linear-gradient(135deg, ${color}35, ${color}18)`, border: `1px solid ${color}30` }}>
                      {m.name.charAt(0)}
                    </div>
                    <h4 className="text-white font-semibold text-sm">{m.name}</h4>
                    <p className="text-sm mt-0.5 font-medium" style={{ color }}>{m.role}</p>
                    <p className="text-white/35 text-xs mt-1 leading-snug">{m.qualification}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="py-24 border-t border-white/5">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="rounded-3xl p-12 text-center relative overflow-hidden border"
              style={{ background: `linear-gradient(135deg, ${color}10, rgba(212,175,55,0.06))`, borderColor: `${color}20` }}>
              <div className="absolute inset-0 rounded-3xl"
                style={{ background: `radial-gradient(ellipse at 50% 0%, ${color}08, transparent 60%)` }}/>
              <div className="relative z-10">
                <h2 className="text-4xl font-bold text-white mb-4">Ready to Join {name}?</h2>
                <p className="text-white/55 text-lg mb-8 max-w-lg mx-auto">
                  Take the first step towards an exceptional education journey.
                </p>
                <div className="flex flex-wrap gap-4 justify-center">
                  <Link href={`/admissions/${slug}`}
                    className="px-8 py-4 rounded-2xl font-semibold text-[#050816] transition-all hover:opacity-90 hover:shadow-[0_0_32px_rgba(212,175,55,0.4)]"
                    style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
                    Apply for Admission
                  </Link>
                  <Link href="/contact"
                    className="px-8 py-4 rounded-2xl font-semibold border border-white/15 text-white/80 hover:text-white hover:bg-white/5 transition-all">
                    Get in Touch
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
