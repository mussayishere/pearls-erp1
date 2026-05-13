"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

const CURRENT_YEAR = (() => { const y = new Date().getFullYear(); return `${y}-${y + 1}`; })();

export default function AdminClasses() {
  const { profile } = useAuth();
  const [classes, setClasses]           = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [teachers, setTeachers]         = useState([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState("");
  const [successMsg, setSuccessMsg]     = useState("");

  const [showClassModal, setShowClassModal]   = useState(false);
  const [editingClass, setEditingClass]       = useState(null);
  const [classForm, setClassForm] = useState({ name: "", institution_id: "", academic_year: CURRENT_YEAR, capacity: "" });

  const [showSectionsModal, setShowSectionsModal] = useState(false);
  const [selectedClass, setSelectedClass]         = useState(null);
  const [sections, setSections]                   = useState([]);
  const [sectionForm, setSectionForm]             = useState({ name: "", class_teacher_id: "" });
  const [editingSection, setEditingSection]       = useState(null);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteResult, setDeleteResult]   = useState(null);

  const loadRef = useRef(null);

  const fetchClasses = useCallback(async () => {
    setLoading(true);
    let q = supabase.from("classes").select("*, institution:institutions(name), sections:sections(count)");
    if (profile?.primary_institution) q = q.eq("institution_id", profile.primary_institution);
    const { data, error: err } = await q.order("name");
    if (err) setError(err.message);
    else setClasses(data || []);
    setLoading(false);
  }, [profile]);

  loadRef.current = fetchClasses;

  useEffect(() => {
    fetchClasses();
    supabase.from("institutions").select("*").then(({ data }) => setInstitutions(data || []));
  }, [fetchClasses]);

  useEffect(() => {
    let q = supabase.from("profiles").select("id,full_name").eq("role", "teacher");
    if (profile?.primary_institution) q = q.eq("primary_institution", profile.primary_institution);
    q.order("full_name").then(({ data }) => setTeachers(data || []));
  }, [profile]);

  // Realtime
  useEffect(() => {
    const channel = supabase.channel("classes-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "classes" }, () => loadRef.current?.())
      .on("postgres_changes", { event: "*", schema: "public", table: "sections" }, () => loadRef.current?.())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, []);

  function openAddClass() {
    setEditingClass(null);
    setClassForm({ name: "", institution_id: profile?.primary_institution || "", academic_year: CURRENT_YEAR, capacity: "" });
    setShowClassModal(true);
  }

  function openEditClass(cls) {
    setEditingClass(cls);
    setClassForm({ name: cls.name, institution_id: cls.institution_id, academic_year: cls.academic_year || CURRENT_YEAR, capacity: cls.capacity?.toString() || "" });
    setShowClassModal(true);
  }

  async function handleSaveClass(e) {
    e.preventDefault(); setError("");
    const payload = { name: classForm.name, institution_id: classForm.institution_id || null, academic_year: classForm.academic_year, capacity: parseInt(classForm.capacity) || null };
    const result = editingClass
      ? await supabase.from("classes").update(payload).eq("id", editingClass.id)
      : await supabase.from("classes").insert(payload).select();
    if (result.error) { setError(result.error.message); return; }
    setShowClassModal(false);
    setSuccessMsg(editingClass ? "Class updated!" : "Class created successfully!");
    setEditingClass(null);
    fetchClasses();
    setTimeout(() => setSuccessMsg(""), 4000);
  }

  async function executeDelete() {
    if (!confirmDelete) return;
    const { error: err } = await supabase.from("classes").delete().eq("id", confirmDelete.id);
    if (err) { setError(err.message); setConfirmDelete(null); return; }
    setDeleteResult(confirmDelete.name);
    setConfirmDelete(null);
    fetchClasses();
  }

  async function openSections(cls) {
    setSelectedClass(cls);
    const { data } = await supabase.from("sections").select("*, class_teacher:profiles(id,full_name)").eq("class_id", cls.id).order("name");
    setSections(data || []);
    setSectionForm({ name: "", class_teacher_id: "" });
    setEditingSection(null);
    setShowSectionsModal(true);
  }

  async function handleSaveSection() {
    if (!selectedClass || !sectionForm.name.trim()) return;
    setError("");
    const payload = { class_id: selectedClass.id, name: sectionForm.name, class_teacher_id: sectionForm.class_teacher_id || null };
    if (editingSection) await supabase.from("sections").update(payload).eq("id", editingSection.id);
    else await supabase.from("sections").insert(payload);
    openSections(selectedClass);
    fetchClasses();
    setEditingSection(null);
    setSectionForm({ name: "", class_teacher_id: "" });
  }

  async function handleDeleteSection(secId) {
    if (!confirm("Delete this section? All enrolled students and timetable entries will be affected.")) return;
    await supabase.from("sections").delete().eq("id", secId);
    openSections(selectedClass);
    fetchClasses();
  }

  const instOptions    = institutions.map(i => ({ value: i.id, label: i.name }));
  const teacherOptions = [{ value: "", label: "None" }, ...teachers.map(t => ({ value: t.id, label: t.full_name }))];

  if (loading) return <div className="text-white/40 p-6">Loading…</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Classes & Sections</h1>
        <button onClick={openAddClass} className="px-4 py-2.5 rounded-xl text-sm font-semibold text-[#050816] hover:opacity-90 transition" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
          + Add Class
        </button>
      </div>

      {successMsg && <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-3 text-green-400 text-sm">{successMsg}</div>}
      {error      && <div className="bg-red-500/10  border border-red-500/30  rounded-xl p-3 text-red-400  text-sm">{error}</div>}

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-white/40 text-xs uppercase">
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-5">Institution</th>
                <th className="py-3 px-5">Year</th>
                <th className="py-3 px-5">Capacity</th>
                <th className="py-3 px-5">Sections</th>
                <th className="py-3 px-5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {classes.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-white/30 text-sm">No classes yet. Add one to get started.</td></tr>
              ) : classes.map((cls) => (
                <tr key={cls.id} className="border-b border-white/5 hover:bg-white/[0.03] transition">
                  <td className="py-3 px-5 text-white font-medium">{cls.name}</td>
                  <td className="py-3 px-5 text-white/60">{cls.institution?.name || "—"}</td>
                  <td className="py-3 px-5 text-white/50 text-xs">{cls.academic_year || "—"}</td>
                  <td className="py-3 px-5 text-white/50 text-xs">{cls.capacity || "—"}</td>
                  <td className="py-3 px-5">
                    <button onClick={() => openSections(cls)} className="text-[#D4AF37] hover:underline text-xs">
                      {cls.sections?.[0]?.count || 0} sections →
                    </button>
                  </td>
                  <td className="py-3 px-5">
                    <div className="flex gap-3">
                      <button onClick={() => openEditClass(cls)} className="text-[#3BB4E5] hover:text-blue-300 text-xs transition">Edit</button>
                      <button onClick={() => setConfirmDelete(cls)} className="text-red-400/70 hover:text-red-400 text-xs transition">Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Class Modal */}
      {showClassModal && (
        <Modal onClose={() => setShowClassModal(false)}>
          <form onSubmit={handleSaveClass} className="space-y-4">
            <h2 className="text-xl font-bold text-white mb-4">{editingClass ? "Edit Class" : "Add New Class"}</h2>
            {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">{error}</div>}
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Class Name *</label>
              <input required value={classForm.name} onChange={e => setClassForm({ ...classForm, name: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="e.g. Class 5, O Levels" />
            </div>
            {!profile?.primary_institution && (
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Institution</label>
                <CustomSelect value={classForm.institution_id} onChange={v => setClassForm({ ...classForm, institution_id: v })} options={instOptions} placeholder="Select institution…" />
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Academic Year</label>
                <input value={classForm.academic_year} onChange={e => setClassForm({ ...classForm, academic_year: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" />
              </div>
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Capacity</label>
                <input type="number" value={classForm.capacity} onChange={e => setClassForm({ ...classForm, capacity: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" />
              </div>
            </div>
            <button type="submit" className="w-full py-3 rounded-xl font-semibold text-[#050816] transition hover:opacity-90" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
              {editingClass ? "Update Class" : "Create Class"}
            </button>
          </form>
        </Modal>
      )}

      {/* Delete Confirmation */}
      {confirmDelete && (
        <Modal onClose={() => setConfirmDelete(null)}>
          <div className="text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-500/15 flex items-center justify-center mx-auto text-2xl">⚠️</div>
            <h2 className="text-xl font-bold text-white">Delete Class</h2>
            <p className="text-white/60 text-sm">Permanently delete <strong className="text-white">{confirmDelete.name}</strong>? All sections will also be removed.</p>
            <div className="flex gap-3 justify-center pt-2">
              <button onClick={() => setConfirmDelete(null)} className="px-5 py-2 rounded-xl border border-white/10 text-white/60 hover:text-white text-sm transition">Cancel</button>
              <button onClick={executeDelete} className="px-5 py-2 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 text-sm transition">Delete</button>
            </div>
          </div>
        </Modal>
      )}

      {/* Delete success */}
      {deleteResult && (
        <Modal onClose={() => setDeleteResult(null)}>
          <div className="text-center space-y-4">
            <div className="text-4xl">✅</div>
            <h2 className="text-xl font-bold text-white">Class Removed</h2>
            <p className="text-white/60 text-sm"><strong className="text-white">{deleteResult}</strong> has been permanently deleted.</p>
            <button onClick={() => setDeleteResult(null)} className="px-6 py-2.5 rounded-xl font-semibold text-[#050816]" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>OK</button>
          </div>
        </Modal>
      )}

      {/* Sections Modal */}
      {showSectionsModal && selectedClass && (
        <Modal onClose={() => setShowSectionsModal(false)} maxWidth="max-w-lg">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-white">Sections: {selectedClass.name}</h2>
              <button onClick={() => { setEditingSection(null); setSectionForm({ name: "", class_teacher_id: "" }); }} className="text-sm bg-[#D4AF37]/10 border border-[#D4AF37]/30 text-[#D4AF37] px-3 py-1 rounded-lg hover:bg-[#D4AF37]/20 transition">
                + Section
              </button>
            </div>

            <div className="max-h-52 overflow-y-auto space-y-2">
              {sections.length === 0 && <p className="text-white/40 text-sm text-center py-4">No sections yet.</p>}
              {sections.map((sec) => (
                <div key={sec.id} className="flex items-center justify-between bg-white/5 rounded-xl p-3">
                  <div>
                    <span className="text-white font-medium">{sec.name}</span>
                    {sec.class_teacher?.full_name && <span className="text-white/50 text-sm ml-3">— {sec.class_teacher.full_name}</span>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => { setEditingSection(sec); setSectionForm({ name: sec.name, class_teacher_id: sec.class_teacher_id || "" }); }} className="text-[#3BB4E5] hover:text-blue-300 text-xs transition">Edit</button>
                    <button onClick={() => handleDeleteSection(sec.id)} className="text-red-400/70 hover:text-red-400 text-xs transition">Delete</button>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-white/10 pt-4 space-y-3">
              <h3 className="text-sm font-semibold text-white/60">{editingSection ? "Edit Section" : "New Section"}</h3>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Section Name *</label>
                <input value={sectionForm.name} onChange={e => setSectionForm({ ...sectionForm, name: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="A, B, Blue…" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Class Teacher</label>
                <CustomSelect value={sectionForm.class_teacher_id} onChange={v => setSectionForm({ ...sectionForm, class_teacher_id: v })} options={teacherOptions} placeholder="None" />
              </div>
              <div className="flex gap-2">
                <button onClick={handleSaveSection} className="flex-1 py-2.5 rounded-xl font-semibold text-[#050816] text-sm hover:opacity-90 transition" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
                  {editingSection ? "Update" : "Add Section"}
                </button>
                <button onClick={() => { setEditingSection(null); setSectionForm({ name: "", class_teacher_id: "" }); }} className="px-4 py-2.5 rounded-xl border border-white/10 text-white/60 text-sm hover:bg-white/5 transition">
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
