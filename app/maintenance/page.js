export const metadata = {
  title: "Under Maintenance — Pearls Education City",
  description: "We'll be back shortly.",
};

export default function MaintenancePage() {
  return (
    <main className="min-h-screen bg-[#050816] text-white flex flex-col items-center justify-center text-center px-6">
      <div className="mb-8 text-8xl">🔧</div>
      <h1 className="text-4xl sm:text-5xl font-bold mb-4" style={{ fontFamily: "var(--font-display)", background: "linear-gradient(135deg,#FFFFFF,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
        Under Maintenance
      </h1>
      <p className="text-white/50 text-lg max-w-md mb-8">
        We're making improvements to the Pearls Education City portal. We'll be back shortly.
      </p>
      <div className="flex items-center gap-3 text-white/30 text-sm">
        <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
        Pearls Education City · Bhowana
      </div>
    </main>
  );
}
