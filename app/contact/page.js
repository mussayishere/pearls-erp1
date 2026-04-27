export default function ContactPage() {
  return (
    <main className="pt-24 pb-20 px-6 max-w-6xl mx-auto">
      <h1 className="gold-text text-4xl md:text-6xl font-bold font-[family-name:var(--font-display)] text-center mb-12">
        Contact Us
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Left - Contact Details */}
        <div className="space-y-8">
          <div>
            <h2 className="text-2xl font-[family-name:var(--font-display)] text-white mb-4">Get in Touch</h2>
            <p className="text-gold-200/70 mb-6">
              We'd love to hear from you. Visit our campus or reach out via phone or WhatsApp.
            </p>
          </div>

          <div className="space-y-4 text-gold-200/80">
            <div className="flex items-start gap-3">
              <span className="text-xl">📍</span>
              <div>
                <p className="font-semibold text-gold-400">Bhowana Campus</p>
                <p>HJ4P+87F, Rang Shah Bhawana, Pakistan</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xl">📞</span>
              <p>+92 300 0000000</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xl">✉️</span>
              <p>info@pearls.edu.pk</p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xl">💬</span>
              <a
                href="https://wa.me/923000000000"
                target="_blank"
                className="text-green-400 hover:text-green-300 transition"
              >
                Chat on WhatsApp
              </a>
            </div>
          </div>

          {/* Quick Contact Form */}
          <form className="space-y-4 mt-6">
            <input
              type="text"
              placeholder="Your Name"
              className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/40 focus:outline-none focus:border-gold-500/50 transition"
            />
            <input
              type="email"
              placeholder="Email Address"
              className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/40 focus:outline-none focus:border-gold-500/50 transition"
            />
            <textarea
              placeholder="Your Message"
              rows={4}
              className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/40 focus:outline-none focus:border-gold-500/50 transition"
            />
            <button
              type="submit"
              className="bg-gold-500 text-royal-950 px-8 py-3 rounded-full font-semibold hover:bg-gold-400 transition w-full"
            >
              Send Message
            </button>
          </form>
        </div>

        {/* Right - Map */}
        <div className="rounded-2xl overflow-hidden border border-white/10 h-[500px]">
          <iframe
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            allowFullScreen
            src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3399.8474231622595!2d72.63310347635297!3d31.555801674197713!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3923cb9e658dee71%3A0xa12a880ee3afbbb9!2sPearls%20international%20college!5e0!3m2!1sen!2s!4v1777310465780!5m2!1sen!2s"
            title="Pearls Education City Map"
          />
        </div>
      </div>
    </main>
  );
}