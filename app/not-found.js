"use client";

import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#050816] text-white flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background orbs */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden>
        <div className="absolute top-[10%] left-[15%] w-[400px] h-[400px] rounded-full opacity-[0.07]"
          style={{ background: "radial-gradient(circle, #D4AF37, transparent 70%)", filter: "blur(80px)" }}/>
        <div className="absolute bottom-[10%] right-[10%] w-[350px] h-[350px] rounded-full opacity-[0.05]"
          style={{ background: "radial-gradient(circle, #3BB4E5, transparent 70%)", filter: "blur(80px)" }}/>
      </div>

      <div className="relative z-10 text-center max-w-2xl">
        {/* Planet illustration */}
        <div className="flex justify-center mb-8">
          <div className="relative w-40 h-40" style={{ animation: "floatPlanet 6s ease-in-out infinite" }}>
            <div className="absolute inset-0 rounded-full border-2 border-[#D4AF37]/20"
              style={{ animation: "spinRing 20s linear infinite" }}/>
            <div className="absolute inset-4 rounded-full"
              style={{ background: "radial-gradient(circle at 35% 35%, rgba(212,175,55,0.25), rgba(10,26,74,0.8))", border: "1px solid rgba(212,175,55,0.3)" }}/>
            <div className="absolute inset-0 flex items-center justify-center text-6xl select-none">🪐</div>
          </div>
        </div>

        {/* 404 */}
        <h1 className="text-[9rem] md:text-[12rem] font-bold leading-none select-none opacity-[0.18] tabular-nums"
          style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          404
        </h1>

        <div className="-mt-6 mb-8">
          <h2 className="text-4xl md:text-5xl font-bold mb-4"
            style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Lost in Space
          </h2>
          <p className="text-white/50 text-lg leading-relaxed max-w-md mx-auto">
            The page you're looking for has drifted into a black hole.
            Let us navigate you back to familiar territory.
          </p>
        </div>

        <div className="flex flex-wrap gap-4 justify-center">
          <Link href="/"
            className="px-8 py-4 rounded-2xl font-semibold text-[#050816] transition-all hover:opacity-90 hover:shadow-[0_0_32px_rgba(212,175,55,0.4)]"
            style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
            Return Home
          </Link>
          <Link href="/contact"
            className="px-8 py-4 rounded-2xl font-semibold border border-white/15 text-white/80 hover:text-white hover:bg-white/5 transition-all">
            Contact Us
          </Link>
        </div>
      </div>

      <style>{`
        @keyframes floatPlanet {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-16px) rotate(3deg); }
        }
        @keyframes spinRing {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
