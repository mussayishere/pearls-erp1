"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Modal from "@/components/Modal";
import CustomSelect from "@/components/CustomSelect";
import { useToast } from "@/contexts/ToastContext";

export default function TeacherNotes() {
  const { user } = useAuth();
  const toast = useToast();
  const [notes, setNotes] = useState([]);
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ section_id: "", subject_id: "", title: "", body: "", is_published: true });

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [{ data: assignments }, { data: myNotes, error: ne }] = await Promise.all([
        supabase.from("teacher_section_assignments").select("section_id,subject_id,sections(id,name,classes(name)),subjects(id,name)").eq("teacher_id", user.id),
        supabase.from("notes").select("*,sections(name,classes(name)),subjects(name)").eq("teacher_id", user.id).order("created_at", { ascending: false }),
      ]);
      if (ne) throw ne;

      const uniqueSections = [], uniqueSubjects = [], seenSec = new Set(), seenSub = new Set();
      (assignments || []).forEach(a => {
        if (a.section_id && !seenSec.has(a.section_id)) { seenSec.add(a.section_id); uniqueSections.push(a.sections); }
        if (a.subject_id && !seenSub.has(a.subject_id)) { seenSub.add(a.subject_id); uniqueSubjects.push(a.subjects); }
      });
      setSections(uniqueSections.filter(Boolean));
      setSubjects(uniqueSubjects.filter(Boolean));
      setNotes(myNotes || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  async function save() {
    if (!form.title || !form.body) { toast.error("Title and body are required."); return; }
    setSaving(true);
    try {
      const { error: e } = await supabase.from("notes").insert({
        teacher_id: user.id, section_id: form.section_id || null,
        subject_id: form.subject_id || null, title: form.title,
        body: form.body, is_published: form.is_published,
      });
      if (e) throw e;
      toast.success("Note posted.");
      setShowForm(false);
      setForm({ section_id: "", subject_id: "", title: "", body: "", is_published: true });
      load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  async function deleteNote(id) {
    if (!confirm("Delete this note?")) return;
    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Deleted."); load(); }
  }

  async function togglePublish(id, current) {
    const { error } = await supabase.from("notes").update({ is_published: !current }).eq("id", id);
    if (error) toast.error(error.message);
    else load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Class Notes</h1>
          <p className="text-white/40 text-sm mt-1">Share study materials with your students</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition">+ Post Note</button>
      </div>

      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <h2 className="text-white font-semibold text-lg mb-4">Post Note / Study Material</h2>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/40 text-xs mb-1 block">Section</label>
                <CustomSelect value={form.section_id} onChange={v => setForm(f => ({ ...f, section_id: v }))}
                  options={[{ value: "", label: "All Sections" }, ...sections.map(s => ({ value: s.id, label: `${s.classes?.name} — ${s.name}` }))]} />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Subject</label>
                <CustomSelect value={form.subject_id} onChange={v => setForm(f => ({ ...f, subject_id: v }))}
                  options={[{ value: "", label: "General" }, ...subjects.map(s => ({ value: s.id, label: s.name }))]} />
              </div>
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block">Title *</label>
              <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" placeholder="Note title" />
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block">Content *</label>
              <textarea value={form.body} onChange={e => setForm(f => ({ ...f, body: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none resize-none" rows={5} placeholder="Write your note here…" />
            </div>
            <div className="flex items-center gap-3">
              <input type="checkbox" id="pub" checked={form.is_published} onChange={e => setForm(f => ({ ...f, is_published: e.target.checked }))} className="w-4 h-4 rounded" />
              <label htmlFor="pub" className="text-white/60 text-sm">Publish immediately (visible to students)</label>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/60 text-sm hover:bg-white/5 transition">Cancel</button>
              <button onClick={save} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium disabled:opacity-50 transition">{saving ? "Posting…" : "Post Note"}</button>
            </div>
          </div>
        </Modal>
      )}

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-28 bg-white/5 rounded-2xl animate-pulse" />)}</div>
      ) : notes.length === 0 ? (
        <div className="py-20 text-center text-white/30"><p className="text-5xl mb-4">📚</p><p>No notes posted yet</p></div>
      ) : (
        <div className="space-y-3">
          {notes.map((n) => (
            <div key={n.id} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all group">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    {n.sections && <span className="text-xs bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full">{n.sections.classes?.name} · {n.sections.name}</span>}
                    {n.subjects && <span className="text-xs bg-gold-500/10 text-gold-400 px-2 py-0.5 rounded-full">{n.subjects.name}</span>}
                    <span className="text-white/30 text-xs">{new Date(n.created_at).toLocaleDateString("en-PK")}</span>
                  </div>
                  <h3 className="text-white font-semibold">{n.title}</h3>
                  <p className="text-white/50 text-sm mt-1 line-clamp-3">{n.body}</p>
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition shrink-0">
                  <button onClick={() => togglePublish(n.id, n.is_published)} className={`text-xs px-2.5 py-1 rounded-full border transition ${n.is_published ? "bg-green-500/20 border-green-500/30 text-green-400" : "bg-white/5 border-white/10 text-white/40"}`}>
                    {n.is_published ? "Live" : "Draft"}
                  </button>
                  <button onClick={() => deleteNote(n.id)} className="text-xs px-2.5 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition">Del</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
