"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

/* =====================================================
   GOLD PARTICLE FIELD (mouse‑reactive)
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
              opacity: 0.06,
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
   404 SPACE SCENE
   ===================================================== */
export default function NotFound() {
  return (
    <main className="relative min-h-screen flex items-center justify-center px-6 overflow-hidden">
      <ParticleField />
      <FloatingLogos />

      <div className="relative z-10 text-center max-w-2xl">
        {/* Astronaut / planet illustration (CSS art) */}
        <div className="mb-8 flex justify-center">
          <div className="relative w-48 h-48 animate-float-astronaut">
            {/* Simple planet ring */}
            <div className="absolute inset-0 rounded-full border-4 border-gold-500/20 opacity-50 animate-spin-slow" />
            <div className="absolute inset-4 rounded-full bg-gradient-to-br from-gold-500/20 to-royal-900 border border-gold-500/30" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-6xl">🪐</span>
            </div>
          </div>
        </div>

        {/* 404 Number */}
        <h1 className="text-[10rem] md:text-[15rem] font-bold gold-text font-[family-name:var(--font-display)] leading-none opacity-30 select-none animate-pulse">
          404
        </h1>

        <div className="-mt-8 mb-6">
          <h2 className="gold-text text-4xl md:text-6xl font-bold font-[family-name:var(--font-display)]">
            Lost in Space
          </h2>
          <p className="text-gold-200/70 text-lg mt-4 max-w-lg mx-auto leading-relaxed">
            The page you're looking for has drifted into a black hole. Let's navigate you back to familiar territory.
          </p>
        </div>

        <div className="flex flex-wrap gap-4 justify-center mt-10">
          <MagneticButton href="/" variant="filled">
            🚀 Return Home
          </MagneticButton>
          <MagneticButton href="/contact" variant="outline">
            📡 Contact Us
          </MagneticButton>
        </div>
      </div>

      <style jsx>{`
        @keyframes float-logo {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-25px); }
        }
        @keyframes float-astronaut {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-15px) rotate(3deg); }
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-float-astronaut {
          animation: float-astronaut 6s ease-in-out infinite;
        }
        .animate-spin-slow {
          animation: spin-slow 20s linear infinite;
        }
      `}</style>
    </main>
  );
}