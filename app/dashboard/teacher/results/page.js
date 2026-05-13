"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";

export default function TeacherResults() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedExam, setSelectedExam] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [marks, setMarks] = useState({});
  const [existingResults, setExistingResults] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [institution, setInstitution] = useState(null);

  const init = useCallback(async () => {
    if(!user) return;
    setLoading(true);
    try {
      const { data: profile } = await supabase.from("profiles").select("primary_institution").eq("id",user.id).single();
      setInstitution(profile?.primary_institution);

      const [{ data: examData }, { data: assignments }] = await Promise.all([
        supabase.from("exams").select("id,name,exam_type,academic_year,classes(name)").eq("institution_id",profile?.primary_institution).order("created_at",{ascending:false}),
        supabase.from("teacher_section_assignments").select("section_id,subject_id,subjects(id,name,full_marks,pass_marks),sections(id,name,class_id,classes(name))").eq("teacher_id",user.id),
      ]);

      setExams(examData||[]);
      const uniqueSubjects=[];
      const seen=new Set();
      (assignments||[]).forEach(a=>{
        if(a.subject_id&&!seen.has(a.subject_id)){ seen.add(a.subject_id); uniqueSubjects.push(a.subjects); }
      });
      setSubjects(uniqueSubjects);
    } catch(e){ setError(e.message); }
    finally{ setLoading(false); }
  },[user]);

  useEffect(()=>{ init(); },[init]);

  useEffect(()=>{
    if(!selectedExam||!selectedSubject) return;
    loadStudents();
  },[selectedExam, selectedSubject]);

  async function loadStudents() {
    setError(null);
    try {
      const exam = exams.find(e=>e.id===selectedExam);
      if(!exam) return;

      const { data: assignments } = await supabase
        .from("teacher_section_assignments")
        .select("section_id")
        .eq("teacher_id",user.id)
        .eq("subject_id",selectedSubject);

      const sectionIds=(assignments||[]).map(a=>a.section_id);
      if(sectionIds.length===0){ setStudents([]); return; }

      const { data: enrollments } = await supabase
        .from("student_enrollments")
        .select("student_id,profiles(id,full_name,student_id)")
        .in("section_id",sectionIds)
        .eq("is_active",true);

      const studentList=(enrollments||[]).map(e=>e.profiles).filter(Boolean);
      setStudents(studentList);

      const { data: existing } = await supabase
        .from("results")
        .select("student_id,marks")
        .eq("exam_id",selectedExam)
        .eq("subject_id",selectedSubject)
        .in("student_id",studentList.map(s=>s.id));

      const existMap={};
      (existing||[]).forEach(r=>{ existMap[r.student_id]=r.marks; });
      setExistingResults(existMap);
      const marksMap={};
      studentList.forEach(s=>{ marksMap[s.id]=existMap[s.id]!==undefined ? String(existMap[s.id]) : ""; });
      setMarks(marksMap);
    } catch(e){ setError(e.message); }
  }

  async function saveResults() {
    if(!selectedExam||!selectedSubject){ setError("Select exam and subject."); return; }
    setSaving(true); setError(null); setSuccess(false);
    try {
      const subject = subjects.find(s=>s.id===selectedSubject);
      const upserts=Object.entries(marks)
        .filter(([,v])=>v!=="")
        .map(([studentId,m])=>{
          const numMarks=parseFloat(m);
          const pct=(numMarks/(subject?.full_marks||100))*100;
          let grade="F";
          if(pct>=90) grade="A+"; else if(pct>=80) grade="A"; else if(pct>=70) grade="B"; else if(pct>=60) grade="C"; else if(pct>=50) grade="D";
          return { exam_id:selectedExam, student_id:studentId, subject_id:selectedSubject, marks:numMarks, grade, entered_by:user.id };
        });
      if(upserts.length===0){ setError("No marks entered."); setSaving(false); return; }
      const { error:e } = await supabase.from("results").upsert(upserts, { onConflict:"exam_id,student_id,subject_id" });
      if(e) throw e;
      setSuccess(true);
      setTimeout(()=>setSuccess(false),3000);
      loadStudents();
    } catch(e){ setError(e.message); }
    finally{ setSaving(false); }
  }

  const selectedSubjectData = subjects.find(s=>s.id===selectedSubject);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Enter Results</h1>
        <p className="text-white/40 text-sm mt-1">Enter marks for your assigned subjects</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}
      {success && <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-green-400 text-sm">Results saved successfully!</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-white/40 text-xs mb-1 block">Select Exam</label>
          <CustomSelect value={selectedExam} onChange={v=>{ setSelectedExam(v); setStudents([]); setMarks({}); }}
            options={[{ value: "", label: loading ? "Loading…" : "— Select Exam —" }, ...exams.map(e=>({ value: e.id, label: `${e.name} (${e.classes?.name||"All"}) · ${e.academic_year}` }))]} />
        </div>
        <div>
          <label className="text-white/40 text-xs mb-1 block">Select Subject</label>
          <CustomSelect value={selectedSubject} onChange={v=>{ setSelectedSubject(v); setStudents([]); setMarks({}); }}
            options={[{ value: "", label: "— Select Subject —" }, ...subjects.map(s=>({ value: s.id, label: `${s.name} (/${s.full_marks})` }))]} />
        </div>
      </div>

      {selectedExam && selectedSubject && (
        students.length===0 ? (
          <div className="py-16 text-center text-white/30">
            <p>No students found for the selected exam and subject</p>
            <p className="text-xs mt-2">Ensure teacher-section-subject assignments are configured</p>
          </div>
        ) : (
          <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
              <div>
                <h2 className="text-white font-semibold">Enter Marks</h2>
                <p className="text-white/40 text-xs">{students.length} students · Full marks: {selectedSubjectData?.full_marks||100} · Pass: {selectedSubjectData?.pass_marks||40}</p>
              </div>
              <button onClick={saveResults} disabled={saving} className="px-4 py-2 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium disabled:opacity-50 transition">
                {saving?"Saving…":"Save All"}
              </button>
            </div>
            <div className="divide-y divide-white/5">
              {students.map((student,i)=>{
                const m=marks[student.id]||"";
                const numM=parseFloat(m);
                const full=selectedSubjectData?.full_marks||100;
                const pass=selectedSubjectData?.pass_marks||40;
                const passed=!isNaN(numM)&&numM>=pass;
                const hasExisting=existingResults[student.id]!==undefined;
                return (
                  <div key={student.id} className="flex items-center gap-4 px-5 py-3 hover:bg-white/5 transition">
                    <span className="text-white/30 text-sm w-6 shrink-0">{i+1}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-medium truncate">{student.full_name}</p>
                      <p className="text-white/40 text-xs font-mono">{student.student_id||""}</p>
                    </div>
                    {hasExisting && <span className="text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full shrink-0">saved</span>}
                    <input
                      type="number" min="0" max={full}
                      value={m}
                      onChange={e=>setMarks(prev=>({...prev,[student.id]:e.target.value}))}
                      placeholder="—"
                      className="w-20 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white text-sm font-mono text-center focus:outline-none focus:border-gold-500/50"
                    />
                    <span className="text-white/30 text-sm w-4 shrink-0">/{full}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full w-12 text-center shrink-0 ${!m?"text-white/20 bg-white/5":passed?"bg-green-500/20 text-green-400":"bg-red-500/20 text-red-400"}`}>
                      {!m?"—":passed?"Pass":"Fail"}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="px-5 py-3 border-t border-white/5 flex justify-end">
              <button onClick={saveResults} disabled={saving} className="px-6 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium disabled:opacity-50 transition">
                {saving?"Saving…":"Save Results"}
              </button>
            </div>
          </div>
        )
      )}

      {!selectedExam && !selectedSubject && (
        <div className="py-20 text-center text-white/30">
          <p className="text-5xl mb-4">📝</p>
          <p>Select an exam and subject to enter marks</p>
        </div>
      )}
    </div>
  );
}
