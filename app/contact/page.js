"use client";

import { useState, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import usePageTitle from "@/hooks/usePageTitle";

/* =====================================================
   FLOATING LOGOS (reused)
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
   MAGNETIC BUTTON
   ===================================================== */
function MagneticButton({ children, variant = "filled", onClick, type = "button", disabled = false }) {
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
      ? "bg-gold-500 text-royal-950 hover:bg-gold-400 hover:shadow-[0_0_40px_rgba(212,175,55,0.5)] disabled:opacity-50 disabled:cursor-not-allowed"
      : "border-2 border-gold-500/60 text-gold-400 hover:bg-gold-500/10 hover:border-gold-400 disabled:opacity-50 disabled:cursor-not-allowed";

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      ref={btnRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`${baseClasses} ${variantClasses} w-full`}
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transition: "transform 0.15s ease-out" }}
    >
      {children}
    </button>
  );
}

/* =====================================================
   MAIN CONTACT PAGE
   ===================================================== */
export default function ContactPage() {
  usePageTitle("Contact Us");

  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const { error: insertError } = await supabase.from("messages").insert([
      {
        name: form.name,
        email: form.email,
        message: form.message,
      },
    ]);

    setLoading(false);

    if (insertError) {
      setError("Could not send your message. Please try again.");
    } else {
      setSent(true);
    }
  };

  return (
    <main className="relative pt-24 pb-20 px-6 max-w-6xl mx-auto overflow-x-hidden">
      <FloatingLogos />

      {/* Hero */}
      <section className="relative z-10 text-center mb-16">
        <p className="text-gold-400 text-xs tracking-[0.2em] uppercase mb-4 font-semibold">
          Get In Touch
        </p>
        <h1 className="gold-text text-4xl md:text-7xl font-bold font-[family-name:var(--font-display)] mb-6">
          Contact Us
        </h1>
        <p className="text-gold-200/70 text-lg max-w-xl mx-auto leading-relaxed">
          We'd love to hear from you. Visit our campus or reach out via phone or WhatsApp.
        </p>
      </section>

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* ===== LEFT – Contact info + form ===== */}
        <div className="space-y-8">
          {/* Contact cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-2xl p-5 hover:border-gold-500/30 transition-all duration-300">
              <div className="text-2xl mb-2">📍</div>
              <h3 className="text-gold-400 font-semibold text-sm mb-1">Bhowana Campus</h3>
              <p className="text-gold-200/60 text-sm">HJ4P+87F, Rang Shah Bhawana, Pakistan</p>
            </div>
            <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-2xl p-5 hover:border-gold-500/30 transition-all duration-300">
              <div className="text-2xl mb-2">📞</div>
              <h3 className="text-gold-400 font-semibold text-sm mb-1">Phone</h3>
              <p className="text-gold-200/60 text-sm">+92 300 0000000</p>
            </div>
            <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-2xl p-5 hover:border-gold-500/30 transition-all duration-300">
              <div className="text-2xl mb-2">✉️</div>
              <h3 className="text-gold-400 font-semibold text-sm mb-1">Email</h3>
              <p className="text-gold-200/60 text-sm">info@pearls.edu.pk</p>
            </div>
            <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-2xl p-5 hover:border-gold-500/30 transition-all duration-300">
              <div className="text-2xl mb-2">💬</div>
              <h3 className="text-gold-400 font-semibold text-sm mb-1">WhatsApp</h3>
              <a
                href="https://wa.me/923000000000"
                target="_blank"
                className="text-green-400 hover:text-green-300 text-sm transition"
              >
                Chat with us
              </a>
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-3xl p-6 md:p-8">
            <h2 className="text-xl font-[family-name:var(--font-display)] text-white mb-6">Send a Message</h2>
            {sent ? (
              <div className="text-center py-8">
                <div className="text-5xl mb-4">✅</div>
                <p className="text-green-400 font-semibold">Message sent successfully!</p>
                <p className="text-gold-200/60 text-sm mt-2">We'll get back to you within 24 hours.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="text"
                  placeholder="Your Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/40 focus:outline-none focus:border-gold-500/50 transition"
                  required
                />
                <input
                  type="email"
                  placeholder="Email Address"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/40 focus:outline-none focus:border-gold-500/50 transition"
                  required
                />
                <textarea
                  placeholder="Your Message"
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/40 focus:outline-none focus:border-gold-500/50 transition resize-none"
                  required
                />
                {error && (
                  <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">
                    {error}
                  </div>
                )}
                <MagneticButton type="submit" variant="filled" disabled={loading}>
                  {loading ? "Sending…" : "Send Message"}
                </MagneticButton>
              </form>
            )}
          </div>
        </div>

        {/* ===== RIGHT – Map ===== */}
        <div className="bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-3xl overflow-hidden h-[500px] lg:h-auto">
          <iframe
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3399.8474231622595!2d72.63310347635297!3d31.555801674197713!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3923cb9e658dee71%3A0xa12a880ee3afbbb9!2sPearls%20international%20college!5e0!3m2!1sen!2s!4v1777310465780!5m2!1sen!2s"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            allowFullScreen
            title="Pearls Education City – Bhowana Campus"
          />
        </div>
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