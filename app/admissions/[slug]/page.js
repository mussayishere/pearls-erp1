"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import usePageTitle from "@/hooks/usePageTitle";

/* ---------- Institution‑specific fields ---------- */
const institutionFields = {
  allied: {
    title: "Allied School – Anwar Jannat Campus",
    applyingForClass: true,
    previousSchool: true,
  },
  college: {
    title: "Pearls International College",
    applyingForClass: true,
    previousSchool: true,
  },
  montessori: {
    title: "Pearls Montessori",
    applyingForClass: true,
    previousSchool: false,
  },
  uniglobal: {
    title: "Pearls UniGlobal",
    applyingForClass: false,
    previousSchool: true,
    targetCountry: true,
    intendedProgram: true,
  },
};

/* =====================================================
   Portal‑based Custom Select (futuristic dropdown)
   ===================================================== */
function CustomSelect({ label, name, value, onChange, options, required }) {
  const [open, setOpen] = useState(false);
  const currentLabel = options.find((opt) => opt.value === value)?.label || "Select…";

  return (
    <div className="flex flex-col gap-1 relative">
      <label className="text-gold-200 text-sm font-medium">{label}</label>

      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-left text-gold-200 flex items-center justify-between focus:outline-none focus:border-gold-500/50 transition"
      >
        <span className={value ? "" : "text-gold-200/30"}>{currentLabel}</span>
        <svg
          className={`w-4 h-4 text-gold-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none" stroke="currentColor" viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full mt-2 w-full bg-royal-800/40 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl z-20 overflow-hidden">
          {options.map((opt) => (
            <div
              key={opt.value}
              onClick={() => {
                onChange({ target: { name, value: opt.value } });
                setOpen(false);
              }}
              className="px-4 py-3 text-gold-200 hover:bg-royal-700/60 cursor-pointer transition text-sm"
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* =====================================================
   Main Form Component
   ===================================================== */
export default function AdmissionFormPage() {
usePageTitle("Admissions")
  const params = useParams();
  const slug = params.slug;
  const config = institutionFields[slug] || institutionFields.allied;

  const [form, setForm] = useState({
    applicant_name: "",
    date_of_birth: "",
    gender: "",
    guardian_name: "",
    guardian_phone: "",
    guardian_email: "",
    applying_for_class: "",
    previous_school: "",
    address: "",
    target_country: "",
    intended_program: "",
  });

  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // ===== Classes fetched from DB for this institution =====
  const [classOptions, setClassOptions] = useState([]);
  const [loadingClasses, setLoadingClasses] = useState(false);

  useEffect(() => {
    if (!slug || !config.applyingForClass) return;

    const fetchClasses = async () => {
      setLoadingClasses(true);
      // Map the institution slug to the institution UUID
      const { data: inst } = await supabase
        .from("institutions")
        .select("id")
        .eq("slug", slug)
        .single();

      if (!inst) {
        setClassOptions([]);
        setLoadingClasses(false);
        return;
      }

      const { data: classes } = await supabase
        .from("classes")
        .select("id, name")
        .eq("institution_id", inst.id)
        .order("name");

      setClassOptions(
        (classes || []).map((c) => ({ value: c.name, label: c.name }))
      );
      setLoadingClasses(false);
    };

    fetchClasses();
  }, [slug, config.applyingForClass]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const customFields = {};
    if (slug === "uniglobal") {
      customFields.target_country = form.target_country;
      customFields.intended_program = form.intended_program;
    }

    const payload = {
      institution_slug: slug,
      applicant_name: form.applicant_name,
      date_of_birth: form.date_of_birth,
      gender: form.gender,
      guardian_name: form.guardian_name,
      guardian_phone: form.guardian_phone,
      guardian_email: form.guardian_email || null,
      applying_for_class: form.applying_for_class || null,
      previous_school: form.previous_school || null,
      address: form.address || null,
      custom_fields: customFields,
    };

    const { error: insertError } = await supabase.from("applications").insert([payload]).select();

    setLoading(false);

    if (insertError) {
      setError(insertError.message);
    } else {
      setSubmitted(true);
    }
  };

  /* ----- Success Screen ----- */
  if (submitted) {
    return (
      <main className="pt-28 pb-20 px-6 max-w-xl mx-auto text-center">
        <div className="bg-royal-900/40 border border-gold-500/30 rounded-3xl p-10 backdrop-blur-md">
          <div className="text-5xl mb-4">🎉</div>
          <h1 className="gold-text text-3xl font-bold font-[family-name:var(--font-display)] mb-4">
            Application Submitted!
          </h1>
          <p className="text-gold-200/80 mb-6 leading-relaxed">
            Thank you, {form.applicant_name}. We have received your application for{" "}
            <span className="text-gold-400">{config.title}</span>.
          </p>
          <Link
            href="/admissions"
            className="inline-block border border-gold-500 text-gold-400 px-6 py-3 rounded-full font-semibold hover:bg-gold-500/10 transition"
          >
            ← Back To The Admission Page
          </Link>
        </div>
      </main>
    );
  }

  /* ----- Form View ----- */
  return (
    <main className="pt-28 pb-20 px-6 max-w-2xl mx-auto">
      {/* Return to admissions */}
      <Link
        href="/admissions"
        className="inline-flex items-center gap-2 text-gold-400 hover:text-gold-300 text-sm mb-8 transition group"
      >
        <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Return to Institution Selection
      </Link>

      <h1 className="gold-text text-3xl md:text-4xl font-bold font-[family-name:var(--font-display)] mb-2 text-center">
        {config.title}
      </h1>
      <p className="text-gold-200/60 text-sm text-center mb-10 uppercase tracking-widest">
        Online Admission Form
      </p>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Full Name *" name="applicant_name" value={form.applicant_name} onChange={handleChange} required />
          <div className="flex flex-col gap-1">
            <label className="text-gold-200 text-sm font-medium">Date of Birth *</label>
            <div className="relative">
              <input
                type="date"
                name="date_of_birth"
                value={form.date_of_birth}
                onChange={handleChange}
                required
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 focus:outline-none focus:border-gold-500/50 transition appearance-none"
              />
              <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gold-400 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          </div>

          <CustomSelect
            label="Gender *"
            name="gender"
            value={form.gender}
            onChange={handleChange}
            options={[
              { value: "Male", label: "Male" },
              { value: "Female", label: "Female" },
              { value: "Other", label: "Other" },
            ]}
            required
          />
        </div>

        {/* Guardian Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <InputField label="Guardian Name *" name="guardian_name" value={form.guardian_name} onChange={handleChange} required />
          <InputField label="Guardian Phone *" name="guardian_phone" value={form.guardian_phone} onChange={handleChange} required />
          <InputField label="Guardian Email" name="guardian_email" type="email" value={form.guardian_email} onChange={handleChange} placeholder="optional" />
        </div>

        {/* ===== DYNAMIC: Applying for Class dropdown ===== */}
        {config.applyingForClass && (
          loadingClasses ? (
            <div className="flex flex-col gap-1">
              <label className="text-gold-200 text-sm font-medium">Applying for Class *</label>
              <p className="text-gold-200/40 text-sm">Loading class list…</p>
            </div>
          ) : (
            <CustomSelect
              label="Applying for Class *"
              name="applying_for_class"
              value={form.applying_for_class}
              onChange={handleChange}
              options={classOptions}
              required
            />
          )
        )}

        {config.previousSchool && (
          <InputField label="Previous School *" name="previous_school" value={form.previous_school} onChange={handleChange} required />
        )}

        {slug === "uniglobal" && (
          <>
            <InputField label="Target Country *" name="target_country" value={form.target_country} onChange={handleChange} placeholder="e.g. Canada, UK" required />
            <InputField label="Intended Program *" name="intended_program" value={form.intended_program} onChange={handleChange} placeholder="e.g. Bachelor of Computer Science" required />
          </>
        )}

        <InputField label="Address" name="address" value={form.address} onChange={handleChange} placeholder="Full address (optional)" />

        {error && (
          <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-4 text-red-300 text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gold-500 text-royal-950 py-4 rounded-full font-bold text-base hover:bg-gold-400 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Submitting..." : "Submit Application"}
        </button>
      </form>
    </main>
  );
}

/* -------------------------------------------------------
   Reusable Text Input
   ------------------------------------------------------- */
function InputField({ label, name, value, onChange, required, type = "text", placeholder }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-gold-200 text-sm font-medium">{label}</label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        required={required}
        placeholder={placeholder}
        className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/30 focus:outline-none focus:border-gold-500/50 transition"
      />
    </div>
  );
}