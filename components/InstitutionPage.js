"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

/* =====================================================
   GOLD PARTICLE FIELD (mouse‑reactive, depth feel)
   ===================================================== */
function ParticleField() {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -1000, y: -1000 });
  const animationRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let particles = [];
    const MAX = 100;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const handleMouse = (e) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
    };
    window.addEventListener("mousemove", handleMouse);

    class Particle {
      constructor() {
        this.reset();
      }
      reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * 0.3;
        this.vy = (Math.random() - 0.5) * 0.3;
        this.size = Math.random() * 2.5 + 0.5;
        this.opacity = Math.random() * 0.6 + 0.2;
        this.life = Math.random() * 200 + 100;
        this.age = 0;
      }
      update() {
        this.age++;
        if (this.age > this.life) this.reset();

        const dx = mouseRef.current.x - this.x;
        const dy = mouseRef.current.y - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < 200) {
          const force = (200 - dist) / 200;
          this.vx += (dx / dist) * force * 0.03;
          this.vy += (dy / dist) * force * 0.03;
        }

        this.vx *= 0.99;
        this.vy *= 0.99;
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
        if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
      }
      draw() {
        ctx.fillStyle = `rgba(212, 175, 55, ${this.opacity})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < MAX; i++) particles.push(new Particle());

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.update();
        p.draw();
      });
      animationRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationRef.current);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouse);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 pointer-events-none"
      style={{ opacity: 0.5 }}
    />
  );
}

/* =====================================================
   FLOATING LOGOS (mouse‑reactive, 5 logos)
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
    size: 50 + i * 5,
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
              opacity: 0.08,
              filter: "drop-shadow(0 0 20px rgba(212,175,55,0.2))",
              transform: `rotate(${b.rot}deg) translateX(${mousePos.x * (i % 2 === 0 ? 0.25 : -0.2)}px) translateY(${mousePos.y * 0.15}px)`,
            }}
          />
        </div>
      ))}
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
   PARALLAX CARD (tilts with mouse)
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
   MAGNETIC BUTTON
   ===================================================== */
function MagneticButton({ href, children, variant = "filled" }) {
  const btnRef = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;
    setPos({ x: x * 0.3, y: y * 0.3 });
  };

  const handleMouseLeave = () => setPos({ x: 0, y: 0 });

  const baseClasses =
    "inline-block px-10 py-4 rounded-full font-semibold text-sm tracking-wide transition-all duration-300";
  const variantClasses =
    variant === "filled"
      ? "bg-gold-500 text-royal-950 hover:bg-gold-400 hover:shadow-[0_0_40px_rgba(212,175,55,0.5)]"
      : "border-2 border-gold-500/60 text-gold-400 hover:bg-gold-500/10 hover:border-gold-400";

  return (
    <Link
      href={href}
      ref={btnRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`${baseClasses} ${variantClasses}`}
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transition: "transform 0.15s ease-out" }}
    >
      {children}
    </Link>
  );
}

/* =====================================================
   MAIN INSTITUTION PAGE
   ===================================================== */
export default function InstitutionPage({ institution }) {
  const [classes, setClasses] = useState([]);

  useEffect(() => {
    const fetchClasses = async () => {
      const { data: inst } = await supabase
        .from("institutions")
        .select("id")
        .eq("slug", institution.slug)
        .single();

      if (!inst) return;

      const { data } = await supabase
        .from("classes")
        .select("name, grade_level")
        .eq("institution_id", inst.id)
        .order("name");

      setClasses(data || []);
    };
    fetchClasses();
  }, [institution.slug]);

  return (
    <main className="relative pt-24 pb-20 px-6 max-w-6xl mx-auto">
      <ParticleField />
      <FloatingLogos />

      {/* ===== HERO ===== */}
      <section className="relative z-10 flex flex-col md:flex-row items-center gap-10 mb-20 pt-10">
        <div className="flex-1 text-center md:text-left">
          <Link
            href="/"
            className="text-gold-400 hover:text-gold-300 text-sm inline-flex items-center gap-2 mb-4 transition group"
          >
            <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Home
          </Link>
          <h1 className="gold-text text-4xl md:text-7xl font-bold font-[family-name:var(--font-display)] mb-4">
            {institution.name}
          </h1>
          <p className="text-gold-400 text-sm tracking-widest uppercase mb-6 font-semibold">
            {institution.campus}
          </p>
          <p className="text-gold-200/70 text-lg leading-relaxed max-w-xl">
            {institution.description}
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <MagneticButton href={`/admissions/${institution.slug}`} variant="filled">
              Apply Now
            </MagneticButton>
            <MagneticButton href={`/gallery/${institution.slug}`} variant="outline">
              View Gallery
            </MagneticButton>
          </div>
        </div>
        <div className="flex-shrink-0">
          <img
            src={institution.logo}
            alt={institution.name}
            className="w-40 md:w-56 h-auto drop-shadow-[0_0_60px_rgba(212,175,55,0.5)]"
          />
        </div>
      </section>

      {/* ===== ABOUT / VISION ===== */}
      <Reveal>
        <section className="relative z-10 mb-20">
          <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-3xl p-8 md:p-12">
            <h2 className="gold-text text-3xl font-bold font-[family-name:var(--font-display)] mb-6">Our Story</h2>
            <p className="text-gold-200/70 leading-relaxed text-lg">
              {institution.about}
            </p>
          </div>
        </section>
      </Reveal>

      {/* ===== PROGRAMS / CLASSES ===== */}
      {classes.length > 0 && (
        <Reveal>
          <section className="relative z-10 mb-20">
            <h2 className="gold-text text-3xl md:text-5xl font-bold text-center mb-12 font-[family-name:var(--font-display)]">
              Programs Offered
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {classes.map((cls) => (
                <ParallaxCard key={cls.name}>
                  <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-2xl p-6 hover:border-gold-500/30 transition-all duration-300">
                    <h3 className="text-xl font-semibold text-white font-[family-name:var(--font-display)] mb-2">
                      {cls.name}
                    </h3>
                    {cls.grade_level && (
                      <p className="text-gold-400 text-sm">Level {cls.grade_level}</p>
                    )}
                  </div>
                </ParallaxCard>
              ))}
            </div>
          </section>
        </Reveal>
      )}

      {/* ===== FACULTY ===== */}
      <Reveal>
        <section className="relative z-10 mb-20">
          <h2 className="gold-text text-3xl md:text-5xl font-bold text-center mb-12 font-[family-name:var(--font-display)]">
            Meet Our Faculty
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
            {institution.faculty.map((member, i) => (
              <ParallaxCard key={i}>
                <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-2xl p-6 text-center hover:border-gold-500/30 transition-all duration-300">
                  <div className="w-20 h-20 rounded-full bg-royal-800 mx-auto mb-4 overflow-hidden border-2 border-gold-500/30">
                    <img
                      src={member.photo || `https://ui-avatars.com/api/?name=${member.name}&background=D4AF37&color=050816&size=80`}
                      alt={member.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h3 className="text-white font-semibold">{member.name}</h3>
                  <p className="text-gold-400 text-xs mt-1">{member.role}</p>
                  <p className="text-gold-200/60 text-xs mt-2">{member.qualification}</p>
                </div>
              </ParallaxCard>
            ))}
          </div>
        </section>
      </Reveal>

      {/* ===== CTA ===== */}
      <Reveal>
        <section className="relative z-10 text-center py-16">
          <h2 className="gold-text text-3xl md:text-5xl font-bold mb-6 font-[family-name:var(--font-display)]">
            Ready to Join {institution.name}?
          </h2>
          <p className="text-gold-200/70 text-lg mb-8">
            Take the first step towards a bright future.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <MagneticButton href={`/admissions/${institution.slug}`} variant="filled">
              Apply Now
            </MagneticButton>
            <MagneticButton href={`/gallery/${institution.slug}`} variant="outline">
              View Gallery
            </MagneticButton>
          </div>
        </section>
      </Reveal>

      <style jsx>{`
        @keyframes float-logo {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-25px); }
        }
      `}</style>
    </main>
  );
}