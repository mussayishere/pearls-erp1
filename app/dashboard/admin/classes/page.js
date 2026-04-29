"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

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

/* ---------- Custom Select ---------- */
function CustomSelect({ value, onChange, options, disabled = false, placeholder = "Select…" }) {
  const [open, setOpen] = useState(false);
  const selectedLabel = options.find((o) => o.value === value)?.label || placeholder;

  return (
    <div className="relative w-full">
      <button
        type="button"
        disabled={disabled}
        onClick={() => !disabled && setOpen(!open)}
        className={`bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-left flex items-center justify-between w-full transition ${
          disabled ? "cursor-not-allowed opacity-60" : "hover:border-gold-500/50"
        }`}
      >
        <span className="text-gold-200 text-sm">{selectedLabel}</span>
        <svg className={`w-4 h-4 text-gold-400 transition-transform ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute z-30 mt-2 w-full bg-royal-800/90 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl overflow-hidden">
          {options.map((opt) => (
            <div
              key={opt.value}
              onMouseDown={(e) => {
                e.stopPropagation();
                onChange(opt.value);
                setOpen(false);
              }}
              className="px-4 py-3 text-gold-200 hover:bg-white/5 cursor-pointer transition text-sm"
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================
   Main Class & Section Page
   ============================================ */
export default function AdminClasses() {
  const { user, profile } = useAuth();
  const [classes, setClasses] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Class add/edit modal
  const [showClassModal, setShowClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [classForm, setClassForm] = useState({
    name: "",
    institution_id: "",
    academic_year: "2025-2026",
    capacity: "",
  });

  // Sections modal
  const [showSectionsModal, setShowSectionsModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState(null);
  const [sections, setSections] = useState([]);
  const [sectionForm, setSectionForm] = useState({ name: "", class_teacher_id: "" });
  const [editingSection, setEditingSection] = useState(null);

  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Delete confirmation
  const [confirmDelete, setConfirmDelete] = useState(null);       // class object to delete
  const [deleteResult, setDeleteResult] = useState(null);       // name after success

  useEffect(() => {
    if (!user || !profile) return;
    fetchClasses();
    fetchInstitutions();
    fetchTeachers();
  }, [user, profile]);

  async function fetchClasses() {
  let query = supabase
    .from("classes")
    .select("*, institution:institutions(name), sections:sections(count)");
  
  if (profile?.primary_institution) {
    query = query.eq("institution_id", profile.primary_institution);
  }
  
  const { data, error } = await query.order("name");
  if (error) {
    console.error("Fetch classes error:", error);
    setError(error.message);
  } else {
    setClasses(data || []);
  }
  setLoading(false);
}

  async function fetchInstitutions() {
    const { data } = await supabase.from("institutions").select("*");
    setInstitutions(data || []);
  }

  async function fetchTeachers() {
    let query = supabase.from("profiles").select("id, full_name").eq("role", "teacher");
    if (profile?.primary_institution) {
      query = query.eq("primary_institution", profile.primary_institution);
    }
    const { data } = await query;
    setTeachers(data || []);
  }

  // ---------- Class Handlers ----------
  function openAddClass() {
    setEditingClass(null);
    setClassForm({
      name: "",
      institution_id: profile?.primary_institution || "",
      academic_year: "2025-2026",
      capacity: "",
    });
    setShowClassModal(true);
  }

  function openEditClass(cls) {
    setEditingClass(cls);
    setClassForm({
      name: cls.name,
      institution_id: cls.institution_id,
      academic_year: cls.academic_year || "2025-2026",
      capacity: cls.capacity?.toString() || "",
    });
    setShowClassModal(true);
  }

  async function handleSaveClass(e) {
    e.preventDefault();
    setError("");
    const payload = {
      name: classForm.name,
      institution_id: classForm.institution_id || null,
      grade_level: null,   // we no longer store grade level
      academic_year: classForm.academic_year,
      capacity: parseInt(classForm.capacity) || null,
    };

    let result;
    if (editingClass) {
      result = await supabase.from("classes").update(payload).eq("id", editingClass.id);
    } else {
      result = await supabase.from("classes").insert(payload).select();
    }

    if (result.error) {
      setError(result.error.message);
    } else {
      setShowClassModal(false);
      setSuccessMsg(editingClass ? "Class updated!" : "Class created successfully!");
      setClassForm({ name: "", institution_id: "", academic_year: "2025-2026", capacity: "" });
      setEditingClass(null);
      fetchClasses();
    }
  }

  function handleDeleteClick(cls) {
    setConfirmDelete(cls);      // open confirmation
  }

async function executeDelete() {
  if (!confirmDelete) return;
  const cls = confirmDelete;
  const className = cls.name;

  // The cascades will handle most of these, but we clean up explicitly for safety
  await supabase.from("class_teacher_assignments").delete().eq("class_id", cls.id);
  await supabase.from("sections").delete().eq("class_id", cls.id);

  const { error } = await supabase.from("classes").delete().eq("id", cls.id);

  if (error) {
    setError(error.message);
    setConfirmDelete(null);
    return;
  }

  setDeleteResult(className);
  setConfirmDelete(null);
  fetchClasses();
}

  // ---------- Sections ----------
  async function openSections(cls) {
    setSelectedClass(cls);
    const { data } = await supabase
      .from("sections")
      .select("*, class_teacher:profiles(id, full_name)")
      .eq("class_id", cls.id)
      .order("name");
    setSections(data || []);
    setShowSectionsModal(true);
  }

  function openAddSection() {
    setEditingSection(null);
    setSectionForm({ name: "", class_teacher_id: "" });
  }

  function openEditSection(sec) {
    setEditingSection(sec);
    setSectionForm({ name: sec.name, class_teacher_id: sec.class_teacher_id || "" });
  }

  async function handleSaveSection() {
    if (!selectedClass) return;
    setError("");
    const payload = {
      class_id: selectedClass.id,
      name: sectionForm.name,
      class_teacher_id: sectionForm.class_teacher_id || null,
    };

    if (editingSection) {
      await supabase.from("sections").update(payload).eq("id", editingSection.id);
    } else {
      await supabase.from("sections").insert(payload);
    }
    openSections(selectedClass);
    fetchClasses();
  }

  async function handleDeleteSection(secId) {
    if (!confirm("Delete this section?")) return;
    await supabase.from("sections").delete().eq("id", secId);
    openSections(selectedClass);
    fetchClasses();
  }

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-display)]">
          Class & Section Management
        </h1>
        <button
          onClick={openAddClass}
          className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition"
        >
          Add Class
        </button>
      </div>

      {successMsg && (
        <div className="mb-4 bg-green-900/20 border border-green-500/50 rounded-xl p-3 text-green-300 text-sm">
          {successMsg}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Institution</th>
              <th className="py-3 px-4">Capacity</th>
              <th className="py-3 px-4">Sections</th>
              <th className="py-3 px-4">Students</th>
              <th className="py-3 px-4">Actions</th>
            </tr>
          </thead>
          <tbody>
            {classes.length === 0 && (
              <tr>
                <td colSpan={6} className="py-10 text-center text-gold-200/40">
                  No classes yet. Add one to get started.
                </td>
              </tr>
            )}
            {classes.map((cls) => (
              <tr key={cls.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-3 px-4 text-white">{cls.name}</td>
                <td className="py-3 px-4 text-gold-200/80">{cls.institution?.name || "All"}</td>
                <td className="py-3 px-4 text-gold-200/80">{cls.capacity || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">
                  <button
                    onClick={() => openSections(cls)}
                    className="text-gold-400 hover:text-gold-300 underline text-xs"
                  >
                    {cls.sections?.[0]?.count || 0} sections
                  </button>
                </td>
                <td className="py-3 px-4 text-gold-200/80">{cls.students?.length || 0}</td>
                <td className="py-3 px-4 flex gap-2">
                  <button onClick={() => openEditClass(cls)} className="text-blue-400 hover:text-blue-300 text-xs">Edit</button>
                  <button onClick={() => handleDeleteClick(cls)} className="text-red-400 hover:text-red-300 text-xs">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ===== Class Add/Edit Modal ===== */}
      {showClassModal && (
        <Modal onClose={() => setShowClassModal(false)}>
          <form onSubmit={handleSaveClass} className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400 mb-4 font-[family-name:var(--font-display)]">
              {editingClass ? "Edit Class" : "Add New Class"}
            </h2>
            {error && <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{error}</div>}
            <div>
              <label className="text-gold-200 text-sm">Class Name</label>
              <input
                type="text"
                value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                required
                placeholder="e.g., O Levels, FSc Pre-Engineering, Class 5"
              />
            </div>
            {!profile?.primary_institution && (
              <div>
                <label className="text-gold-200 text-sm">Institution</label>
                <CustomSelect
                  value={classForm.institution_id}
                  onChange={(val) => setClassForm({ ...classForm, institution_id: val })}
                  options={institutions.map((i) => ({ value: i.id, label: i.name }))}
                  placeholder="Select institution…"
                />
              </div>
            )}
            <div>
              <label className="text-gold-200 text-sm">Academic Year</label>
              <input
                type="text"
                value={classForm.academic_year}
                onChange={(e) => setClassForm({ ...classForm, academic_year: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Capacity</label>
              <input
                type="number"
                value={classForm.capacity}
                onChange={(e) => setClassForm({ ...classForm, capacity: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              />
            </div>
            <button type="submit" className="w-full bg-gold-500 text-royal-950 py-3 rounded-full font-semibold hover:bg-gold-400 transition">
              {editingClass ? "Update Class" : "Create Class"}
            </button>
          </form>
        </Modal>
      )}

      {/* ===== Delete Confirmation Modal ===== */}
      {confirmDelete && (
        <Modal onClose={() => setConfirmDelete(null)}>
          <div className="text-center space-y-4">
            <h2 className="text-xl font-bold text-red-400">Delete Class</h2>
            <p className="text-gold-200/80">
              Are you sure you want to permanently delete <strong className="text-white">{confirmDelete.name}</strong>? This will also remove all its sections.
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setConfirmDelete(null)}
                className="border border-gold-500 text-gold-400 px-4 py-2 rounded-full"
              >
                Cancel
              </button>
              <button
                onClick={executeDelete}
                className="bg-red-600 text-white px-4 py-2 rounded-full"
              >
                Delete
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ===== Success popup after deletion ===== */}
      {deleteResult && (
        <Modal onClose={() => setDeleteResult(null)}>
          <div className="text-center space-y-4">
            <div className="text-4xl text-green-400">✅</div>
            <h2 className="text-xl font-bold text-gold-400">Class Removed</h2>
            <p className="text-gold-200/80">
              <strong className="text-white">{deleteResult}</strong> has been permanently deleted.
            </p>
            <button
              onClick={() => setDeleteResult(null)}
              className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold"
            >
              OK
            </button>
          </div>
        </Modal>
      )}

      {/* ===== Sections Modal ===== */}
      {showSectionsModal && selectedClass && (
        <Modal onClose={() => setShowSectionsModal(false)}>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gold-400 font-[family-name:var(--font-display)]">
                Sections: {selectedClass.name}
              </h2>
              <button
                onClick={openAddSection}
                className="text-sm bg-gold-500/20 border border-gold-500/50 text-gold-400 px-3 py-1 rounded-full hover:bg-gold-500/30"
              >
                + Section
              </button>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {sections.length === 0 && <p className="text-gold-200/60 text-sm">No sections yet.</p>}
              {sections.map((sec) => (
                <div key={sec.id} className="flex items-center justify-between bg-royal-900/30 rounded-xl p-3">
                  <div>
                    <span className="text-white font-medium">{sec.name}</span>
                    {sec.class_teacher?.full_name && (
                      <span className="text-gold-200/60 text-sm ml-3">— {sec.class_teacher.full_name}</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEditSection(sec)} className="text-blue-400 hover:text-blue-300 text-xs">Edit</button>
                    <button onClick={() => handleDeleteSection(sec.id)} className="text-red-400 hover:text-red-300 text-xs">Delete</button>
                  </div>
                </div>
              ))}
            </div>

            {/* Section Add/Edit Form */}
            {(editingSection || sectionForm.name !== "" || editingSection === null) && (
              <div className="border-t border-white/10 pt-4 mt-4">
                <h3 className="text-sm font-semibold text-gold-400 mb-3">
                  {editingSection ? "Edit Section" : "New Section"}
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-gold-200 text-xs">Section Name</label>
                    <input
                      type="text"
                      value={sectionForm.name}
                      onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                      className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-3 py-2 text-gold-200 text-sm mt-1"
                      placeholder="A, B, Blue, etc."
                    />
                  </div>
                  <div>
                    <label className="text-gold-200 text-xs">Class Teacher</label>
                    <CustomSelect
                      value={sectionForm.class_teacher_id}
                      onChange={(val) => setSectionForm({ ...sectionForm, class_teacher_id: val })}
                      options={[{ value: "", label: "None" }, ...teachers.map((t) => ({ value: t.id, label: t.full_name }))]}
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        handleSaveSection();
                        if (!editingSection) {
                          setSectionForm({ name: "", class_teacher_id: "" });
                        }
                      }}
                      className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400"
                    >
                      {editingSection ? "Update" : "Add"}
                    </button>
                    <button
                      onClick={() => {
                        setEditingSection(null);
                        setSectionForm({ name: "", class_teacher_id: "" });
                      }}
                      className="border border-white/10 text-gold-400 px-4 py-2 rounded-full text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}