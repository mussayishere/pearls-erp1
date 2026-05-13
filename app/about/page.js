"use client";

import { useState, useEffect, useRef } from "react";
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
    <div ref={ref} className={`transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

function Counter({ end, suffix = "", label }) {
  const [count, setCount] = useState(0);
  const [ref, visible] = useReveal(0.3);
  const started = useRef(false);

  useEffect(() => {
    if (!visible || started.current) return;
    started.current = true;
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const ease = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(ease * end));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [visible, end]);

  return (
    <div ref={ref} className="text-center">
      <p className="text-5xl md:text-6xl font-bold tabular-nums"
        style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
        {count.toLocaleString()}{suffix}
      </p>
      <p className="text-white/45 text-sm mt-2 tracking-widest uppercase">{label}</p>
    </div>
  );
}

const INSTITUTIONS = [
  { name: "Allied School", sub: "Anwar Jannat Campus", href: "/allied", color: "#3BB4E5", logo: "/logos/allied.png", level: "KG – Matric" },
  { name: "Pearls College", sub: "Intermediate & A‑Levels", href: "/college", color: "#2E7D5B", logo: "/logos/college.png", level: "FSc · ICS · A‑Levels" },
  { name: "Pearls Montessori", sub: "Early Years", href: "/montessori", color: "#E8743D", logo: "/logos/montessori.png", level: "Playgroup – Prep" },
  { name: "Pearls UniGlobal", sub: "Study Abroad", href: "/uniglobal", color: "#B87333", logo: "/logos/uniglobal.png", level: "Visa & Consultancy" },
];

const VALUES = [
  { icon: "🎯", title: "Academic Excellence", desc: "We set and maintain the highest academic standards, producing students who excel locally and globally." },
  { icon: "🤝", title: "Character & Integrity", desc: "Education with values — discipline, respect, and responsibility are at the heart of everything we do." },
  { icon: "🌍", title: "Global Perspective", desc: "From Bhowana to the world — our students are prepared to compete and lead on the international stage." },
  { icon: "💡", title: "Innovation", desc: "Modern teaching methods, technology integration, and creative thinking across all campuses." },
  { icon: "❤️", title: "Inclusive Community", desc: "Every child belongs. We celebrate diversity and ensure each learner feels valued and supported." },
  { icon: "📈", title: "Continuous Growth", desc: "We invest in our faculty, facilities, and curriculum to stay at the leading edge of education." },
];

export default function AboutPage() {
  usePageTitle("About Us");

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div className="absolute top-[-10%] right-[-5%] w-[600px] h-[600px] rounded-full opacity-[0.06]"
          style={{ background: "radial-gradient(circle, #D4AF37, transparent 70%)", filter: "blur(80px)" }}/>
        <div className="absolute bottom-[10%] left-[-10%] w-[500px] h-[500px] rounded-full opacity-[0.05]"
          style={{ background: "radial-gradient(circle, #3BB4E5, transparent 70%)", filter: "blur(80px)" }}/>
      </div>

      {/* Hero */}
      <section className="relative min-h-[60vh] flex items-center overflow-hidden">
        <div className="absolute inset-0"
          style={{ background: "linear-gradient(135deg, rgba(212,175,55,0.07) 0%, transparent 60%)" }}/>
        <div className="absolute bottom-0 left-0 right-0 h-32"
          style={{ background: "linear-gradient(to bottom, transparent, #050816)" }}/>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-32 pb-16 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/8 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-pulse"/>
            <span className="text-[#D4AF37] text-sm font-medium">Bhowana · Est. 1985</span>
          </div>

          <h1 className="text-5xl sm:text-6xl xl:text-7xl font-bold leading-tight mb-6">
            About{" "}
            <span style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37,#B8941F)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Pearls Education City
            </span>
          </h1>

          <p className="text-white/55 text-xl leading-relaxed max-w-3xl mx-auto">
            A heritage of excellence spanning four world-class institutions, united by a single mission:
            to shape tomorrow's leaders, one student at a time.
          </p>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 border-y border-white/5" style={{ background: "rgba(255,255,255,0.015)" }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 grid grid-cols-2 md:grid-cols-4 gap-10">
          <Counter end={40} suffix="+" label="Years of Excellence" />
          <Counter end={3000} suffix="+" label="Students" />
          <Counter end={200} suffix="+" label="Faculty Members" />
          <Counter end={4} label="Institutions" />
        </div>
      </section>

      {/* Vision & Mission */}
      <section className="py-24 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid md:grid-cols-2 gap-8">
          <Reveal>
            <div className="h-full rounded-3xl p-8 border border-[#D4AF37]/15 hover:border-[#D4AF37]/30 transition-all duration-300"
              style={{ background: "rgba(212,175,55,0.04)" }}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-6"
                style={{ background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.2)" }}>
                🔭
              </div>
              <h2 className="text-2xl font-bold text-white mb-4">Our Vision</h2>
              <p className="text-white/55 leading-relaxed">
                To be the premier educational network in Pakistan where every child's potential is discovered,
                nurtured, and celebrated — from early years all the way to global opportunities.
              </p>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <div className="h-full rounded-3xl p-8 border border-[#D4AF37]/15 hover:border-[#D4AF37]/30 transition-all duration-300"
              style={{ background: "rgba(212,175,55,0.04)" }}>
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl mb-6"
                style={{ background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.2)" }}>
                🎯
              </div>
              <h2 className="text-2xl font-bold text-white mb-4">Our Mission</h2>
              <p className="text-white/55 leading-relaxed">
                To deliver world-class education through four specialised institutions, each tailored to a
                specific stage of a learner's journey, united by a shared legacy of excellence and innovation.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Director's Message */}
      <section className="py-8 pb-24 max-w-4xl mx-auto px-4 sm:px-6">
        <Reveal>
          <div className="rounded-3xl p-10 md:p-14 border border-[#D4AF37]/20 text-center relative overflow-hidden"
            style={{ background: "rgba(212,175,55,0.04)" }}>
            <div className="absolute inset-0 rounded-3xl"
              style={{ background: "radial-gradient(ellipse at 50% 0%, rgba(212,175,55,0.06), transparent 60%)" }}/>
            <div className="relative z-10">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-8"
                style={{ background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.25)" }}>
                💬
              </div>
              <blockquote className="text-white/80 text-lg md:text-xl leading-relaxed italic max-w-2xl mx-auto mb-6 border-l-2 border-[#D4AF37]/50 pl-6 text-left">
                "We are not simply building schools — we are building the future of Pakistan, one student at a time.
                At Pearls Education City, every child finds their path to greatness."
              </blockquote>
              <p className="font-semibold tracking-wide"
                style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                — Director, Pearls Education City
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Our Institutions */}
      <section className="py-24 border-t border-white/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="text-center mb-16">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#D4AF37] mb-3">Under One Roof</p>
              <h2 className="text-4xl font-bold text-white mb-4">Our Four Institutions</h2>
              <p className="text-white/45 max-w-xl mx-auto">
                Each institution serves a distinct stage of education, forming a complete educational ecosystem
              </p>
            </div>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {INSTITUTIONS.map((inst, i) => (
              <Reveal key={inst.href} delay={i * 80}>
                <Link href={inst.href}
                  className="group block rounded-2xl p-6 border border-white/8 transition-all duration-300 h-full"
                  style={{ background: "rgba(255,255,255,0.02)" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = `${inst.color}40`; e.currentTarget.style.background = `${inst.color}05`; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}>
                  <div className="h-1 -mx-6 -mt-6 mb-6 rounded-t-2xl"
                    style={{ background: `linear-gradient(90deg, ${inst.color}, ${inst.color}60)` }}/>
                  <img src={inst.logo} alt={inst.name} className="h-14 w-auto object-contain mb-5 transition-transform duration-300 group-hover:scale-105"/>
                  <h3 className="text-white font-semibold mb-1">{inst.name}</h3>
                  <p className="text-white/40 text-xs mb-3">{inst.sub}</p>
                  <p className="text-xs font-semibold px-3 py-1 rounded-full w-fit"
                    style={{ background: `${inst.color}18`, color: inst.color }}>
                    {inst.level}
                  </p>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-24 border-t border-white/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="text-center mb-16">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-[#D4AF37] mb-3">What We Stand For</p>
              <h2 className="text-4xl font-bold text-white mb-4">Our Core Values</h2>
            </div>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {VALUES.map((v, i) => (
              <Reveal key={i} delay={i * 60}>
                <div className="rounded-2xl p-6 border border-white/8 transition-all duration-300 hover:border-[#D4AF37]/25 hover:bg-[#D4AF37]/[0.03]"
                  style={{ background: "rgba(255,255,255,0.02)" }}>
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-xl mb-4"
                    style={{ background: "rgba(212,175,55,0.12)", border: "1px solid rgba(212,175,55,0.18)" }}>
                    {v.icon}
                  </div>
                  <h3 className="text-white font-semibold mb-2">{v.title}</h3>
                  <p className="text-white/45 text-sm leading-relaxed">{v.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 border-t border-white/5">
        <Reveal>
          <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
            <h2 className="text-4xl font-bold text-white mb-4">Begin Your Journey With Us</h2>
            <p className="text-white/50 text-lg mb-8">
              Join thousands of students and families who have trusted Pearls Education City for over four decades.
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <Link href="/admissions"
                className="px-8 py-4 rounded-2xl font-semibold text-[#050816] transition-all hover:opacity-90 hover:shadow-[0_0_32px_rgba(212,175,55,0.4)]"
                style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
                Apply for Admission
              </Link>
              <Link href="/contact"
                className="px-8 py-4 rounded-2xl font-semibold border border-white/15 text-white/80 hover:text-white hover:bg-white/5 transition-all">
                Contact Us
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
