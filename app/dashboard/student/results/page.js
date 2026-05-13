"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";

const GRADE = (marks, full) => {
  const pct = (marks / full) * 100;
  if (pct >= 90) return { g: "A+", c: "#10b981" };
  if (pct >= 80) return { g: "A",  c: "#3BB4E5" };
  if (pct >= 70) return { g: "B",  c: "#D4AF37" };
  if (pct >= 60) return { g: "C",  c: "#E8743D" };
  if (pct >= 50) return { g: "D",  c: "#B87333" };
  return { g: "F", c: "#ef4444" };
};

export default function StudentResults() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [error, setError] = useState(null);

  const init = useCallback(async () => {
    if(!user) return;
    setLoading(true);
    try {
      const { data, error: e } = await supabase
        .from("results")
        .select("exam_id,exams(id,name,academic_year,exam_type)")
        .eq("student_id",user.id);
      if(e) throw e;
      const seen=new Set();
      const uniqueExams=[];
      (data||[]).forEach(r=>{ if(!seen.has(r.exam_id)){ seen.add(r.exam_id); uniqueExams.push(r.exams); } });
      setExams(uniqueExams.filter(Boolean));
    } catch(e){ setError(e.message); }
    finally{ setLoading(false); }
  },[user]);

  useEffect(()=>{ init(); },[init]);

  useEffect(()=>{
    if(!selectedExam||!user) return;
    setResultsLoading(true);
    supabase.from("results").select("*,subjects(name,full_marks,pass_marks)").eq("exam_id",selectedExam).eq("student_id",user.id)
      .then(({ data, error: e }) => {
        if(e) setError(e.message);
        else setResults(data||[]);
        setResultsLoading(false);
      });
  },[selectedExam, user]);

  const totalMarks = results.reduce((s,r)=>s+parseFloat(r.marks||0),0);
  const totalFull  = results.reduce((s,r)=>s+(r.subjects?.full_marks||100),0);
  const passed     = results.every(r=>parseFloat(r.marks||0)>=(r.subjects?.pass_marks||40));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">My Results</h1>
        <p className="text-white/40 text-sm mt-1">View your exam performance</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      <div className="w-full max-w-sm">
        <CustomSelect value={selectedExam} onChange={setSelectedExam}
          options={[{ value: "", label: loading ? "Loading…" : exams.length === 0 ? "No results yet" : "— Select an Exam —" },
            ...exams.map(e => ({ value: e.id, label: `${e.name} · ${e.academic_year}` }))]}
          placeholder="— Select an Exam —" />
      </div>

      {selectedExam && results.length>0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <p className="text-white/40 text-xs mb-1">Total Marks</p>
            <p className="text-2xl font-bold font-mono text-white">{totalMarks.toFixed(0)}<span className="text-white/30 text-sm">/{totalFull}</span></p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <p className="text-white/40 text-xs mb-1">Percentage</p>
            <p className="text-2xl font-bold font-mono text-white">{((totalMarks/totalFull)*100).toFixed(1)}%</p>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <p className="text-white/40 text-xs mb-1">Overall</p>
            <p className={`text-2xl font-bold font-mono ${passed?"text-green-400":"text-red-400"}`}>{passed?"Pass":"Fail"}</p>
          </div>
        </div>
      )}

      {!selectedExam && !loading && (
        <div className="py-20 text-center text-white/30">
          <p className="text-5xl mb-4">📊</p>
          {exams.length===0 ? <p>No results published yet</p> : <p>Select an exam to view your results</p>}
        </div>
      )}

      {selectedExam && (
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left px-5 py-3 text-white/40 font-medium">Subject</th>
                  <th className="text-left px-5 py-3 text-white/40 font-medium">Marks</th>
                  <th className="text-left px-5 py-3 text-white/40 font-medium">%</th>
                  <th className="text-left px-5 py-3 text-white/40 font-medium">Grade</th>
                  <th className="text-left px-5 py-3 text-white/40 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {resultsLoading ? (
                  [...Array(5)].map((_,i)=><tr key={i}><td colSpan={5} className="px-5 py-3"><div className="h-4 bg-white/5 rounded animate-pulse"/></td></tr>)
                ) : results.length===0 ? (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-white/30">No results for this exam</td></tr>
                ) : results.map((r)=>{
                  const full=r.subjects?.full_marks||100;
                  const pass=r.subjects?.pass_marks||40;
                  const { g, c }=GRADE(r.marks,full);
                  const passed=parseFloat(r.marks)>=pass;
                  return (
                    <tr key={r.id} className="hover:bg-white/5 transition">
                      <td className="px-5 py-3 text-white font-medium">{r.subjects?.name||"—"}</td>
                      <td className="px-5 py-3 font-mono text-white">{r.marks}<span className="text-white/30 text-xs">/{full}</span></td>
                      <td className="px-5 py-3 font-mono text-white/70">{((r.marks/full)*100).toFixed(1)}%</td>
                      <td className="px-5 py-3"><span className="font-bold font-mono" style={{color:c}}>{g}</span></td>
                      <td className="px-5 py-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full ${passed?"bg-green-500/20 text-green-400":"bg-red-500/20 text-red-400"}`}>{passed?"Pass":"Fail"}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
