// app/gallery/[slug]/page.js
"use client";

import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import usePageTitle from "@/hooks/usePageTitle";
import { supabase } from "@/lib/supabase"; // adjust to your Supabase client path

// ============================================================
// Lightbox with zoom, drag, keyboard, wheel (from your old code)
// ============================================================
function Lightbox({ images, currentIndex, onClose, onNext, onPrev }) {
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  useEffect(() => {
    setZoom(1);
    setPosition({ x: 0, y: 0 });
  }, [currentIndex]);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onNext();
      if (e.key === "ArrowLeft") onPrev();
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(z + 0.5, 4));
      if (e.key === "-") setZoom((z) => Math.max(z - 0.5, 1));
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose, onNext, onPrev]);

  const handleWheel = (e) => {
    e.preventDefault();
    setZoom((z) => Math.min(Math.max(z + (e.deltaY > 0 ? -0.3 : 0.3), 1), 4));
  };

  const img = images[currentIndex];

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center"
      onClick={onClose}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-5 right-5 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-all z-10"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Previous button */}
      <button
        onClick={(e) => { e.stopPropagation(); onPrev(); }}
        className="absolute left-5 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-all z-10"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>

      {/* Next button */}
      <button
        onClick={(e) => { e.stopPropagation(); onNext(); }}
        className="absolute right-5 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-all z-10"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Zoom controls */}
      <div
        className="absolute bottom-5 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/60 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={() => setZoom((z) => Math.max(z - 0.5, 1))} className="text-white/70 hover:text-white p-1 transition">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>
        <span className="text-white/60 text-xs w-10 text-center">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom((z) => Math.min(z + 0.5, 4))} className="text-white/70 hover:text-white p-1 transition">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </button>
        <button
          onClick={() => { setZoom(1); setPosition({ x: 0, y: 0 }); }}
          className="text-white/70 hover:text-white p-1 transition ml-1"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>
      </div>

      {/* Image counter */}
      <span className="absolute top-5 left-5 text-white/40 text-sm z-10">
        {currentIndex + 1} / {images.length}
      </span>

      {/* Draggable/Zoomable image container */}
      <div
        className="max-w-[90vw] max-h-[85vh] overflow-hidden cursor-grab active:cursor-grabbing"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => {
          if (zoom > 1) {
            setDragging(true);
            setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
          }
        }}
        onMouseMove={(e) => {
          if (dragging) {
            setPosition({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
          }
        }}
        onMouseUp={() => setDragging(false)}
        onMouseLeave={() => setDragging(false)}
        onWheel={handleWheel}
      >
        <img
          src={img.url}
          alt={img.title || img.caption || ""}
          className="max-w-full max-h-[85vh] object-contain select-none"
          style={{
            transform: `scale(${zoom}) translate(${position.x / zoom}px, ${position.y / zoom}px)`,
            transition: dragging ? "none" : "transform 0.2s",
          }}
          draggable={false}
        />
      </div>
    </div>
  );
}

// ============================================================
// Institution metadata
// ============================================================
const INST_INFO = {
  allied:     { name: "Allied School",                sub: "Anwar Jannat Campus",    color: "#3BB4E5", logo: "/logos/allied.png" },
  college:    { name: "Pearls International College", sub: "Intermediate & A‑Levels", color: "#2E7D5B", logo: "/logos/college.png" },
  montessori: { name: "Pearls Montessori",            sub: "Early Years",            color: "#E8743D", logo: "/logos/montessori.png" },
  uniglobal:  { name: "Pearls UniGlobal",             sub: "Study Abroad",           color: "#B87333", logo: "/logos/uniglobal.png" },
};

// ============================================================
// Main Component
// ============================================================
export default function InstitutionGallery() {
  usePageTitle("Gallery");
  const { slug } = useParams();
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [hydrated, setHydrated] = useState(false);
  const channelRef = useRef(null);

  const info = INST_INFO[slug] || {
    name: "Gallery",
    sub: "",
    color: "#D4AF37",
    logo: "/logos/pearls.png",
  };

  // Hydration fix
  useEffect(() => setHydrated(true), []);

  // Fetch images + realtime subscription
  useEffect(() => {
    if (!hydrated || !slug) return;

    const fetchImages = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("gallery_images")
        .select("id, url, caption")
        .eq("institution_slug", slug)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error fetching gallery images:", error);
        setImages([]);
      } else {
        // Add a 'title' field for Lightbox compatibility
        const formatted = (data || []).map((img) => ({
          ...img,
          title: img.caption || "",
        }));
        setImages(formatted);
      }
      setLoading(false);
    };

    fetchImages();

    // Real-time subscription (INSERT / DELETE for this institution)
    if (channelRef.current) supabase.removeChannel(channelRef.current);
    const channel = supabase
      .channel(`public-gallery-${slug}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "gallery_images",
          filter: `institution_slug=eq.${slug}`,
        },
        (payload) => {
          setImages((prev) => [{ ...payload.new, title: payload.new.caption || "" }, ...prev]);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "gallery_images",
          filter: `institution_slug=eq.${slug}`,
        },
        (payload) => {
          setImages((prev) => prev.filter((img) => img.id !== payload.old.id));
        }
      )
      .subscribe();
    channelRef.current = channel;

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [hydrated, slug]);

  // Loading / Hydration skeleton
  if (!hydrated || loading) {
    return (
      <div className="min-h-screen bg-[#050816] text-white">
        <div className="max-w-6xl mx-auto px-4 pt-24 pb-10">
          <div className="h-6 w-32 bg-white/5 rounded mb-10 animate-pulse" />
          <div className="flex items-center gap-5">
            <div className="h-16 w-16 bg-white/5 rounded-full animate-pulse" />
            <div className="h-10 w-48 bg-white/5 rounded animate-pulse" />
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-4 pb-20">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="aspect-[4/3] bg-white/5 rounded-2xl animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Final render – only real database images
  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Background orb */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div
          className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full opacity-[0.07]"
          style={{
            background: `radial-gradient(circle, ${info.color}, transparent 70%)`,
            filter: "blur(80px)",
          }}
        />
      </div>

      {/* Header */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-24 pb-10">
        <Link
          href="/gallery"
          className="inline-flex items-center gap-2 text-sm text-white/40 hover:text-white/80 transition-colors mb-10 group"
        >
          <svg
            className="w-4 h-4 group-hover:-translate-x-1 transition-transform duration-200"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          All Galleries
        </Link>

        <div className="flex items-center gap-5">
          <img
            src={info.logo}
            alt={info.name}
            className="h-16 w-auto object-contain shrink-0"
            style={{ filter: `drop-shadow(0 0 20px ${info.color}40)` }}
          />
          <div>
            <h1 className="text-4xl font-bold text-white">{info.name}</h1>
            {info.sub && (
              <p className="text-sm font-semibold tracking-widest uppercase mt-1" style={{ color: info.color }}>
                {info.sub}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Gallery grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
        {images.length === 0 ? (
          <div className="py-24 text-center text-white/30">
            <p className="text-5xl mb-4">📷</p>
            <p className="text-lg">No photos yet for {info.name}</p>
            <p className="text-sm mt-2 text-white/20">Check back soon — we're updating the gallery.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((img, i) => (
              <div
                key={img.id}
                onClick={() => setSelectedIndex(i)}
                className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/8 hover:border-opacity-100 cursor-pointer transition-all duration-300"
                style={{ background: "rgba(255,255,255,0.03)" }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = `${info.color}40`)}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)")}
              >
                <img
                  src={img.url}
                  alt={img.caption || ""}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  loading="lazy"
                />
                {img.caption && (
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-3">
                    <p className="text-white text-xs font-medium">{img.caption}</p>
                  </div>
                )}
                <div className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/50 backdrop-blur-sm flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {selectedIndex !== null && images.length > 0 && (
        <Lightbox
          images={images}
          currentIndex={selectedIndex}
          onClose={() => setSelectedIndex(null)}
          onNext={() => setSelectedIndex((p) => (p + 1) % images.length)}
          onPrev={() => setSelectedIndex((p) => (p - 1 + images.length) % images.length)}
        />
      )}
    </div>
  );
}