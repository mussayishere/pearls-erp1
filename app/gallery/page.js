export default function GalleryPage() {
  const institutions = [
    {
      slug: "allied",
      name: "Allied School",
      campus: "Anwar Jannat Campus",
      accent: "text-allied-sky",
      color: "allied-sky",
      logo: "/logos/allied.png",
    },
    {
      slug: "college",
      name: "International College",
      campus: "Intermediate & A‑Levels",
      accent: "text-college-emerald",
      color: "college-emerald",
      logo: "/logos/college.png",
    },
    {
      slug: "montessori",
      name: "Pearls Montessori",
      campus: "Early Years",
      accent: "text-montessori-orange",
      color: "montessori-orange",
      logo: "/logos/montessori.png",
    },
    {
      slug: "uniglobal",
      name: "Pearls UniGlobal",
      campus: "Study Abroad",
      accent: "text-uniglobal-bronze",
      color: "uniglobal-bronze",
      logo: "/logos/uniglobal.png",
    },
  ];

  return (
    <main className="pt-24 pb-20 px-6 max-w-6xl mx-auto">
      <div className="text-center mb-16">
        <p className="text-gold-400 text-xs tracking-[0.2em] uppercase mb-4 font-semibold">
          Our Memories
        </p>
        <h1 className="gold-text text-4xl md:text-6xl font-bold font-[family-name:var(--font-display)]">
          Gallery
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {institutions.map((inst) => (
          <a
            key={inst.slug}
            href={`/gallery/${inst.slug}`}
            className="group relative bg-royal-900/30 border border-white/10 rounded-3xl p-8 hover:bg-royal-900/50 transition-all duration-500 overflow-hidden"
          >
            {/* Accent glow on hover */}
            <div
              className="absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background: `radial-gradient(circle at 30% 30%, var(--${inst.color})10, transparent 70%)`,
              }}
            />
            <div className="relative flex items-center gap-6">
              <img src={inst.logo} className="h-14 w-auto" />
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-white mb-1">
                  {inst.name}
                </h3>
                <p className={`text-xs tracking-widest uppercase font-semibold ${inst.accent}`}>
                  {inst.campus}
                </p>
              </div>
            </div>
          </a>
        ))}
      </div>
    </main>
  );
}