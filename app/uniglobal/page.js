"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import usePageTitle from "@/hooks/usePageTitle";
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
    <div ref={ref}
      className={`transition-all duration-700 ${visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

const COLOR = "#B87333";

const COUNTRIES = [
  { name: "United Kingdom", flag: "🇬🇧", unis: "200+" },
  { name: "Canada", flag: "🇨🇦", unis: "150+" },
  { name: "Australia", flag: "🇦🇺", unis: "120+" },
  { name: "Germany", flag: "🇩🇪", unis: "100+" },
  { name: "United States", flag: "🇺🇸", unis: "300+" },
  { name: "New Zealand", flag: "🇳🇿", unis: "60+" },
  { name: "Malaysia", flag: "🇲🇾", unis: "80+" },
  { name: "Turkey", flag: "🇹🇷", unis: "90+" },
];

const SERVICES = [
  { title: "University Selection", desc: "We match you with the best universities based on your academic profile, budget, and career goals." },
  { title: "Application Assistance", desc: "Complete support: SOPs, recommendation letters, essay editing, and document verification." },
  { title: "Visa Guidance", desc: "Expert visa counselling for student, work, and immigration visas with a 95% success rate." },
  { title: "IELTS / English Prep", desc: "Coaching for IELTS, TOEFL, and PTE to meet language requirements of your target university." },
  { title: "Pre-Departure Briefing", desc: "Everything you need before you fly — accommodation, banking, culture, and arrival support." },
  { title: "Scholarship Guidance", desc: "We identify and help you apply for scholarships to minimise your study costs abroad." },
];

const PROCESS = [
  { step: "01", title: "Free Consultation", desc: "Book a session with our expert counsellors to discuss your goals and options." },
  { step: "02", title: "Profile Assessment", desc: "We evaluate your academic background, language proficiency, and budget." },
  { step: "03", title: "University Shortlist", desc: "Receive a curated list of universities that match your profile and aspirations." },
  { step: "04", title: "Application", desc: "We prepare and submit your applications with all required supporting documents." },
  { step: "05", title: "Visa Processing", desc: "Full visa application support with mock interview preparation." },
  { step: "06", title: "Departure & Beyond", desc: "Pre-departure briefing and continued support once you arrive at your destination." },
];

export default function UniGlobalPage() {
  usePageTitle("Pearls UniGlobal – Study Abroad & Visa Consultancy");

  const [form, setForm] = useState({
    name: "", email: "", phone: "", service_type: "visa_guidance", message: "", preferred_date: "",
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submitConsultation(e) {
    e.preventDefault();
    if (!form.name || !form.email) { setError("Name and email are required."); return; }
    setSending(true); setError("");
    try {
      const { error: se } = await supabase.from("consultations").insert({
        name: form.name, email: form.email, phone: form.phone || null,
        service_type: form.service_type, message: form.message || null,
        preferred_date: form.preferred_date || null, status: "pending",
      });
      if (se) throw se;
      setSent(true);
    } catch (e) { setError(e.message || "Failed to submit. Please call us directly."); }
    finally { setSending(false); }
  }

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div className="absolute top-[-15%] right-[-5%] w-[600px] h-[600px] rounded-full opacity-[0.07]"
          style={{ background: `radial-gradient(circle, ${COLOR}, transparent 70%)`, filter: "blur(80px)" }}/>
        <div className="absolute bottom-[10%] left-[-10%] w-[500px] h-[500px] rounded-full opacity-[0.04]"
          style={{ background: "radial-gradient(circle, #D4AF37, transparent 70%)", filter: "blur(80px)" }}/>
      </div>

      {/* Hero */}
      <section className="relative min-h-[80vh] flex items-center overflow-hidden">
        <div className="absolute inset-0"
          style={{ background: `linear-gradient(135deg, ${COLOR}12 0%, transparent 55%, rgba(212,175,55,0.04) 100%)` }}/>
        <div className="absolute bottom-0 left-0 right-0 h-48"
          style={{ background: "linear-gradient(to bottom, transparent, #050816)" }}/>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 pt-28 pb-16 w-full">
          <div className="grid lg:grid-cols-2 gap-14 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-sm font-medium mb-6"
                style={{ borderColor: `${COLOR}40`, background: `${COLOR}10`, color: COLOR }}>
                <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: COLOR }}/>
                Global Study Abroad Consultancy
              </div>

              <h1 className="text-5xl sm:text-6xl xl:text-7xl font-bold leading-[1.08] tracking-tight mb-6">
                Your Global Future
                <br/>
                <span style={{ background: `linear-gradient(135deg,#E0C158,${COLOR})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  Starts Here
                </span>
              </h1>

              <p className="text-white/55 text-lg leading-relaxed mb-10 max-w-lg">
                Expert visa counselling and university admissions support for Pakistan's top study
                destinations. Hundreds of students successfully placed worldwide.
              </p>

              <div className="flex flex-wrap gap-4">
                <a href="#consult"
                  className="px-7 py-3.5 rounded-2xl font-semibold text-[#050816] transition-all hover:opacity-90 hover:shadow-[0_0_32px_rgba(184,115,51,0.4)]"
                  style={{ background: `linear-gradient(135deg,#E0C158,${COLOR})` }}>
                  Book Free Consultation
                </a>
                <a href="#services"
                  className="px-7 py-3.5 rounded-2xl font-semibold border border-white/15 text-white/80 hover:text-white hover:bg-white/5 transition-all">
                  Our Services
                </a>
              </div>
            </div>

            <div className="flex justify-center lg:justify-end">
              <div className="relative w-56 h-56 lg:w-72 lg:h-72 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full"
                  style={{ background: `radial-gradient(circle, ${COLOR}20, transparent 70%)`, filter: "blur(24px)" }}/>
                <img src="/logos/uniglobal.png" alt="Pearls UniGlobal"
                  className="relative w-full h-full object-contain"
                  style={{ filter: `drop-shadow(0 0 48px ${COLOR}35)` }}/>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-14 border-y border-white/5" style={{ background: "rgba(255,255,255,0.015)" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          {[
            { val: "500+", label: "Students Placed" },
            { val: "8", label: "Countries" },
            { val: "95%", label: "Visa Success Rate" },
            { val: "10+", label: "Years Experience" },
          ].map((s, i) => (
            <Reveal key={i} delay={i * 80}>
              <p className="text-4xl font-bold tabular-nums"
                style={{ background: `linear-gradient(135deg, ${COLOR}, #D4AF37)`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {s.val}
              </p>
              <p className="text-white/45 text-sm mt-1.5 tracking-wide">{s.label}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Services */}
      <section id="services" className="py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="text-center mb-16">
              <p className="text-xs font-bold tracking-[0.2em] uppercase mb-3" style={{ color: COLOR }}>What We Offer</p>
              <h2 className="text-4xl font-bold text-white mb-4">Our Services</h2>
              <p className="text-white/45 max-w-xl mx-auto">Comprehensive end-to-end support for your international education journey</p>
            </div>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {SERVICES.map((s, i) => (
              <Reveal key={i} delay={i * 70}>
                <div className="group rounded-2xl p-6 border border-white/8 h-full transition-all duration-300"
                  style={{ background: "rgba(255,255,255,0.02)" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = `${COLOR}35`; e.currentTarget.style.background = `${COLOR}04`; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5 text-sm font-bold font-mono"
                    style={{ background: `${COLOR}18`, color: COLOR, border: `1px solid ${COLOR}25` }}>
                    {String(i + 1).padStart(2, "0")}
                  </div>
                  <h3 className="text-white font-semibold text-lg mb-2">{s.title}</h3>
                  <p className="text-white/45 text-sm leading-relaxed">{s.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Countries */}
      <section className="py-24 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="text-center mb-16">
              <p className="text-xs font-bold tracking-[0.2em] uppercase mb-3" style={{ color: COLOR }}>Study Destinations</p>
              <h2 className="text-4xl font-bold text-white mb-4">Countries We Cover</h2>
              <p className="text-white/45">Strong partnerships with universities across 8+ countries</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {COUNTRIES.map((c, i) => (
              <Reveal key={i} delay={i * 60}>
                <div className="rounded-2xl p-5 text-center border border-white/8 transition-all duration-300 hover:border-white/15"
                  style={{ background: "rgba(255,255,255,0.02)" }}>
                  <span className="text-5xl block mb-3">{c.flag}</span>
                  <p className="text-white font-semibold text-sm">{c.name}</p>
                  <p className="text-white/35 text-xs mt-1">{c.unis} Universities</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="py-24 border-t border-white/5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="text-center mb-16">
              <p className="text-xs font-bold tracking-[0.2em] uppercase mb-3" style={{ color: COLOR }}>How It Works</p>
              <h2 className="text-4xl font-bold text-white mb-4">Our 6-Step Process</h2>
              <p className="text-white/45">From consultation to departure — we guide you every step of the way</p>
            </div>
          </Reveal>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {PROCESS.map((p, i) => (
              <Reveal key={i} delay={i * 70}>
                <div className="flex gap-4">
                  <div className="shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center text-sm font-bold font-mono border"
                    style={{ background: `${COLOR}18`, borderColor: `${COLOR}35`, color: COLOR }}>
                    {p.step}
                  </div>
                  <div>
                    <h3 className="text-white font-semibold mb-1">{p.title}</h3>
                    <p className="text-white/45 text-sm leading-relaxed">{p.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Consultation Form */}
      <section id="consult" className="py-24 border-t border-white/5">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <Reveal>
            <div className="text-center mb-10">
              <p className="text-xs font-bold tracking-[0.2em] uppercase mb-3" style={{ color: COLOR }}>Free Session</p>
              <h2 className="text-4xl font-bold text-white mb-4">Book Free Consultation</h2>
              <p className="text-white/45">
                Fill in your details and our counsellor will get back to you within 24 hours
              </p>
            </div>
          </Reveal>

          {sent ? (
            <div className="rounded-3xl p-10 text-center border"
              style={{ background: "rgba(34,197,94,0.06)", borderColor: "rgba(34,197,94,0.25)" }}>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-2xl mx-auto mb-5"
                style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)" }}>
                ✓
              </div>
              <h3 className="text-white font-bold text-xl mb-2">Consultation Booked!</h3>
              <p className="text-white/50">We'll contact you within 24 hours to confirm your session.</p>
            </div>
          ) : (
            <form onSubmit={submitConsultation} className="rounded-3xl p-8 border border-white/8 space-y-4"
              style={{ background: "rgba(255,255,255,0.02)" }}>
              {error && (
                <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-4 text-red-400 text-sm">{error}</div>
              )}
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Full Name *</label>
                  <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#B87333]/40 transition-colors"
                    placeholder="Your name"/>
                </div>
                <div>
                  <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Email *</label>
                  <input required type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#B87333]/40 transition-colors"
                    placeholder="your@email.com"/>
                </div>
                <div>
                  <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Phone</label>
                  <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#B87333]/40 transition-colors"
                    placeholder="03xx-xxxxxxx"/>
                </div>
                <div>
                  <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Service Needed</label>
                  <select value={form.service_type} onChange={e => setForm(f => ({ ...f, service_type: e.target.value }))}
                    className="w-full bg-[#0A1A4A] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#B87333]/40 transition-colors">
                    <option value="visa_guidance">Visa Guidance</option>
                    <option value="university_selection">University Selection</option>
                    <option value="ielts_prep">IELTS Preparation</option>
                    <option value="document_help">Document Help</option>
                    <option value="general">General Inquiry</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Preferred Date</label>
                  <input type="date" value={form.preferred_date} onChange={e => setForm(f => ({ ...f, preferred_date: e.target.value }))}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#B87333]/40 transition-colors"/>
                </div>
              </div>
              <div>
                <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Message / Country of Interest</label>
                <textarea value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#B87333]/40 transition-colors resize-none"
                  rows={3} placeholder="Tell us about your plans and target country…"/>
              </div>
              <button type="submit" disabled={sending}
                className="w-full py-4 rounded-2xl font-semibold text-[#050816] transition-all hover:opacity-90 hover:shadow-[0_0_24px_rgba(184,115,51,0.4)] disabled:opacity-50"
                style={{ background: `linear-gradient(135deg,#E0C158,${COLOR})` }}>
                {sending ? "Submitting…" : "Book Free Consultation"}
              </button>
            </form>
          )}

          <div className="mt-8 text-center text-white/35 text-sm">
            Or call us directly:{" "}
            <a href="tel:+923001234567" className="hover:underline" style={{ color: COLOR }}>+92 300 1234567</a>
            <span className="mx-3">·</span>
            <a href="mailto:uniglobal@pearlseducation.com" className="hover:underline" style={{ color: COLOR }}>uniglobal@pearlseducation.com</a>
          </div>
        </div>
      </section>
    </div>
  );
}
