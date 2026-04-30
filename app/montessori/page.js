"use client";

import InstitutionPage from "@/components/InstitutionPage";
import usePageTitle from "@/hooks/usePageTitle";

const data = {
  slug: "montessori",
  name: "Pearls Montessori",
  campus: "Early Years",
  logo: "/logos/montessori.png",
  description:
    "Where curiosity blooms. Pearls Montessori nurtures the youngest learners through play‑based, child‑centred education in a caring and stimulating environment.",
  about:
    "Our Montessori programme is designed to ignite a lifelong love of learning. From Playgroup to Kindergarten, we follow the Montessori philosophy, encouraging independence, creativity, and respect. The brightly coloured classrooms and carefully chosen materials make every day an adventure.",
  faculty: [
    { name: "Ms. Nadia Imran", role: "Head Mistress", qualification: "Diploma in Montessori Education" },
    { name: "Ms. Hira Shahid", role: "Lead Teacher", qualification: "B.Ed Early Years" },
    { name: "Ms. Zainab Asif", role: "Assistant Teacher", qualification: "Montessori Diploma" },
  ],
};

export default function MontessoriPage() {
  usePageTitle("Pearls Montessori");
  return <InstitutionPage institution={data} />;
}