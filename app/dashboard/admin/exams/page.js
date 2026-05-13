"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

const EXAM_TYPES = ["unit_test","midterm","final","annual","class_test","other"];
const TYPE_LABELS = { unit_test:"Unit Test", midterm:"Midterm", final:"Final", annual:"Annual", class_test:"Class Test", other:"Other" };
const TYPE_COLORS = { unit_test:"#3BB4E5", midterm:"#D4AF37", final:"#E8743D", annual:"#2E7D5B", class_test:"#B87333", other:"#888" };

const CURRENT_YEAR = (() => { const y = new Date().getFullYear(); return `${y}-${y + 1}`; })();

export default function AdminExams() {
  const { profile } = useAuth();
  const [exams, setExams]       = useState([]);
  const [classes, setClasses]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving]     = useState(false);
  const [form, setForm] = useState({ class_id: "", name: "", exam_type: "midterm", academic_year: CURRENT_YEAR, start_date: "", end_date: "", total_marks: "100", is_published: false });
  const instId = profile?.primary_institution;
  const loadRef = useRef(null);

  const load = useCallback(async () => {
    if (!instId) return;
    setLoading(true); setError(null);
    try {
      const [{ data: cls }, { data: examData, error: ee }] = await Promise.all([
        supabase.from("classes").select("id,name").eq("institution_id", instId).order("name"),
        supabase.from("exams").select("*,classes(name)").eq("institution_id", instId).order("created_at", { ascending: false }),
      ]);
      if (ee) throw ee;
      setClasses(cls || []);
      setExams(examData || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [instId]);

  loadRef.current = load;

  useEffect(() => { load(); }, [load]);

  // Realtime
  useEffect(() => {
    if (!instId) return;
    const channel = supabase.channel("exams-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "exams" }, () => loadRef.current?.())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, [instId]);

  async function save() {
    if (!form.name || !form.exam_type) { setError("Name and exam type are required."); return; }
    setSaving(true); setError(null);
    try {
      const { error: e } = await supabase.from("exams").insert({
        institution_id: instId,
        class_id: form.class_id || null,
        name: form.name,
        exam_type: form.exam_type,
        academic_year: form.academic_year,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        total_marks: parseInt(form.total_marks) || 100,
        is_published: form.is_published,
      });
      if (e) throw e;
      setShowForm(false);
      setForm({ class_id: "", name: "", exam_type: "midterm", academic_year: CURRENT_YEAR, start_date: "", end_date: "", total_marks: "100", is_published: false });
      load();
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  }

  async function togglePublish(id, current) {
    await supabase.from("exams").update({ is_published: !current }).eq("id", id);
    load();
  }

  async function deleteExam(id) {
    if (!confirm("Delete this exam? All results linked to it will also be deleted.")) return;
    await supabase.from("exams").delete().eq("id", id);
    load();
  }

  const typeOptions  = EXAM_TYPES.map(t => ({ value: t, label: TYPE_LABELS[t] }));
  const classOptions = [{ value: "", label: "All Classes" }, ...classes.map(c => ({ value: c.id, label: c.name }))];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Exams</h1>
          <p className="text-white/40 text-sm mt-1">{exams.length} exams created</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition">
          + Create Exam
        </button>
      </div>

      {error && !showForm && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      {showForm && (
        <Modal onClose={() => { setShowForm(false); setError(null); }} maxWidth="max-w-lg">
          <div className="space-y-4">
            <h2 className="text-white font-semibold text-lg">Create Exam</h2>
            {error && <p className="text-red-400 text-sm bg-red-500/10 rounded-lg p-3">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-white/40 text-xs mb-1 block">Exam Name *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="e.g. First Term Exam 2025" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Exam Type *</label>
                <CustomSelect value={form.exam_type} onChange={v => setForm(f => ({ ...f, exam_type: v }))} options={typeOptions} />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Class (optional)</label>
                <CustomSelect value={form.class_id} onChange={v => setForm(f => ({ ...f, class_id: v }))} options={classOptions} placeholder="All Classes" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Start Date</label>
                <input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">End Date</label>
                <input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Total Marks</label>
                <input type="number" value={form.total_marks} onChange={e => setForm(f => ({ ...f, total_marks: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Academic Year</label>
                <input value={form.academic_year} onChange={e => setForm(f => ({ ...f, academic_year: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" />
              </div>
              <div className="col-span-2 flex items-center gap-3">
                <input type="checkbox" id="pub" checked={form.is_published} onChange={e => setForm(f => ({ ...f, is_published: e.target.checked }))} className="w-4 h-4 accent-[#D4AF37] rounded" />
                <label htmlFor="pub" className="text-white/60 text-sm">Publish immediately (visible to students)</label>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => { setShowForm(false); setError(null); }} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/60 text-sm hover:bg-white/5 transition">Cancel</button>
              <button onClick={save} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium hover:bg-gold-500/30 disabled:opacity-50 transition">
                {saving ? "Creating…" : "Create Exam"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {loading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-white/5 rounded-2xl animate-pulse" />)}</div>
      ) : exams.length === 0 ? (
        <div className="py-20 text-center text-white/30">
          <p className="text-5xl mb-4">📝</p>
          <p>No exams yet — create your first exam</p>
        </div>
      ) : (
        <div className="space-y-3">
          {exams.map((exam) => (
            <div key={exam.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs px-2.5 py-1 rounded-full font-medium" style={{ background: (TYPE_COLORS[exam.exam_type] || "#888") + "20", color: TYPE_COLORS[exam.exam_type] || "#888" }}>
                    {TYPE_LABELS[exam.exam_type] || exam.exam_type}
                  </span>
                  <div>
                    <h3 className="text-white font-semibold">{exam.name}</h3>
                    <p className="text-white/40 text-xs">{exam.classes?.name || "All Classes"} · {exam.academic_year} · {exam.total_marks} marks</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {exam.start_date && <span className="text-white/40 text-xs">{exam.start_date}{exam.end_date ? ` → ${exam.end_date}` : ""}</span>}
                  <button onClick={() => togglePublish(exam.id, exam.is_published)} className={`text-xs px-3 py-1 rounded-full border transition ${exam.is_published ? "bg-green-500/20 border-green-500/30 text-green-400" : "bg-white/5 border-white/10 text-white/40 hover:text-white/70"}`}>
                    {exam.is_published ? "Published" : "Publish"}
                  </button>
                  <button onClick={() => deleteExam(exam.id)} className="text-xs px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
