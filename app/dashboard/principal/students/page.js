"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";

const PAGE_SIZE = 25;

export default function PrincipalStudents() {
  const { profile } = useAuth();
  const [students, setStudents] = useState([]);
  const [total, setTotal]       = useState(0);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [search, setSearch]     = useState("");
  const [page, setPage]         = useState(0);
  const [classes, setClasses]   = useState([]);
  const [filterClass, setFilterClass] = useState("");

  const instId = profile?.primary_institution;

  useEffect(()=>{
    if (!instId) return;
    supabase.from("classes").select("id,name").eq("institution_id",instId).order("name")
      .then(({data})=>setClasses(data||[]));
  },[instId]);

  const fetchStudents = useCallback(async()=>{
    if (!instId) return;
    setLoading(true); setError("");
    const from = page * PAGE_SIZE;
    const to   = from + PAGE_SIZE - 1;

    let q = supabase.from("profiles")
      .select("id,full_name,email,created_at,student_enrollments(section:sections(id,name,class:classes(id,name)))",{count:"exact"})
      .eq("role","student")
      .eq("primary_institution",instId)
      .range(from,to)
      .order("full_name");

    if (search.trim()) {
      const t = `%${search.trim()}%`;
      q = q.or(`full_name.ilike.${t},email.ilike.${t}`);
    }

    const { data, count, error:err } = await q;
    if (err) { setError(err.message); setLoading(false); return; }

    let rows = data || [];

    if (filterClass) {
      rows = rows.filter(s=>s.student_enrollments?.some(e=>e.section?.class?.id===filterClass));
    }

    setStudents(rows);
    setTotal(count||0);
    setLoading(false);
  },[instId, page, search, filterClass]);

  useEffect(()=>{ fetchStudents(); },[fetchStudents]);

  const getClass = s => {
    const e = s.student_enrollments?.[0];
    if (!e?.section) return "—";
    return `${e.section.class?.name||""} – ${e.section.name}`;
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Students</h1>
        <p className="text-white/40 text-sm mt-0.5">{total.toLocaleString()} enrolled</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} placeholder="Search name or email…" className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40 w-56"/>
        <div className="w-48">
          <CustomSelect value={filterClass} onChange={v=>{setFilterClass(v);setPage(0);}}
            options={[{ value: "", label: "All Classes" }, ...classes.map(c=>({ value: c.id, label: c.name }))]} />
        </div>
        {(search||filterClass) && <button onClick={()=>{setSearch("");setFilterClass("");setPage(0);}} className="border border-white/10 text-white/50 hover:text-white px-3 py-2 rounded-xl text-sm transition">Reset</button>}
      </div>

      {/* Table */}
      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-white/40 text-xs uppercase">
                <th className="py-3 px-5">#</th>
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-5">Email</th>
                <th className="py-3 px-5">Class / Section</th>
                <th className="py-3 px-5">Enrolled</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-10 text-center text-white/30 text-sm">Loading…</td></tr>
              ) : students.length===0 ? (
                <tr><td colSpan={5} className="py-10 text-center text-white/30 text-sm">No students found.</td></tr>
              ) : students.map((s,i)=>(
                <tr key={s.id} className="border-b border-white/5 hover:bg-white/[0.03] transition">
                  <td className="py-3 px-5 text-white/30 text-xs">{page*PAGE_SIZE+i+1}</td>
                  <td className="py-3 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#3BB4E5]/20 flex items-center justify-center text-[#3BB4E5] font-bold text-xs shrink-0">
                        {(s.full_name||"?").charAt(0).toUpperCase()}
                      </div>
                      <span className="text-white">{s.full_name||"—"}</span>
                    </div>
                  </td>
                  <td className="py-3 px-5 text-white/60">{s.email||"—"}</td>
                  <td className="py-3 px-5 text-white/60">{getClass(s)}</td>
                  <td className="py-3 px-5 text-white/40 text-xs">{s.created_at ? new Date(s.created_at).toLocaleDateString("en-PK") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button disabled={page===0} onClick={()=>setPage(p=>p-1)} className="px-4 py-2 rounded-xl border border-white/10 text-white/60 hover:text-white disabled:opacity-30 text-sm transition">← Prev</button>
          <span className="text-white/40 text-sm">Page {page+1} of {totalPages} · {total} students</span>
          <button disabled={page>=totalPages-1} onClick={()=>setPage(p=>p+1)} className="px-4 py-2 rounded-xl border border-white/10 text-white/60 hover:text-white disabled:opacity-30 text-sm transition">Next →</button>
        </div>
      )}
    </div>
  );
}
