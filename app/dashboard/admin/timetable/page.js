"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";
import { useToast } from "@/contexts/ToastContext";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const PERIODS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

export default function AdminTimetable() {
  const { user } = useAuth();
  const toast = useToast();
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [timetable, setTimetable] = useState([]);
  const [instId, setInstId] = useState(null);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [cell, setCell] = useState({ day: "", period: "" });
  const [form, setForm] = useState({ subject_id: "", teacher_id: "", start_time: "", end_time: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("primary_institution").eq("id", user.id).single().then(({ data }) => {
      setInstId(data?.primary_institution);
    });
  }, [user]);

  const load = useCallback(async (iid) => {
    if (!iid) return;
    setLoading(true);
    try {
      const [{ data: cls }, { data: subj }, { data: tchs }] = await Promise.all([
        supabase.from("classes").select("id,name,sections(id,name)").eq("institution_id", iid).order("name"),
        supabase.from("subjects").select("id,name").eq("institution_id", iid).order("name"),
        supabase.from("profiles").select("id,full_name").eq("role", "teacher").eq("primary_institution", iid).order("full_name"),
      ]);
      setClasses(cls || []);
      setSubjects(subj || []);
      setTeachers(tchs || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (instId) load(instId); }, [instId, load]);

  useEffect(() => {
    if (!selectedClass) { setSections([]); setSelectedSection(""); return; }
    const cls = classes.find(c => c.id === selectedClass);
    setSections(cls?.sections || []);
    setSelectedSection("");
  }, [selectedClass, classes]);

  useEffect(() => {
    if (!selectedSection) { setTimetable([]); return; }
    supabase.from("timetable_entries")
      .select("*,subjects(name),profiles(full_name)")
      .eq("section_id", selectedSection)
      .then(({ data }) => setTimetable(data || []));
  }, [selectedSection]);

  const getEntry = (day, period) => timetable.find(t => t.day === day && t.period === period);

  const openCell = (day, period) => {
    const existing = getEntry(day, period);
    setCell({ day, period });
    setForm({ subject_id: existing?.subject_id || "", teacher_id: existing?.teacher_id || "", start_time: existing?.start_time || "", end_time: existing?.end_time || "" });
    setShowModal(true);
  };

  async function save() {
    if (!form.subject_id) { toast.error("Subject required."); return; }
    setSaving(true);
    try {
      const existing = getEntry(cell.day, cell.period);
      if (existing) {
        const { error } = await supabase.from("timetable_entries").update({
          subject_id: form.subject_id, teacher_id: form.teacher_id || null,
          start_time: form.start_time || null, end_time: form.end_time || null,
        }).eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("timetable_entries").insert({
          section_id: selectedSection, day: cell.day, period: cell.period,
          subject_id: form.subject_id, teacher_id: form.teacher_id || null,
          start_time: form.start_time || null, end_time: form.end_time || null,
        });
        if (error) throw error;
      }
      toast.success("Timetable updated.");
      setShowModal(false);
      const { data } = await supabase.from("timetable_entries").select("*,subjects(name),profiles(full_name)").eq("section_id", selectedSection);
      setTimetable(data || []);
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  async function remove(day, period) {
    const existing = getEntry(day, period);
    if (!existing) return;
    const { error } = await supabase.from("timetable_entries").delete().eq("id", existing.id);
    if (error) toast.error(error.message);
    else {
      toast.success("Entry removed.");
      setTimetable(t => t.filter(x => x.id !== existing.id));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Timetable Editor</h1>
        <p className="text-white/40 text-sm mt-1">Build weekly timetables per class section</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="w-52">
          <CustomSelect value={selectedClass} onChange={setSelectedClass}
            options={[{ value: "", label: "Select Class…" }, ...classes.map(c => ({ value: c.id, label: c.name }))]} />
        </div>
        {sections.length > 0 && (
          <div className="w-40">
            <CustomSelect value={selectedSection} onChange={setSelectedSection}
              options={[{ value: "", label: "Select Section…" }, ...sections.map(s => ({ value: s.id, label: s.name }))]} />
          </div>
        )}
      </div>

      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <h2 className="text-white font-semibold text-lg mb-4">{cell.day} · {cell.period} Period</h2>
          <div className="space-y-3">
            <div>
              <label className="text-white/40 text-xs mb-1 block">Subject *</label>
              <CustomSelect value={form.subject_id} onChange={v => setForm(f => ({ ...f, subject_id: v }))} options={[{ value: "", label: "Select subject…" }, ...subjects.map(s => ({ value: s.id, label: s.name }))]} />
            </div>
            <div>
              <label className="text-white/40 text-xs mb-1 block">Teacher</label>
              <CustomSelect value={form.teacher_id} onChange={v => setForm(f => ({ ...f, teacher_id: v }))} options={[{ value: "", label: "No teacher assigned" }, ...teachers.map(t => ({ value: t.id, label: t.full_name }))]} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-white/40 text-xs mb-1 block">Start</label><input type="time" value={form.start_time} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" /></div>
              <div><label className="text-white/40 text-xs mb-1 block">End</label><input type="time" value={form.end_time} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" /></div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-white/10 text-white/60 text-sm">Cancel</button>
              <button onClick={save} disabled={saving} className="flex-1 py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium disabled:opacity-50 transition">
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {!selectedSection ? (
        <div className="bg-white/5 border border-white/10 rounded-2xl px-5 py-16 text-center text-white/30">
          Select a class and section above to view or edit the timetable.
        </div>
      ) : (
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs min-w-[600px]">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="px-3 py-3 text-white/40 font-medium text-left w-24">Period</th>
                  {DAYS.map(d => <th key={d} className="px-3 py-3 text-white/60 font-medium">{d}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {PERIODS.map(period => (
                  <tr key={period} className="hover:bg-white/[0.02]">
                    <td className="px-3 py-3 text-white/40 font-medium">{period}</td>
                    {DAYS.map(day => {
                      const entry = getEntry(day, period);
                      return (
                        <td key={day} className="px-2 py-2">
                          <div
                            onClick={() => openCell(day, period)}
                            className={`rounded-lg px-2 py-2 min-h-[52px] cursor-pointer border transition text-center ${entry ? "bg-blue-500/10 border-blue-500/20 hover:border-blue-400/40" : "border-white/5 hover:border-white/15 hover:bg-white/5"}`}
                          >
                            {entry ? (
                              <>
                                <p className="text-white font-medium text-xs truncate">{entry.subjects?.name}</p>
                                {entry.profiles?.full_name && <p className="text-white/40 text-[10px] truncate mt-0.5">{entry.profiles.full_name}</p>}
                                {entry.start_time && <p className="text-white/30 text-[10px]">{entry.start_time}–{entry.end_time}</p>}
                              </>
                            ) : (
                              <span className="text-white/15 text-[10px]">+ Add</span>
                            )}
                          </div>
                          {entry && (
                            <button onClick={() => remove(day, period)} className="w-full text-red-400/30 hover:text-red-400/60 text-[9px] mt-0.5 transition">Remove</button>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
