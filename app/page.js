export default function HomePage() {
  return (
    <main className="font-[family-name:var(--font-body)] overflow-x-hidden">
      {/* ============================== HERO ============================== */}
      <section className="relative flex flex-col items-center justify-center min-h-screen text-center px-6 pt-20">
        {/* Soft gold background glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-96 h-96 bg-gold-500/10 rounded-full blur-[120px] pointer-events-none" />

        <img
          src="/logos/pearls.png"
          alt="Pearls Education City"
          className="relative w-28 md:w-36 h-auto mb-10 drop-shadow-[0_0_30px_rgba(212,175,55,0.3)]"
        />

        <h1 className="relative gold-text text-4xl sm:text-5xl md:text-7xl font-bold mb-6 leading-[0.95] tracking-tight font-[family-name:var(--font-display)]">
          Pearls Education City
        </h1>

        <p className="relative text-gold-200/80 text-base sm:text-lg md:text-xl max-w-2xl mb-12 leading-relaxed">
          Where heritage meets the future of learning — four institutions, one vision.
        </p>

        <div className="relative flex flex-col sm:flex-row gap-4">
          <a
            href="/admissions"
            className="bg-gold-500 text-royal-950 px-10 py-4 rounded-full font-semibold text-sm tracking-wide hover:bg-gold-400 hover:shadow-[0_0_20px_rgba(212,175,55,0.4)] transition-all duration-300"
          >
            Apply for Admission
          </a>
          <a
            href="#campuses"
            className="border-2 border-gold-500/60 text-gold-400 px-10 py-4 rounded-full font-semibold text-sm tracking-wide hover:bg-gold-500/10 hover:border-gold-400 transition-all duration-300"
          >
            Explore Campuses
          </a>
        </div>

        {/* Scroll cue */}
        <p className="absolute bottom-8 text-gold-500/40 text-xs tracking-[0.3em] uppercase animate-pulse">
          Scroll
        </p>
      </section>

      {/* ============================== FOUR PILLARS ============================== */}
      <section id="campuses" className="max-w-6xl mx-auto px-6 py-24">
        <div className="text-center mb-16">
          <p className="text-gold-400 text-xs tracking-[0.2em] uppercase mb-4 font-semibold">
            Our Institutions
          </p>
          <h2 className="gold-text text-3xl md:text-5xl font-bold font-[family-name:var(--font-display)]">
            Four Pillars of Excellence
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Allied */}
          <div className="group relative bg-royal-900/30 border border-white/10 rounded-3xl p-8 md:p-10 hover:bg-royal-900/50 hover:border-allied-sky/40 transition-all duration-500">
            <img src="/logos/allied.png" className="h-14 w-auto mb-6" />
            <h3 className="text-2xl font-semibold text-white mb-2 font-[family-name:var(--font-display)]">
              Allied School
            </h3>
            <p className="text-allied-sky text-xs tracking-widest uppercase mb-3 font-semibold">
              Anwar Jannat Campus
            </p>
            <p className="text-gold-200/60 text-sm leading-relaxed mb-6">
              K–10 matric school · Project of PGC · Building leaders since 1985
            </p>
            <span className="text-gold-400 text-sm font-semibold group-hover:text-gold-300 transition-colors">
              Explore Campus →
            </span>
          </div>

          {/* College */}
          <div className="group relative bg-royal-900/30 border border-white/10 rounded-3xl p-8 md:p-10 hover:bg-royal-900/50 hover:border-college-emerald/40 transition-all duration-500">
            <img src="/logos/college.png" className="h-14 w-auto mb-6" />
            <h3 className="text-2xl font-semibold text-white mb-2 font-[family-name:var(--font-display)]">
              International College
            </h3>
            <p className="text-college-emerald text-xs tracking-widest uppercase mb-3 font-semibold">
              Intermediate & A‑Levels
            </p>
            <p className="text-gold-200/60 text-sm leading-relaxed mb-6">
              FSc, ICS, FA tracks · Globally connected, locally engaged
            </p>
            <span className="text-gold-400 text-sm font-semibold group-hover:text-gold-300 transition-colors">
              Explore Campus →
            </span>
          </div>

          {/* Montessori */}
          <div className="group relative bg-royal-900/30 border border-white/10 rounded-3xl p-8 md:p-10 hover:bg-royal-900/50 hover:border-montessori-orange/40 transition-all duration-500">
            <img src="/logos/montessori.png" className="h-14 w-auto mb-6" />
            <h3 className="text-2xl font-semibold text-white mb-2 font-[family-name:var(--font-display)]">
              Pearls Montessori
            </h3>
            <p className="text-montessori-orange text-xs tracking-widest uppercase mb-3 font-semibold">
              Early Years
            </p>
            <p className="text-gold-200/60 text-sm leading-relaxed mb-6">
              Playgroup to KG · Where curiosity blooms · We can, we will
            </p>
            <span className="text-gold-400 text-sm font-semibold group-hover:text-gold-300 transition-colors">
              Explore Campus →
            </span>
          </div>

          {/* UniGlobal */}
          <div className="group relative bg-royal-900/30 border border-white/10 rounded-3xl p-8 md:p-10 hover:bg-royal-900/50 hover:border-uniglobal-bronze/40 transition-all duration-500">
            <img src="/logos/uniglobal.png" className="h-14 w-auto mb-6" />
            <h3 className="text-2xl font-semibold text-white mb-2 font-[family-name:var(--font-display)]">
              Pearls UniGlobal
            </h3>
            <p className="text-uniglobal-bronze text-xs tracking-widest uppercase mb-3 font-semibold">
              Study Abroad
            </p>
            <p className="text-gold-200/60 text-sm leading-relaxed mb-6">
              Visa & consultancy · Your global future starts here
            </p>
            <span className="text-gold-400 text-sm font-semibold group-hover:text-gold-300 transition-colors">
              Explore Campus →
            </span>
          </div>
        </div>
      </section>

      {/* ============================== STATS COUNTER ============================== */}
      <section className="max-w-6xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <p className="gold-text text-5xl md:text-6xl font-bold font-[family-name:var(--font-mono)]">5,000+</p>
            <p className="text-gold-200/60 text-sm mt-2 uppercase tracking-widest">Students</p>
          </div>
          <div>
            <p className="gold-text text-5xl md:text-6xl font-bold font-[family-name:var(--font-mono)]">200+</p>
            <p className="text-gold-200/60 text-sm mt-2 uppercase tracking-widest">Educators</p>
          </div>
          <div>
            <p className="gold-text text-5xl md:text-6xl font-bold font-[family-name:var(--font-mono)]">40</p>
            <p className="text-gold-200/60 text-sm mt-2 uppercase tracking-widest">Years Legacy</p>
          </div>
          <div>
            <p className="gold-text text-5xl md:text-6xl font-bold font-[family-name:var(--font-mono)]">94%</p>
            <p className="text-gold-200/60 text-sm mt-2 uppercase tracking-widest">University Placement</p>
          </div>
        </div>
      </section>

      {/* ============================== TESTIMONIALS (Marquee) ============================== */}
      <section className="border-t border-white/5 py-16 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 mb-10">
          <h2 className="gold-text text-3xl md:text-4xl font-bold text-center font-[family-name:var(--font-display)]">
            What Parents Say
          </h2>
        </div>
        <div className="flex space-x-8 animate-marquee">
          {/* Duplicate this block enough times for seamless loop */}
          {[
            "“Best decision we made for our daughter’s future.”",
            "“Teachers are incredibly dedicated and caring.”",
            "“The campus feels like a second home.”",
            "“Exceptional academic standards and discipline.”",
            "“My child loves going to school every day!”",
            "“The principal knows every student by name.”",
          ].map((quote, i) => (
            <div
              key={i}
              className="flex-shrink-0 w-80 bg-royal-900/40 border border-white/10 rounded-2xl p-6 backdrop-blur-sm"
            >
              <p className="text-gold-200/80 italic text-sm leading-relaxed">“{quote}”</p>
              <p className="text-gold-400 text-xs mt-4 uppercase tracking-wide font-semibold">
                — Parent, Class {3 + i}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ============================== NEWS & EVENTS ============================== */}
      <section className="max-w-6xl mx-auto px-6 py-20 border-t border-white/5">
        <div className="text-center mb-12">
          <h2 className="gold-text text-3xl md:text-4xl font-bold font-[family-name:var(--font-display)]">
            Latest News & Events
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* News item 1 */}
          <div className="group bg-royal-900/30 border border-white/10 rounded-2xl overflow-hidden hover:border-gold-500/30 transition-all duration-300">
            <div className="h-40 bg-royal-700/50 flex items-center justify-center">
              <span className="text-gold-400/30 text-4xl font-[family-name:var(--font-display)]">📸</span>
            </div>
            <div className="p-6">
              <p className="text-gold-400 text-xs tracking-widest uppercase mb-2">March 2026</p>
              <h3 className="text-white font-semibold mb-2">Annual Sports Day</h3>
              <p className="text-gold-200/60 text-sm leading-relaxed">A day full of energy, teamwork, and school spirit.</p>
            </div>
          </div>

          {/* News item 2 */}
          <div className="group bg-royal-900/30 border border-white/10 rounded-2xl overflow-hidden hover:border-gold-500/30 transition-all duration-300">
            <div className="h-40 bg-royal-700/50 flex items-center justify-center">
              <span className="text-gold-400/30 text-4xl font-[family-name:var(--font-display)]">🏆</span>
            </div>
            <div className="p-6">
              <p className="text-gold-400 text-xs tracking-widest uppercase mb-2">February 2026</p>
              <h3 className="text-white font-semibold mb-2">Board Exam Toppers</h3>
              <p className="text-gold-200/60 text-sm leading-relaxed">Celebrating our students’ outstanding results.</p>
            </div>
          </div>

          {/* News item 3 */}
          <div className="group bg-royal-900/30 border border-white/10 rounded-2xl overflow-hidden hover:border-gold-500/30 transition-all duration-300">
            <div className="h-40 bg-royal-700/50 flex items-center justify-center">
              <span className="text-gold-400/30 text-4xl font-[family-name:var(--font-display)]">🎓</span>
            </div>
            <div className="p-6">
              <p className="text-gold-400 text-xs tracking-widest uppercase mb-2">January 2026</p>
              <h3 className="text-white font-semibold mb-2">New Admissions Open</h3>
              <p className="text-gold-200/60 text-sm leading-relaxed">Enroll now for the 2026–27 academic session.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ============================== CTA BANNER ============================== */}
      <section className="relative py-24 px-6 text-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-royal-500/10 to-transparent" />
        <div className="relative max-w-3xl mx-auto">
          <h2 className="gold-text text-3xl md:text-5xl font-bold mb-6 font-[family-name:var(--font-display)]">
            Begin Your Journey
          </h2>
          <p className="text-gold-200/70 text-lg mb-8">
            Join thousands of students building a brighter future at Pearls.
          </p>
          <a
            href="/admissions"
            className="inline-block bg-gold-500 text-royal-950 px-12 py-5 rounded-full font-semibold text-base hover:bg-gold-400 hover:shadow-[0_0_30px_rgba(212,175,55,0.5)] transition-all duration-300"
          >
            Apply Now
          </a>
        </div>
      </section>

      {/* ============================== FOOTER ============================== */}
      <footer className="border-t border-white/5 bg-royal-950/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* Brand column */}
          <div>
            <img src="/logos/pearls.png" className="h-10 w-auto mb-4 opacity-80" />
            <p className="text-gold-200/50 text-sm leading-relaxed">
              A heritage of excellence across four institutions, shaping tomorrow’s leaders.
            </p>
          </div>

          {/* Quick links */}
          <div>
            <h4 className="text-gold-400 text-sm font-semibold uppercase tracking-widest mb-4">Links</h4>
            <ul className="space-y-2 text-sm text-gold-200/60">
              <li><a href="/about" className="hover:text-gold-300 transition">About Us</a></li>
              <li><a href="/admissions" className="hover:text-gold-300 transition">Admissions</a></li>
              <li><a href="/contact" className="hover:text-gold-300 transition">Contact</a></li>
              <li><a href="/login" className="hover:text-gold-300 transition">Portal Login</a></li>
            </ul>
          </div>

          {/* Institutions */}
          <div>
            <h4 className="text-gold-400 text-sm font-semibold uppercase tracking-widest mb-4">Institutions</h4>
            <ul className="space-y-2 text-sm text-gold-200/60">
              <li><a href="/allied" className="hover:text-allied-sky transition">Allied School</a></li>
              <li><a href="/college" className="hover:text-college-emerald transition">International College</a></li>
              <li><a href="/montessori" className="hover:text-montessori-orange transition">Montessori</a></li>
              <li><a href="/uniglobal" className="hover:text-uniglobal-bronze transition">UniGlobal</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-gold-400 text-sm font-semibold uppercase tracking-widest mb-4">Contact</h4>
            <ul className="space-y-2 text-sm text-gold-200/60">
              <li>📍 Bhowana, Punjab</li>
              <li>📞 +92 300 0000000</li>
              <li>✉️ info@pearls.edu.pk</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/5 py-4 text-center text-gold-200/30 text-xs">
          © {new Date().getFullYear()} Pearls Education City. All rights reserved.
        </div>
      </footer>
    </main>
  );
}