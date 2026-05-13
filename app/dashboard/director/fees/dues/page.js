"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";

const PAGE_SIZE = 25;

export default function DirectorDues() {
  const [dues, setDues] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [instFilter, setInstFilter] = useState("");
  const [page, setPage] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: insts }, { data: challan }] = await Promise.all([
        supabase.from("institutions").select("id,name").eq("is_active", true),
        supabase.from("fee_challans")
          .select("*,profiles(full_name,email),institutions(name)")
          .eq("status", "unpaid")
          .order("due_date", { ascending: true })
          .limit(500),
      ]);
      setInstitutions(insts || []);
      setDues(challan || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = dues.filter(d => !instFilter || d.institution_id === instFilter);
  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const totalDue = filtered.reduce((s, d) => s + parseFloat(d.amount || 0), 0);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Outstanding Dues</h1>
        <p className="text-white/40 text-sm mt-1">{filtered.length} unpaid challans · PKR {totalDue.toLocaleString()}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-4">
          <p className="text-red-400/60 text-xs mb-1">Total Outstanding</p>
          <p className="text-2xl font-bold font-mono text-red-400">PKR {totalDue.toLocaleString()}</p>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
          <p className="text-white/40 text-xs mb-1">Overdue Challans</p>
          <p className="text-2xl font-bold font-mono text-white">{filtered.filter(d => d.due_date < today).length}</p>
        </div>
      </div>

      <div className="w-52">
        <CustomSelect value={instFilter} onChange={v => { setInstFilter(v); setPage(0); }} options={[{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))]} />
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/[0.02]">
                {["Student", "Email", "Institution", "Amount", "Due Date", "Days Overdue"].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-white/40 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? [...Array(6)].map((_, i) => (
                <tr key={i}><td colSpan={6} className="px-5 py-3"><div className="h-4 bg-white/5 rounded animate-pulse" /></td></tr>
              )) : paginated.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-white/30">No outstanding dues 🎉</td></tr>
              ) : paginated.map(d => {
                const daysOverdue = Math.floor((new Date() - new Date(d.due_date)) / 86400000);
                return (
                  <tr key={d.id} className={`hover:bg-white/5 transition ${daysOverdue > 0 ? "bg-red-500/5" : ""}`}>
                    <td className="px-5 py-3 text-white font-medium">{d.profiles?.full_name || "—"}</td>
                    <td className="px-5 py-3 text-white/50 text-xs">{d.profiles?.email || "—"}</td>
                    <td className="px-5 py-3 text-white/60">{d.institutions?.name || "—"}</td>
                    <td className="px-5 py-3 font-mono font-semibold text-red-400">PKR {parseFloat(d.amount).toLocaleString()}</td>
                    <td className="px-5 py-3 font-mono text-xs text-white/60">{d.due_date}</td>
                    <td className="px-5 py-3">
                      {daysOverdue > 0
                        ? <span className="text-xs font-medium text-red-400">{daysOverdue}d overdue</span>
                        : <span className="text-xs text-green-400">Not yet due</span>
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
            <p className="text-white/40 text-xs">Page {page + 1} of {totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:bg-white/10 disabled:opacity-30 transition">Prev</button>
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:bg-white/10 disabled:opacity-30 transition">Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
