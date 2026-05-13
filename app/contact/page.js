"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import usePageTitle from "@/hooks/usePageTitle";

const GoogleMap = dynamic(() => import("@/components/GoogleMap"), { ssr: false });

const CONTACT_INFO = [
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/>
      </svg>
    ),
    label: "Campus Address",
    value: "HJ4P+87F, Rang Shah Bhawana, Punjab, Pakistan",
    href: "https://maps.google.com/?q=Pearls+International+College+Bhowana",
  },
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/>
      </svg>
    ),
    label: "Phone",
    value: "+92 300 0000000",
    href: "tel:+923000000000",
  },
  {
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/>
      </svg>
    ),
    label: "Email",
    value: "info@pearls.edu.pk",
    href: "mailto:info@pearls.edu.pk",
  },
  {
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
      </svg>
    ),
    label: "WhatsApp",
    value: "Chat with us",
    href: "https://wa.me/923000000000",
    green: true,
  },
];

export default function ContactPage() {
  usePageTitle("Contact Us");

  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error: insertError } = await supabase.from("messages").insert([{
      name: form.name, email: form.email, message: `[${form.subject || "General"}] ${form.message}`,
    }]);
    setLoading(false);
    if (insertError) setError("Could not send your message. Please try again or call us directly.");
    else setSent(true);
  };

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div className="absolute top-[-10%] left-[-5%] w-[600px] h-[600px] rounded-full opacity-[0.06]"
          style={{ background: "radial-gradient(circle, #D4AF37, transparent 70%)", filter: "blur(80px)" }}/>
        <div className="absolute bottom-[10%] right-[-10%] w-[500px] h-[500px] rounded-full opacity-[0.04]"
          style={{ background: "radial-gradient(circle, #3BB4E5, transparent 70%)", filter: "blur(80px)" }}/>
      </div>

      {/* Hero */}
      <section className="relative pt-32 pb-16 text-center overflow-hidden">
        <div className="absolute inset-0"
          style={{ background: "linear-gradient(135deg, rgba(212,175,55,0.06) 0%, transparent 60%)" }}/>
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/8 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]"/>
            <span className="text-[#D4AF37] text-sm font-medium">We'd Love to Hear From You</span>
          </div>
          <h1 className="text-5xl sm:text-6xl font-bold mb-5">
            Get In{" "}
            <span style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              Touch
            </span>
          </h1>
          <p className="text-white/50 text-lg leading-relaxed">
            Visit our campus, send us a message, or reach out via phone or WhatsApp —
            our team is ready to help.
          </p>
        </div>
      </section>

      {/* Main content */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid lg:grid-cols-2 gap-10">

          {/* Left: info + form */}
          <div className="space-y-8">
            {/* Contact info cards */}
            <div className="grid sm:grid-cols-2 gap-4">
              {CONTACT_INFO.map((c, i) => (
                <a key={i} href={c.href} target={c.href.startsWith("http") ? "_blank" : undefined}
                  rel="noreferrer"
                  className="group flex items-start gap-4 p-5 rounded-2xl border border-white/8 hover:border-[#D4AF37]/30 transition-all duration-300"
                  style={{ background: "rgba(255,255,255,0.02)" }}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${c.green ? "text-green-400" : "text-[#D4AF37]"}`}
                    style={{ background: c.green ? "rgba(34,197,94,0.1)" : "rgba(212,175,55,0.1)", border: `1px solid ${c.green ? "rgba(34,197,94,0.2)" : "rgba(212,175,55,0.2)"}` }}>
                    {c.icon}
                  </div>
                  <div className="min-w-0">
                    <p className="text-white/40 text-xs font-medium tracking-wide uppercase mb-1">{c.label}</p>
                    <p className={`text-sm font-medium leading-snug group-hover:underline truncate ${c.green ? "text-green-400" : "text-white/80"}`}>
                      {c.value}
                    </p>
                  </div>
                </a>
              ))}
            </div>

            {/* Contact form */}
            <div className="rounded-3xl p-7 border border-white/8"
              style={{ background: "rgba(255,255,255,0.02)" }}>
              <h2 className="text-xl font-bold text-white mb-6">Send a Message</h2>

              {sent ? (
                <div className="text-center py-10">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl mx-auto mb-4"
                    style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)" }}>
                    ✓
                  </div>
                  <p className="text-white font-semibold text-lg mb-2">Message Sent!</p>
                  <p className="text-white/45 text-sm">We'll get back to you within 24 hours.</p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Full Name *</label>
                      <input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#D4AF37]/40 transition-colors"
                        placeholder="Your full name"/>
                    </div>
                    <div>
                      <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Email *</label>
                      <input required type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#D4AF37]/40 transition-colors"
                        placeholder="your@email.com"/>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Phone</label>
                      <input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#D4AF37]/40 transition-colors"
                        placeholder="03xx-xxxxxxx"/>
                    </div>
                    <div>
                      <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Subject</label>
                      <select value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))}
                        className="w-full bg-[#0A1A4A] border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40 transition-colors">
                        <option value="">General Inquiry</option>
                        <option value="Admissions">Admissions</option>
                        <option value="Fee Structure">Fee Structure</option>
                        <option value="Academic">Academic</option>
                        <option value="UniGlobal / Visa">UniGlobal / Visa</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-white/40 text-xs font-medium uppercase tracking-wide block mb-1.5">Message *</label>
                    <textarea required rows={4} value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                      className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#D4AF37]/40 transition-colors resize-none"
                      placeholder="How can we help you?"/>
                  </div>

                  {error && (
                    <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-4 text-red-400 text-sm">{error}</div>
                  )}

                  <button type="submit" disabled={loading}
                    className="w-full py-3.5 rounded-xl font-semibold text-[#050816] transition-all hover:opacity-90 hover:shadow-[0_0_24px_rgba(212,175,55,0.35)] disabled:opacity-50"
                    style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
                    {loading ? "Sending…" : "Send Message"}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Right: map (loaded entirely on client, no hydration risk) */}
          <div
            className="rounded-3xl overflow-hidden border border-white/8 min-h-[500px] lg:min-h-0"
            suppressHydrationWarning
          >
            <GoogleMap />
          </div>
        </div>
      </section>
    </div>
  );
}