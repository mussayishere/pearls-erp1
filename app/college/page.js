"use client";

import InstitutionPage from "@/components/InstitutionPage";
import usePageTitle from "@/hooks/usePageTitle";

const data = {
  slug: "college",
  name: "Pearls International College",
  campus: "Intermediate & A‑Levels",
  logo: "/logos/college.png",
  description:
    "Preparing students for national and international success. Pearls International College offers FSc, ICS, and A‑Levels programmes, connecting students to global opportunities.",
  about:
    "Pearls International College is the premier post‑secondary institution in Bhowana. With a strong emphasis on academic rigour and holistic development, the college prepares students for university entrance in Pakistan and abroad. Our link with international examination boards ensures that graduates are globally competitive.",
  faculty: [
    { name: "Prof. Dr. Khalid Mahmood", role: "Principal", qualification: "PhD Chemistry" },
    { name: "Mr. Usman Tariq", role: "Mathematics Lecturer", qualification: "M.Phil Mathematics" },
    { name: "Ms. Sana Javed", role: "English Lecturer", qualification: "M.Phil English" },
    { name: "Mr. Hassan Raza", role: "Physics Lecturer", qualification: "M.Sc Physics" },
  ],
};

export default function CollegePage() {
  usePageTitle("Pearls International College");
  return <InstitutionPage institution={data} />;
}