"use client";

import { useRef, useState, useEffect } from "react";
import usePageTitle from "@/hooks/usePageTitle";


/* =====================================================
   FLOATING LOGOS (mouse‑reactive, same as homepage)
   ===================================================== */
function FloatingLogos() {
  usePageTitle("About Us");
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
   ANIMATED COUNTER (scroll‑triggered)
   ===================================================== */
function AnimatedCounter({ target, suffix = "", label }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let start = 0;
    const duration = 800;
    const step = Math.ceil(target / (duration / 16));
    const timer = setInterval(() => {
      start += step;
      if (start >= target) { setCount(target); clearInterval(timer); }
      else setCount(start);
    }, 16);
    return () => clearInterval(timer);
  }, [visible, target]);

  return (
    <div ref={ref} className="text-center">
      <p className="gold-text text-5xl md:text-7xl font-bold font-[family-name:var(--font-mono)] tabular-nums">
        {count.toLocaleString()}{suffix}
      </p>
      <p className="text-gold-200/60 text-sm mt-2 uppercase tracking-widest">{label}</p>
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
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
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
   MAIN ABOUT PAGE
   ===================================================== */
export default function AboutPage() {
  usePageTitle("About Us");
  return (
    <main className="relative pt-24 pb-20 px-6 overflow-x-hidden">
      {/* Floating logos background */}
      <FloatingLogos />

      {/* Hero */}
      <section className="relative z-10 max-w-4xl mx-auto text-center mb-20">
        <p className="text-gold-400 text-xs tracking-[0.2em] uppercase mb-4 font-semibold">
          Our Story
        </p>
        <h1 className="gold-text text-4xl md:text-7xl font-bold font-[family-name:var(--font-display)] mb-6">
          About Pearls Education City
        </h1>
        <p className="text-gold-200/70 text-lg max-w-2xl mx-auto leading-relaxed">
          A heritage of excellence across four institutions, shaping tomorrow's leaders since 1985.
        </p>
      </section>

      {/* Vision & Mission */}
      <section className="relative z-10 max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8 mb-20">
        <Reveal>
          <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-3xl p-8 h-full hover:border-gold-500/30 transition-all duration-500">
            <div className="text-4xl mb-4">🔭</div>
            <h2 className="text-2xl font-[family-name:var(--font-display)] text-white mb-4">Our Vision</h2>
            <p className="text-gold-200/70 leading-relaxed">
              To be the premier educational network where every child's potential is discovered,
              nurtured, and celebrated — from early years to global opportunities.
            </p>
          </div>
        </Reveal>

        <Reveal>
          <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-3xl p-8 h-full hover:border-gold-500/30 transition-all duration-500">
            <div className="text-4xl mb-4">🎯</div>
            <h2 className="text-2xl font-[family-name:var(--font-display)] text-white mb-4">Our Mission</h2>
            <p className="text-gold-200/70 leading-relaxed">
              To deliver world‑class education through four specialized institutions,
              each tailored to a specific stage of a learner's journey, united by a legacy of excellence and innovation.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Director's Message */}
      <section className="relative z-10 max-w-4xl mx-auto mb-20">
        <Reveal>
          <div className="bg-white/[0.03] backdrop-blur-md border border-gold-500/20 rounded-3xl p-8 md:p-12 text-center">
            <div className="text-5xl mb-6">💬</div>
            <blockquote className="border-l-2 border-gold-500 pl-6 italic text-gold-300 text-lg md:text-xl leading-relaxed">
              "We are not just building schools — we are building the future of Pakistan,
              one student at a time. At Pearls Education City, every child finds a path to greatness."
            </blockquote>
            <p className="mt-6 text-gold-400 font-semibold tracking-wide">
              — Director, Pearls Education City
            </p>
          </div>
        </Reveal>
      </section>

      {/* Legacy Stats */}
      <section className="relative z-10 max-w-5xl mx-auto border-t border-white/5 pt-20">
        <Reveal>
          <h2 className="gold-text text-3xl md:text-5xl font-bold text-center mb-16 font-[family-name:var(--font-display)]">
            Our Legacy in Numbers
          </h2>
        </Reveal>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <AnimatedCounter target={40} suffix="+" label="Years" />
          <AnimatedCounter target={3000} suffix="+" label="Students" />
          <AnimatedCounter target={300} suffix="+" label="Teachers" />
          <AnimatedCounter target={4} label="Institutions" />
        </div>
      </section>

      <style jsx>{`
        @keyframes float-logo {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-25px); }
        }
      `}</style>
    </main>
  );
}