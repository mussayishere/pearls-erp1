const institutions = [
  { slug: "allied", name: "Allied School", desc: "K–10 Matric", logo: "/logos/allied.png", accent: "border-allied-sky/50 hover:bg-allied-sky/10" },
  { slug: "college", name: "International College", desc: "FSc / A‑Levels", logo: "/logos/college.png", accent: "border-college-emerald/50 hover:bg-college-emerald/10" },
  { slug: "montessori", name: "Pearls Montessori", desc: "Early Years", logo: "/logos/montessori.png", accent: "border-montessori-orange/50 hover:bg-montessori-orange/10" },
  { slug: "uniglobal", name: "Pearls UniGlobal", desc: "Study Abroad", logo: "/logos/uniglobal.png", accent: "border-uniglobal-bronze/50 hover:bg-uniglobal-bronze/10" },
];

export default function AdmissionsPage() {
  return (
    <main className="pt-24 pb-20 px-6 max-w-5xl mx-auto text-center">
      <h1 className="gold-text text-4xl md:text-6xl font-bold font-[family-name:var(--font-display)] mb-6">
        Apply for Admission
      </h1>
      <p className="text-gold-200/80 max-w-xl mx-auto mb-16">
        Choose the institution you wish to apply to and complete the online application.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {institutions.map((inst) => (
          <a
            key={inst.slug}
            href={`/admissions/${inst.slug}`}
            className={`group bg-royal-900/30 border ${inst.accent} rounded-3xl p-8 transition-all duration-500 backdrop-blur-md flex flex-col items-center gap-4`}
          >
            <img src={inst.logo} className="h-16 w-auto" />
            <h2 className="text-2xl font-[family-name:var(--font-display)] text-white font-semibold">
              {inst.name}
            </h2>
            <p className="text-sm text-gold-200/70">{inst.desc}</p>
            <span className="text-gold-400 text-sm font-semibold group-hover:text-gold-300 transition-colors">
              Start Application →
            </span>
          </a>
        ))}
      </div>
    </main>
  );
}