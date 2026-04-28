export default async function InstitutionGallery({ params }) {
  const { slug } = await params;

  // placeholder images – replace with real photos later
  const images = Array.from({ length: 8 }, (_, i) => ({
    id: i,
    url: `https://picsum.photos/seed/${slug}${i}/600/400`,
  }));

  const titles = {
    allied: "Allied School Gallery",
    college: "International College Gallery",
    montessori: "Montessori Gallery",
    uniglobal: "UniGlobal Gallery",
  };

  return (
    <main className="pt-24 pb-20 px-6 max-w-6xl mx-auto">
      <h1 className="gold-text text-4xl font-bold mb-4 font-[family-name:var(--font-display)]">
        {titles[slug] || "Gallery"}
      </h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-10">
        {images.map((img) => (
          <div
            key={img.id}
            className="aspect-video bg-royal-900/50 rounded-xl overflow-hidden border border-white/5 hover:border-gold-500/30 transition"
          >
            <img src={img.url} alt="" className="w-full h-full object-cover" />
          </div>
        ))}
      </div>
    </main>
  );
}