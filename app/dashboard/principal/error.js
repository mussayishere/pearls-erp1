"use client";

import { useEffect } from "react";

export default function PrincipalError({ error, reset }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-6">
      <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-3xl mb-4">⚠️</div>
      <h2 className="text-white font-semibold text-lg mb-1">Something went wrong</h2>
      <p className="text-white/40 text-sm mb-6 max-w-sm">{error?.message || "An unexpected error occurred in the Principal portal."}</p>
      <button onClick={reset} className="px-5 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition">
        Try again
      </button>
    </div>
  );
}
