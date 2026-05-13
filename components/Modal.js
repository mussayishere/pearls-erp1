"use client";

import { useEffect } from "react";

export default function Modal({ onClose, children, maxWidth = "max-w-lg", noPadding = false }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    // Lock body scroll while modal is open
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    // Overlay — centers the modal, closes on backdrop click
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Modal box — capped to viewport height, content scrolls inside */}
      <div
        className={`relative bg-[#0A1A4A] border border-white/10 rounded-2xl w-full ${maxWidth} shadow-2xl flex flex-col`}
        style={{ maxHeight: "calc(100vh - 2rem)" }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {/* Close button — absolute so it's always visible above scrolling content */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-lg text-white/30 hover:text-white hover:bg-white/10 transition"
          aria-label="Close"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Scrollable content area — flex-1 + min-h-0 lets the div shrink so overflow-y-auto kicks in */}
        <div className={`overflow-y-auto flex-1 min-h-0 ${noPadding ? "" : "p-6 pt-10"}`}>
          {children}
        </div>
      </div>
    </div>
  );
}
