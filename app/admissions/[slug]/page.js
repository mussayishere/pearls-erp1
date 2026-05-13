"use client";

import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import usePageTitle from "@/hooks/usePageTitle";

/* ─────────────────────────────────────────
   Temp-mail domain blocklist
───────────────────────────────────────── */
const TEMP_DOMAINS = new Set([
  "mailinator.com","guerrillamail.com","guerrillamail.org","guerrillamail.net",
  "guerrillamail.biz","guerrillamail.de","guerrillamail.info","sharklasers.com",
  "guerrillamailblock.com","grr.la","spam4.me","10minutemail.com","10minutemail.net",
  "tempmail.com","temp-mail.org","throwaway.email","trashmail.com","trashmail.at",
  "trashmail.io","trashmail.me","trashmail.net","yopmail.com","yopmail.fr",
  "dispostable.com","maildrop.cc","mailnull.com","spamgourmet.com","fakeinbox.com",
  "tempinbox.com","mailtemp.net","mintemail.com","sofimail.com","spamfree24.org",
  "throwam.com","wegwerfmail.de","discard.email","mailnew.com","mailzilla.com",
  "getnada.com","tempr.email","spamgap.com","emailondeck.com","spamlot.net",
  "tempail.com","zetmail.com","filzmail.com","spamavert.com","nwldx.com",
  "mailfall.com","trashmail.org","jetable.org","binkmail.com","rtrtr.com",
  "spamherelots.com","inoutmail.de","inoutmail.eu","vomoto.com","tempmail.ninja",
]);

/* ─────────────────────────────────────────
   Validation helpers
───────────────────────────────────────── */
function validateEmail(email) {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return "Enter a valid email address.";
  const domain = trimmed.split("@")[1];
  if (TEMP_DOMAINS.has(domain)) return "Disposable / temporary email addresses are not allowed. Use your real email.";
  return null;
}

function validatePassword(pw) {
  if (pw.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Z]/.test(pw)) return "Must contain at least 1 uppercase letter (A–Z).";
  if (!/[a-z]/.test(pw)) return "Must contain at least 1 lowercase letter (a–z).";
  if (!/[0-9]/.test(pw)) return "Must contain at least 1 number (0–9).";
  if (!/[^A-Za-z0-9]/.test(pw)) return "Must contain at least 1 special character (!@#$%…).";
  return null;
}

function pwStrength(pw) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[a-z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s; // 0–6
}

function formatCNIC(value) {
  const digits = value.replace(/\D/g, "").slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0,5)}-${digits.slice(5)}`;
  return `${digits.slice(0,5)}-${digits.slice(5,12)}-${digits.slice(12)}`;
}

/* ─────────────────────────────────────────
   Shared UI components
───────────────────────────────────────── */
function SectionCard({ title, icon, children }) {
  return (
    <div className="rounded-2xl border border-white/8 overflow-hidden" style={{ background: "rgba(255,255,255,0.02)" }}>
      <div className="flex items-center gap-3 px-6 py-4 border-b border-white/8" style={{ background: "rgba(255,255,255,0.03)" }}>
        <span className="text-xl">{icon}</span>
        <h3 className="text-white font-semibold text-sm tracking-wide uppercase">{title}</h3>
      </div>
      <div className="p-6 space-y-4">{children}</div>
    </div>
  );
}

function Field({ label, required, error, children }) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-white/45 mb-1.5">
        {label}{required && <span className="text-red-400 ml-1">*</span>}
      </label>
      {children}
      {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
    </div>
  );
}

const inputCls = "w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#D4AF37]/50 transition-colors";

function TextInput({ value, onChange, placeholder, type = "text", name, onBlur }) {
  return <input type={type} name={name} value={value} onChange={onChange} onBlur={onBlur} placeholder={placeholder} className={inputCls}/>;
}

function Textarea({ value, onChange, placeholder, rows = 3 }) {
  return <textarea value={value} onChange={onChange} placeholder={placeholder} rows={rows} className={`${inputCls} resize-none`}/>;
}

function SelectInput({ value, onChange, options, placeholder = "Select…", color }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const selected = options.find(o => o.value === value);

  useEffect(() => {
    const fn = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    if (open) document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(o => !o)}
        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-sm flex items-center justify-between transition-colors hover:border-white/20 focus:outline-none focus:border-[#D4AF37]/50">
        <span className={selected ? "text-white" : "text-white/25"}>{selected?.label || placeholder}</span>
        <svg className={`w-4 h-4 text-white/40 transition-transform duration-200 ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
        </svg>
      </button>
      {open && (
        <div className="absolute top-full mt-1 left-0 right-0 z-30 rounded-xl border border-white/12 shadow-2xl overflow-hidden max-h-52 overflow-y-auto"
          style={{ background: "#0A1A4A" }}>
          {options.map(opt => (
            <div key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`px-4 py-3 text-sm cursor-pointer transition-colors ${value === opt.value ? "text-white bg-white/8" : "text-white/70 hover:bg-white/5 hover:text-white"}`}>
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RadioGroup({ value, onChange, options }) {
  return (
    <div className="flex flex-wrap gap-3">
      {options.map(opt => (
        <label key={opt.value}
          className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border cursor-pointer text-sm transition-all ${value === opt.value ? "border-[#D4AF37]/60 bg-[#D4AF37]/10 text-white" : "border-white/10 text-white/55 hover:border-white/20"}`}>
          <input type="radio" value={opt.value} checked={value === opt.value} onChange={() => onChange(opt.value)} className="sr-only"/>
          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${value === opt.value ? "border-[#D4AF37]" : "border-white/30"}`}>
            {value === opt.value && <div className="w-2 h-2 rounded-full bg-[#D4AF37]"/>}
          </div>
          {opt.label}
        </label>
      ))}
    </div>
  );
}

function PasswordStrength({ password }) {
  const score = pwStrength(password);
  const bars = 6;
  const label = score <= 1 ? "Very Weak" : score <= 2 ? "Weak" : score <= 3 ? "Fair" : score <= 4 ? "Good" : score <= 5 ? "Strong" : "Very Strong";
  const color = score <= 1 ? "#ef4444" : score <= 2 ? "#f97316" : score <= 3 ? "#eab308" : score <= 4 ? "#84cc16" : "#22c55e";

  const checks = [
    { ok: password.length >= 8, label: "8+ characters" },
    { ok: /[A-Z]/.test(password), label: "Uppercase letter" },
    { ok: /[a-z]/.test(password), label: "Lowercase letter" },
    { ok: /[0-9]/.test(password), label: "Number" },
    { ok: /[^A-Za-z0-9]/.test(password), label: "Special character" },
  ];

  if (!password) return null;

  return (
    <div className="mt-2 space-y-2">
      <div className="flex items-center gap-3">
        <div className="flex gap-1 flex-1">
          {Array.from({ length: bars }, (_, i) => (
            <div key={i} className="h-1.5 flex-1 rounded-full transition-all duration-300"
              style={{ background: i < score ? color : "rgba(255,255,255,0.1)" }}/>
          ))}
        </div>
        <span className="text-xs font-medium" style={{ color }}>{label}</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
        {checks.map(c => (
          <div key={c.label} className="flex items-center gap-1.5 text-xs">
            <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke={c.ok ? "#22c55e" : "rgba(255,255,255,0.25)"} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={c.ok ? "M5 13l4 4L19 7" : "M6 18L18 6M6 6l12 12"}/>
            </svg>
            <span style={{ color: c.ok ? "rgba(255,255,255,0.7)" : "rgba(255,255,255,0.3)" }}>{c.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────
   Institution configs
───────────────────────────────────────── */
const INST = {
  allied: {
    name: "Allied School – Anwar Jannat Campus",
    level: "KG – Matriculation",
    color: "#3BB4E5",
    logo: "/logos/allied.png",
    classes: ["Kindergarten (KG)","Class 1","Class 2","Class 3","Class 4","Class 5","Class 6","Class 7","Class 8","Class 9 (Matric Part-I)","Class 10 (Matric Part-II)"],
  },
  college: {
    name: "Pearls International College",
    level: "Intermediate & A‑Levels",
    color: "#2E7D5B",
    logo: "/logos/college.png",
    programmes: ["FSc Pre-Medical","FSc Pre-Engineering","ICS (Computer Science)","I.Com (Commerce)","FA (Arts)","A‑Levels (Cambridge)"],
  },
  montessori: {
    name: "Pearls Montessori",
    level: "Early Years Education",
    color: "#E8743D",
    logo: "/logos/montessori.png",
    programmes: ["Playgroup (Age 2–3)","Nursery (Age 3–4)","Kindergarten – KG (Age 4–5)","Prep Class (Age 5–6)"],
  },
  uniglobal: {
    name: "Pearls UniGlobal",
    level: "Study Abroad & Visa Consultancy",
    color: "#B87333",
    logo: "/logos/uniglobal.png",
  },
};

const DISTRICTS = ["Bhowana","Chiniot","Sargodha","Jhang","Faisalabad","Lahore","Gujranwala","Sialkot","Sheikhupura","Gujrat","Narowal","Hafizabad","Nankana Sahib","Other"];
const BOARDS = ["Punjab Board (BISE)","Federal Board (FBISE)","AJK Board","KPK Board","Sindh Board","Balochistan Board","Cambridge / CAIE","Other"];
const COUNTRIES = ["United Kingdom","Canada","Australia","United States","Germany","New Zealand","Malaysia","Turkey","Cyprus","Ireland","Netherlands","Sweden","Other"];
const QUALIFICATIONS = ["Matric (SSC)","Intermediate (HSSC / A‑Levels)","Bachelor's Degree","Master's Degree","M.Phil / MS","PhD","Other"];
const ENGLISH_TESTS = ["None yet","IELTS","TOEFL","PTE Academic","Duolingo","CEFR Certificate","Other"];
const SERVICES = ["University Selection & Shortlist","Visa Guidance & Application","Application Assistance (SOPs, LORs)","IELTS / English Test Preparation","Pre-Departure Briefing","Scholarship Guidance","Complete Package (All of the above)"];
const INTAKES = ["January 2026","May 2026","September 2026","January 2027","September 2027","January 2028","Flexible / Not decided yet"];
const BUDGETS = ["Under PKR 10 Lakh","PKR 10–20 Lakh","PKR 20–30 Lakh","PKR 30–50 Lakh","PKR 50 Lakh+","Not sure yet"];
const BLOOD_GROUPS = ["A+","A−","B+","B−","O+","O−","AB+","AB−","Don't know"];
const RELIGIONS = ["Islam","Christianity","Hinduism","Sikhism","Other","Prefer not to say"];

/* ─────────────────────────────────────────
   Per-institution form components
───────────────────────────────────────── */
function AlliedForm({ form, set, errors }) {
  return (
    <>
      <SectionCard title="Student Information" icon="🧒">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Student's Full Name (English)" required error={errors.applicant_name}>
            <TextInput value={form.applicant_name} onChange={e => set("applicant_name", e.target.value)} placeholder="As on B-Form / Birth Certificate"/>
          </Field>
          <Field label="Student's Full Name (Urdu)" error={errors.urdu_name}>
            <TextInput value={form.urdu_name} onChange={e => set("urdu_name", e.target.value)} placeholder="اردو میں نام (اختیاری)"/>
          </Field>
          <Field label="Date of Birth" required error={errors.date_of_birth}>
            <TextInput type="date" value={form.date_of_birth} onChange={e => set("date_of_birth", e.target.value)}/>
          </Field>
          <Field label="Gender" required error={errors.gender}>
            <SelectInput value={form.gender} onChange={v => set("gender", v)} options={[{value:"Male",label:"Male"},{value:"Female",label:"Female"}]}/>
          </Field>
          <Field label="B-Form / Bay Form Number" required error={errors.bform_number}>
            <TextInput value={form.bform_number} onChange={e => set("bform_number", formatCNIC(e.target.value))} placeholder="12345-1234567-1" name="bform_number"/>
          </Field>
          <Field label="Blood Group" error={errors.blood_group}>
            <SelectInput value={form.blood_group} onChange={v => set("blood_group", v)} options={BLOOD_GROUPS.map(b=>({value:b,label:b}))} placeholder="Select blood group"/>
          </Field>
          <Field label="Religion" error={errors.religion}>
            <SelectInput value={form.religion} onChange={v => set("religion", v)} options={RELIGIONS.map(r=>({value:r,label:r}))} placeholder="Select (optional)"/>
          </Field>
          <Field label="Nationality" required error={errors.nationality}>
            <SelectInput value={form.nationality} onChange={v => set("nationality", v)} options={[{value:"Pakistani",label:"Pakistani"},{value:"Other",label:"Other"}]}/>
          </Field>
        </div>
        <Field label="Any Medical Condition or Special Needs" error={errors.medical_notes}>
          <Textarea value={form.medical_notes} onChange={e => set("medical_notes", e.target.value)} placeholder="Leave blank if none"/>
        </Field>
      </SectionCard>

      <SectionCard title="Academic Information" icon="📚">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Class Applying For" required error={errors.applying_for_class}>
            <SelectInput value={form.applying_for_class} onChange={v => set("applying_for_class", v)}
              options={INST.allied.classes.map(c=>({value:c,label:c}))} placeholder="Select class"/>
          </Field>
          <Field label="Medium of Instruction" required error={errors.medium}>
            <SelectInput value={form.medium} onChange={v => set("medium", v)}
              options={[{value:"English",label:"English Medium"},{value:"Urdu",label:"Urdu Medium"}]}/>
          </Field>
          <Field label="Previous School Name" error={errors.previous_school}>
            <TextInput value={form.previous_school} onChange={e => set("previous_school", e.target.value)} placeholder="Name of last school attended (if any)"/>
          </Field>
          <Field label="Last Class Passed" error={errors.last_class_passed}>
            <TextInput value={form.last_class_passed} onChange={e => set("last_class_passed", e.target.value)} placeholder="e.g. Class 4, KG"/>
          </Field>
          <Field label="Marks / Grade (Last Class)" error={errors.prev_marks}>
            <TextInput value={form.prev_marks} onChange={e => set("prev_marks", e.target.value)} placeholder="e.g. 450/500 or A Grade (optional)"/>
          </Field>
          <Field label="Leaving Certificate Available?" error={errors.leaving_cert}>
            <SelectInput value={form.leaving_cert} onChange={v => set("leaving_cert", v)}
              options={[{value:"Yes",label:"Yes"},{value:"No",label:"No"},{value:"N/A",label:"Not Applicable (new admission)"}]}/>
          </Field>
        </div>
        <Field label="Siblings Currently at Allied School?" error={errors.sibling_info}>
          <TextInput value={form.sibling_info} onChange={e => set("sibling_info", e.target.value)} placeholder="Name and class of sibling, or leave blank if none"/>
        </Field>
      </SectionCard>

      <SectionCard title="Father's Information" icon="👨">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Father's Full Name" required error={errors.guardian_name}>
            <TextInput value={form.guardian_name} onChange={e => set("guardian_name", e.target.value)} placeholder="Father's complete name"/>
          </Field>
          <Field label="Father's CNIC" required error={errors.guardian_cnic}>
            <TextInput value={form.guardian_cnic} onChange={e => set("guardian_cnic", formatCNIC(e.target.value))} placeholder="12345-1234567-1"/>
          </Field>
          <Field label="Father's Occupation" required error={errors.guardian_occupation}>
            <TextInput value={form.guardian_occupation} onChange={e => set("guardian_occupation", e.target.value)} placeholder="e.g. Farmer, Teacher, Business"/>
          </Field>
          <Field label="Father's Mobile Number" required error={errors.guardian_phone}>
            <TextInput type="tel" value={form.guardian_phone} onChange={e => set("guardian_phone", e.target.value)} placeholder="03xx-xxxxxxx"/>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Mother's Information" icon="👩">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Mother's Full Name" required error={errors.mother_name}>
            <TextInput value={form.mother_name} onChange={e => set("mother_name", e.target.value)} placeholder="Mother's complete name"/>
          </Field>
          <Field label="Mother's Mobile Number" error={errors.mother_phone}>
            <TextInput type="tel" value={form.mother_phone} onChange={e => set("mother_phone", e.target.value)} placeholder="03xx-xxxxxxx"/>
          </Field>
          <Field label="Mother's CNIC" error={errors.mother_cnic}>
            <TextInput value={form.mother_cnic} onChange={e => set("mother_cnic", formatCNIC(e.target.value))} placeholder="12345-1234567-1 (optional)"/>
          </Field>
          <Field label="Mother's Occupation" error={errors.mother_occupation}>
            <TextInput value={form.mother_occupation} onChange={e => set("mother_occupation", e.target.value)} placeholder="e.g. Housewife, Teacher (optional)"/>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Address & Emergency Contact" icon="🏠">
        <Field label="Complete Home Address" required error={errors.address}>
          <Textarea value={form.address} onChange={e => set("address", e.target.value)} placeholder="House No., Street, Ward/Mohallah, City"/>
        </Field>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="Emergency Contact Name" required error={errors.emergency_name}>
            <TextInput value={form.emergency_name} onChange={e => set("emergency_name", e.target.value)} placeholder="Name"/>
          </Field>
          <Field label="Emergency Contact Phone" required error={errors.emergency_phone}>
            <TextInput type="tel" value={form.emergency_phone} onChange={e => set("emergency_phone", e.target.value)} placeholder="03xx-xxxxxxx"/>
          </Field>
          <Field label="Relation to Student" required error={errors.emergency_relation}>
            <SelectInput value={form.emergency_relation} onChange={v => set("emergency_relation", v)}
              options={["Uncle","Aunt","Grandfather","Grandmother","Cousin","Family Friend","Other"].map(r=>({value:r,label:r}))} placeholder="Relation"/>
          </Field>
        </div>
        <Field label="How did you hear about us?" error={errors.referral}>
          <SelectInput value={form.referral} onChange={v => set("referral", v)}
            options={["Walk-in / Visit","Friend or Family","Social Media","Online Search","Newspaper / Flyer","Other"].map(r=>({value:r,label:r}))}/>
        </Field>
      </SectionCard>
    </>
  );
}

function CollegeForm({ form, set, errors }) {
  return (
    <>
      <SectionCard title="Applicant Information" icon="🎓">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Applicant's Full Name" required error={errors.applicant_name}>
            <TextInput value={form.applicant_name} onChange={e => set("applicant_name", e.target.value)} placeholder="As on CNIC / B-Form"/>
          </Field>
          <Field label="Father's Name" required error={errors.guardian_name}>
            <TextInput value={form.guardian_name} onChange={e => set("guardian_name", e.target.value)} placeholder="Father's complete name"/>
          </Field>
          <Field label="Date of Birth" required error={errors.date_of_birth}>
            <TextInput type="date" value={form.date_of_birth} onChange={e => set("date_of_birth", e.target.value)}/>
          </Field>
          <Field label="Gender" required error={errors.gender}>
            <SelectInput value={form.gender} onChange={v => set("gender", v)} options={[{value:"Male",label:"Male"},{value:"Female",label:"Female"}]}/>
          </Field>
          <Field label="CNIC / B-Form Number" required error={errors.bform_number}>
            <TextInput value={form.bform_number} onChange={e => set("bform_number", formatCNIC(e.target.value))} placeholder="12345-1234567-1"/>
          </Field>
          <Field label="Domicile District" required error={errors.domicile}>
            <SelectInput value={form.domicile} onChange={v => set("domicile", v)} options={DISTRICTS.map(d=>({value:d,label:d}))} placeholder="Select district"/>
          </Field>
          <Field label="Nationality" required error={errors.nationality}>
            <SelectInput value={form.nationality} onChange={v => set("nationality", v)} options={[{value:"Pakistani",label:"Pakistani"},{value:"Other",label:"Other"}]}/>
          </Field>
          <Field label="Religion" error={errors.religion}>
            <SelectInput value={form.religion} onChange={v => set("religion", v)} options={RELIGIONS.map(r=>({value:r,label:r}))} placeholder="Select (optional)"/>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Programme Selection" icon="📋">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Programme Applying For" required error={errors.applying_for_class}>
            <SelectInput value={form.applying_for_class} onChange={v => set("applying_for_class", v)}
              options={INST.college.programmes.map(p=>({value:p,label:p}))} placeholder="Select programme"/>
          </Field>
          <Field label="Academic Session" required error={errors.session}>
            <SelectInput value={form.session} onChange={v => set("session", v)}
              options={["2025–2027","2026–2028"].map(s=>({value:s,label:s}))} placeholder="Select session"/>
          </Field>
          <Field label="Medium of Instruction" required error={errors.medium}>
            <SelectInput value={form.medium} onChange={v => set("medium", v)}
              options={[{value:"English",label:"English Medium"},{value:"Urdu",label:"Urdu Medium"}]}/>
          </Field>
          <Field label="Hostel / Accommodation Required?" error={errors.hostel_required}>
            <SelectInput value={form.hostel_required} onChange={v => set("hostel_required", v)}
              options={[{value:"Yes",label:"Yes"},{value:"No",label:"No"},{value:"Maybe",label:"Maybe – I need more information"}]}/>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Matric / SSC Result Details" icon="📊">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Previous School Name" required error={errors.previous_school}>
            <TextInput value={form.previous_school} onChange={e => set("previous_school", e.target.value)} placeholder="School where you appeared for Matric"/>
          </Field>
          <Field label="Board of Intermediate & Secondary Education" required error={errors.board_name}>
            <SelectInput value={form.board_name} onChange={v => set("board_name", v)} options={BOARDS.map(b=>({value:b,label:b}))} placeholder="Select board"/>
          </Field>
          <Field label="Year of Passing" required error={errors.board_year}>
            <SelectInput value={form.board_year} onChange={v => set("board_year", v)}
              options={["2025","2024","2023","2022","2021","2020","2019 or earlier"].map(y=>({value:y,label:y}))} placeholder="Select year"/>
          </Field>
          <Field label="Roll Number" required error={errors.roll_number}>
            <TextInput value={form.roll_number} onChange={e => set("roll_number", e.target.value)} placeholder="Board roll number"/>
          </Field>
          <Field label="Total Marks" required error={errors.marks_total}>
            <TextInput type="number" value={form.marks_total} onChange={e => set("marks_total", e.target.value)} placeholder="e.g. 1100"/>
          </Field>
          <Field label="Marks Obtained" required error={errors.marks_obtained}>
            <TextInput type="number" value={form.marks_obtained} onChange={e => set("marks_obtained", e.target.value)} placeholder="e.g. 950"/>
          </Field>
          <Field label="Grade / Division" required error={errors.grade}>
            <SelectInput value={form.grade} onChange={v => set("grade", v)}
              options={["A1 (Distinction)","A","B","C","D","Supplementary / Compartment"].map(g=>({value:g,label:g}))} placeholder="Select grade"/>
          </Field>
          <Field label="Science Group (if applicable)" error={errors.science_group}>
            <SelectInput value={form.science_group} onChange={v => set("science_group", v)}
              options={["Physics, Chemistry, Biology","Physics, Chemistry, Mathematics","Physics, Chemistry, Computer Science","N/A (Arts / Commerce)"].map(s=>({value:s,label:s}))} placeholder="Select group"/>
          </Field>
        </div>
        <Field label="Distinctions, Awards, or Achievements" error={errors.achievements}>
          <Textarea value={form.achievements} onChange={e => set("achievements", e.target.value)} placeholder="Position holder, merit scholarship, sports achievement, etc. (optional)"/>
        </Field>
      </SectionCard>

      <SectionCard title="Contact Information" icon="📞">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Applicant's Mobile (if own phone)" error={errors.applicant_phone}>
            <TextInput type="tel" value={form.applicant_phone} onChange={e => set("applicant_phone", e.target.value)} placeholder="03xx-xxxxxxx (optional)"/>
          </Field>
          <Field label="Father's Mobile Number" required error={errors.guardian_phone}>
            <TextInput type="tel" value={form.guardian_phone} onChange={e => set("guardian_phone", e.target.value)} placeholder="03xx-xxxxxxx"/>
          </Field>
          <Field label="Father's CNIC" required error={errors.guardian_cnic}>
            <TextInput value={form.guardian_cnic} onChange={e => set("guardian_cnic", formatCNIC(e.target.value))} placeholder="12345-1234567-1"/>
          </Field>
          <Field label="Father's Occupation" required error={errors.guardian_occupation}>
            <TextInput value={form.guardian_occupation} onChange={e => set("guardian_occupation", e.target.value)} placeholder="e.g. Farmer, Teacher, Business"/>
          </Field>
        </div>
        <Field label="Complete Home Address" required error={errors.address}>
          <Textarea value={form.address} onChange={e => set("address", e.target.value)} placeholder="House No., Street, Ward/Mohallah, City, District"/>
        </Field>
        <Field label="How did you hear about us?" error={errors.referral}>
          <SelectInput value={form.referral} onChange={v => set("referral", v)}
            options={["Walk-in / Visit","Friend or Family","Social Media","Online Search","Newspaper / Flyer","Other"].map(r=>({value:r,label:r}))}/>
        </Field>
      </SectionCard>
    </>
  );
}

function MontessoriForm({ form, set, errors }) {
  return (
    <>
      <SectionCard title="Child's Information" icon="🧸">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Child's Full Name" required error={errors.applicant_name}>
            <TextInput value={form.applicant_name} onChange={e => set("applicant_name", e.target.value)} placeholder="As on Birth Certificate"/>
          </Field>
          <Field label="Date of Birth" required error={errors.date_of_birth}>
            <TextInput type="date" value={form.date_of_birth} onChange={e => set("date_of_birth", e.target.value)}/>
          </Field>
          <Field label="Gender" required error={errors.gender}>
            <SelectInput value={form.gender} onChange={v => set("gender", v)} options={[{value:"Male",label:"Male"},{value:"Female",label:"Female"}]}/>
          </Field>
          <Field label="Blood Group" error={errors.blood_group}>
            <SelectInput value={form.blood_group} onChange={v => set("blood_group", v)} options={BLOOD_GROUPS.map(b=>({value:b,label:b}))} placeholder="Select (if known)"/>
          </Field>
          <Field label="Nationality" required error={errors.nationality}>
            <SelectInput value={form.nationality} onChange={v => set("nationality", v)} options={[{value:"Pakistani",label:"Pakistani"},{value:"Other",label:"Other"}]}/>
          </Field>
          <Field label="Language Spoken at Home" required error={errors.home_language}>
            <SelectInput value={form.home_language} onChange={v => set("home_language", v)}
              options={["Urdu","Punjabi","English","Seraiki","Pashto","Other"].map(l=>({value:l,label:l}))} placeholder="Select language"/>
          </Field>
          <Field label="Is the child toilet trained?" required error={errors.toilet_trained}>
            <SelectInput value={form.toilet_trained} onChange={v => set("toilet_trained", v)}
              options={[{value:"Yes",label:"Yes – fully trained"},{value:"Partially",label:"Partially"},{value:"No",label:"No – not yet"}]}/>
          </Field>
          <Field label="Any food allergies?" required error={errors.food_allergy}>
            <SelectInput value={form.food_allergy} onChange={v => set("food_allergy", v)}
              options={[{value:"None",label:"No allergies"},{value:"Yes",label:"Yes (please specify below)"}]}/>
          </Field>
        </div>
        {form.food_allergy === "Yes" && (
          <Field label="Please describe the allergy" required error={errors.allergy_details}>
            <TextInput value={form.allergy_details} onChange={e => set("allergy_details", e.target.value)} placeholder="e.g. Peanut allergy, lactose intolerant"/>
          </Field>
        )}
        <Field label="Medical Conditions or Special Needs" error={errors.medical_notes}>
          <Textarea value={form.medical_notes} onChange={e => set("medical_notes", e.target.value)} placeholder="Any medical conditions, disabilities, or special needs the teacher should know about. Leave blank if none."/>
        </Field>
      </SectionCard>

      <SectionCard title="Programme Selection" icon="🎨">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Programme Applying For" required error={errors.applying_for_class}>
            <SelectInput value={form.applying_for_class} onChange={v => set("applying_for_class", v)}
              options={INST.montessori.programmes.map(p=>({value:p,label:p}))} placeholder="Select programme"/>
          </Field>
          <Field label="Previously attended nursery / playgroup?" required error={errors.previous_school}>
            <SelectInput value={form.previous_school} onChange={v => set("previous_school", v)}
              options={[{value:"No",label:"No – this is the first time"},{value:"Yes",label:"Yes (please specify below)"}]}/>
          </Field>
          {form.previous_school === "Yes" && (
            <div className="md:col-span-2">
              <Field label="Name of Previous Nursery / Playgroup" error={errors.prev_nursery_name}>
                <TextInput value={form.prev_nursery_name} onChange={e => set("prev_nursery_name", e.target.value)} placeholder="School name"/>
              </Field>
            </div>
          )}
          <Field label="Who will pick up the child?" required error={errors.pickup_person}>
            <SelectInput value={form.pickup_person} onChange={v => set("pickup_person", v)}
              options={["Father","Mother","Both Parents","Assigned Caregiver / Nanny","Other Family Member"].map(p=>({value:p,label:p}))} placeholder="Select"/>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Father's Information" icon="👨">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Father's Full Name" required error={errors.guardian_name}>
            <TextInput value={form.guardian_name} onChange={e => set("guardian_name", e.target.value)} placeholder="Father's complete name"/>
          </Field>
          <Field label="Father's CNIC" required error={errors.guardian_cnic}>
            <TextInput value={form.guardian_cnic} onChange={e => set("guardian_cnic", formatCNIC(e.target.value))} placeholder="12345-1234567-1"/>
          </Field>
          <Field label="Father's Profession / Occupation" required error={errors.guardian_occupation}>
            <TextInput value={form.guardian_occupation} onChange={e => set("guardian_occupation", e.target.value)} placeholder="e.g. Businessman, Govt Employee"/>
          </Field>
          <Field label="Father's Mobile Number" required error={errors.guardian_phone}>
            <TextInput type="tel" value={form.guardian_phone} onChange={e => set("guardian_phone", e.target.value)} placeholder="03xx-xxxxxxx"/>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Mother's Information" icon="👩">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Mother's Full Name" required error={errors.mother_name}>
            <TextInput value={form.mother_name} onChange={e => set("mother_name", e.target.value)} placeholder="Mother's complete name"/>
          </Field>
          <Field label="Mother's Mobile Number" required error={errors.mother_phone}>
            <TextInput type="tel" value={form.mother_phone} onChange={e => set("mother_phone", e.target.value)} placeholder="03xx-xxxxxxx"/>
          </Field>
          <Field label="Mother's Occupation" error={errors.mother_occupation}>
            <TextInput value={form.mother_occupation} onChange={e => set("mother_occupation", e.target.value)} placeholder="e.g. Housewife, Teacher (optional)"/>
          </Field>
          <Field label="Mother's CNIC" error={errors.mother_cnic}>
            <TextInput value={form.mother_cnic} onChange={e => set("mother_cnic", formatCNIC(e.target.value))} placeholder="12345-1234567-1 (optional)"/>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Home Address & Emergency Contact" icon="🏠">
        <Field label="Complete Home Address" required error={errors.address}>
          <Textarea value={form.address} onChange={e => set("address", e.target.value)} placeholder="House No., Street, Mohallah, City"/>
        </Field>
        <div className="grid md:grid-cols-3 gap-4">
          <Field label="Emergency Contact Name" required error={errors.emergency_name}>
            <TextInput value={form.emergency_name} onChange={e => set("emergency_name", e.target.value)} placeholder="Name"/>
          </Field>
          <Field label="Emergency Contact Phone" required error={errors.emergency_phone}>
            <TextInput type="tel" value={form.emergency_phone} onChange={e => set("emergency_phone", e.target.value)} placeholder="03xx-xxxxxxx"/>
          </Field>
          <Field label="Relation to Child" required error={errors.emergency_relation}>
            <SelectInput value={form.emergency_relation} onChange={v => set("emergency_relation", v)}
              options={["Uncle","Aunt","Grandfather","Grandmother","Cousin","Nanny","Family Friend","Other"].map(r=>({value:r,label:r}))} placeholder="Relation"/>
          </Field>
        </div>
        <Field label="How did you hear about Pearls Montessori?" error={errors.referral}>
          <SelectInput value={form.referral} onChange={v => set("referral", v)}
            options={["Walk-in / Visit","Friend or Family","Social Media","Online Search","Flyer / Poster","Other"].map(r=>({value:r,label:r}))}/>
        </Field>
      </SectionCard>
    </>
  );
}

function UniGlobalForm({ form, set, errors }) {
  return (
    <>
      <SectionCard title="Personal Information" icon="🛂">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Full Name" required error={errors.applicant_name}>
            <TextInput value={form.applicant_name} onChange={e => set("applicant_name", e.target.value)} placeholder="As on CNIC / Passport"/>
          </Field>
          <Field label="Date of Birth" required error={errors.date_of_birth}>
            <TextInput type="date" value={form.date_of_birth} onChange={e => set("date_of_birth", e.target.value)}/>
          </Field>
          <Field label="Gender" required error={errors.gender}>
            <SelectInput value={form.gender} onChange={v => set("gender", v)} options={[{value:"Male",label:"Male"},{value:"Female",label:"Female"},{value:"Other",label:"Other / Prefer not to say"}]}/>
          </Field>
          <Field label="CNIC Number" required error={errors.guardian_cnic}>
            <TextInput value={form.guardian_cnic} onChange={e => set("guardian_cnic", formatCNIC(e.target.value))} placeholder="12345-1234567-1"/>
          </Field>
          <Field label="Passport Number" error={errors.passport_number}>
            <TextInput value={form.passport_number} onChange={e => set("passport_number", e.target.value.toUpperCase())} placeholder="AB1234567 (if available)"/>
          </Field>
          <Field label="Passport Expiry Date" error={errors.passport_expiry}>
            <TextInput type="date" value={form.passport_expiry} onChange={e => set("passport_expiry", e.target.value)}/>
          </Field>
          <Field label="City / Location" required error={errors.city}>
            <TextInput value={form.city} onChange={e => set("city", e.target.value)} placeholder="Your city in Pakistan"/>
          </Field>
          <Field label="Marital Status" error={errors.marital_status}>
            <SelectInput value={form.marital_status} onChange={v => set("marital_status", v)}
              options={["Single","Married","Divorced","Widowed"].map(m=>({value:m,label:m}))} placeholder="Select (optional)"/>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Education Background" icon="🎓">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Highest Qualification" required error={errors.applying_for_class}>
            <SelectInput value={form.applying_for_class} onChange={v => set("applying_for_class", v)}
              options={QUALIFICATIONS.map(q=>({value:q,label:q}))} placeholder="Select qualification"/>
          </Field>
          <Field label="Field of Study" required error={errors.field_of_study}>
            <TextInput value={form.field_of_study} onChange={e => set("field_of_study", e.target.value)} placeholder="e.g. Computer Science, Medicine, Commerce"/>
          </Field>
          <Field label="Last Institution Name" required error={errors.previous_school}>
            <TextInput value={form.previous_school} onChange={e => set("previous_school", e.target.value)} placeholder="University, College, or School name"/>
          </Field>
          <Field label="Year of Graduation / Passing" required error={errors.board_year}>
            <SelectInput value={form.board_year} onChange={v => set("board_year", v)}
              options={["2025","2024","2023","2022","2021","2020","2019 or earlier","Currently studying"].map(y=>({value:y,label:y}))} placeholder="Select year"/>
          </Field>
          <Field label="GPA or Percentage" required error={errors.marks_obtained}>
            <TextInput value={form.marks_obtained} onChange={e => set("marks_obtained", e.target.value)} placeholder="e.g. 3.5/4.0 or 75%"/>
          </Field>
          <Field label="English Language Test" required error={errors.english_test}>
            <SelectInput value={form.english_test} onChange={v => set("english_test", v)}
              options={ENGLISH_TESTS.map(t=>({value:t,label:t}))} placeholder="Select test"/>
          </Field>
          {form.english_test === "IELTS" && (
            <>
              <Field label="IELTS Overall Band Score" required error={errors.ielts_overall}>
                <TextInput type="number" value={form.ielts_overall} onChange={e => set("ielts_overall", e.target.value)} placeholder="e.g. 6.5"/>
              </Field>
              <Field label="IELTS Individual Bands (L/R/W/S)" error={errors.ielts_bands}>
                <TextInput value={form.ielts_bands} onChange={e => set("ielts_bands", e.target.value)} placeholder="e.g. 7.0/7.5/6.0/6.5"/>
              </Field>
              <Field label="IELTS Test Date" error={errors.ielts_date}>
                <TextInput type="date" value={form.ielts_date} onChange={e => set("ielts_date", e.target.value)}/>
              </Field>
            </>
          )}
          {(form.english_test === "TOEFL" || form.english_test === "PTE Academic") && (
            <Field label={`${form.english_test} Score`} required error={errors.other_test_score}>
              <TextInput value={form.other_test_score} onChange={e => set("other_test_score", e.target.value)} placeholder="Total score"/>
            </Field>
          )}
        </div>
      </SectionCard>

      <SectionCard title="Study Plans & Requirements" icon="🌍">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Service Required" required error={errors.service_type}>
            <SelectInput value={form.service_type} onChange={v => set("service_type", v)}
              options={SERVICES.map(s=>({value:s,label:s}))} placeholder="Select service"/>
          </Field>
          <Field label="Target Country" required error={errors.target_country}>
            <SelectInput value={form.target_country} onChange={v => set("target_country", v)}
              options={COUNTRIES.map(c=>({value:c,label:c}))} placeholder="Select country"/>
          </Field>
          <Field label="Preferred Degree Level" required error={errors.degree_level}>
            <SelectInput value={form.degree_level} onChange={v => set("degree_level", v)}
              options={["Foundation / Pre-University","Bachelor's (Undergraduate)","Master's (Postgraduate)","PhD / Doctoral","Professional (MBA, LLM, etc.)"].map(d=>({value:d,label:d}))} placeholder="Select level"/>
          </Field>
          <Field label="Preferred Programme / Field" required error={errors.intended_program}>
            <TextInput value={form.intended_program} onChange={e => set("intended_program", e.target.value)} placeholder="e.g. MSc Computer Science, MBBS, MBA"/>
          </Field>
          <Field label="Target Intake" required error={errors.intake}>
            <SelectInput value={form.intake} onChange={v => set("intake", v)}
              options={INTAKES.map(i=>({value:i,label:i}))} placeholder="Select intake"/>
          </Field>
          <Field label="Total Budget (PKR)" required error={errors.budget}>
            <SelectInput value={form.budget} onChange={v => set("budget", v)}
              options={BUDGETS.map(b=>({value:b,label:b}))} placeholder="Select budget range"/>
          </Field>
          <Field label="Scholarship Required?" required error={errors.scholarship}>
            <SelectInput value={form.scholarship} onChange={v => set("scholarship", v)}
              options={[{value:"Yes",label:"Yes – I need scholarship"},{value:"Preferred",label:"Preferred but not essential"},{value:"No",label:"No – self-funded"}]}/>
          </Field>
          <Field label="Best Time to Contact" error={errors.contact_time}>
            <SelectInput value={form.contact_time} onChange={v => set("contact_time", v)}
              options={["Morning (9am–12pm)","Afternoon (12pm–4pm)","Evening (4pm–8pm)","Anytime"].map(t=>({value:t,label:t}))} placeholder="Select"/>
          </Field>
        </div>
        <Field label="Additional Information / Message" error={errors.message}>
          <Textarea value={form.message} onChange={e => set("message", e.target.value)} rows={4} placeholder="Tell us more about your goals, concerns, or specific questions…"/>
        </Field>
      </SectionCard>

      <SectionCard title="Contact Details" icon="📞">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Mobile Number" required error={errors.guardian_phone}>
            <TextInput type="tel" value={form.guardian_phone} onChange={e => set("guardian_phone", e.target.value)} placeholder="03xx-xxxxxxx"/>
          </Field>
          <Field label="Father's / Guardian's Name" error={errors.guardian_name}>
            <TextInput value={form.guardian_name} onChange={e => set("guardian_name", e.target.value)} placeholder="(optional for adults)"/>
          </Field>
        </div>
        <Field label="How did you hear about Pearls UniGlobal?" error={errors.referral}>
          <SelectInput value={form.referral} onChange={v => set("referral", v)}
            options={["Walk-in / Visit","Friend or Family","Social Media","Online Search","WhatsApp","Other"].map(r=>({value:r,label:r}))}/>
        </Field>
      </SectionCard>
    </>
  );
}

/* ─────────────────────────────────────────
   Account creation section (shared)
───────────────────────────────────────── */
function AccountSection({ form, set, errors, color }) {
  const [showPw, setShowPw] = useState(false);
  const [showPw2, setShowPw2] = useState(false);

  return (
    <SectionCard title="Application Portal Account" icon="🔐">
      <p className="text-white/45 text-sm leading-relaxed -mt-1">
        Create an account to log in and track your application status. Use a real email address — you will receive updates here.
      </p>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Field label="Login Email Address" required error={errors.email}>
            <TextInput type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="your.real@email.com"/>
          </Field>
        </div>
        <Field label="Create Password" required error={errors.password}>
          <div className="relative">
            <input type={showPw ? "text" : "password"} value={form.password}
              onChange={e => set("password", e.target.value)}
              placeholder="Min. 8 characters"
              className={`${inputCls} pr-12`}/>
            <button type="button" onClick={() => setShowPw(s => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white/70 transition-colors">
              {showPw
                ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
              }
            </button>
          </div>
          <PasswordStrength password={form.password}/>
        </Field>
        <Field label="Confirm Password" required error={errors.confirm_password}>
          <div className="relative">
            <input type={showPw2 ? "text" : "password"} value={form.confirm_password}
              onChange={e => set("confirm_password", e.target.value)}
              placeholder="Re-enter password"
              className={`${inputCls} pr-12`}/>
            <button type="button" onClick={() => setShowPw2(s => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-white/35 hover:text-white/70 transition-colors">
              {showPw2
                ? <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
              }
            </button>
          </div>
        </Field>
      </div>
      <div className="rounded-xl border border-[#D4AF37]/15 p-4 mt-2" style={{ background: "rgba(212,175,55,0.04)" }}>
        <p className="text-white/50 text-xs leading-relaxed">
          <span className="text-[#D4AF37] font-medium">Note:</span> After submitting this form, you can log in at any time with your email and password to check your application status.
          The admissions team will contact you via this email address.
        </p>
      </div>
    </SectionCard>
  );
}

/* ─────────────────────────────────────────
   Main page
───────────────────────────────────────── */
const EMPTY_FORM = {
  applicant_name:"", urdu_name:"", date_of_birth:"", gender:"", bform_number:"",
  blood_group:"", religion:"", nationality:"Pakistani", medical_notes:"",
  applying_for_class:"", medium:"", previous_school:"", last_class_passed:"",
  prev_marks:"", leaving_cert:"", sibling_info:"",
  session:"", hostel_required:"", board_name:"", board_year:"", roll_number:"",
  marks_total:"", marks_obtained:"", grade:"", science_group:"", achievements:"",
  domicile:"", applicant_phone:"",
  home_language:"", toilet_trained:"", food_allergy:"None", allergy_details:"",
  pickup_person:"", prev_nursery_name:"",
  field_of_study:"", english_test:"", ielts_overall:"", ielts_bands:"",
  ielts_date:"", other_test_score:"", passport_number:"", passport_expiry:"",
  city:"", marital_status:"", service_type:"", target_country:"", degree_level:"",
  intended_program:"", intake:"", budget:"", scholarship:"", contact_time:"",
  message:"",
  guardian_name:"", guardian_cnic:"", guardian_occupation:"", guardian_phone:"",
  guardian_email:"",
  mother_name:"", mother_phone:"", mother_cnic:"", mother_occupation:"",
  address:"", emergency_name:"", emergency_phone:"", emergency_relation:"",
  referral:"",
  email:"", password:"", confirm_password:"",
};

export default function AdmissionFormPage() {
  usePageTitle("Apply for Admission");
  const { slug } = useParams();
  const inst = INST[slug];

  const [form, setFormState] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  if (!inst) {
    return (
      <div className="min-h-screen bg-[#050816] flex items-center justify-center text-white">
        <div className="text-center">
          <p className="text-white/50 mb-4">Institution not found.</p>
          <Link href="/admissions" className="text-[#D4AF37] hover:underline">← Back to Admissions</Link>
        </div>
      </div>
    );
  }

  function set(key, value) {
    setFormState(prev => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors(prev => ({ ...prev, [key]: null }));
  }

  function validateForm() {
    const e = {};
    const requiredBySlug = {
      allied: ["applicant_name","date_of_birth","gender","bform_number","nationality","applying_for_class","medium","guardian_name","guardian_cnic","guardian_occupation","guardian_phone","mother_name","address","emergency_name","emergency_phone","emergency_relation"],
      college: ["applicant_name","guardian_name","date_of_birth","gender","bform_number","domicile","nationality","applying_for_class","session","medium","previous_school","board_name","board_year","roll_number","marks_total","marks_obtained","grade","guardian_cnic","guardian_occupation","guardian_phone","address"],
      montessori: ["applicant_name","date_of_birth","gender","nationality","applying_for_class","toilet_trained","food_allergy","home_language","pickup_person","guardian_name","guardian_cnic","guardian_occupation","guardian_phone","mother_name","mother_phone","address","emergency_name","emergency_phone","emergency_relation"],
      uniglobal: ["applicant_name","date_of_birth","gender","guardian_cnic","city","applying_for_class","field_of_study","previous_school","board_year","marks_obtained","english_test","service_type","target_country","degree_level","intended_program","intake","budget","scholarship","guardian_phone"],
    };

    (requiredBySlug[slug] || []).forEach(f => {
      if (!form[f]?.trim?.() && !form[f]) e[f] = "This field is required.";
    });

    if (form.food_allergy === "Yes" && !form.allergy_details.trim()) e.allergy_details = "Please describe the allergy.";
    if (form.previous_school === "Yes" && !form.prev_nursery_name?.trim()) e.prev_nursery_name = "Please enter the nursery name.";
    if (form.english_test === "IELTS" && !form.ielts_overall.trim()) e.ielts_overall = "Enter IELTS overall score.";
    if ((form.english_test === "TOEFL" || form.english_test === "PTE Academic") && !form.other_test_score.trim()) e.other_test_score = "Enter your score.";

    // Account fields
    const emailErr = validateEmail(form.email);
    if (emailErr) e.email = emailErr;

    const pwErr = validatePassword(form.password);
    if (pwErr) e.password = pwErr;

    if (form.password !== form.confirm_password) e.confirm_password = "Passwords do not match.";

    return e;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setSubmitError("");

    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrEl = document.querySelector("[data-error]");
      if (firstErrEl) firstErrEl.scrollIntoView({ behavior: "smooth", block: "center" });
      setSubmitError("Please fix the errors above before submitting.");
      return;
    }

    setLoading(true);

    try {
      // Create Supabase account
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      if (signUpErr) {
        if (signUpErr.message?.toLowerCase().includes("already registered") || signUpErr.message?.toLowerCase().includes("already exists")) {
          setSubmitError("An account with this email already exists. Please use a different email address.");
        } else {
          setSubmitError(signUpErr.message || "Failed to create account. Please try again.");
        }
        setLoading(false);
        return;
      }

      const userId = signUpData?.user?.id || null;

      // Build custom_fields object with all extra data
      const custom_fields = {
        applicant_email: form.email.trim().toLowerCase(),
        urdu_name: form.urdu_name || null,
        blood_group: form.blood_group || null,
        religion: form.religion || null,
        bform_number: form.bform_number || null,
        guardian_cnic: form.guardian_cnic || null,
        guardian_occupation: form.guardian_occupation || null,
        mother_name: form.mother_name || null,
        mother_phone: form.mother_phone || null,
        mother_cnic: form.mother_cnic || null,
        mother_occupation: form.mother_occupation || null,
        emergency_name: form.emergency_name || null,
        emergency_phone: form.emergency_phone || null,
        emergency_relation: form.emergency_relation || null,
        referral: form.referral || null,
        medical_notes: form.medical_notes || null,
        // Allied
        medium: form.medium || null,
        last_class_passed: form.last_class_passed || null,
        prev_marks: form.prev_marks || null,
        leaving_cert: form.leaving_cert || null,
        sibling_info: form.sibling_info || null,
        // College
        session: form.session || null,
        domicile: form.domicile || null,
        applicant_phone: form.applicant_phone || null,
        board_name: form.board_name || null,
        board_year: form.board_year || null,
        roll_number: form.roll_number || null,
        marks_total: form.marks_total || null,
        marks_obtained: form.marks_obtained || null,
        grade: form.grade || null,
        science_group: form.science_group || null,
        achievements: form.achievements || null,
        hostel_required: form.hostel_required || null,
        // Montessori
        home_language: form.home_language || null,
        toilet_trained: form.toilet_trained || null,
        food_allergy: form.food_allergy || null,
        allergy_details: form.allergy_details || null,
        pickup_person: form.pickup_person || null,
        prev_nursery_name: form.prev_nursery_name || null,
        // UniGlobal
        passport_number: form.passport_number || null,
        passport_expiry: form.passport_expiry || null,
        city: form.city || null,
        marital_status: form.marital_status || null,
        field_of_study: form.field_of_study || null,
        english_test: form.english_test || null,
        ielts_overall: form.ielts_overall || null,
        ielts_bands: form.ielts_bands || null,
        ielts_date: form.ielts_date || null,
        other_test_score: form.other_test_score || null,
        service_type: form.service_type || null,
        target_country: form.target_country || null,
        degree_level: form.degree_level || null,
        intended_program: form.intended_program || null,
        intake: form.intake || null,
        budget: form.budget || null,
        scholarship: form.scholarship || null,
        contact_time: form.contact_time || null,
        message: form.message || null,
        user_id: userId,
      };

      const { error: insertErr } = await supabase.from("applications").insert([{
        institution_slug: slug,
        applicant_name: form.applicant_name,
        date_of_birth: form.date_of_birth,
        gender: form.gender,
        guardian_name: form.guardian_name || null,
        guardian_phone: form.guardian_phone || null,
        guardian_email: form.email.trim().toLowerCase(),
        applying_for_class: form.applying_for_class || null,
        previous_school: form.previous_school || null,
        address: form.address || null,
        custom_fields,
        status: "new",
      }]);

      if (insertErr) {
        // Application failed but account might have been created — sign out
        await supabase.auth.signOut();
        setSubmitError(insertErr.message || "Failed to submit application. Please try again.");
        setLoading(false);
        return;
      }

      // Sign out so the applicant isn't left logged in on the public site
      await supabase.auth.signOut();
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  }

  /* Success screen */
  if (submitted) {
    return (
      <div className="min-h-screen bg-[#050816] flex items-center justify-center px-4 pt-20">
        <div className="max-w-lg w-full text-center">
          <div className="rounded-3xl border p-10 mb-6"
            style={{ background: "rgba(34,197,94,0.05)", borderColor: "rgba(34,197,94,0.2)" }}>
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-6"
              style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)" }}>
              ✓
            </div>
            <h1 className="text-3xl font-bold text-white mb-4">Application Submitted!</h1>
            <p className="text-white/60 leading-relaxed mb-2">
              Thank you, <span className="text-white font-medium">{form.applicant_name}</span>.
              Your application to <span className="font-medium" style={{ color: inst.color }}>{inst.name}</span> has been received.
            </p>
            <p className="text-white/50 text-sm leading-relaxed mt-4 mb-6">
              Our admissions team will review your application and contact you at <span className="text-white/80">{form.email}</span>.
              You can also <Link href="/login" className="underline" style={{ color: inst.color }}>log in</Link> using your email and password to track the status.
            </p>
            <p className="text-white/35 text-xs">Application reference: {form.applicant_name.split(" ")[0].toUpperCase()}-{Date.now().toString().slice(-6)}</p>
          </div>
          <Link href="/admissions"
            className="inline-flex items-center gap-2 text-white/50 hover:text-white transition-colors text-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/></svg>
            Back to Admissions
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050816] text-white">
      {/* Background orb */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden>
        <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] rounded-full opacity-[0.07]"
          style={{ background: `radial-gradient(circle, ${inst.color}, transparent 70%)`, filter: "blur(80px)" }}/>
      </div>

      {/* Header */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-24 pb-8">
        <Link href="/admissions"
          className="inline-flex items-center gap-2 text-sm text-white/40 hover:text-white/70 transition-colors mb-8 group">
          <svg className="w-4 h-4 group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7"/>
          </svg>
          Back to Admissions
        </Link>

        <div className="flex items-center gap-5 mb-2">
          <img src={inst.logo} alt={inst.name} className="h-14 w-auto object-contain shrink-0"
            style={{ filter: `drop-shadow(0 0 16px ${inst.color}40)` }}/>
          <div>
            <h1 className="text-3xl font-bold text-white">{inst.name}</h1>
            <p className="text-sm font-semibold mt-0.5" style={{ color: inst.color }}>{inst.level}</p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl border border-white/8 px-5 py-4 flex items-center gap-3"
          style={{ background: `${inst.color}06` }}>
          <span className="text-xl shrink-0">ℹ️</span>
          <p className="text-white/55 text-sm leading-relaxed">
            Please fill in all required fields (marked with <span className="text-red-400">*</span>) accurately.
            All information provided is subject to verification. Incomplete or false applications will be rejected.
          </p>
        </div>
      </div>

      {/* Form */}
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pb-20">
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {slug === "allied"      && <AlliedForm      form={form} set={set} errors={errors}/>}
          {slug === "college"     && <CollegeForm     form={form} set={set} errors={errors}/>}
          {slug === "montessori"  && <MontessoriForm  form={form} set={set} errors={errors}/>}
          {slug === "uniglobal"   && <UniGlobalForm   form={form} set={set} errors={errors}/>}

          <AccountSection form={form} set={set} errors={errors} color={inst.color}/>

          {submitError && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/8 p-4 text-red-400 text-sm">
              {submitError}
            </div>
          )}

          <button type="submit" disabled={loading}
            className="w-full py-4 rounded-2xl font-bold text-[#050816] text-base transition-all hover:opacity-90 hover:shadow-[0_0_32px_rgba(212,175,55,0.4)] disabled:opacity-50 disabled:cursor-not-allowed"
            style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Submitting Application…
              </span>
            ) : "Submit Application →"}
          </button>

          <p className="text-center text-white/30 text-xs">
            By submitting, you confirm that all information provided is accurate and true.
          </p>
        </form>
      </div>
    </div>
  );
}
