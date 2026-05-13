"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

export default function AdminSubjects() {
  const { profile } = useAuth();
  const [subjects, setSubjects]   = useState([]);
  const [classes, setClasses]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [showForm, setShowForm]   = useState(false);
  const [saving, setSaving]       = useState(false);
  const [editId, setEditId]       = useState(null);
  const [classFilter, setClassFilter] = useState("");
  const [form, setForm] = useState({ class_id: "", name: "", code: "", full_marks: "100", pass_marks: "40", is_active: true });
  const instId = profile?.primary_institution;
  const loadRef = useRef(null);

  const load = useCallback(async () => {
    if (!instId) return;
    setLoading(true); setError(null);
    try {
      const [{ data: cls }, { data: subs, error: se }] = await Promise.all([
        supabase.from("classes").select("id,name").eq("institution_id", instId).order("name"),
        supabase.from("subjects").select("*,classes(name)").eq("institution_id", instId).order("name"),
      ]);
      if (se) throw se;
      setClasses(cls || []);
      setSubjects(subs || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [instId]);

  loadRef.current = load;

  useEffect(() => { load(); }, [load]);

  // Realtime
  useEffect(() => {
    if (!instId) return;
    const channel = supabase.channel("subjects-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "subjects" }, () => loadRef.current?.())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [instId]);

  function openAdd() { setForm({ class_id: "", name: "", code: "", full_marks: "100", pass_marks: "40", is_active: true }); setEditId(null); setShowForm(true); }
  function openEdit(s) { setForm({ class_id: s.class_id || "", name: s.name, code: s.code || "", full_marks: String(s.full_marks), pass_marks: String(s.pass_marks), is_active: s.is_active }); setEditId(s.id); setShowForm(true); }

  async function save() {
    if (!form.name) { setError("Subject name is required."); return; }
    setSaving(true); setError(null);
    try {
      const payload = { institution_id: instId, class_id: form.class_id || null, name: form.name, code: form.code || null, full_marks: parseInt(form.full_marks) || 100, pass_marks: parseInt(form.pass_marks) || 40, is_active: form.is_active };
      const { error: e } = editId
        ? await supabase.from("subjects").update(payload).eq("id", editId)
        : await supabase.from("subjects").insert(payload);
      if (e) throw e;
      setShowForm(false); load();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function deleteSubject(id) {
    if (!confirm("Delete this subject? Results linked to it may be affected.")) return;
    await supabase.from("subjects").delete().eq("id", id);
    load();
  }

  const filtered = classFilter ? subjects.filter(s => s.class_id === classFilter) : subjects;
  const classOptions = [{ value: "", label: "All Classes" }, ...classes.map(c => ({ value: c.id, label: c.name }))];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Subjects</h1>
          <p className="text-white/40 text-sm mt-1">{subjects.length} subjects defined</p>
        </div>
        <button onClick={openAdd} className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition">
          + Add Subject
        </button>
      </div>

      {error && !showForm && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      <div className="w-52">
        <CustomSelect value={classFilter} onChange={setClassFilter} options={classOptions} placeholder="All Classes" />
      </div>

      {showForm && (
        <Modal onClose={() => { setShowForm(false); setError(null); }} maxWidth="max-w-md">
          <div className="space-y-4">
            <h2 className="text-white font-semibold text-lg">{editId ? "Edit" : "Add"} Subject</h2>
            {error && <p className="text-red-400 text-sm bg-red-500/10 rounded-lg p-3">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-white/40 text-xs mb-1 block">Subject Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="e.g. Mathematics" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Subject Code</label>
                <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="e.g. MATH-5" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Class</label>
                <CustomSelect value={form.class_id} onChange={v => setForm(f => ({ ...f, class_id: v }))} options={classOptions} placeholder="All Classes" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Full Marks</label>
                <input type="number" value={form.full_marks} onChange={e => setForm(f => ({ ...f, full_marks: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Pass Marks</label>
                <input type="number" value={form.pass_marks} onChange={e => setForm(f => ({ ...f, pass_marks: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={save} disabled={saving} className="w-full py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium hover:bg-gold-500/30 disabled:opacity-50 transition">
                {saving ? "Saving…" : "Save Subject"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <div key={i} className="h-28 bg-white/5 rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center text-white/30">
          <p className="text-5xl mb-4">📚</p>
          <p>No subjects yet — add your first subject</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <div key={s.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all group">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-white font-semibold">{s.name}</h3>
                  <p className="text-white/40 text-xs mt-1">{s.classes?.name || "All Classes"}{s.code ? ` · ${s.code}` : ""}</p>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition">
                  <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/50 hover:text-white text-xs transition">Edit</button>
                  <button onClick={() => deleteSubject(s.id)} className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs transition">Del</button>
                </div>
              </div>
              <div className="flex items-center gap-3 mt-3">
                <div className="flex-1 bg-white/5 rounded-lg p-2 text-center">
                  <p className="text-white font-mono font-bold">{s.full_marks}</p>
                  <p className="text-white/40 text-xs">Full</p>
                </div>
                <div className="flex-1 bg-white/5 rounded-lg p-2 text-center">
                  <p className="text-white font-mono font-bold">{s.pass_marks}</p>
                  <p className="text-white/40 text-xs">Pass</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${s.is_active ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
                  {s.is_active ? "Active" : "Off"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
