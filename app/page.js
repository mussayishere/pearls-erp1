"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";

/* =====================================================
   GOLD PARTICLE FIELD (mouse‑reactive, 3D depth feel)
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
    const MAX = 120;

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
        this.life = Math.random() * 250 + 100;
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
      style={{ opacity: 0.45 }}
    />
  );
}

/* =====================================================
   FLOATING ALL 5 LOGOS (mouse‑reactive, 3D illusion)
   ===================================================== */
function FloatingLogos() {
  const containerRef = useRef(null);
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
    top: `${20 + (i % 2) * 30}%`,
    delay: `${i * 0.7}s`,
    size: 60 + i * 5,
    rot: i % 2 === 0 ? -12 - i * 2 : 12 + i * 2,
  }));

  return (
    <div ref={containerRef} className="absolute inset-0 overflow-hidden pointer-events-none">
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
              opacity: 0.13,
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
function MagneticButton({ href, children, variant = "filled", onClick }) {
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

  const Comp = href ? Link : "button";
  const props = href ? { href } : { onClick };

  return (
    <Comp
      {...props}
      ref={btnRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`${baseClasses} ${variantClasses}`}
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transition: "transform 0.15s ease-out" }}
    >
      {children}
    </Comp>
  );
}

/* =====================================================
   ANIMATED COUNTER (scroll‑triggered, fast count up)
   ===================================================== */
function AnimatedCounter({ target, suffix = "", label }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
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
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(start);
      }
    }, 16);
    return () => clearInterval(timer);
  }, [visible, target]);

  return (
    <div ref={ref} className="text-center">
      <p className="gold-text text-5xl md:text-7xl font-bold font-[family-name:var(--font-mono)] tabular-nums">
        {count.toLocaleString()}
        {suffix}
      </p>
      <p className="text-gold-200/60 text-sm mt-2 uppercase tracking-widest">{label}</p>
    </div>
  );
}

/* =====================================================
   MAIN HOMEPAGE
   ===================================================== */
export default function HomePage() {
  const institutions = [
    {
      slug: "allied",
      name: "Allied School",
      campus: "Anwar Jannat Campus",
      logo: "/logos/allied.png",
      accent: "border-allied-sky",
      text: "K–10 matric school · Project of PGC · Since 1985",
    },
    {
      slug: "college",
      name: "Pearls International College",
      campus: "Intermediate & A‑Levels",
      logo: "/logos/college.png",
      accent: "border-college-emerald",
      text: "FSc, ICS, FA · Globally connected, locally engaged",
    },
    {
      slug: "montessori",
      name: "Pearls Montessori",
      campus: "Early Years",
      logo: "/logos/montessori.png",
      accent: "border-montessori-orange",
      text: "Playgroup to KG · Where curiosity blooms",
    },
    {
      slug: "uniglobal",
      name: "Pearls UniGlobal",
      campus: "Study Abroad",
      logo: "/logos/uniglobal.png",
      accent: "border-uniglobal-bronze",
      text: "Visa & consultancy · Your global future starts here",
    },
  ];

  return (
    <main className="relative overflow-x-hidden">
      <ParticleField />

      {/* ==================== HERO ==================== */}
      <section className="relative z-10 flex flex-col items-center justify-center min-h-screen text-center px-6 pt-20">
        <FloatingLogos />

        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gold-500/10 rounded-full blur-[150px] pointer-events-none" />

        <img
          src="/logos/pearls.png"
          alt="Pearls Education City"
          className="relative w-32 md:w-44 h-auto mb-8 drop-shadow-[0_0_60px_rgba(212,175,55,0.5)] animate-float-slow"
        />

        <h1 className="relative gold-text text-4xl sm:text-5xl md:text-8xl font-bold mb-6 leading-[0.9] tracking-tight font-[family-name:var(--font-display)]">
          Pearls Education City
        </h1>

        <p className="relative text-gold-200/80 text-base sm:text-lg md:text-xl max-w-2xl mb-12 leading-relaxed font-light">
          Where heritage meets the future of learning — four institutions, one vision.
        </p>

        <div className="relative flex flex-col sm:flex-row gap-4">
          <MagneticButton href="/admissions" variant="filled">
            Apply for Admission
          </MagneticButton>
          <MagneticButton href="#campuses" variant="outline">
            Explore Campuses
          </MagneticButton>
        </div>

        <div className="absolute bottom-10 flex flex-col items-center gap-2 animate-bounce">
          <span className="text-gold-400/50 text-xs tracking-[0.3em] uppercase">Scroll</span>
          <div className="w-4 h-8 border-2 border-gold-500/30 rounded-full flex justify-center">
            <div className="w-1 h-2 bg-gold-500/60 rounded-full mt-1 animate-scroll-dot" />
          </div>
        </div>
      </section>

      {/* ==================== FOUR PILLARS ==================== */}
      <section id="campuses" className="relative z-10 max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <p className="text-gold-400 text-xs tracking-[0.2em] uppercase mb-4 font-semibold">
            Our Institutions
          </p>
          <h2 className="gold-text text-3xl md:text-6xl font-bold font-[family-name:var(--font-display)]">
            Four Pillars of Excellence
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {institutions.map((inst) => (
            <ParallaxCard key={inst.slug}>
              <Link
                href={`/${inst.slug}`}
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
                    Explore
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </span>
                </div>
              </Link>
            </ParallaxCard>
          ))}
        </div>
      </section>

      {/* ==================== STATS ==================== */}
      <section className="relative z-10 border-t border-white/5 py-20">
        <div className="max-w-6xl mx-auto px-6">
          <h2 className="gold-text text-3xl md:text-5xl font-bold text-center mb-16 font-[family-name:var(--font-display)]">
            Our Legacy in Numbers
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <AnimatedCounter target={3000} suffix="+" label="Students" />
            <AnimatedCounter target={300} suffix="+" label="Educators" />
            <AnimatedCounter target={40} suffix="+" label="Years Legacy" />
            <AnimatedCounter target={94} suffix="%" label="University Placement" />
          </div>
        </div>
      </section>

      {/* ==================== CTA ==================== */}
      <section className="relative z-10 py-24 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-gold-500/5 to-transparent" />
        <div className="relative max-w-3xl mx-auto">
          <h2 className="gold-text text-3xl md:text-6xl font-bold mb-6 font-[family-name:var(--font-display)]">
            Ready to Begin?
          </h2>
          <p className="text-gold-200/70 text-lg mb-8">
            Join thousands of students shaping their future at Pearls Education City.
          </p>
          <MagneticButton href="/admissions" variant="filled">
            Apply Now
          </MagneticButton>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="relative z-10 border-t border-white/5 bg-royal-950/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
          <div>
            <img src="/logos/pearls.png" className="h-10 w-auto mb-4 opacity-80" />
            <p className="text-gold-200/50 text-sm leading-relaxed">
              A heritage of excellence across four institutions, shaping tomorrow's leaders.
            </p>
          </div>
          <div>
            <h4 className="text-gold-400 text-sm font-semibold uppercase tracking-widest mb-4">Links</h4>
            <ul className="space-y-2 text-sm text-gold-200/60">
              <li><Link href="/about" className="hover:text-gold-300 transition">About Us</Link></li>
              <li><Link href="/admissions" className="hover:text-gold-300 transition">Admissions</Link></li>
              <li><Link href="/contact" className="hover:text-gold-300 transition">Contact</Link></li>
              <li><Link href="/login" className="hover:text-gold-300 transition">Portal Login</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-gold-400 text-sm font-semibold uppercase tracking-widest mb-4">Institutions</h4>
            <ul className="space-y-2 text-sm text-gold-200/60">
              {institutions.map((inst) => (
                <li key={inst.slug}>
                  <Link href={`/gallery/${inst.slug}`} className="hover:text-gold-300 transition">
                    {inst.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="text-gold-400 text-sm font-semibold uppercase tracking-widest mb-4">Contact</h4>
            <ul className="space-y-2 text-sm text-gold-200/60">
              <li>📍 Bhowana, Punjab</li>
              <li>📞 +92 300 0000000</li>
              <li>✉️ info@pearls.edu.pk</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/5 py-4 text-center text-gold-200/30 text-xs">
          © {new Date().getFullYear()} Pearls Education City. All rights reserved.
        </div>
      </footer>

      <style jsx>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-10px); }
        }
        @keyframes float-logo {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-25px); }
        }
        @keyframes scroll-dot {
          0%, 100% { transform: translateY(0); opacity: 0.6; }
          50% { transform: translateY(12px); opacity: 1; }
        }
        .animate-float-slow {
          animation: float-slow 4s ease-in-out infinite;
        }
        .animate-scroll-dot {
          animation: scroll-dot 1.5s ease-in-out infinite;
        }
      `}</style>
    </main>
  );
}