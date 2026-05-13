"use client";

import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { ToastProvider } from "@/contexts/ToastContext";

/* ── Cookie Consent Banner ──────────────────────────────────── */
function CookieBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const accepted = localStorage.getItem("cookie_consent");
    if (!accepted) setVisible(true);
  }, []);

  const accept = () => {
    localStorage.setItem("cookie_consent", "accepted");
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 z-[9998] max-w-sm w-[calc(100vw-2rem)] bg-[#0A1A4A]/95 backdrop-blur-xl border border-white/10 rounded-2xl p-4 shadow-2xl">
      <p className="text-white/70 text-sm leading-relaxed mb-3">
        We use essential cookies to keep you signed in and improve your experience.{" "}
        <a href="/privacy" className="text-[#D4AF37] hover:underline">Learn more</a>
      </p>
      <div className="flex gap-2">
        <button
          onClick={accept}
          className="flex-1 py-2 rounded-xl text-sm font-semibold text-[#050816] transition hover:opacity-90"
          style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}
        >
          Accept
        </button>
        <button
          onClick={() => setVisible(false)}
          className="px-4 py-2 rounded-xl text-sm text-white/50 border border-white/10 hover:bg-white/5 transition"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}

/* ── WhatsApp Floating Button ────────────────────────────────── */
function WhatsAppButton() {
  const pathname = usePathname();
  const isDashboard = pathname.startsWith("/dashboard");
  if (isDashboard) return null;

  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923001234567";
  const msg = encodeURIComponent("Hello! I'd like to know more about Pearls Education City.");
  const href = `https://wa.me/${number}?text=${msg}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-6 right-6 z-[9990] w-14 h-14 rounded-full flex items-center justify-center shadow-2xl transition-transform hover:scale-110 active:scale-95"
      style={{ background: "#25D366" }}
    >
      <svg className="w-7 h-7 text-white" fill="currentColor" viewBox="0 0 24 24">
        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
      </svg>
    </a>
  );
}

/* ── Route-change loading bar ────────────────────────────────── */
function RouteProgress() {
  const pathname = usePathname();
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 400);
    return () => clearTimeout(t);
  }, [pathname]);

  if (!loading) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[10000] h-[3px] overflow-hidden">
      <div
        className="h-full animate-loading-bar"
        style={{ background: "linear-gradient(90deg,#D4AF37,#E0C158,#D4AF37)" }}
      />
    </div>
  );
}

/* ── Main ClientLayout ───────────────────────────────────────── */
export default function ClientLayout({ children }) {
  const pathname = usePathname();
  const isDashboard = pathname.startsWith("/dashboard");

  return (
    <ToastProvider>
      <RouteProgress />
      {!isDashboard && <Navbar />}
      {children}
      <WhatsAppButton />
      <CookieBanner />
    </ToastProvider>
  );
}
