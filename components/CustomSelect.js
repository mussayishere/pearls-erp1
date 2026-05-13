"use client";

import { useState, useRef, useEffect, useId } from "react";
import { createPortal } from "react-dom";

/**
 * Portal-based custom select — renders dropdown in document.body so it is
 * never clipped by overflow:hidden ancestors or low z-index stacking contexts.
 *
 * Props:
 *   value        — controlled value (string)
 *   onChange     — (newValue: string) => void
 *   options      — [{ value, label }]
 *   disabled     — boolean
 *   placeholder  — string shown when nothing is selected
 *   className    — extra classes on the trigger button
 */
export default function CustomSelect({
  value,
  onChange,
  options,
  disabled = false,
  placeholder = "Select…",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const btnRef = useRef(null);
  const dropId = useId();

  const selectedLabel = options.find((o) => String(o.value) === String(value))?.label || placeholder;
  const hasValue = value !== "" && value !== undefined && value !== null;

  const updateCoords = () => {
    if (!btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    setCoords({ top: r.bottom + window.scrollY, left: r.left + window.scrollX, width: r.width });
  };

  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      const drop = document.getElementById(dropId);
      if (!btnRef.current?.contains(e.target) && !drop?.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, dropId]);

  useEffect(() => {
    if (!open) return;
    const update = () => updateCoords();
    window.addEventListener("scroll", update, true);
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update, true);
      window.removeEventListener("resize", update);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        disabled={disabled}
        onClick={() => {
          if (disabled) return;
          if (!open) { updateCoords(); setOpen(true); } else setOpen(false);
        }}
        className={`bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-left flex items-center justify-between w-full transition focus:outline-none focus:border-gold-500/50 ${
          disabled ? "cursor-not-allowed opacity-60" : "hover:border-gold-500/50"
        } ${className}`}
      >
        <span className={`text-sm truncate ${hasValue ? "text-gold-200" : "text-gold-200/40"}`}>
          {selectedLabel}
        </span>
        <svg
          className={`w-4 h-4 text-gold-400 shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && typeof document !== "undefined" && createPortal(
        <div
          id={dropId}
          className="fixed z-[9999] rounded-xl border border-white/10 bg-[#0B1D55]/95 backdrop-blur-2xl shadow-2xl overflow-hidden"
          style={{ top: coords.top + 4, left: coords.left, width: coords.width }}
        >
          <div className="max-h-64 overflow-y-auto">
            {options.length === 0 ? (
              <div className="px-4 py-3 text-gold-200/40 text-sm text-center">No options available</div>
            ) : (
              options.map((opt) => (
                <div
                  key={String(opt.value ?? "__empty__")}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`px-4 py-2.5 cursor-pointer transition-colors text-sm flex items-center justify-between gap-2 ${
                    String(opt.value) === String(value)
                      ? "bg-gold-500/15 text-gold-300"
                      : "text-gold-200/80 hover:bg-white/5 hover:text-gold-200"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {String(opt.value) === String(value) && (
                    <svg className="w-4 h-4 text-gold-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              ))
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
