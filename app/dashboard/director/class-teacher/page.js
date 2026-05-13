"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";
import { useToast } from "@/contexts/ToastContext";

export default function ClassTeacherAssignments() {
  const toast = useToast();
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [instFilter, setInstFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: insts }, { data: cls }, { data: tchs }] = await Promise.all([
        supabase.from("institutions").select("id,name").eq("is_active", true),
        supabase.from("classes").select("*,sections(*),profiles!class_teacher_id(id,full_name),institutions(name)").order("name"),
        supabase.from("profiles").select("id,full_name,primary_institution").eq("role", "teacher").eq("is_active", true).order("full_name"),
      ]);
      setInstitutions(insts || []);
      setClasses(cls || []);
      setTeachers(tchs || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function assign(classId, teacherId) {
    setSaving(s => ({ ...s, [classId]: true }));
    const { error } = await supabase.from("classes").update({ class_teacher_id: teacherId || null }).eq("id", classId);
    if (error) toast.error(error.message);
    else toast.success("Class teacher updated.");
    setSaving(s => ({ ...s, [classId]: false }));
    load();
  }

  const filtered = classes.filter(c => !instFilter || c.institution_id === instFilter);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Class Teacher Assignments</h1>
        <p className="text-white/40 text-sm mt-1">Assign class teachers to each class</p>
      </div>

      <div className="w-52">
        <CustomSelect value={instFilter} onChange={setInstFilter} options={[{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))]} />
      </div>

      {loading ? (
        <div className="space-y-3 animate-pulse">{[...Array(5)].map((_, i) => <div key={i} className="h-16 bg-white/5 rounded-2xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="bg-white/5 border border-white/10 rounded-2xl px-5 py-10 text-center text-white/30">
          No classes found. Add classes from Admin dashboard.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(cls => {
            const instTeachers = teachers.filter(t => !instFilter || t.primary_institution === cls.institution_id);
            return (
              <div key={cls.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-white font-medium">{cls.name}</p>
                  <p className="text-white/40 text-xs mt-0.5">{cls.institutions?.name} · {cls.sections?.length || 0} sections</p>
                </div>
                <div className="w-full sm:w-64">
                  <CustomSelect
                    value={cls.class_teacher_id || ""}
                    onChange={v => assign(cls.id, v)}
                    disabled={saving[cls.id]}
                    options={[{ value: "", label: "No class teacher" }, ...instTeachers.map(t => ({ value: t.id, label: t.full_name }))]}
                  />
                </div>
                {saving[cls.id] && <div className="w-4 h-4 rounded-full border-2 border-t-transparent border-gold-400 animate-spin shrink-0" />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
