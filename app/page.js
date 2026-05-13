"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

/* ─── scroll-reveal hook ─── */
function useReveal(threshold = 0.12) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

/* ─── animated counter ─── */
function Counter({ end, suffix = "", label }) {
  const [n, setN] = useState(0);
  const [ref, visible] = useReveal(0.4);
  useEffect(() => {
    if (!visible) return;
    let raf, start = null;
    const dur = 1200;
    const step = ts => {
      if (!start) start = ts;
      const p = Math.min((ts - start) / dur, 1);
      setN(Math.floor(p * end));
      if (p < 1) raf = requestAnimationFrame(step);
      else setN(end);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [visible, end]);
  return (
    <div ref={ref} className="text-center">
      <p className="text-5xl sm:text-6xl font-bold font-mono tracking-tight" style={{ background: "linear-gradient(135deg,#F0D060,#D4AF37,#B8941F)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
        {n.toLocaleString()}{suffix}
      </p>
      <p className="text-white/50 text-sm uppercase tracking-widest mt-2">{label}</p>
    </div>
  );
}

/* ─── reveal wrapper ─── */
function Reveal({ children, delay = 0, className = "" }) {
  const [ref, v] = useReveal();
  return (
    <div ref={ref} className={className} style={{ transition: `opacity .65s ${delay}ms ease, transform .65s ${delay}ms ease`, opacity: v ? 1 : 0, transform: v ? "none" : "translateY(28px)" }}>
      {children}
    </div>
  );
}

const INSTITUTIONS = [
  {
    slug: "allied", name: "Allied School", sub: "Anwar Jannat Campus",
    color: "#3BB4E5", grad: "from-[#3BB4E5]/20 to-transparent",
    logo: "/logos/allied.png",
    programs: ["Matric (K–10)", "Science & Arts", "Board Toppers"],
    stat: "2 000+", statLabel: "Students Enrolled",
    desc: "A project of PGC — delivering quality matriculation education since 1985 under the Allied Schools network.",
    badge: "Affiliated · Board of Intermediate & Secondary Education",
  },
  {
    slug: "college", name: "Pearls International College", sub: "Intermediate & A-Levels",
    color: "#2E7D5B", grad: "from-[#2E7D5B]/20 to-transparent",
    logo: "/logos/college.png",
    programs: ["FSc Pre-Medical", "FSc Pre-Engineering", "ICS & FA", "A-Levels"],
    stat: "800+", statLabel: "College Students",
    desc: "Globally connected, locally engaged — preparing students for top universities at home and abroad.",
    badge: "BISE Affiliated · Cambridge International",
  },
  {
    slug: "montessori", name: "Pearls Montessori", sub: "Early Years Education",
    color: "#E8743D", grad: "from-[#E8743D]/20 to-transparent",
    logo: "/logos/montessori.png",
    programs: ["Playgroup (Age 2–3)", "Nursery", "KG I & II", "Prep Class"],
    stat: "200+", statLabel: "Young Learners",
    desc: "Where curiosity blooms — a nurturing Montessori environment that builds the foundation for lifelong learning.",
    badge: "Certified Montessori Method",
  },
  {
    slug: "uniglobal", name: "Pearls UniGlobal", sub: "Study Abroad & Visa Consultancy",
    color: "#B87333", grad: "from-[#B87333]/20 to-transparent",
    logo: "/logos/uniglobal.png",
    programs: ["University Admissions", "Student Visa", "IELTS Coaching", "Scholarship Guidance"],
    stat: "500+", statLabel: "Students Placed Globally",
    desc: "Your global future starts here — expert visa counselling with 95%+ success rate for UK, Canada, Australia & more.",
    badge: "8 Countries · 95% Visa Success Rate",
  },
];

const WHY = [
  { icon: "🏆", title: "Board Toppers", desc: "Consistently producing district and board top positions in Matric and Intermediate." },
  { icon: "👩‍🏫", title: "Expert Faculty", desc: "Over 300 qualified educators with specialised subject expertise and ongoing professional development." },
  { icon: "🌍", title: "Global Reach", desc: "Hundreds of our graduates study at top universities across UK, Canada, Australia, and USA." },
  { icon: "🏗️", title: "Modern Facilities", desc: "Science labs, digital classrooms, library, sports grounds, and a hygienic canteen at every campus." },
  { icon: "🔒", title: "Safe Environment", desc: "CCTV-monitored campuses, trained security, and a strict code of conduct ensuring student safety." },
  { icon: "📊", title: "Digital ERP", desc: "Real-time attendance, results, fee challans, and timetables available to parents on the portal." },
];

const STEPS = [
  { n: "01", title: "Choose Your Institution", desc: "Select from Allied School, Pearls College, Montessori, or UniGlobal consultancy." },
  { n: "02", title: "Fill the Application", desc: "Complete our simple online form — takes under 5 minutes. No registration fee." },
  { n: "03", title: "Attend Interview", desc: "Our team contacts you within 48 hours to schedule a campus visit and assessment." },
  { n: "04", title: "Begin Your Journey", desc: "Complete enrollment, receive your portal access, and join the Pearls family." },
];

export default function HomePage() {
  return (
    <main className="bg-[#050816] text-white overflow-x-hidden">

      {/* ══════════════ HERO ══════════════ */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-4 pt-24 pb-16 overflow-hidden">
        {/* Background glow orbs — CSS only, GPU-accelerated */}
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[700px] h-[700px] rounded-full pointer-events-none" style={{ background: "radial-gradient(ellipse,rgba(212,175,55,0.12) 0%,transparent 70%)" }}/>
        <div className="absolute top-[30%] left-[-5%] w-96 h-96 rounded-full pointer-events-none" style={{ background: "radial-gradient(ellipse,rgba(59,180,229,0.08) 0%,transparent 70%)" }}/>
        <div className="absolute top-[20%] right-[-5%] w-96 h-96 rounded-full pointer-events-none" style={{ background: "radial-gradient(ellipse,rgba(46,125,91,0.08) 0%,transparent 70%)" }}/>

        {/* Decorative grid lines */}
        <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,0.015) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.015) 1px,transparent 1px)", backgroundSize: "60px 60px" }}/>

        <div className="relative z-10 max-w-5xl mx-auto">
          {/* Trust badge */}
          <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/8 mb-8 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse"/>
            <span className="text-[#D4AF37] text-sm font-medium">Bhowana's Premier Educational Institution</span>
          </div>

          <h1 className="text-5xl sm:text-6xl md:text-8xl font-bold leading-[0.9] tracking-tight mb-6" style={{ fontFamily: "var(--font-display)", background: "linear-gradient(135deg,#FFFFFF 0%,#F0D878 40%,#D4AF37 70%,#B8941F 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Pearls<br/>Education City
          </h1>

          <p className="text-white/60 text-lg sm:text-xl max-w-2xl mx-auto mb-4 leading-relaxed">
            Four world-class institutions. One campus. A legacy of 40+ years shaping the leaders of tomorrow.
          </p>

          {/* Institution logos row */}
          <div className="flex items-center justify-center gap-4 sm:gap-6 mb-10 flex-wrap">
            {INSTITUTIONS.map(i => (
              <Link key={i.slug} href={`/${i.slug}`} className="group flex items-center gap-1.5 opacity-50 hover:opacity-100 transition-opacity duration-300">
                <img src={i.logo} alt={i.name} className="h-7 w-auto object-contain" loading="eager"/>
              </Link>
            ))}
          </div>

          {/* CTAs */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/admissions" className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-bold text-[#050816] text-base transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_40px_rgba(212,175,55,0.4)] active:scale-[0.98]" style={{ background: "linear-gradient(135deg,#F0D060,#D4AF37,#B8941F)" }}>
              Apply for Admission
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
            </Link>
            <a href="#institutions" className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl font-semibold text-white text-base border border-white/15 hover:border-white/30 hover:bg-white/5 transition-all duration-300">
              Explore Institutions
            </a>
          </div>

          {/* Quick stats bar */}
          <div className="flex flex-wrap justify-center gap-6 sm:gap-12 mt-14 pt-10 border-t border-white/8">
            {[["3 000+","Students"], ["300+","Educators"], ["40+","Years"], ["95%","Board Results"]].map(([v,l])=>(
              <div key={l} className="text-center">
                <p className="text-2xl font-bold font-mono" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{v}</p>
                <p className="text-white/40 text-xs uppercase tracking-widest mt-0.5">{l}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 opacity-40">
          <span className="text-xs tracking-[0.2em] uppercase text-white">Scroll</span>
          <div className="w-[1px] h-10 bg-gradient-to-b from-white/60 to-transparent"/>
        </div>
      </section>

      {/* ══════════════ INSTITUTIONS ══════════════ */}
      <section id="institutions" className="py-28 px-4">
        <div className="max-w-7xl mx-auto">
          <Reveal className="text-center mb-16">
            <p className="text-[#D4AF37] text-xs tracking-[0.25em] uppercase font-semibold mb-3">Our Institutions</p>
            <h2 className="text-4xl sm:text-5xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
              Four Pillars of Excellence
            </h2>
            <p className="text-white/40 mt-4 max-w-xl mx-auto">From the very first year of schooling to global university placements — we cover every stage of your educational journey.</p>
          </Reveal>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {INSTITUTIONS.map((inst, i) => (
              <Reveal key={inst.slug} delay={i * 80}>
                <Link href={`/${inst.slug}`} className="group block h-full">
                  <div className="relative h-full border border-white/8 rounded-3xl overflow-hidden transition-all duration-500 hover:border-white/20 hover:shadow-[0_8px_60px_rgba(0,0,0,0.5)] hover:-translate-y-1" style={{ background: "rgba(255,255,255,0.02)" }}>
                    {/* Color accent gradient */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${inst.grad} opacity-0 group-hover:opacity-100 transition-opacity duration-500`}/>
                    <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: `linear-gradient(90deg,transparent,${inst.color},transparent)`, opacity: 0 }} />

                    <div className="relative p-7 sm:p-8 flex flex-col h-full">
                      {/* Header */}
                      <div className="flex items-start gap-5 mb-5">
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 border border-white/8" style={{ background: `${inst.color}15` }}>
                          <img src={inst.logo} alt={inst.name} className="h-10 w-10 object-contain"/>
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white group-hover:text-white transition-colors leading-tight">{inst.name}</h3>
                          <p className="text-sm mt-0.5 font-medium" style={{ color: inst.color }}>{inst.sub}</p>
                        </div>
                      </div>

                      <p className="text-white/50 text-sm leading-relaxed mb-5">{inst.desc}</p>

                      {/* Programs */}
                      <div className="flex flex-wrap gap-2 mb-5">
                        {inst.programs.map(p => (
                          <span key={p} className="text-xs px-3 py-1.5 rounded-full border" style={{ borderColor: `${inst.color}30`, color: inst.color, background: `${inst.color}10` }}>{p}</span>
                        ))}
                      </div>

                      <div className="mt-auto flex items-center justify-between pt-5 border-t border-white/5">
                        <div>
                          <p className="text-2xl font-bold font-mono" style={{ color: inst.color }}>{inst.stat}</p>
                          <p className="text-white/40 text-xs">{inst.statLabel}</p>
                        </div>
                        <div className="flex items-center gap-2 text-sm font-semibold group-hover:gap-3 transition-all duration-300" style={{ color: inst.color }}>
                          Learn More
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ STATS ══════════════ */}
      <section className="py-20 border-y border-white/5" style={{ background: "linear-gradient(180deg,rgba(212,175,55,0.03) 0%,transparent 100%)" }}>
        <div className="max-w-5xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-10">
          <Counter end={3000} suffix="+" label="Active Students" />
          <Counter end={300}  suffix="+" label="Expert Educators" />
          <Counter end={40}   suffix="+" label="Years of Legacy" />
          <Counter end={500}  suffix="+" label="Global Placements" />
        </div>
      </section>

      {/* ══════════════ WHY PEARLS ══════════════ */}
      <section className="py-28 px-4">
        <div className="max-w-7xl mx-auto">
          <Reveal className="text-center mb-16">
            <p className="text-[#D4AF37] text-xs tracking-[0.25em] uppercase font-semibold mb-3">Why Choose Us</p>
            <h2 className="text-4xl sm:text-5xl font-bold" style={{ fontFamily: "var(--font-display)" }}>
              The Pearls Difference
            </h2>
            <p className="text-white/40 mt-4 max-w-xl mx-auto">Every aspect of our institution is designed to give your child the best possible start in life.</p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {WHY.map((w, i) => (
              <Reveal key={w.title} delay={i * 70}>
                <div className="group border border-white/8 rounded-2xl p-7 hover:border-[#D4AF37]/30 hover:bg-white/[0.02] transition-all duration-300">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-5" style={{ background: "rgba(212,175,55,0.1)" }}>{w.icon}</div>
                  <h3 className="text-white font-semibold text-lg mb-2 group-hover:text-[#E0C158] transition-colors duration-300">{w.title}</h3>
                  <p className="text-white/45 text-sm leading-relaxed">{w.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ HOW TO APPLY ══════════════ */}
      <section className="py-24 px-4" style={{ background: "rgba(255,255,255,0.015)" }}>
        <div className="max-w-6xl mx-auto">
          <Reveal className="text-center mb-16">
            <p className="text-[#D4AF37] text-xs tracking-[0.25em] uppercase font-semibold mb-3">Admissions</p>
            <h2 className="text-4xl sm:text-5xl font-bold" style={{ fontFamily: "var(--font-display)" }}>How to Apply</h2>
            <p className="text-white/40 mt-4 max-w-lg mx-auto">A simple 4-step process to join the Pearls family.</p>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 80}>
                <div className="relative">
                  {i < STEPS.length - 1 && (
                    <div className="hidden lg:block absolute top-8 left-[calc(100%-0px)] w-full h-[1px]" style={{ background: "linear-gradient(90deg,rgba(212,175,55,0.3),transparent)" }}/>
                  )}
                  <div className="border border-white/8 rounded-2xl p-6 hover:border-[#D4AF37]/25 hover:bg-white/[0.02] transition-all duration-300 h-full">
                    <div className="text-4xl font-black font-mono mb-4" style={{ background: "linear-gradient(135deg,rgba(224,193,88,0.4),rgba(212,175,55,0.2))", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{s.n}</div>
                    <h3 className="text-white font-semibold mb-2">{s.title}</h3>
                    <p className="text-white/45 text-sm leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal className="text-center mt-12">
            <Link href="/admissions" className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl font-bold text-[#050816] transition-all duration-300 hover:scale-[1.03] hover:shadow-[0_0_40px_rgba(212,175,55,0.35)]" style={{ background: "linear-gradient(135deg,#F0D060,#D4AF37,#B8941F)" }}>
              Start Your Application
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3"/></svg>
            </Link>
          </Reveal>
        </div>
      </section>

      {/* ══════════════ CTA BANNER ══════════════ */}
      <section className="py-28 px-4 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at center,rgba(212,175,55,0.08) 0%,transparent 70%)" }}/>
        <div className="absolute top-0 left-0 right-0 h-[1px]" style={{ background: "linear-gradient(90deg,transparent,rgba(212,175,55,0.4),transparent)" }}/>
        <div className="absolute bottom-0 left-0 right-0 h-[1px]" style={{ background: "linear-gradient(90deg,transparent,rgba(212,175,55,0.4),transparent)" }}/>

        <Reveal className="max-w-3xl mx-auto text-center">
          <p className="text-[#D4AF37] text-xs tracking-[0.25em] uppercase font-semibold mb-4">Join the Pearls Family</p>
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold mb-5 leading-tight" style={{ fontFamily: "var(--font-display)", background: "linear-gradient(135deg,#FFFFFF,#D4AF37)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            Ready to Shape<br/>Your Future?
          </h2>
          <p className="text-white/50 text-lg mb-8 max-w-xl mx-auto">
            Admissions open for the 2026–27 academic year. Limited seats available across all institutions.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/admissions" className="inline-flex items-center justify-center gap-2 px-9 py-4 rounded-2xl font-bold text-[#050816] text-base transition-all hover:scale-[1.03] hover:shadow-[0_0_50px_rgba(212,175,55,0.4)]" style={{ background: "linear-gradient(135deg,#F0D060,#D4AF37,#B8941F)" }}>
              Apply Now
            </Link>
            <Link href="/contact" className="inline-flex items-center justify-center gap-2 px-9 py-4 rounded-2xl font-semibold text-white text-base border border-white/15 hover:border-white/30 hover:bg-white/5 transition-all">
              Contact Admissions
            </Link>
          </div>
        </Reveal>
      </section>

      {/* ══════════════ FOOTER ══════════════ */}
      <footer className="border-t border-white/6" style={{ background: "rgba(5,8,22,0.95)" }}>
        <div className="max-w-7xl mx-auto px-4 py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <img src="/logos/pearls.png" alt="Pearls" className="h-10 w-auto opacity-90"/>
              <div>
                <p className="text-white font-semibold leading-tight">Pearls Education City</p>
                <p className="text-white/30 text-xs tracking-widest">Bhowana, Punjab</p>
              </div>
            </div>
            <p className="text-white/40 text-sm leading-relaxed max-w-xs">A heritage of excellence across four institutions — shaping tomorrow's leaders since 1985.</p>
            <div className="flex gap-3 mt-5">
              {[["📍","Bhowana, Punjab"],["📞","+92 300 000 0000"],["✉️","info@pearls.edu.pk"]].map(([ic, t]) => (
                <span key={t} className="text-white/30 text-xs">{ic}</span>
              ))}
            </div>
            <div className="mt-3 space-y-1.5 text-white/35 text-sm">
              <p>📍 Bhowana, Punjab, Pakistan</p>
              <p>📞 +92 300 000 0000</p>
              <p>✉️ info@pearls.edu.pk</p>
            </div>
          </div>

          {/* Institutions */}
          <div>
            <h4 className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-4">Institutions</h4>
            <ul className="space-y-2.5">
              {INSTITUTIONS.map(i=>(
                <li key={i.slug}><Link href={`/${i.slug}`} className="text-white/40 hover:text-white text-sm transition-colors">{i.name}</Link></li>
              ))}
            </ul>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-4">Quick Links</h4>
            <ul className="space-y-2.5">
              {[["About Us","/about"],["Admissions","/admissions"],["News & Events","/news"],["Gallery","/gallery"],["FAQ","/faq"],["Contact","/contact"]].map(([l,h])=>(
                <li key={h}><Link href={h} className="text-white/40 hover:text-white text-sm transition-colors">{l}</Link></li>
              ))}
            </ul>
          </div>

          {/* Portal */}
          <div>
            <h4 className="text-white/70 text-xs font-semibold uppercase tracking-widest mb-4">Portal</h4>
            <ul className="space-y-2.5">
              {[["Student Login","/login"],["Teacher Login","/login"],["Admin Login","/login"],["UniGlobal","/uniglobal"]].map(([l,h])=>(
                <li key={l}><Link href={h} className="text-white/40 hover:text-white text-sm transition-colors">{l}</Link></li>
              ))}
            </ul>
            <Link href="/admissions" className="inline-flex items-center justify-center mt-6 w-full px-4 py-3 rounded-xl font-semibold text-sm text-[#050816] transition-all hover:opacity-90" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
              Apply Online →
            </Link>
          </div>
        </div>

        <div className="border-t border-white/5 py-5 px-4 flex flex-col sm:flex-row items-center justify-between gap-2 max-w-7xl mx-auto">
          <p className="text-white/25 text-xs">© {new Date().getFullYear()} Pearls Education City. All rights reserved.</p>
          <div className="flex gap-5">
            {[["Privacy Policy","#"],["Terms","#"],["Sitemap","#"]].map(([l,h])=>(
              <Link key={l} href={h} className="text-white/25 hover:text-white/50 text-xs transition-colors">{l}</Link>
            ))}
          </div>
        </div>
      </footer>
    </main>
  );
}
