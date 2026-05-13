"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";
import { useToast } from "@/contexts/ToastContext";

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "new", label: "New" },
  { value: "under_review", label: "Under Review" },
  { value: "accepted", label: "Accepted" },
  { value: "rejected", label: "Rejected" },
  { value: "enrolled", label: "Enrolled" },
];

const STATUS_COLORS = {
  new: "bg-blue-500/20 text-blue-400",
  under_review: "bg-yellow-500/20 text-yellow-400",
  accepted: "bg-green-500/20 text-green-400",
  rejected: "bg-red-500/20 text-red-400",
  enrolled: "bg-purple-500/20 text-purple-400",
};

const PAGE_SIZE = 25;

export default function DirectorAdmissions() {
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [instFilter, setInstFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: insts }, { data: apps, error }] = await Promise.all([
        supabase.from("institutions").select("id,name").eq("is_active", true),
        supabase.from("applications")
          .select("*,institutions(name)")
          .order("created_at", { ascending: false })
          .limit(500),
      ]);
      if (error) throw error;
      setInstitutions(insts || []);
      setApplications(apps || []);
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function updateStatus(id, status) {
    setUpdating(true);
    const { error } = await supabase.from("applications").update({ status }).eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success(`Status updated to ${status}`);
      setSelected(s => s ? { ...s, status } : null);
      load();
    }
    setUpdating(false);
  }

  const filtered = applications.filter(a => {
    if (statusFilter && a.status !== statusFilter) return false;
    if (instFilter && a.institution_id !== instFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!a.applicant_name?.toLowerCase().includes(q) && !a.applicant_email?.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const paginated = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Admissions</h1>
        <p className="text-white/40 text-sm mt-1">{filtered.length} applications</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {["new", "under_review", "accepted", "enrolled"].map(s => {
          const count = applications.filter(a => a.status === s).length;
          return (
            <button key={s} onClick={() => { setStatusFilter(statusFilter === s ? "" : s); setPage(0); }}
              className={`rounded-2xl p-4 border text-left transition ${statusFilter === s ? "border-gold-500/50 bg-gold-500/10" : "border-white/10 bg-white/5 hover:border-white/20"}`}>
              <p className="text-2xl font-bold font-mono text-white">{count}</p>
              <p className="text-white/40 text-xs capitalize mt-1">{s.replace(/_/g, " ")}</p>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Search name or email…"
          className="flex-1 min-w-[200px] bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm placeholder-white/30 focus:outline-none focus:border-gold-500/50" />
        <div className="w-40">
          <CustomSelect value={statusFilter} onChange={v => { setStatusFilter(v); setPage(0); }} options={STATUS_OPTIONS} />
        </div>
        <div className="w-52">
          <CustomSelect value={instFilter} onChange={v => { setInstFilter(v); setPage(0); }} options={[{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))]} />
        </div>
      </div>

      {selected && (
        <Modal onClose={() => setSelected(null)}>
          <h2 className="text-white font-semibold text-lg mb-4">Application Details</h2>
          <div className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              {[["Name", selected.applicant_name], ["Email", selected.applicant_email], ["Phone", selected.applicant_phone || "—"], ["Institution", selected.institutions?.name || "—"], ["Program", selected.program || "—"], ["Date", new Date(selected.created_at).toLocaleDateString("en-PK")]].map(([k, v]) => (
                <div key={k}>
                  <p className="text-white/40 text-xs">{k}</p>
                  <p className="text-white mt-0.5">{v}</p>
                </div>
              ))}
            </div>
            {selected.message && <div><p className="text-white/40 text-xs">Message</p><p className="text-white/70 mt-0.5 text-xs leading-relaxed">{selected.message}</p></div>}
            <div className="flex gap-2 flex-wrap pt-2">
              {["new", "under_review", "accepted", "rejected", "enrolled"].map(s => (
                <button key={s} disabled={updating || selected.status === s} onClick={() => updateStatus(selected.id, s)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition disabled:opacity-40 ${STATUS_COLORS[s] || "bg-white/10 text-white/60"}`}>
                  {s.replace(/_/g, " ")}
                </button>
              ))}
            </div>
          </div>
        </Modal>
      )}

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10">
                {["Applicant", "Email", "Institution", "Program", "Date", "Status", ""].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-white/40 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? [...Array(6)].map((_, i) => (
                <tr key={i}><td colSpan={7} className="px-5 py-3"><div className="h-4 bg-white/5 rounded animate-pulse" /></td></tr>
              )) : paginated.length === 0 ? (
                <tr><td colSpan={7} className="px-5 py-10 text-center text-white/30">No applications found</td></tr>
              ) : paginated.map(a => (
                <tr key={a.id} className="hover:bg-white/5 transition cursor-pointer" onClick={() => setSelected(a)}>
                  <td className="px-5 py-3 text-white font-medium">{a.applicant_name}</td>
                  <td className="px-5 py-3 text-white/50 text-xs">{a.applicant_email || "—"}</td>
                  <td className="px-5 py-3 text-white/60">{a.institutions?.name || "—"}</td>
                  <td className="px-5 py-3 text-white/60">{a.program || "—"}</td>
                  <td className="px-5 py-3 text-white/40 font-mono text-xs">{new Date(a.created_at).toLocaleDateString("en-PK")}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_COLORS[a.status] || "bg-white/10 text-white/50"}`}>{a.status?.replace(/_/g, " ")}</span>
                  </td>
                  <td className="px-5 py-3">
                    <button onClick={e => { e.stopPropagation(); setSelected(a); }} className="text-gold-400/60 hover:text-gold-400 text-xs transition">View</button>
                  </td>
                </tr>
              ))}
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
