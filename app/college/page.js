"use client";

import InstitutionPage from "@/components/InstitutionPage";
import usePageTitle from "@/hooks/usePageTitle";

const data = {
  slug: "college",
  name: "Pearls International College",
  campus: "Intermediate & A‑Levels · Bhowana",
  color: "#2E7D5B",
  logo: "/logos/college.png",
  tagline: "Your Gateway to Global Universities",
  description:
    "The premier post-secondary institution in Bhowana, offering FSc, ICS, I.Com, and Cambridge A‑Levels — connecting ambitious students to leading universities in Pakistan and worldwide.",
  about:
    "Pearls International College stands at the forefront of higher secondary education in the region. With a strong emphasis on academic rigour, analytical thinking, and holistic development, we prepare students to excel in competitive university entrance examinations in Pakistan and abroad. Our state-of-the-art laboratories, a library stocked with thousands of volumes, and an experienced faculty with M.Phil and PhD qualifications ensure every student receives an education that is world-class in both content and delivery.",
  stats: [
    { val: "2 000+", label: "Students" },
    { val: "80+", label: "Faculty" },
    { val: "98%", label: "Board Result" },
    { val: "10+", label: "Years of Excellence" },
  ],
  programs: [
    { icon: "🔬", name: "FSc Pre-Medical", desc: "Biology, Chemistry & Physics for aspiring doctors and medical professionals." },
    { icon: "⚙️", name: "FSc Pre-Engineering", desc: "Mathematics, Physics & Chemistry for future engineers and scientists." },
    { icon: "💻", name: "ICS – Computer Science", desc: "Programming, data structures, and computing for the digital economy." },
    { icon: "💼", name: "I.Com – Commerce", desc: "Accounting, economics, and business studies for entrepreneurial minds." },
    { icon: "🌍", name: "A‑Levels (Cambridge)", desc: "Cambridge International curriculum recognised by universities worldwide." },
  ],
  highlights: [
    { icon: "🌐", title: "International University Links", desc: "Strong partnerships with UK, Australian, and North American universities for seamless admissions." },
    { icon: "🏆", title: "Top Board Results", desc: "Consistent distinction holders and position holders in BISE and Cambridge examinations." },
    { icon: "🔬", title: "Modern Labs & Library", desc: "Fully equipped Physics, Chemistry, Biology & CS labs plus a well-stocked reference library." },
  ],
  faculty: [
    { name: "Prof. Dr. Khalid Mahmood", role: "Principal", qualification: "PhD Chemistry" },
    { name: "Mr. Usman Tariq", role: "Mathematics", qualification: "M.Phil Mathematics" },
    { name: "Ms. Sana Javed", role: "English", qualification: "M.Phil English" },
    { name: "Mr. Hassan Raza", role: "Physics", qualification: "M.Sc Physics" },
  ],
};

export default function CollegePage() {
  usePageTitle("Pearls International College");
  return <InstitutionPage institution={data} />;
}
