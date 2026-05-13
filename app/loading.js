export default function Loading() {
  return (
    <div className="min-h-screen bg-[#050816] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 rounded-full border-2 border-t-transparent border-[#D4AF37] animate-spin" />
        <p className="text-white/30 text-sm">Loading…</p>
      </div>
    </div>
  );
}
