"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

/* ============================================
   Futuristic Custom Select (Portal‑based)
   ============================================ */
function CustomSelect({ value, onChange, options, disabled = false, placeholder = "Select…" }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const buttonRef = useRef(null);

  const selectedLabel = options.find((o) => o.value === value)?.label || placeholder;

  const updateCoords = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
      });
    }
  };

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      updateCoords();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (
        buttonRef.current &&
        !buttonRef.current.contains(e.target) &&
        !document.getElementById("custom-dropdown-list")?.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = () => updateCoords();
    window.addEventListener("scroll", handler, true);
    window.addEventListener("resize", handler);
    return () => {
      window.removeEventListener("scroll", handler, true);
      window.removeEventListener("resize", handler);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-left flex items-center justify-between w-full transition ${
          disabled ? "cursor-not-allowed opacity-60" : "hover:border-gold-500/50"
        }`}
      >
        <span className={`text-sm truncate ${value ? "text-gold-200" : "text-gold-200/40"}`}>
          {selectedLabel}
        </span>
        <svg
          className={`w-4 h-4 text-gold-400 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open &&
        createPortal(
          <div
            id="custom-dropdown-list"
            className="fixed z-[9999] rounded-xl border border-white/10 bg-royal-800/90 backdrop-blur-2xl shadow-2xl overflow-hidden"
            style={{
              top: coords.top + 4,
              left: coords.left,
              width: coords.width,
            }}
          >
            {options.map((opt) => (
              <div
                key={opt.value}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="px-4 py-3 text-gold-200 hover:bg-white/5 cursor-pointer transition text-sm"
              >
                {opt.label}
              </div>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}

/* ---------- Reusable Modal ---------- */
function Modal({ onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="bg-royal-800 border border-gold-500/20 rounded-3xl p-8 max-w-md w-full mx-4"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button onClick={onClose} className="text-gold-400 hover:text-gold-300">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ============================================
   Main Students Page
   ============================================ */
export default function AdminStudents() {
  const { user, profile } = useAuth();

  // Students data
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter states
  const [institutions, setInstitutions] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [filterInstitution, setFilterInstitution] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [filterSection, setFilterSection] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  // Add student modal
  const [showAdd, setShowAdd] = useState(false);
  const [instLoading, setInstLoading] = useState(false);
  const [formData, setFormData] = useState({ full_name: "", email: "", password: "" });
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [addError, setAddError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Remove confirmation
  const [removeStudentId, setRemoveStudentId] = useState(null);
  const [removeStudentName, setRemoveStudentName] = useState("");

  // Enrollment modal
  const [enrollStudent, setEnrollStudent] = useState(null);
  const [enrollClass, setEnrollClass] = useState("");
  const [enrollSection, setEnrollSection] = useState("");
  const [enrollSections, setEnrollSections] = useState([]);
  const [enrollError, setEnrollError] = useState("");

  // ---------- Fetch initial filter dropdowns ----------
  useEffect(() => {
    if (!user) return;
    const loadFilters = async () => {
      const { data: insts } = await supabase.from("institutions").select("*");
      setInstitutions(insts || []);

      let classQuery = supabase.from("classes").select("*");
      if (profile?.primary_institution) {
        classQuery = classQuery.eq("institution_id", profile.primary_institution);
      }
      const { data: cls } = await classQuery.order("name");
      setClasses(cls || []);
    };
    loadFilters();
  }, [user, profile]);

  // When filterClass changes, fetch its sections
  useEffect(() => {
    if (!filterClass) {
      setSections([]);
      setFilterSection("");
      return;
    }
    supabase
      .from("sections")
      .select("id, name")
      .eq("class_id", filterClass)
      .order("name")
      .then(({ data }) => setSections(data || []));
  }, [filterClass]);

  // For enrollment modal: when enrollClass changes, fetch its sections
  useEffect(() => {
    if (!enrollClass) {
      setEnrollSections([]);
      setEnrollSection("");
      return;
    }
    supabase
      .from("sections")
      .select("id, name")
      .eq("class_id", enrollClass)
      .order("name")
      .then(({ data }) => setEnrollSections(data || []));
  }, [enrollClass]);

  // ---------- Fetch students with filters ----------
  useEffect(() => {
    if (!user) return;
    fetchStudents();
  }, [user, filterInstitution, filterClass, filterSection, searchTerm]);

  useEffect(() => {
    if (showAdd) fetchInstitutions();
  }, [showAdd]);

  async function fetchStudents() {
    let query = supabase
      .from("profiles")
      .select(`
        id,
        full_name,
        email,
        institution:primary_institution(name),
        enrollments:student_enrollments(
          section:sections(
            id,
            name,
            class:classes(name)
          )
        )
      `)
      .eq("role", "student");

    if (filterInstitution) {
      query = query.eq("primary_institution", filterInstitution);
    } else if (profile?.primary_institution) {
      query = query.eq("primary_institution", profile.primary_institution);
    }

    if (filterClass) {
      query = query.eq("enrollments.section.class.id", filterClass);
    }
    if (filterSection) {
      query = query.eq("enrollments.section.id", filterSection);
    }

    if (searchTerm.trim()) {
      const term = `%${searchTerm.trim()}%`;
      query = query.or(`full_name.ilike.${term},email.ilike.${term}`);
    }

    const { data } = await query.order("full_name");
    setStudents(data || []);
    setLoading(false);
  }

  async function fetchInstitutions() {
    setInstLoading(true);
    const { data } = await supabase.from("institutions").select("*");
    setInstitutions(data || []);
    setInstLoading(false);
  }

  // ---------- Add student handler ----------
  async function handleAddStudent(e) {
    e.preventDefault();
    setAddError("");
    setSuccessMsg("");
    if (!selectedInstitution) { setAddError("Please select an institution."); return; }
    const trimmedEmail = formData.email.trim();
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setAddError("You are not logged in."); return; }
    const res = await fetch("/api/admin/create-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: trimmedEmail,
        password: formData.password,
        full_name: formData.full_name,
        role: "student",
        institution_id: selectedInstitution,
        adminToken: session.access_token,
      }),
    });
    const result = await res.json();
    if (!res.ok) { setAddError(result.error || "Failed to create student."); }
    else {
      setShowAdd(false);
      setFormData({ full_name: "", email: "", password: "" });
      setSelectedInstitution(null);
      setSuccessMsg("Student added successfully!");
      fetchStudents();
    }
  }

  // ---------- Remove student ----------
  const handleRemoveConfirm = (studentId, studentName) => {
    setRemoveStudentId(studentId);
    setRemoveStudentName(studentName);
  };
  const handleRemove = async () => {
    if (!removeStudentId) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    const res = await fetch("/api/admin/delete-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: removeStudentId, adminToken: session.access_token }),
    });
    if (res.ok) { setStudents(prev => prev.filter(s => s.id !== removeStudentId)); }
    setRemoveStudentId(null);
    setRemoveStudentName("");
  };

  // ---------- Enrollment ----------
  async function handleEnrollSubmit() {
    if (!enrollSection) { setEnrollError("Please select a section."); return; }
    const { error } = await supabase.from("student_enrollments").upsert({
      student_id: enrollStudent.id,
      section_id: enrollSection,
    });
    if (error) { setEnrollError(error.message); }
    else {
      setEnrollStudent(null);
      setEnrollClass("");
      setEnrollSection("");
      fetchStudents();
    }
  }

  if (loading) return <div className="text-gold-200/60 p-6">Loading students…</div>;

  const getStudentClass = (s) => {
    if (s.enrollments?.length > 0) {
      const sec = s.enrollments[0].section;
      return sec ? `${sec.class?.name || ""} - ${sec.name}` : "—";
    }
    return "—";
  };

  // Prepare option arrays for CustomSelect
  const institutionOptions = institutions.map(i => ({ value: i.id, label: i.name }));
  const classOptions = classes.map(c => ({ value: c.id, label: c.name }));
  const sectionOptions = sections.map(s => ({ value: s.id, label: s.name }));

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-display)]">Students</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition"
        >
          Add Student
        </button>
      </div>

      {/* ===== FILTERS ===== */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          placeholder="Search name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 text-sm w-48"
        />
        <div className="w-48">
          <CustomSelect
            value={filterInstitution}
            onChange={(val) => { setFilterInstitution(val); setFilterClass(""); setFilterSection(""); }}
            options={institutionOptions}
            placeholder="All Institutions"
          />
        </div>
        <div className="w-48">
          <CustomSelect
            value={filterClass}
            onChange={(val) => { setFilterClass(val); setFilterSection(""); }}
            options={classOptions}
            placeholder="All Classes"
          />
        </div>
        <div className="w-48">
          <CustomSelect
            value={filterSection}
            onChange={(val) => setFilterSection(val)}
            options={sectionOptions}
            placeholder="All Sections"
            disabled={!filterClass}
          />
        </div>
        <button
           onClick={() => {
            setFilterInstitution("");
            setFilterClass("");
            setFilterSection("");
            setSearchTerm("");
            }}
            className="border border-gold-500/40 text-gold-400 px-4 py-2 rounded-full text-sm hover:bg-gold-500/10 transition">
            Reset Filters
          </button>
      </div>

      {successMsg && (
        <div className="mb-4 bg-green-900/20 border border-green-500/50 rounded-xl p-3 text-green-300 text-sm">
          {successMsg}
        </div>
      )}

      {/* ===== STUDENTS TABLE ===== */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Institution</th>
              <th className="py-3 px-4">Class / Section</th>
              <th className="py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {students.length === 0 && (
              <tr>
                <td colSpan={5} className="py-10 text-center text-gold-200/40">
                  No students found.
                </td>
              </tr>
            )}
            {students.map((s) => (
              <tr key={s.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-3 px-4 text-white">{s.full_name || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{s.email || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{s.institution?.name || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{getStudentClass(s)}</td>
                <td className="py-3 px-4">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setEnrollStudent(s)}
                      className="text-blue-400 hover:text-blue-300 text-xs"
                    >
                      Assign Class
                    </button>
                    <button
                      onClick={() => handleRemoveConfirm(s.id, s.full_name)}
                      className="text-red-400 hover:text-red-300 text-xs"
                    >
                      Remove
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ===== Add Student Modal ===== */}
      {showAdd && (
        <Modal onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAddStudent} className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400 mb-4 font-[family-name:var(--font-display)]">Add New Student</h2>
            {addError && <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{addError}</div>}
            <div><label className="text-gold-200 text-sm">Full Name</label><input type="text" value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required /></div>
            <div><label className="text-gold-200 text-sm">Email</label><input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required /></div>
            <div><label className="text-gold-200 text-sm">Password</label><input type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" required minLength={6} /></div>
            {/* Institution cards – kept as stylish buttons */}
            <div>
              <label className="text-gold-200 text-sm mb-2 block">Institution</label>
              {instLoading && institutions.length === 0 ? (
                <p className="text-gold-200/60 text-sm">Loading institutions…</p>
              ) : institutions.length === 0 ? (
                <p className="text-red-400 text-sm">No institutions found.</p>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  {institutions.map(inst => {
                    const isSelected = selectedInstitution === inst.id;
                    return (
                      <button
                        type="button"
                        key={inst.id}
                        onClick={() => setSelectedInstitution(inst.id)}
                        className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all duration-200 ${
                          isSelected
                            ? "border-gold-500 bg-gold-500/10 shadow-[0_0_12px_rgba(212,175,55,0.25)]"
                            : "border-white/10 bg-royal-900/30 hover:border-gold-500/40"
                        }`}
                      >
                        <div className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition ${isSelected ? "bg-gold-500 border-2 border-gold-500" : "border-2 border-white/20"}`}>
                          {isSelected && (
                            <svg className="w-3 h-3 text-royal-950" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </div>
                        <span className="text-sm text-gold-200">{inst.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            <button type="submit" className="w-full bg-gold-500 text-royal-950 py-3 rounded-full font-semibold hover:bg-gold-400 transition">Create Student Account</button>
          </form>
        </Modal>
      )}

      {/* ===== Remove Confirmation Modal ===== */}
      {removeStudentId && (
        <Modal onClose={() => setRemoveStudentId(null)}>
          <div className="space-y-4 text-center">
            <h2 className="text-xl font-bold text-red-400 mb-2">Remove Student</h2>
            <p className="text-gold-200/80">Are you sure you want to permanently remove <strong className="text-white">{removeStudentName}</strong>? This action cannot be undone.</p>
            <div className="flex gap-3 justify-center mt-4">
              <button onClick={() => setRemoveStudentId(null)} className="border border-gold-500 text-gold-400 px-4 py-2 rounded-full">Cancel</button>
              <button onClick={handleRemove} className="bg-red-600 text-white px-4 py-2 rounded-full">Remove</button>
            </div>
          </div>
        </Modal>
      )}

      {/* ===== Enrollment Modal ===== */}
      {enrollStudent && (
        <Modal onClose={() => setEnrollStudent(null)}>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400 mb-4">
              Assign Class/Section to {enrollStudent.full_name}
            </h2>
            {enrollError && <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{enrollError}</div>}
            <div>
              <label className="text-gold-200 text-sm">Class</label>
              <CustomSelect
                value={enrollClass}
                onChange={(val) => setEnrollClass(val)}
                options={classOptions}
                placeholder="Select class"
              />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Section</label>
              <CustomSelect
                value={enrollSection}
                onChange={(val) => setEnrollSection(val)}
                options={enrollSections.map(s => ({ value: s.id, label: s.name }))}
                placeholder="Select section"
                disabled={!enrollClass}
              />
            </div>
            <button
              onClick={handleEnrollSubmit}
              className="w-full bg-gold-500 text-royal-950 py-3 rounded-full font-semibold hover:bg-gold-400 transition"
            >
              Save Enrollment
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}