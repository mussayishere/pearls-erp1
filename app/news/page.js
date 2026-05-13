"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import usePageTitle from "@/hooks/usePageTitle";
import { supabase } from "@/lib/supabase";

const CAT_COLORS = {
  Event: "#3BB4E5", Achievement: "#10b981", Admission: "#D4AF37",
  Update: "#E8743D", Workshop: "#B87333", Community: "#2E7D5B", Announcement: "#888",
};

function ArticleModal({ article, onClose }) {
  useEffect(() => {
    const fn = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", fn);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", fn); document.body.style.overflow = prev; };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-sm"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="relative w-full max-w-2xl bg-[#0A1A4A] border border-white/10 rounded-2xl shadow-2xl flex flex-col"
        style={{ maxHeight: "calc(100vh - 2rem)" }}
        onMouseDown={e => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center rounded-lg text-white/30 hover:text-white hover:bg-white/10 transition"
          aria-label="Close"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>

        {/* Scrollable body */}
        <div className="overflow-y-auto flex-1 min-h-0">
          {article.image_url && (
            <div className="aspect-video shrink-0">
              <img src={article.image_url} alt={article.title} className="w-full h-full object-cover"/>
            </div>
          )}
          <div className="p-6 sm:p-8 space-y-4 pt-10">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full"
                style={{ background: (CAT_COLORS[article.category] || "#888") + "20", color: CAT_COLORS[article.category] || "#888" }}
              >
                {article.category}
              </span>
              {article.is_featured && (
                <span className="text-xs bg-gold-500/20 text-gold-400 px-3 py-1 rounded-full">Featured</span>
              )}
              <span className="text-white/30 text-xs ml-auto">
                {new Date(article.published_at).toLocaleDateString("en-PK", { year: "numeric", month: "long", day: "numeric" })}
              </span>
            </div>
            <h2
              className="text-2xl sm:text-3xl font-bold text-white leading-tight"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {article.title}
            </h2>
            {article.body ? (
              <p className="text-white/70 leading-relaxed whitespace-pre-line text-[15px]">{article.body}</p>
            ) : article.excerpt ? (
              <p className="text-white/70 leading-relaxed text-[15px]">{article.excerpt}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NewsPage() {
  usePageTitle("News & Events | Pearls Education City");
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    supabase
      .from("news_articles")
      .select("*")
      .order("is_featured", { ascending: false })
      .order("published_at", { ascending: false })
      .then(({ data }) => { setArticles(data || []); setLoading(false); });
  }, []);

  const featured = articles.find(a => a.is_featured) || articles[0] || null;
  const rest = featured ? articles.filter(a => a.id !== featured.id) : [];

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Hero */}
      <section className="relative pt-32 pb-16 text-center px-4">
        <div className="absolute inset-0 bg-gradient-to-b from-[#D4AF37]/5 via-transparent to-[#050816] pointer-events-none"/>
        <p className="text-gold-400 text-xs tracking-[0.25em] uppercase mb-4 font-semibold relative z-10">Stay Updated</p>
        <h1
          className="text-5xl sm:text-7xl font-bold mb-6 relative z-10"
          style={{ fontFamily: "var(--font-display)", background: "linear-gradient(135deg,#E0C158,#D4AF37,#B8941F)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}
        >
          News & Events
        </h1>
        <p className="text-white/50 text-lg max-w-2xl mx-auto relative z-10">
          The latest happenings across all four institutions of Pearls Education City.
        </p>
      </section>

      <div className="max-w-6xl mx-auto px-4 pb-24 space-y-16">

        {loading ? (
          <div className="space-y-6">
            <div className="h-80 bg-white/5 rounded-3xl animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => <div key={i} className="h-64 bg-white/5 rounded-2xl animate-pulse"/>)}
            </div>
          </div>
        ) : articles.length === 0 ? (
          <div className="py-24 text-center text-white/30">
            <p className="text-5xl mb-4">📰</p>
            <p className="text-lg">No news articles yet — check back soon.</p>
          </div>
        ) : (
          <>
            {/* Featured article */}
            {featured && (
              <div
                onClick={() => setSelected(featured)}
                className="group relative bg-white/5 border border-white/10 rounded-3xl overflow-hidden hover:border-gold-500/30 transition-all duration-500 cursor-pointer"
              >
                <div className="grid grid-cols-1 lg:grid-cols-2">
                  <div className="aspect-video lg:aspect-auto overflow-hidden min-h-[280px]">
                    {featured.image_url ? (
                      <img
                        src={featured.image_url} alt={featured.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full bg-white/5 flex items-center justify-center text-6xl">📰</div>
                    )}
                  </div>
                  <div className="p-8 lg:p-12 flex flex-col justify-center">
                    <div className="flex gap-2 mb-4 flex-wrap">
                      <span
                        className="text-xs font-semibold uppercase tracking-wider px-3 py-1 rounded-full"
                        style={{ background: (CAT_COLORS[featured.category] || "#888") + "20", color: CAT_COLORS[featured.category] || "#888" }}
                      >
                        {featured.category}
                      </span>
                      <span className="text-xs bg-gold-500/20 text-gold-400 px-3 py-1 rounded-full">Featured Story</span>
                    </div>
                    <h2
                      className="text-3xl font-bold text-white mb-4 group-hover:text-gold-300 transition-colors leading-tight"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {featured.title}
                    </h2>
                    <p className="text-white/60 leading-relaxed mb-4 line-clamp-3">{featured.excerpt || featured.body}</p>
                    <div className="flex items-center justify-between">
                      <p className="text-white/30 text-sm">
                        {new Date(featured.published_at).toLocaleDateString("en-PK", { year: "numeric", month: "long", day: "numeric" })}
                      </p>
                      <span className="text-gold-400 text-sm font-medium group-hover:underline">Read more →</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Grid */}
            {rest.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rest.map(item => (
                  <div
                    key={item.id}
                    onClick={() => setSelected(item)}
                    className="group bg-white/5 border border-white/10 rounded-2xl overflow-hidden hover:border-gold-500/30 transition-all duration-500 hover:shadow-[0_0_30px_rgba(212,175,55,0.08)] flex flex-col cursor-pointer"
                  >
                    <div className="aspect-video overflow-hidden shrink-0">
                      {item.image_url ? (
                        <img
                          src={item.image_url} alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-white/5 flex items-center justify-center text-4xl">📰</div>
                      )}
                    </div>
                    <div className="p-6 flex flex-col flex-1">
                      <div className="flex items-center justify-between mb-3">
                        <span
                          className="text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full"
                          style={{ background: (CAT_COLORS[item.category] || "#888") + "20", color: CAT_COLORS[item.category] || "#888" }}
                        >
                          {item.category}
                        </span>
                        <span className="text-white/30 text-xs">
                          {new Date(item.published_at).toLocaleDateString("en-PK")}
                        </span>
                      </div>
                      <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-gold-300 transition-colors leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-white/50 text-sm leading-relaxed flex-1 line-clamp-3">
                        {item.excerpt || item.body}
                      </p>
                      <p className="text-gold-400/60 text-xs mt-3 group-hover:text-gold-400 transition-colors">Read more →</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        <div className="text-center pt-4">
          <Link href="/" className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl border border-white/20 text-white/70 hover:text-white hover:border-white/40 transition-all text-sm">
            ← Back to Home
          </Link>
        </div>
      </div>

      {selected && <ArticleModal article={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
