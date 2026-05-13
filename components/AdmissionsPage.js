"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

/* ── Colour helpers ── */
const INST_COLOR = { allied:"#3BB4E5", college:"#2E7D5B", montessori:"#E8743D", uniglobal:"#B87333" };
const INST_LABEL = { allied:"Allied School", college:"Pearls College", montessori:"Montessori", uniglobal:"UniGlobal" };

const STATUS_META = {
  new:                { label:"New",               color:"#3BB4E5", bg:"rgba(59,180,229,0.12)" },
  under_review:       { label:"Under Review",      color:"#D4AF37", bg:"rgba(212,175,55,0.12)" },
  interview_scheduled:{ label:"Interview Scheduled",color:"#a855f7", bg:"rgba(168,85,247,0.12)" },
  admitted:           { label:"Admitted",           color:"#22c55e", bg:"rgba(34,197,94,0.12)"  },
  rejected:           { label:"Rejected",           color:"#ef4444", bg:"rgba(239,68,68,0.12)"  },
};

function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.new;
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap"
      style={{ color: m.color, background: m.bg }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: m.color }}/>
      {m.label}
    </span>
  );
}

/* ── Portal-based select ── */
function Sel({ value, onChange, options, placeholder = "Select…", disabled }) {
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
      <button type="button" disabled={disabled} onClick={() => !disabled && setOpen(o => !o)}
        className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm flex items-center justify-between transition-colors hover:border-white/20 disabled:opacity-50">
        <span className={selected ? "text-white" : "text-white/35"}>{selected?.label || placeholder}</span>
        <svg className={`w-3.5 h-3.5 text-white/40 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
        </svg>
      </button>
      {open && (
        <div className="absolute top-full mt-1 left-0 right-0 z-[200] rounded-xl border border-white/12 shadow-2xl overflow-hidden"
          style={{ background: "#0A1A4A" }}>
          {options.map(opt => (
            <div key={opt.value}
              onClick={() => { onChange(opt.value); setOpen(false); }}
              className={`px-4 py-2.5 text-sm cursor-pointer transition-colors ${value === opt.value ? "text-white bg-white/8" : "text-white/70 hover:bg-white/5 hover:text-white"}`}>
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Application detail row ── */
function DetailRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="grid grid-cols-5 gap-2 py-2 border-b border-white/5 last:border-0">
      <span className="col-span-2 text-white/40 text-xs uppercase tracking-wide font-medium self-start pt-0.5">{label}</span>
      <span className="col-span-3 text-white/80 text-sm">{value}</span>
    </div>
  );
}

/* ── Full detail modal ── */
function DetailModal({ app, onClose, onRefresh }) {
  const [status, setStatus] = useState(app.status);
  const [interviewDate, setInterviewDate] = useState(app.custom_fields?.interview_date || "");
  const [interviewTime, setInterviewTime] = useState(app.custom_fields?.interview_time || "");
  const [adminNotes, setAdminNotes] = useState(app.custom_fields?.admin_notes || "");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  // Enroll modal inner state
  const [showEnroll, setShowEnroll] = useState(false);
  const [enrollEmail, setEnrollEmail] = useState(app.guardian_email || "");
  const [enrollPassword, setEnrollPassword] = useState("");
  const [enrollSection, setEnrollSection] = useState("");
  const [sections, setSections] = useState([]);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState("");

  useEffect(() => {
    if (app.applying_for_class && showEnroll) {
      supabase.from("sections").select("id, name, class:classes(name)")
        .then(({ data }) => { if (data) setSections(data); });
    }
  }, [app.applying_for_class, showEnroll]);

  const cf = app.custom_fields || {};

  async function save() {
    setSaving(true);
    setSaveMsg("");
    const updatedCf = {
      ...cf,
      admin_notes: adminNotes,
      interview_date: status === "interview_scheduled" ? interviewDate : (cf.interview_date || null),
      interview_time: status === "interview_scheduled" ? interviewTime : (cf.interview_time || null),
    };
    await supabase.from("applications").update({
      status,
      custom_fields: updatedCf,
      reviewed_at: new Date().toISOString(),
    }).eq("id", app.id);
    setSaving(false);
    setSaveMsg("Saved.");
    setTimeout(() => setSaveMsg(""), 2000);
    onRefresh();
  }

  async function handleEnroll() {
    if (!enrollSection) { setEnrollError("Select a section."); return; }
    if (!enrollPassword || enrollPassword.length < 8) { setEnrollError("Password must be at least 8 characters."); return; }
    setEnrolling(true); setEnrollError("");

    const { data: instData } = await supabase.from("institutions").select("id").eq("slug", app.institution_slug).single();
    if (!instData) { setEnrollError("Institution not found."); setEnrolling(false); return; }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setEnrollError("Not logged in."); setEnrolling(false); return; }

    const res = await fetch("/api/admin/create-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: enrollEmail.trim(), password: enrollPassword,
        full_name: app.applicant_name, role: "student",
        institution_id: instData.id, adminToken: session.access_token,
      }),
    });
    const result = await res.json();
    if (!res.ok) { setEnrollError(result.error || "Failed to create student account."); setEnrolling(false); return; }

    await supabase.from("applications").update({
      status: "admitted", reviewed_at: new Date().toISOString(),
      enrolled_section: enrollSection, enrolled_class: app.applying_for_class,
    }).eq("id", app.id);

    setEnrolling(false);
    setShowEnroll(false);
    onRefresh();
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-white/10"
        style={{ background: "#0A1630" }}>
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b border-white/8"
          style={{ background: "#0A1630" }}>
          <div>
            <h2 className="text-white font-bold text-lg leading-tight">{app.applicant_name}</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full"
                style={{ background: `${INST_COLOR[app.institution_slug]}18`, color: INST_COLOR[app.institution_slug] }}>
                {INST_LABEL[app.institution_slug] || app.institution_slug}
              </span>
              <StatusBadge status={app.status}/>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/60 hover:text-white transition">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Application details */}
          <div className="rounded-2xl border border-white/8 overflow-hidden">
            <div className="px-5 py-3 border-b border-white/8 text-xs font-bold uppercase tracking-wider text-white/40" style={{ background: "rgba(255,255,255,0.02)" }}>
              Application Details
            </div>
            <div className="px-5 py-3 divide-y divide-white/5">
              <DetailRow label="Submitted" value={new Date(app.created_at).toLocaleString("en-PK", { dateStyle:"medium", timeStyle:"short" })}/>
              <DetailRow label="Full Name" value={app.applicant_name}/>
              {cf.urdu_name && <DetailRow label="Name (Urdu)" value={cf.urdu_name}/>}
              <DetailRow label="Date of Birth" value={app.date_of_birth}/>
              <DetailRow label="Gender" value={app.gender}/>
              <DetailRow label="B-Form / CNIC" value={cf.bform_number}/>
              <DetailRow label="Blood Group" value={cf.blood_group}/>
              <DetailRow label="Religion" value={cf.religion}/>
              <DetailRow label="Nationality" value={app.nationality || "Pakistani"}/>
              <DetailRow label="Medical Notes" value={cf.medical_notes}/>
              {/* Academic */}
              <DetailRow label="Applying For" value={app.applying_for_class}/>
              <DetailRow label="Programme / Service" value={cf.service_type || cf.degree_level}/>
              <DetailRow label="Medium" value={cf.medium}/>
              <DetailRow label="Session" value={cf.session}/>
              <DetailRow label="Previous School" value={app.previous_school}/>
              <DetailRow label="Board" value={cf.board_name}/>
              <DetailRow label="Year" value={cf.board_year}/>
              <DetailRow label="Roll No." value={cf.roll_number}/>
              <DetailRow label="Marks" value={cf.marks_obtained && cf.marks_total ? `${cf.marks_obtained} / ${cf.marks_total}` : (cf.marks_obtained || null)}/>
              <DetailRow label="Grade" value={cf.grade}/>
              <DetailRow label="Science Group" value={cf.science_group}/>
              <DetailRow label="Achievements" value={cf.achievements}/>
              <DetailRow label="Hostel Required" value={cf.hostel_required}/>
              {/* Montessori */}
              <DetailRow label="Language at Home" value={cf.home_language}/>
              <DetailRow label="Toilet Trained" value={cf.toilet_trained}/>
              <DetailRow label="Food Allergy" value={cf.food_allergy === "Yes" ? `Yes – ${cf.allergy_details}` : cf.food_allergy}/>
              <DetailRow label="Pickup By" value={cf.pickup_person}/>
              {/* UniGlobal */}
              <DetailRow label="Passport No." value={cf.passport_number}/>
              <DetailRow label="Passport Expiry" value={cf.passport_expiry}/>
              <DetailRow label="City" value={cf.city}/>
              <DetailRow label="Field of Study" value={cf.field_of_study}/>
              <DetailRow label="English Test" value={cf.english_test}/>
              <DetailRow label="IELTS Score" value={cf.ielts_overall ? `${cf.ielts_overall} overall (${cf.ielts_bands || "bands not provided"})` : null}/>
              <DetailRow label="Target Country" value={cf.target_country}/>
              <DetailRow label="Preferred Intake" value={cf.intake}/>
              <DetailRow label="Budget" value={cf.budget}/>
              <DetailRow label="Scholarship" value={cf.scholarship}/>
              <DetailRow label="Message" value={cf.message}/>
              {/* Guardian */}
              <DetailRow label="Father / Guardian" value={app.guardian_name}/>
              <DetailRow label="Father's CNIC" value={cf.guardian_cnic}/>
              <DetailRow label="Father's Occupation" value={cf.guardian_occupation}/>
              <DetailRow label="Father's Phone" value={app.guardian_phone}/>
              <DetailRow label="Mother's Name" value={cf.mother_name}/>
              <DetailRow label="Mother's Phone" value={cf.mother_phone}/>
              {/* Contact */}
              <DetailRow label="Contact Email" value={app.guardian_email}/>
              <DetailRow label="Applicant Phone" value={cf.applicant_phone}/>
              <DetailRow label="Address" value={app.address}/>
              <DetailRow label="Domicile" value={cf.domicile}/>
              <DetailRow label="Emergency Contact" value={cf.emergency_name ? `${cf.emergency_name} (${cf.emergency_relation}) – ${cf.emergency_phone}` : null}/>
              <DetailRow label="Referral" value={cf.referral}/>
              <DetailRow label="Best Contact Time" value={cf.contact_time}/>
            </div>
          </div>

          {/* Admin review panel */}
          <div className="rounded-2xl border border-[#D4AF37]/15 overflow-hidden" style={{ background: "rgba(212,175,55,0.04)" }}>
            <div className="px-5 py-3 border-b border-[#D4AF37]/10 text-xs font-bold uppercase tracking-wider text-[#D4AF37]/70">
              Admissions Review
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/40 mb-1.5">Status</label>
                <Sel value={status} onChange={setStatus}
                  options={Object.entries(STATUS_META).map(([v, m]) => ({ value: v, label: m.label }))}/>
              </div>

              {status === "interview_scheduled" && (
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-white/40 mb-1.5">Interview Date</label>
                    <input type="date" value={interviewDate} onChange={e => setInterviewDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40 transition-colors"/>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-white/40 mb-1.5">Interview Time</label>
                    <input type="time" value={interviewTime} onChange={e => setInterviewTime(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40 transition-colors"/>
                  </div>
                </div>
              )}

              {(cf.interview_date && status !== "interview_scheduled") && (
                <div className="rounded-xl border border-purple-500/25 bg-purple-500/8 px-4 py-3 text-sm text-purple-300">
                  Interview was scheduled: <span className="font-semibold">{cf.interview_date} {cf.interview_time ? `at ${cf.interview_time}` : ""}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-white/40 mb-1.5">Admin Notes</label>
                <textarea value={adminNotes} onChange={e => setAdminNotes(e.target.value)} rows={3}
                  placeholder="Internal notes about this application…"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/25 focus:outline-none focus:border-[#D4AF37]/40 transition-colors resize-none"/>
              </div>

              <div className="flex items-center gap-3">
                <button onClick={save} disabled={saving}
                  className="px-6 py-2.5 rounded-xl font-semibold text-[#050816] text-sm transition-all hover:opacity-90 disabled:opacity-50"
                  style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
                  {saving ? "Saving…" : "Save Changes"}
                </button>
                {saveMsg && <span className="text-green-400 text-sm">{saveMsg}</span>}
              </div>
            </div>
          </div>

          {/* Enroll button / section */}
          {!app.enrolled_section && status === "admitted" && (
            <div>
              {!showEnroll ? (
                <button onClick={() => setShowEnroll(true)}
                  className="w-full py-3 rounded-2xl font-semibold text-sm border border-green-500/30 text-green-400 hover:bg-green-500/8 transition-all">
                  Enroll Student in Portal →
                </button>
              ) : (
                <div className="rounded-2xl border border-green-500/20 overflow-hidden" style={{ background: "rgba(34,197,94,0.04)" }}>
                  <div className="px-5 py-3 border-b border-green-500/10 text-xs font-bold uppercase tracking-wider text-green-400/70">
                    Enroll Student
                  </div>
                  <div className="p-5 space-y-3">
                    {enrollError && (
                      <div className="bg-red-500/10 border border-red-500/25 rounded-xl p-3 text-red-400 text-sm">{enrollError}</div>
                    )}
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-white/40 mb-1.5">Student Login Email</label>
                        <input type="email" value={enrollEmail} onChange={e => setEnrollEmail(e.target.value)}
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40 transition-colors"/>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-white/40 mb-1.5">Temporary Password</label>
                        <input type="text" value={enrollPassword} onChange={e => setEnrollPassword(e.target.value)}
                          placeholder="Min. 8 characters"
                          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40 transition-colors"/>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-white/40 mb-1.5">Assign Section</label>
                      <Sel value={enrollSection} onChange={setEnrollSection}
                        options={sections.map(s => ({ value: s.id, label: `${s.name} (${s.class?.name || ""})` }))}
                        placeholder="Select section…"/>
                    </div>
                    <div className="flex gap-3">
                      <button onClick={handleEnroll} disabled={enrolling}
                        className="px-6 py-2.5 rounded-xl font-semibold text-[#050816] text-sm transition-all hover:opacity-90 disabled:opacity-50"
                        style={{ background: "linear-gradient(135deg,#86efac,#22c55e)" }}>
                        {enrolling ? "Enrolling…" : "Create Student Account"}
                      </button>
                      <button onClick={() => setShowEnroll(false)} className="px-4 py-2.5 rounded-xl text-sm text-white/50 hover:text-white transition">
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {app.enrolled_section && (
            <div className="rounded-xl border border-green-500/25 bg-green-500/8 px-5 py-4 flex items-center gap-3">
              <svg className="w-5 h-5 text-green-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/>
              </svg>
              <div>
                <p className="text-green-400 font-semibold text-sm">Student Enrolled</p>
                <p className="text-white/50 text-xs mt-0.5">Section: {app.enrolled_section} · Class: {app.enrolled_class}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Main admin page ── */
export default function AdmissionsPage() {
  const { user, profile } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState(null);

  // Filters
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterInst, setFilterInst] = useState("all");
  const [search, setSearch] = useState("");

  const isDirector = profile?.role === "director";

  const fetchData = useCallback(async () => {
    if (!user || !profile) return;
    setLoading(true);

    let query = supabase.from("applications").select("*").order("created_at", { ascending: false });

    if (!isDirector && profile?.primary_institution) {
      const { data: inst } = await supabase.from("institutions").select("slug").eq("id", profile.primary_institution).single();
      if (inst?.slug) query = query.eq("institution_slug", inst.slug);
    }

    const { data } = await query;
    setApplications(data || []);
    setLoading(false);
  }, [user, profile, isDirector]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const filtered = applications.filter(a => {
    if (filterStatus !== "all" && a.status !== filterStatus) return false;
    if (filterInst !== "all" && a.institution_slug !== filterInst) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        a.applicant_name?.toLowerCase().includes(q) ||
        a.guardian_name?.toLowerCase().includes(q) ||
        a.guardian_email?.toLowerCase().includes(q) ||
        a.guardian_phone?.includes(q)
      );
    }
    return true;
  });

  // Stats
  const stats = {
    total: applications.length,
    new: applications.filter(a => a.status === "new").length,
    interview: applications.filter(a => a.status === "interview_scheduled").length,
    admitted: applications.filter(a => a.status === "admitted").length,
    rejected: applications.filter(a => a.status === "rejected").length,
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-14 rounded-xl bg-white/5"/>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Admissions</h1>
          <p className="text-white/40 text-sm mt-0.5">{applications.length} total application{applications.length !== 1 ? "s" : ""}</p>
        </div>
        <button onClick={fetchData} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/60 hover:text-white text-sm transition-all">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
          Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total", value: stats.total, color: "#D4AF37" },
          { label: "New", value: stats.new, color: STATUS_META.new.color },
          { label: "Interview", value: stats.interview, color: STATUS_META.interview_scheduled.color },
          { label: "Admitted", value: stats.admitted, color: STATUS_META.admitted.color },
          { label: "Rejected", value: stats.rejected, color: STATUS_META.rejected.color },
        ].map(s => (
          <div key={s.label} className="rounded-2xl border border-white/8 px-4 py-3" style={{ background: "rgba(255,255,255,0.03)" }}>
            <p className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</p>
            <p className="text-white/40 text-xs mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, email, phone…"
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-[#D4AF37]/40 transition-colors"/>
        </div>
        <div className="w-44">
          <Sel value={filterStatus} onChange={setFilterStatus}
            options={[{ value:"all", label:"All Statuses" }, ...Object.entries(STATUS_META).map(([v,m]) => ({ value:v, label:m.label }))]}/>
        </div>
        {isDirector && (
          <div className="w-44">
            <Sel value={filterInst} onChange={setFilterInst}
              options={[{ value:"all", label:"All Institutions" }, ...Object.entries(INST_LABEL).map(([v,l]) => ({ value:v, label:l }))]}/>
          </div>
        )}
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-white/8 px-6 py-12 text-center" style={{ background: "rgba(255,255,255,0.02)" }}>
          <p className="text-white/30 text-sm">No applications match your filters.</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/8 overflow-hidden" style={{ background: "rgba(255,255,255,0.02)" }}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/8" style={{ background: "rgba(255,255,255,0.03)" }}>
                  <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider text-white/40">#</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider text-white/40">Applicant</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider text-white/40">Institution</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider text-white/40">Applied For</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider text-white/40">Contact</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider text-white/40">Date</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider text-white/40">Status</th>
                  <th className="py-3 px-4 text-left text-xs font-semibold uppercase tracking-wider text-white/40">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app, idx) => (
                  <tr key={app.id} className="border-b border-white/5 hover:bg-white/[0.025] transition-colors">
                    <td className="py-3 px-4 text-white/30 text-xs">{idx + 1}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-white">{app.applicant_name}</div>
                      <div className="text-white/35 text-xs mt-0.5">{app.gender}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="text-xs font-semibold px-2 py-1 rounded-full"
                        style={{ background: `${INST_COLOR[app.institution_slug]}18`, color: INST_COLOR[app.institution_slug] }}>
                        {INST_LABEL[app.institution_slug] || app.institution_slug}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-white/70 text-xs max-w-[160px] truncate">{app.applying_for_class || "—"}</td>
                    <td className="py-3 px-4">
                      <div className="text-white/60 text-xs">{app.guardian_phone}</div>
                      <div className="text-white/35 text-xs mt-0.5 truncate max-w-[140px]">{app.guardian_email}</div>
                    </td>
                    <td className="py-3 px-4 text-white/40 text-xs whitespace-nowrap">
                      {new Date(app.created_at).toLocaleDateString("en-PK", { day:"2-digit", month:"short", year:"numeric" })}
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={app.status}/>
                      {app.custom_fields?.interview_date && app.status === "interview_scheduled" && (
                        <div className="text-purple-400/70 text-xs mt-1">{app.custom_fields.interview_date} {app.custom_fields.interview_time}</div>
                      )}
                      {app.enrolled_section && (
                        <div className="text-green-400/70 text-xs mt-1">Enrolled</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <button onClick={() => setSelectedApp(app)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#D4AF37]/30 text-[#D4AF37] hover:bg-[#D4AF37]/10 transition-all">
                        Review →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedApp && (
        <DetailModal app={selectedApp} onClose={() => setSelectedApp(null)} onRefresh={() => { fetchData(); setSelectedApp(null); }}/>
      )}
    </div>
  );
}
