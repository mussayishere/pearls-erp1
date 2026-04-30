"use client";

import InstitutionPage from "@/components/InstitutionPage";
import usePageTitle from "@/hooks/usePageTitle";

const data = {
  slug: "uniglobal",
  name: "Pearls UniGlobal",
  campus: "Study Abroad",
  logo: "/logos/uniglobal.png",
  description:
    "Your global future starts here. Pearls UniGlobal provides expert visa and study‑abroad consultancy, guiding students to top universities around the world.",
  about:
    "Pearls UniGlobal is the consultancy arm of Pearls Education City. Whether you're aiming for a Bachelor's in Canada, a Master's in the UK, or a professional course in Australia, our experienced counsellors handle everything — from university shortlisting to visa interviews. We've successfully placed hundreds of students internationally.",
  faculty: [
    { name: "Mr. Faisal Qureshi", role: "Head Counsellor", qualification: "MBA, Certified Education Consultant" },
    { name: "Ms. Sobia Kamran", role: "Visa Specialist", qualification: "LLB, Immigration Law" },
  ],
};

export default function UniGlobalPage() {
  usePageTitle("Pearls UniGlobal – Study Abroad");
  return <InstitutionPage institution={data} />;
}