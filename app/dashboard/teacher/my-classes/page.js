"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function TeacherMyClasses() {
  const { user } = useAuth();
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState({});

  useEffect(() => {
    if (!user) return;
    fetchSections();
  }, [user]);

  async function fetchSections() {
    setLoading(true);
    setError("");
    try {
      const { data, error: secErr } = await supabase
        .from("sections")
        .select("id, name, class:classes(name, institution:institutions(name))")
        .eq("class_teacher_id", user.id)
        .order("name");
      if (secErr) throw secErr;

      const withStudents = await Promise.all(
        (data || []).map(async (sec) => {
          const { data: enrolls } = await supabase
            .from("student_enrollments")
            .select("student:profiles(id, full_name)")
            .eq("section_id", sec.id)
            .order("student(full_name)");
          return { ...sec, students: (enrolls || []).map((e) => e.student).filter(Boolean) };
        })
      );
      setSections(withStudents);
    } catch (err) {
      setError("Could not load classes: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const toggle = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  if (loading) return <div className="text-gold-200/60 p-6">Loading classes…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">My Classes</h1>

      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{error}</div>
      )}

      {sections.length === 0 ? (
        <div className="bg-royal-900/20 border border-white/10 rounded-2xl p-10 text-center">
          <p className="text-gold-200/40">No sections assigned to you yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {sections.map((sec) => (
            <div key={sec.id} className="bg-royal-900/20 border border-white/10 rounded-2xl overflow-hidden">
              <button
                onClick={() => toggle(sec.id)}
                className="w-full flex items-center justify-between px-5 py-4 hover:bg-white/5 transition"
              >
                <div className="text-left">
                  <p className="text-white font-semibold">
                    {sec.class?.name} — Section {sec.name}
                  </p>
                  <p className="text-gold-200/50 text-xs mt-0.5">
                    {sec.class?.institution?.name} &nbsp;·&nbsp; {sec.students.length} students
                  </p>
                </div>
                <svg
                  className={`w-5 h-5 text-gold-400 transition-transform ${expanded[sec.id] ? "rotate-180" : ""}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {expanded[sec.id] && (
                <div className="border-t border-white/10 px-5 py-3">
                  {sec.students.length === 0 ? (
                    <p className="text-gold-200/40 text-sm py-2">No students enrolled.</p>
                  ) : (
                    <ul className="divide-y divide-white/5">
                      {sec.students.map((s, i) => (
                        <li key={s.id} className="py-2 flex items-center gap-3">
                          <span className="text-gold-200/40 text-xs w-6">{i + 1}.</span>
                          <span className="text-white text-sm">{s.full_name}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
