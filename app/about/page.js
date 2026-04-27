export default function AboutPage() {
  return (
    <main className="pt-24 pb-20 px-6 max-w-4xl mx-auto">
      <div className="text-center mb-16">
        <p className="text-gold-400 text-xs tracking-[0.2em] uppercase mb-4 font-semibold">
          Our Story
        </p>
        <h1 className="gold-text text-4xl md:text-6xl font-bold font-[family-name:var(--font-display)]">
          About Pearls Education City
        </h1>
      </div>

      <div className="space-y-12 text-gold-200/80 leading-relaxed">
        <section>
          <h2 className="text-2xl font-[family-name:var(--font-display)] text-white mb-4">Our Vision</h2>
          <p>
            To be the premier educational network where every child’s potential is
            discovered, nurtured, and celebrated — from early years to global
            opportunities.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-[family-name:var(--font-display)] text-white mb-4">Our Mission</h2>
          <p>
            To deliver world‑class education through four specialized institutions,
            each tailored to a specific stage of a learner’s journey, united by a
            legacy of excellence and innovation.
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-[family-name:var(--font-display)] text-white mb-4">Director’s Message</h2>
          <blockquote className="border-l-2 border-gold-500 pl-6 italic text-gold-300">
            “We are not just building schools — we are building the future of
            Pakistan, one student at a time. At Pearls Education City, every child
            finds a path to greatness.”
          </blockquote>
          <p className="mt-4 text-sm text-gold-400 tracking-wide">
            — Director, Pearls Education City
          </p>
        </section>

        <section>
          <h2 className="text-2xl font-[family-name:var(--font-display)] text-white mb-4">Our Legacy</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-6">
            <div className="bg-royal-900/30 rounded-2xl p-4 text-center border border-white/10">
              <p className="gold-text text-3xl font-bold font-[family-name:var(--font-mono)]">40+</p>
              <p className="text-xs text-gold-200/60 mt-1 uppercase">Years</p>
            </div>
            <div className="bg-royal-900/30 rounded-2xl p-4 text-center border border-white/10">
              <p className="gold-text text-3xl font-bold font-[family-name:var(--font-mono)]">5,000+</p>
              <p className="text-xs text-gold-200/60 mt-1 uppercase">Students</p>
            </div>
            <div className="bg-royal-900/30 rounded-2xl p-4 text-center border border-white/10">
              <p className="gold-text text-3xl font-bold font-[family-name:var(--font-mono)]">200+</p>
              <p className="text-xs text-gold-200/60 mt-1 uppercase">Teachers</p>
            </div>
            <div className="bg-royal-900/30 rounded-2xl p-4 text-center border border-white/10">
              <p className="gold-text text-3xl font-bold font-[family-name:var(--font-mono)]">4</p>
              <p className="text-xs text-gold-200/60 mt-1 uppercase">Institutions</p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}