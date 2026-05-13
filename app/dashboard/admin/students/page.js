"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

export default function AdminStudents() {
  const { user, profile } = useAuth();

  const [students, setStudents]     = useState([]);
  const [loading, setLoading]       = useState(true);
  const [institutions, setInstitutions] = useState([]);
  const [classes, setClasses]       = useState([]);
  const [sections, setSections]     = useState([]);
  const [filterInstitution, setFilterInstitution] = useState("");
  const [filterClass, setFilterClass]             = useState("");
  const [filterSection, setFilterSection]         = useState("");
  const [searchTerm, setSearchTerm]               = useState("");

  const [showAdd, setShowAdd]             = useState(false);
  const [formData, setFormData]           = useState({ full_name: "", email: "", password: "" });
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [addError, setAddError]           = useState("");
  const [successMsg, setSuccessMsg]       = useState("");

  const [removeStudentId, setRemoveStudentId]     = useState(null);
  const [removeStudentName, setRemoveStudentName] = useState("");

  const [enrollStudent, setEnrollStudent] = useState(null);
  const [enrollClass, setEnrollClass]     = useState("");
  const [enrollSection, setEnrollSection] = useState("");
  const [enrollSections, setEnrollSections] = useState([]);
  const [enrollError, setEnrollError]     = useState("");

  const instId = profile?.primary_institution;
  const loadRef = useRef(null);

  const fetchStudents = useCallback(async () => {
    let q = supabase
      .from("profiles")
      .select(`id,full_name,email,institution:primary_institution(name),enrollments:student_enrollments(section:sections(id,name,class:classes(name)))`)
      .eq("role", "student");
    if (filterInstitution)   q = q.eq("primary_institution", filterInstitution);
    else if (instId)          q = q.eq("primary_institution", instId);
    if (filterSection)        q = q.eq("enrollments.section.id", filterSection);
    if (searchTerm.trim()) {
      const t = `%${searchTerm.trim()}%`;
      q = q.or(`full_name.ilike.${t},email.ilike.${t}`);
    }
    const { data } = await q.order("full_name");
    setStudents(data || []);
    setLoading(false);
  }, [instId, filterInstitution, filterSection, searchTerm]);

  loadRef.current = fetchStudents;

  useEffect(() => {
    supabase.from("institutions").select("*").then(({ data }) => setInstitutions(data || []));
    let cq = supabase.from("classes").select("*");
    if (instId) cq = cq.eq("institution_id", instId);
    cq.order("name").then(({ data }) => setClasses(data || []));
  }, [instId]);

  useEffect(() => {
    if (!filterClass) { setSections([]); setFilterSection(""); return; }
    supabase.from("sections").select("id,name").eq("class_id", filterClass).order("name")
      .then(({ data }) => setSections(data || []));
  }, [filterClass]);

  useEffect(() => {
    if (!enrollClass) { setEnrollSections([]); setEnrollSection(""); return; }
    supabase.from("sections").select("id,name").eq("class_id", enrollClass).order("name")
      .then(({ data }) => setEnrollSections(data || []));
  }, [enrollClass]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  // Realtime
  useEffect(() => {
    const ch = supabase.channel("students-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => loadRef.current?.())
      .on("postgres_changes", { event: "*", schema: "public", table: "student_enrollments" }, () => loadRef.current?.())
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, []);

  async function handleAddStudent(e) {
    e.preventDefault();
    setAddError(""); setSuccessMsg("");
    if (!selectedInstitution) { setAddError("Please select an institution."); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setAddError("Not logged in."); return; }
    const res = await fetch("/api/admin/create-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: formData.email.trim(),
        password: formData.password,
        full_name: formData.full_name,
        role: "student",
        institution_id: selectedInstitution,
        adminToken: session.access_token,
      }),
    });
    const result = await res.json();
    if (!res.ok) { setAddError(result.error || "Failed to create student."); return; }
    setShowAdd(false);
    setFormData({ full_name: "", email: "", password: "" });
    setSelectedInstitution(null);
    setSuccessMsg("Student added successfully!");
    fetchStudents();
    setTimeout(() => setSuccessMsg(""), 4000);
  }

  async function handleRemove() {
    if (!removeStudentId) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await fetch("/api/admin/delete-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: removeStudentId, adminToken: session.access_token }),
    });
    setRemoveStudentId(null); setRemoveStudentName("");
    fetchStudents();
  }

  async function handleEnrollSubmit() {
    if (!enrollSection) { setEnrollError("Please select a section."); return; }
    const { error } = await supabase.from("student_enrollments").upsert({
      student_id: enrollStudent.id,
      section_id: enrollSection,
    });
    if (error) { setEnrollError(error.message); return; }
    setEnrollStudent(null); setEnrollClass(""); setEnrollSection("");
    fetchStudents();
  }

  const getStudentClass = (s) => {
    if (s.enrollments?.length > 0) {
      const sec = s.enrollments[0].section;
      return sec ? `${sec.class?.name || ""} — ${sec.name}` : "—";
    }
    return "—";
  };

  const institutionOptions = institutions.map(i => ({ value: i.id, label: i.name }));
  const classOptions        = classes.map(c => ({ value: c.id, label: c.name }));
  const sectionOptions      = sections.map(s => ({ value: s.id, label: s.name }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Students</h1>
          <p className="text-white/40 text-sm mt-0.5">{students.length} enrolled</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-[#050816] transition hover:opacity-90" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
          + Add Student
        </button>
      </div>

      {successMsg && <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-green-400 text-sm">{successMsg}</div>}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text" placeholder="Search name or email…" value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40 w-52"
        />
        {!instId && (
          <div className="w-48">
            <CustomSelect value={filterInstitution} onChange={v => { setFilterInstitution(v); setFilterClass(""); setFilterSection(""); }}
              options={[{ value: "", label: "All Institutions" }, ...institutionOptions]} />
          </div>
        )}
        <div className="w-44">
          <CustomSelect value={filterClass} onChange={v => { setFilterClass(v); setFilterSection(""); }}
            options={[{ value: "", label: "All Classes" }, ...classOptions]} />
        </div>
        <div className="w-44">
          <CustomSelect value={filterSection} onChange={setFilterSection} disabled={!filterClass}
            options={[{ value: "", label: "All Sections" }, ...sectionOptions]} />
        </div>
        {(searchTerm || filterInstitution || filterClass || filterSection) && (
          <button onClick={() => { setSearchTerm(""); setFilterInstitution(""); setFilterClass(""); setFilterSection(""); }}
            className="border border-white/10 text-white/50 hover:text-white px-3 py-2 rounded-xl text-sm transition">Reset</button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-white/40 text-xs uppercase">
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-5">Email</th>
                {!instId && <th className="py-3 px-5">Institution</th>}
                <th className="py-3 px-5">Class / Section</th>
                <th className="py-3 px-5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-10 text-center text-white/30 text-sm">Loading…</td></tr>
              ) : students.length === 0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-white/30 text-sm">No students found.</td></tr>
              ) : students.map(s => (
                <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.03] transition">
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-300 font-bold text-sm shrink-0">
                        {(s.full_name || "?").charAt(0).toUpperCase()}
                      </div>
                      <span className="text-white">{s.full_name || "—"}</span>
                    </div>
                  </td>
                  <td className="py-3 px-5 text-white/60">{s.email || "—"}</td>
                  {!instId && <td className="py-3 px-5 text-white/50 text-xs">{s.institution?.name || "—"}</td>}
                  <td className="py-3 px-5 text-white/60 text-xs">{getStudentClass(s)}</td>
                  <td className="py-3 px-5">
                    <div className="flex gap-3">
                      <button onClick={() => { setEnrollStudent(s); setEnrollClass(""); setEnrollSection(""); setEnrollError(""); }}
                        className="text-[#3BB4E5] hover:text-blue-300 text-xs transition">Assign Class</button>
                      <button onClick={() => { setRemoveStudentId(s.id); setRemoveStudentName(s.full_name); }}
                        className="text-red-400/70 hover:text-red-400 text-xs transition">Remove</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Student Modal */}
      {showAdd && (
        <Modal onClose={() => { setShowAdd(false); setAddError(""); }}>
          <form onSubmit={handleAddStudent} className="space-y-4">
            <h2 className="text-xl font-bold text-white mb-4">Add New Student</h2>
            {addError && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">{addError}</div>}
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Full Name *</label>
              <input required value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="Student name" />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Email *</label>
              <input required type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="student@example.com" />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Password *</label>
              <input required type="password" minLength={6} value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="Min 6 characters" />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-2 block">Institution *</label>
              <div className="grid grid-cols-2 gap-2">
                {institutions.map(inst => {
                  const sel = selectedInstitution === inst.id;
                  return (
                    <button type="button" key={inst.id} onClick={() => setSelectedInstitution(inst.id)}
                      className={`p-3 rounded-xl border-2 text-sm text-left transition ${sel ? "border-[#D4AF37] bg-[#D4AF37]/10" : "border-white/10 hover:border-white/20"}`}>
                      <span className={sel ? "text-[#D4AF37]" : "text-white/70"}>{inst.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button type="submit" className="w-full py-3 rounded-xl font-semibold text-[#050816] transition hover:opacity-90" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
              Create Student Account
            </button>
          </form>
        </Modal>
      )}

      {/* Remove Confirmation Modal */}
      {removeStudentId && (
        <Modal onClose={() => setRemoveStudentId(null)}>
          <div className="space-y-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-500/15 flex items-center justify-center mx-auto text-2xl">⚠️</div>
            <h2 className="text-xl font-bold text-white">Remove Student</h2>
            <p className="text-white/60 text-sm">Permanently remove <strong className="text-white">{removeStudentName}</strong>? This cannot be undone.</p>
            <div className="flex gap-3 justify-center pt-2">
              <button onClick={() => setRemoveStudentId(null)} className="px-5 py-2 rounded-xl border border-white/10 text-white/60 hover:text-white text-sm transition">Cancel</button>
              <button onClick={handleRemove} className="px-5 py-2 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 text-sm transition">Remove</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Enrollment Modal */}
      {enrollStudent && (
        <Modal onClose={() => setEnrollStudent(null)}>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white mb-1">Assign Class/Section</h2>
            <p className="text-white/50 text-sm">{enrollStudent.full_name}</p>
            {enrollError && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">{enrollError}</div>}
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Class</label>
              <CustomSelect value={enrollClass} onChange={setEnrollClass}
                options={[{ value: "", label: "Select class…" }, ...classOptions]} />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Section</label>
              <CustomSelect value={enrollSection} onChange={setEnrollSection} disabled={!enrollClass}
                options={[{ value: "", label: enrollClass ? "Select section…" : "Pick a class first" }, ...enrollSections.map(s => ({ value: s.id, label: s.name }))]} />
            </div>
            <button onClick={handleEnrollSubmit} className="w-full py-3 rounded-xl font-semibold text-[#050816] transition hover:opacity-90" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
              Save Enrollment
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
