"use client";

import InstitutionPage from "@/components/InstitutionPage";
import usePageTitle from "@/hooks/usePageTitle";

const data = {
  slug: "montessori",
  name: "Pearls Montessori",
  campus: "Early Years Education · Bhowana",
  color: "#E8743D",
  logo: "/logos/montessori.png",
  tagline: "Where Curiosity Blooms",
  description:
    "A warm and vibrant early years environment where children aged 2–6 discover the joy of learning through play, creativity, and the proven Montessori method.",
  about:
    "At Pearls Montessori, we believe that the earliest years of a child's life are the most important. Following the authentic Montessori philosophy, our programme encourages children to lead their own learning journey — building independence, concentration, and a deep love for discovery. Our diploma-qualified teachers create a prepared environment filled with carefully chosen Montessori materials, giving each child the freedom to explore at their own pace while building the foundation for a lifetime of learning.",
  stats: [
    { val: "200+", label: "Happy Children" },
    { val: "20+", label: "Trained Educators" },
    { val: "4", label: "Age-Group Classes" },
    { val: "15+", label: "Years Experience" },
  ],
  programs: [
    { icon: "🧸", name: "Playgroup (Age 2–3)", desc: "First steps in socialisation, sensory play, and language development in a safe, joyful setting." },
    { icon: "🌸", name: "Nursery (Age 3–4)", desc: "Creativity, curiosity, and early pre-literacy through hands-on Montessori activities." },
    { icon: "🎨", name: "Kindergarten (Age 4–5)", desc: "Pre-reading, pre-writing, number sense, and growing independence using Montessori materials." },
    { icon: "📝", name: "Prep Class (Age 5–6)", desc: "School readiness programme bridging early childhood to formal primary education." },
  ],
  highlights: [
    { icon: "🧩", title: "Authentic Montessori", desc: "Child-led, hands-on learning with genuine Montessori materials and trained educators." },
    { icon: "🌈", title: "Stimulating Classrooms", desc: "Bright, thoughtfully arranged spaces designed to spark exploration and independent work." },
    { icon: "❤️", title: "Warm, Caring Staff", desc: "Diploma-qualified teachers who nurture each child's unique growth and confidence." },
  ],
  faculty: [
    { name: "Ms. Nadia Imran", role: "Head Mistress", qualification: "Diploma in Montessori Education" },
    { name: "Ms. Hira Shahid", role: "Lead Teacher", qualification: "B.Ed Early Years" },
    { name: "Ms. Zainab Asif", role: "Class Teacher", qualification: "Montessori Diploma" },
    { name: "Ms. Rabia Malik", role: "Assistant Teacher", qualification: "Early Childhood Certificate" },
  ],
};

export default function MontessoriPage() {
  usePageTitle("Pearls Montessori");
  return <InstitutionPage institution={data} />;
}
