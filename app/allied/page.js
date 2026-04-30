"use client";

import InstitutionPage from "@/components/InstitutionPage";
import usePageTitle from "@/hooks/usePageTitle";

const data = {
  slug: "allied",
  name: "Allied School",
  campus: "Anwar Jannat Campus",
  logo: "/logos/allied.png",
  description:
    "A benchmark of academic excellence since 1985. Allied School – Anwar Jannat Campus offers a nurturing environment from Kindergarten to Matriculation, blending tradition with modern teaching methods.",
  about:
    "Allied School is one of the largest and most respected private school networks in Pakistan. The Anwar Jannat Campus in Bhowana is a Project of Punjab Group of Colleges, delivering quality education with a focus on character building, discipline, and academic achievement. Our experienced faculty and well‑equipped campus ensure every student reaches their full potential.",
  faculty: [
    { name: "Ms. Fatima Khan", role: "Principal", qualification: "M.Ed, Punjab University" },
    { name: "Mr. Ahmed Raza", role: "Mathematics Teacher", qualification: "M.Sc Mathematics" },
    { name: "Ms. Ayesha Noor", role: "English Teacher", qualification: "MA English Literature" },
    { name: "Mr. Kamran Ali", role: "Science Teacher", qualification: "M.Sc Physics" },
  ],
};

export default function AlliedPage() {
  usePageTitle("Allied School – Anwar Jannat Campus");
  return <InstitutionPage institution={data} />;
}