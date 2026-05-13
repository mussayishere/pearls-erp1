"use client";

import { useState } from "react";
import Link from "next/link";
import usePageTitle from "@/hooks/usePageTitle";

const FAQS = [
  {
    cat: "Admissions",
    items: [
      { q:"What programs do you offer?", a:"We offer K–10 Matriculation (Allied School), Intermediate & A-Levels (Pearls International College), Early Years Montessori, and study-abroad consultancy (Pearls UniGlobal)." },
      { q:"How can I apply for admission?", a:"Visit the Admissions page, choose your institution, and complete the online form. Our team will contact you within 48 hours to schedule an interview." },
      { q:"What documents are required for admission?", a:"Previous school leaving certificate, character certificate, 4 passport photos, B-Form / CNIC copy, and academic report cards for the last 2 years." },
      { q:"Is there an admission test?", a:"Yes, students applying for Grade 4 and above take a short assessment in English and Mathematics. The test is for placement purposes — not a barrier to admission." },
    ]
  },
  {
    cat: "Fees & Finance",
    items: [
      { q:"Is there a sibling discount?", a:"Yes! We offer a 10% sibling discount on tuition fees for the second and subsequent children enrolled at any Pearls institution." },
      { q:"How are fees paid?", a:"Fees can be paid via cash at the campus accounts office, bank transfer, EasyPaisa, JazzCash, or through our online portal." },
      { q:"What happens if fees are not paid on time?", a:"A late fee of PKR 100 per day applies after the due date. Students may be suspended from exams if fees remain unpaid for more than 30 days." },
    ]
  },
  {
    cat: "Academics",
    items: [
      { q:"What are the school timings?", a:"Allied School: 8:00 AM – 2:30 PM. Montessori: 9:00 AM – 12:30 PM. College timings vary by shift (Morning 8–2, Evening 2–8). Contact your campus for details." },
      { q:"How can parents track student progress?", a:"Parents receive a secure login to the Pearls portal to view attendance, results, fee status, timetable, and class notes." },
      { q:"How is attendance tracked?", a:"Attendance is marked daily by class teachers and is available in real-time on the student and parent portals." },
      { q:"Are there extra-curricular activities?", a:"Yes — sports, debate, science club, art, drama, and annual functions are organized across all campuses." },
    ]
  },
  {
    cat: "Transport & Facilities",
    items: [
      { q:"Do you provide transport?", a:"Yes, we have a reliable transport network serving major routes in and around Bhowana. Transport fees vary by distance. Contact admissions for route details." },
      { q:"Is there a canteen?", a:"All campuses have a supervised canteen serving hygienic food at reasonable prices. Outside food is not permitted." },
    ]
  },
  {
    cat: "UniGlobal (Study Abroad)",
    items: [
      { q:"Which countries does UniGlobal help with?", a:"UK, Canada, Australia, Germany, USA, New Zealand, Malaysia, Turkey, and more. Our counsellors specialize in top destinations for Pakistani students." },
      { q:"How much does visa consultancy cost?", a:"Initial consultation is completely free. Service charges vary depending on the type of visa and country. Contact us for a personalized quote." },
      { q:"What is your visa success rate?", a:"We maintain a 95%+ visa success rate. Our expert team handles all documentation and interview preparation." },
    ]
  },
];

function FaqItem({ question, answer }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`border-b border-white/5 last:border-0 transition-all ${open?"bg-white/[0.02]":""}`}>
      <button
        onClick={()=>setOpen(v=>!v)}
        className="w-full text-left py-5 px-6 flex items-center justify-between text-white hover:text-gold-300 transition-colors gap-4"
      >
        <span className="text-base font-medium leading-snug">{question}</span>
        <svg className={`w-5 h-5 text-gold-400 shrink-0 transition-transform ${open?"rotate-180":""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
        </svg>
      </button>
      <div className={`overflow-hidden transition-all duration-300 ${open?"max-h-96":"max-h-0"}`}>
        <p className="text-white/60 leading-relaxed px-6 pb-5">{answer}</p>
      </div>
    </div>
  );
}

export default function FAQPage() {
  usePageTitle("FAQ | Pearls Education City");
  const [search, setSearch] = useState("");

  const filtered = FAQS.map(cat=>({
    ...cat,
    items: cat.items.filter(item=>
      !search ||
      item.q.toLowerCase().includes(search.toLowerCase()) ||
      item.a.toLowerCase().includes(search.toLowerCase())
    )
  })).filter(cat=>cat.items.length>0);

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      <section className="relative pt-32 pb-16 text-center px-4">
        <div className="absolute inset-0 bg-gradient-to-b from-[#D4AF37]/5 via-transparent to-[#050816] pointer-events-none"/>
        <p className="text-gold-400 text-xs tracking-[0.25em] uppercase mb-4 font-semibold relative z-10">Got Questions?</p>
        <h1 className="text-5xl sm:text-6xl font-bold mb-6 relative z-10" style={{fontFamily:"var(--font-display)",background:"linear-gradient(135deg,#E0C158,#D4AF37,#B8941F)",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>
          Frequently Asked Questions
        </h1>
        <p className="text-white/50 text-lg max-w-2xl mx-auto relative z-10 mb-8">
          Quick answers to common questions from parents and students.
        </p>
        <div className="relative z-10 max-w-md mx-auto">
          <input
            value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="Search FAQs…"
            className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-3.5 text-white text-sm placeholder-white/30 focus:outline-none focus:border-gold-500/50"
          />
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 pb-24 space-y-8">
        {filtered.length===0 ? (
          <div className="text-center py-16 text-white/30">
            <p className="text-4xl mb-4">🔍</p>
            <p>No FAQs match "{search}"</p>
          </div>
        ) : filtered.map((cat)=>(
          <div key={cat.cat}>
            <h2 className="text-lg font-semibold text-gold-400 mb-3 px-1">{cat.cat}</h2>
            <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
              {cat.items.map((item,i)=>(
                <FaqItem key={i} question={item.q} answer={item.a}/>
              ))}
            </div>
          </div>
        ))}

        <div className="text-center pt-4">
          <p className="text-white/40 text-sm mb-4">Still have questions?</p>
          <Link href="/contact" className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl font-semibold text-[#050816] transition hover:opacity-90" style={{background:"linear-gradient(135deg,#E0C158,#D4AF37)"}}>
            Contact Us →
          </Link>
        </div>
      </div>
    </div>
  );
}
