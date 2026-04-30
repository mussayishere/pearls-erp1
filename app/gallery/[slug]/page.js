"use client";

import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import usePageTitle from "@/hooks/usePageTitle";

/* =====================================================
   FLOATING LOGOS (background)
   ===================================================== */
function FloatingLogos() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouse = (e) => {
      const x = (e.clientX / window.innerWidth - 0.5) * 20;
      const y = (e.clientY / window.innerHeight - 0.5) * 20;
      setMousePos({ x, y });
    };
    window.addEventListener("mousemove", handleMouse);
    return () => window.removeEventListener("mousemove", handleMouse);
  }, []);

  const logoSources = [
    "/logos/pearls.png",
    "/logos/allied.png",
    "/logos/college.png",
    "/logos/montessori.png",
    "/logos/uniglobal.png",
  ];

  const books = logoSources.map((src, i) => ({
    src,
    left: `${10 + i * 20}%`,
    top: `${15 + (i % 2) * 35}%`,
    delay: `${i * 0.7}s`,
    size: 50 + i * 5,
    rot: i % 2 === 0 ? -12 - i * 2 : 12 + i * 2,
  }));

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {books.map((b, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            left: b.left,
            top: b.top,
            width: b.size,
            height: b.size * 1.3,
            animation: `float-logo 6s ease-in-out ${b.delay} infinite`,
          }}
        >
          <div
            className="w-full h-full transition-transform duration-1000"
            style={{
              background: `url(${b.src}) center/contain no-repeat`,
              opacity: 0.08,
              filter: "drop-shadow(0 0 20px rgba(212,175,55,0.2))",
              transform: `rotate(${b.rot}deg) translateX(${mousePos.x * (i % 2 === 0 ? 0.25 : -0.2)}px) translateY(${mousePos.y * 0.15}px)`,
            }}
          />
        </div>
      ))}
    </div>
  );
}

/* =====================================================
   IMAGE LIGHTBOX (zoom, navigate, keyboard)
   ===================================================== */
function Lightbox({ images, currentIndex, onClose, onNext, onPrev }) {
  const [zoom, setZoom] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const imageRef = useRef(null);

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
    const delta = e.deltaY > 0 ? -0.3 : 0.3;
    setZoom((prev) => Math.min(Math.max(prev + delta, 1), 4));
  };

  const handleMouseDown = (e) => {
    if (zoom > 1) {
      setDragging(true);
      setDragStart({ x: e.clientX - position.x, y: e.clientY - position.y });
    }
  };

  const handleMouseMove = (e) => {
    if (dragging) {
      setPosition({
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y,
      });
    }
  };

  const handleMouseUp = () => setDragging(false);

  const currentImage = images[currentIndex];

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute top-6 right-6 text-gold-400 hover:text-gold-300 transition p-2 rounded-full hover:bg-white/5 z-10"
      >
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <button
        onClick={(e) => { e.stopPropagation(); onPrev(); }}
        className="absolute left-6 top-1/2 -translate-y-1/2 text-gold-400 hover:text-gold-300 transition p-2 rounded-full hover:bg-white/5 z-10"
      >
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onNext(); }}
        className="absolute right-6 top-1/2 -translate-y-1/2 text-gold-400 hover:text-gold-300 transition p-2 rounded-full hover:bg-white/5 z-10"
      >
        <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      <div
        className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-royal-900/80 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={() => setZoom((z) => Math.max(z - 0.5, 1))} className="text-gold-400 hover:text-gold-300 p-1">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
        <span className="text-gold-200 text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom((z) => Math.min(z + 0.5, 4))} className="text-gold-400 hover:text-gold-300 p-1">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v3m0 0v3m0-3h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </button>
        <button onClick={() => { setZoom(1); setPosition({ x: 0, y: 0 }); }} className="text-gold-400 hover:text-gold-300 p-1">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>
      </div>

      <div
        className="max-w-[90vw] max-h-[85vh] overflow-hidden cursor-grab active:cursor-grabbing"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        <img
          ref={imageRef}
          src={currentImage.url}
          alt={`${currentImage.title} - Photo ${currentIndex + 1}`}
          className="max-w-full max-h-full object-contain select-none transition-transform duration-200"
          style={{
            transform: `scale(${zoom}) translate(${position.x / zoom}px, ${position.y / zoom}px)`,
          }}
          draggable={false}
        />
      </div>

      <div className="absolute top-6 left-6 text-gold-200/60 text-sm z-10">
        {currentIndex + 1} / {images.length}
      </div>
    </div>
  );
}

/* =====================================================
   MAIN GALLERY PAGE
   ===================================================== */
export default function InstitutionGallery() {
usePageTitle("Gallery")
  const { slug } = useParams();      // ✅ client‑compatible, no async needed

  const [selectedImageIndex, setSelectedImageIndex] = useState(null);

  const institutionInfo = {
    allied: {
      title: "Allied School Gallery",
      subtitle: "Anwar Jannat Campus",
      logo: "/logos/allied.png",
      accent: "text-allied-sky",
    },
    college: {
      title: "Pearls International College Gallery",
      subtitle: "Intermediate & A‑Levels",
      logo: "/logos/college.png",
      accent: "text-college-emerald",
    },
    montessori: {
      title: "Pearls Montessori Gallery",
      subtitle: "Early Years",
      logo: "/logos/montessori.png",
      accent: "text-montessori-orange",
    },
    uniglobal: {
      title: "Pearls UniGlobal Gallery",
      subtitle: "Study Abroad",
      logo: "/logos/uniglobal.png",
      accent: "text-uniglobal-bronze",
    },
  };

  const images = Array.from({ length: 12 }, (_, i) => ({
    id: i,
    url: `https://picsum.photos/seed/${slug}${i}/800/600`,
    title: `${institutionInfo[slug]?.title || "Gallery"} Photo ${i + 1}`,
  }));

  const info = institutionInfo[slug] || {
    title: "Gallery",
    subtitle: "",
    logo: "/logos/pearls.png",
    accent: "text-gold-400",
  };

  const handleNext = () => {
    setSelectedImageIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrev = () => {
    setSelectedImageIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  return (
    <main className="relative pt-24 pb-20 px-6 max-w-6xl mx-auto overflow-x-hidden">
      <FloatingLogos />

      <section className="relative z-10 flex items-center gap-6 mb-12">
        <img src={info.logo} alt={info.title} className="h-20 w-auto object-contain shrink-0" />
        <div>
          <Link
            href="/gallery"
            className="text-gold-400 hover:text-gold-300 text-sm inline-flex items-center gap-2 mb-2 transition group"
          >
            <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Galleries
          </Link>
          <h1 className="gold-text text-4xl md:text-5xl font-bold font-[family-name:var(--font-display)]">
            {info.title}
          </h1>
          {info.subtitle && (
            <p className={`text-sm tracking-widest uppercase font-semibold mt-2 ${info.accent}`}>
              {info.subtitle}
            </p>
          )}
        </div>
      </section>

      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {images.map((img, i) => (
          <div
            key={img.id}
            onClick={() => setSelectedImageIndex(i)}
            className="group relative aspect-[4/3] bg-royal-900/30 rounded-2xl overflow-hidden border border-white/5 hover:border-gold-500/30 cursor-pointer transition-all duration-300 hover:shadow-[0_0_30px_rgba(212,175,55,0.15)]"
          >
            <img
              src={img.url}
              alt={img.title}
              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
              <p className="text-white text-sm font-medium">{img.title}</p>
            </div>
            <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 backdrop-blur-sm border border-white/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v3m0 0v3m0-3h3m-3 0H7" />
              </svg>
            </div>
          </div>
        ))}
      </div>

      {selectedImageIndex !== null && (
        <Lightbox
          images={images}
          currentIndex={selectedImageIndex}
          onClose={() => setSelectedImageIndex(null)}
          onNext={handleNext}
          onPrev={handlePrev}
        />
      )}

      <style jsx>{`
        @keyframes float-logo {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-25px); }
        }
      `}</style>
    </main>
  );
}