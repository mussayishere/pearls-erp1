"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import usePageTitle from "@/hooks/usePageTitle";

/* =====================================================
   GOLD PARTICLE FIELD
   ===================================================== */
function ParticleField() { /* same as before – I won't repeat for brevity */ }

/* =====================================================
   FLOATING LOGOS
   ===================================================== */
function FloatingLogos() { /* same as before */ }

/* =====================================================
   SCROLL REVEAL
   ===================================================== */
function Reveal({ children, className = "" }) { /* same as before */ }

/* =====================================================
   MAGNETIC BUTTON
   ===================================================== */
function MagneticButton({ href, children, variant = "filled" }) { /* same as before */ }

const newsItems = [
  {
    id: 1,
    title: "Annual Sports Day 2026",
    date: "March 15, 2026",
    excerpt: "A day full of energy, teamwork, and school spirit across all institutions.",
    image: "https://picsum.photos/seed/sports/600/400",
    category: "Event",
  },
  {
    id: 2,
    title: "Board Exam Toppers Announced",
    date: "February 28, 2026",
    excerpt: "Celebrating our students’ outstanding results in the 2026 board examinations.",
    image: "https://picsum.photos/seed/toppers/600/400",
    category: "Achievement",
  },
  {
    id: 3,
    title: "New Admissions Open for 2026‑27",
    date: "January 10, 2026",
    excerpt: "Enroll now for the upcoming academic session. Limited seats available.",
    image: "https://picsum.photos/seed/admissions/600/400",
    category: "Admission",
  },
  {
    id: 4,
    title: "Science Fair Showcases Young Innovators",
    date: "December 20, 2025",
    excerpt: "Students from all campuses displayed their creative science projects.",
    image: "https://picsum.photos/seed/sciencefair/600/400",
    category: "Event",
  },
  {
    id: 5,
    title: "Parent‑Teacher Meeting Highlights",
    date: "November 5, 2025",
    excerpt: "Strengthening the home‑school partnership for better student outcomes.",
    image: "https://picsum.photos/seed/ptm/600/400",
    category: "Update",
  },
  {
    id: 6,
    title: "UniGlobal Students Secure Top Placements",
    date: "October 12, 2025",
    excerpt: "Congratulations to our study‑abroad candidates admitted to leading universities worldwide.",
    image: "https://picsum.photos/seed/uniglobal/600/400",
    category: "Achievement",
  },
];

export default function NewsPage() {
usePageTitle("News");
  return (
    <main className="relative pt-24 pb-20 px-6 max-w-6xl mx-auto">
      <ParticleField />
      <FloatingLogos />

      <section className="relative z-10 text-center mb-16">
        <p className="text-gold-400 text-xs tracking-[0.2em] uppercase mb-4 font-semibold">
          Stay Updated
        </p>
        <h1 className="gold-text text-4xl md:text-7xl font-bold font-[family-name:var(--font-display)] mb-6">
          News & Events
        </h1>
        <p className="text-gold-200/70 text-lg max-w-2xl mx-auto leading-relaxed">
          The latest happenings across all four institutions.
        </p>
      </section>

      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {newsItems.map((item) => (
          <Reveal key={item.id}>
            <div className="group bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-2xl overflow-hidden hover:border-gold-500/30 transition-all duration-500 hover:shadow-[0_0_30px_rgba(212,175,55,0.1)]">
              <div className="aspect-video overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  loading="lazy"
                />
              </div>
              <div className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-gold-400 text-xs font-semibold uppercase tracking-wider">
                    {item.category}
                  </span>
                  <span className="text-gold-200/40 text-xs">{item.date}</span>
                </div>
                <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-gold-300 transition-colors">
                  {item.title}
                </h3>
                <p className="text-gold-200/60 text-sm leading-relaxed">{item.excerpt}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="relative z-10 text-center mt-16">
        <MagneticButton href="/" variant="outline">
          ← Back to Home
        </MagneticButton>
      </div>

      <style jsx>{`
        @keyframes float-logo {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-25px); }
        }
      `}</style>
    </main>
  );
}