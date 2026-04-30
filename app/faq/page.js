"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import usePageTitle from "@/hooks/usePageTitle";

/* =====================================================
   PARTICLE FIELD, FLOATING LOGOS, REVEAL, MAGNETIC BUTTON – same as before
   ===================================================== */
function ParticleField() { /* same */ }
function FloatingLogos() { /* same */ }
function Reveal({ children }) { /* same */ }
function MagneticButton({ href, children, variant }) { /* same */ }

const faqs = [
  {
    question: "What programs do you offer?",
    answer:
      "We offer K–10 matriculation (Allied School), Intermediate & A‑Levels (Pearls International College), Early Years Montessori, and study‑abroad consultancy (Pearls UniGlobal).",
  },
  {
    question: "How can I apply for admission?",
    answer:
      "Visit the Admissions page on our website, choose your institution, and complete the online form. Our team will contact you within 48 hours.",
  },
  {
    question: "What are the school timings?",
    answer:
      "Allied School: 8:00 AM – 2:30 PM. Montessori: 9:00 AM – 12:30 PM. College timings vary by shift. Please contact the specific campus for details.",
  },
  {
    question: "Is there a sibling discount?",
    answer:
      "Yes! We offer a 10% sibling discount on tuition fees for the second and subsequent children enrolled at any Pearls institution.",
  },
  {
    question: "Do you provide transport?",
    answer:
      "Yes, we have a reliable transport network serving major routes in and around Bhowana. Transport fees vary by distance.",
  },
  {
    question: "How can parents track student progress?",
    answer:
      "Parents receive a secure login to the Pearls portal where they can view attendance, results, fee status, and daily diary updates.",
  },
];

function FaqItem({ question, answer }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border-b border-white/[0.06]">
      <button
        onClick={() => setOpen(!open)}
        className="w-full text-left py-5 flex items-center justify-between text-white hover:text-gold-300 transition-colors"
      >
        <span className="text-lg font-medium font-[family-name:var(--font-display)]">{question}</span>
        <svg
          className={`w-5 h-5 text-gold-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      <div
        className={`overflow-hidden transition-all duration-300 ${
          open ? "max-h-96 pb-5" : "max-h-0"
        }`}
      >
        <p className="text-gold-200/70 leading-relaxed">{answer}</p>
      </div>
    </div>
  );
}

export default function FAQPage() {
usePageTitle("FAQ")
  return (
    <main className="relative pt-24 pb-20 px-6 max-w-4xl mx-auto">
      <ParticleField />
      <FloatingLogos />

      <section className="relative z-10 text-center mb-16">
        <p className="text-gold-400 text-xs tracking-[0.2em] uppercase mb-4 font-semibold">
          Got Questions?
        </p>
        <h1 className="gold-text text-4xl md:text-7xl font-bold font-[family-name:var(--font-display)] mb-6">
          Frequently Asked Questions
        </h1>
        <p className="text-gold-200/70 text-lg max-w-2xl mx-auto leading-relaxed">
          Quick answers to common questions from parents and students.
        </p>
      </section>

      <div className="relative z-10 bg-white/[0.03] backdrop-blur-md border border-white/[0.06] rounded-3xl p-6 md:p-10">
        {faqs.map((faq, i) => (
          <Reveal key={i}>
            <FaqItem question={faq.question} answer={faq.answer} />
          </Reveal>
        ))}
      </div>

      <div className="relative z-10 text-center mt-16">
        <MagneticButton href="/contact" variant="outline">
          Still Have Questions? Contact Us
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