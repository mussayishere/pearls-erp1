"use client";

import InstitutionPage from "@/components/InstitutionPage";
import usePageTitle from "@/hooks/usePageTitle";

const data = {
  slug: "allied",
  name: "Allied School",
  campus: "Anwar Jannat Campus · Bhowana",
  color: "#3BB4E5",
  logo: "/logos/allied.png",
  tagline: "Building Leaders Since 1985",
  description:
    "One of Pakistan's most trusted school networks, Allied School – Anwar Jannat Campus delivers quality education from Kindergarten to Matriculation, blending academic rigour with strong character formation.",
  about:
    "Allied School – Anwar Jannat Campus is a Project of the Punjab Group of Colleges, bringing world-class educational standards to Bhowana since 1985. Our curriculum is designed to develop critical thinkers, disciplined learners, and responsible citizens. With experienced faculty, modern facilities, and a strong emphasis on values, every student at Allied School is given the tools to reach their full potential.",
  stats: [
    { val: "1985", label: "Established" },
    { val: "500+", label: "Students Enrolled" },
    { val: "40+", label: "Faculty Members" },
    { val: "95%", label: "Board Pass Rate" },
  ],
  programs: [
    { icon: "🌱", name: "Kindergarten", desc: "Foundation years with play-based learning, early literacy, and social skill development." },
    { icon: "📚", name: "Primary (Grade 1–5)", desc: "Building core academic competencies in a structured, nurturing classroom environment." },
    { icon: "🔬", name: "Middle (Grade 6–8)", desc: "Developing critical thinking with science, mathematics, Urdu, English, and social studies." },
    { icon: "🎓", name: "Secondary / Matric (9–10)", desc: "SSC curriculum fully aligned with the Punjab Board examination system for top results." },
  ],
  highlights: [
    { icon: "🏛️", title: "Punjab Group of Colleges", desc: "Part of the prestigious PGC network — the largest private education group in Pakistan." },
    { icon: "⭐", title: "Consistent Excellence", desc: "Year-on-year distinction holders in BISE exams with top merit positions." },
    { icon: "🤝", title: "Character & Values", desc: "A holistic approach focusing equally on academic achievement and moral development." },
  ],
  faculty: [
    { name: "Ms. Fatima Khan", role: "Principal", qualification: "M.Ed, Punjab University" },
    { name: "Mr. Ahmed Raza", role: "Mathematics", qualification: "M.Sc Mathematics" },
    { name: "Ms. Ayesha Noor", role: "English", qualification: "MA English Literature" },
    { name: "Mr. Kamran Ali", role: "Science", qualification: "M.Sc Physics" },
  ],
};

export default function AlliedPage() {
  usePageTitle("Allied School – Anwar Jannat Campus");
  return <InstitutionPage institution={data} />;
}
