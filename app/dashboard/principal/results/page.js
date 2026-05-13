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

export default function PrincipalResults() {
  const { user } = useAuth();
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resultsLoading, setResultsLoading] = useState(false);
  const [institution, setInstitution] = useState(null);
  const [error, setError] = useState(null);

  const init = useCallback(async () => {
    if (!user) return;
    try {
      const { data: profile } = await supabase.from("profiles").select("primary_institution").eq("id", user.id).single();
      setInstitution(profile?.primary_institution);
      const { data: examData, error: ee } = await supabase
        .from("exams")
        .select("id,name,exam_type,academic_year,classes(name)")
        .eq("institution_id", profile?.primary_institution)
        .order("created_at", { ascending: false });
      if (ee) throw ee;
      setExams(examData || []);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [user]);

  useEffect(() => { init(); }, [init]);

  useEffect(() => {
    if (!selectedExam) { setResults([]); return; }
    setResultsLoading(true);
    supabase
      .from("results")
      .select("*,profiles(full_name,student_id),subjects(name,full_marks,pass_marks)")
      .eq("exam_id", selectedExam)
      .order("profiles(full_name)")
      .then(({ data, error: re }) => {
        if (re) setError(re.message);
        else setResults(data || []);
        setResultsLoading(false);
      });
  }, [selectedExam]);

  const selectedExamData = exams.find(e => e.id === selectedExam);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Results</h1>
        <p className="text-white/40 text-sm mt-1">View exam results for your institution</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      <div className="flex flex-wrap gap-3 items-center">
        <div className="min-w-[260px]">
          <CustomSelect value={selectedExam} onChange={setSelectedExam}
            options={[{ value: "", label: loading ? "Loading…" : "— Select an Exam —" },
              ...exams.map(e => ({ value: e.id, label: `${e.name} (${e.classes?.name || "All"}) · ${e.academic_year}` }))]} />
        </div>
      </div>

      {!selectedExam && (
        <div className="py-20 text-center text-white/30">
          <p className="text-5xl mb-4">📊</p>
          <p>Select an exam above to view results</p>
        </div>
      )}

      {selectedExam && (
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 border-b border-white/5">
            <h2 className="text-white font-semibold">{selectedExamData?.name}</h2>
            <p className="text-white/40 text-xs mt-0.5">{results.length} results</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="text-left px-5 py-3 text-white/40 font-medium">Student</th>
                  <th className="text-left px-5 py-3 text-white/40 font-medium">Subject</th>
                  <th className="text-left px-5 py-3 text-white/40 font-medium">Marks</th>
                  <th className="text-left px-5 py-3 text-white/40 font-medium">Grade</th>
                  <th className="text-left px-5 py-3 text-white/40 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {resultsLoading ? (
                  [...Array(6)].map((_, i) => <tr key={i}><td colSpan={5} className="px-5 py-3"><div className="h-4 bg-white/5 rounded animate-pulse" /></td></tr>)
                ) : results.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-10 text-center text-white/30">No results entered yet</td></tr>
                ) : results.map((r) => {
                  const { g, c } = GRADE(r.marks, r.subjects?.full_marks || 100);
                  const passed = r.marks >= (r.subjects?.pass_marks || 40);
                  return (
                    <tr key={r.id} className="hover:bg-white/5 transition">
                      <td className="px-5 py-3">
                        <p className="text-white">{r.profiles?.full_name || "—"}</p>
                        <p className="text-white/40 text-xs font-mono">{r.profiles?.student_id || ""}</p>
                      </td>
                      <td className="px-5 py-3 text-white/70">{r.subjects?.name || "—"}</td>
                      <td className="px-5 py-3">
                        <span className="text-white font-mono font-bold">{r.marks}</span>
                        <span className="text-white/30 font-mono text-xs"> /{r.subjects?.full_marks || 100}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className="text-sm font-bold font-mono" style={{ color: c }}>{g}</span>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`text-xs px-2.5 py-1 rounded-full ${passed ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
                          {passed ? "Pass" : "Fail"}
                        </span>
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
