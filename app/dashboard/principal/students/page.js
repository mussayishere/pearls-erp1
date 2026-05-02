"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function PrincipalStudents() {
  const { user, profile } = useAuth();
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user || !profile) return;
    fetchStudents();
  }, [user, profile]);

  async function fetchStudents() {
    setLoading(true);
    setError("");
    try {
      let query = supabase
        .from("profiles")
        .select(`
          id, full_name, email,
          institution:primary_institution(name),
          enrollments:student_enrollments(
            section:sections(name, class:classes(name))
          )
        `)
        .eq("role", "student");
      if (profile?.primary_institution) {
        query = query.eq("primary_institution", profile.primary_institution);
      }
      const { data, error: err } = await query.order("full_name");
      if (err) throw err;
      setStudents(data || []);
    } catch (err) {
      setError("Could not load students: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const getClass = (s) => {
    const enroll = s.enrollments?.[0];
    if (!enroll?.section) return "—";
    return `${enroll.section.class?.name || ""} - ${enroll.section.name}`;
  };

  const filtered = students.filter(
    (s) =>
      !search ||
      s.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      s.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="text-gold-200/60 p-6">Loading students…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">Students</h1>

      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{error}</div>
      )}

      <div className="mb-4 flex items-center gap-3">
        <input
          type="text"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 text-sm w-64"
        />
        <span className="text-gold-200/40 text-sm">{filtered.length} student{filtered.length !== 1 ? "s" : ""}</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">#</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Class / Section</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="py-10 text-center text-gold-200/40">No students found.</td>
              </tr>
            )}
            {filtered.map((s, i) => (
              <tr key={s.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-3 px-4 text-gold-200/40">{i + 1}</td>
                <td className="py-3 px-4 text-white">{s.full_name || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{s.email || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{getClass(s)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
