"use client";

import Link from "next/link";

export default function DashboardError({ error, reset }) {
  return (
    <div className="min-h-screen bg-[#050816] text-white flex flex-col items-center justify-center px-6 py-12">
      <div className="max-w-2xl w-full bg-white/5 border border-white/10 rounded-3xl p-8 shadow-2xl">
        <h1 className="text-4xl font-bold text-gold-300 mb-4">Dashboard error</h1>
        <p className="text-white/70 mb-6">There was a problem loading the dashboard. Please try again or return to the website.</p>
        <pre className="whitespace-pre-wrap text-sm bg-black/20 border border-white/10 rounded-2xl p-4 text-white/80 overflow-x-auto">{error?.message || "Unknown error."}</pre>
        <div className="mt-6 flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => reset?.()}
            className="rounded-2xl bg-gold-500 px-6 py-3 text-[#050816] font-semibold hover:bg-gold-400 transition"
          >
            Retry
          </button>
          <Link
            href="/"
            className="rounded-2xl border border-white/10 px-6 py-3 text-white/80 hover:text-white hover:bg-white/5 transition"
          >
            Return Website
          </Link>
        </div>
      </div>
    </div>
  );
}
