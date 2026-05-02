"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function PrincipalTeachers() {
  const { user, profile } = useAuth();
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!user || !profile) return;
    fetchTeachers();
  }, [user, profile]);

  async function fetchTeachers() {
    setLoading(true);
    setError("");
    try {
      let query = supabase
        .from("profiles")
        .select("id, full_name, email, institution:primary_institution(name)")
        .eq("role", "teacher");
      if (profile?.primary_institution) {
        query = query.eq("primary_institution", profile.primary_institution);
      }
      const { data, error: err } = await query.order("full_name");
      if (err) throw err;
      setTeachers(data || []);
    } catch (err) {
      setError("Could not load teachers: " + err.message);
    } finally {
      setLoading(false);
    }
  }

  const filtered = teachers.filter(
    (t) =>
      !search ||
      t.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      t.email?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <div className="text-gold-200/60 p-6">Loading teachers…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">Teachers</h1>

      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">{error}</div>
      )}

      <div className="mb-4">
        <input
          type="text"
          placeholder="Search by name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 text-sm w-64"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">#</th>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Institution</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="py-10 text-center text-gold-200/40">No teachers found.</td>
              </tr>
            )}
            {filtered.map((t, i) => (
              <tr key={t.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-3 px-4 text-gold-200/40">{i + 1}</td>
                <td className="py-3 px-4 text-white">{t.full_name || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{t.email || "—"}</td>
                <td className="py-3 px-4 text-gold-200/80">{t.institution?.name || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
