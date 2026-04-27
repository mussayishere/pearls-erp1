"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function AssignClasses() {
  const [assignments, setAssignments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSection, setSelectedSection] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [academicYear, setAcademicYear] = useState("2025-2026");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetchInitialData();
    fetchAssignments();
  }, []);

  async function fetchInitialData() {
    // Fetch institutions
    const { data: insts } = await supabase.from("institutions").select("*");
    setInstitutions(insts || []);

    // Fetch teachers
    const { data: teachs } = await supabase.from("profiles").select("id, full_name").eq("role", "teacher");
    setTeachers(teachs || []);
  }

  async function fetchClassesByInstitution(instId) {
    if (!instId) {
      setClasses([]);
      setSections([]);
      return;
    }
    const { data } = await supabase.from("classes").select("id, name").eq("institution_id", instId);
    setClasses(data || []);
    setSections([]); // reset sections when institution changes
    setSelectedClass("");
    setSelectedSection("");
  }

  async function fetchSectionsByClass(classId) {
    if (!classId) {
      setSections([]);
      return;
    }
    const { data } = await supabase.from("sections").select("id, name").eq("class_id", classId);
    setSections(data || []);
  }

  async function fetchAssignments() {
    const { data } = await supabase
      .from("class_teacher_assignments")
      .select("*, class:classes(name), section:sections(name), teacher:profiles(full_name)");
    setAssignments(data || []);
  }

  async function handleAssign(e) {
    e.preventDefault();
    setMessage("");
    if (!selectedClass || !selectedSection || !selectedTeacher) {
      setMessage("Please fill all fields.");
      return;
    }
    const { error } = await supabase.from("class_teacher_assignments").insert({
      class_id: selectedClass,
      section_id: selectedSection,
      teacher_id: selectedTeacher,
      academic_year: academicYear,
    });
    if (error) {
      setMessage("Error: " + error.message);
    } else {
      setMessage("Assignment saved!");
      // Reset form
      setSelectedClass("");
      setSelectedSection("");
      setSelectedTeacher("");
      fetchAssignments();
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">Class-Teacher Assignments</h1>
      <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-6 mb-6">
        <form onSubmit={handleAssign} className="space-y-4">
          <div>
            <label className="text-gold-200 text-sm">Institution</label>
            <select onChange={(e) => fetchClassesByInstitution(e.target.value)} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1">
              <option value="">-- Choose Institution --</option>
              {institutions.map(inst => <option key={inst.id} value={inst.id}>{inst.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-gold-200 text-sm">Class</label>
            <select
              value={selectedClass}
              onChange={(e) => {
                setSelectedClass(e.target.value);
                fetchSectionsByClass(e.target.value);
              }}
              className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
            >
              <option value="">-- Select Class --</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-gold-200 text-sm">Section</label>
            <select value={selectedSection} onChange={(e) => setSelectedSection(e.target.value)} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1">
              <option value="">-- Select Section --</option>
              {sections.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-gold-200 text-sm">Teacher</label>
            <select value={selectedTeacher} onChange={(e) => setSelectedTeacher(e.target.value)} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1">
              <option value="">-- Choose Teacher --</option>
              {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
            </select>
          </div>
          <button type="submit" className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold">Assign</button>
        </form>
        {message && <div className="mt-4 text-sm text-gold-400">{message}</div>}
      </div>

      <div className="bg-royal-900/30 border border-white/10 rounded-2xl p-6">
        <h2 className="text-gold-400 font-semibold mb-4">Current Assignments</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">Class</th>
              <th className="py-3 px-4">Section</th>
              <th className="py-3 px-4">Teacher</th>
              <th className="py-3 px-4">Year</th>
            </tr>
          </thead>
          <tbody>
            {assignments.map((a) => (
              <tr key={a.id} className="border-b border-white/5">
                <td className="py-3 px-4 text-white">{a.class?.name}</td>
                <td className="py-3 px-4 text-gold-200/80">{a.section?.name}</td>
                <td className="py-3 px-4 text-gold-200/80">{a.teacher?.full_name}</td>
                <td className="py-3 px-4 text-gold-200/80">{a.academic_year}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}