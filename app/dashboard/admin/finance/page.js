"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

const INCOME_CATS  = ["Tuition Fee","Transport Fee","Exam Fee","Admission Fee","Other Income"];
const EXPENSE_CATS = ["Salaries","Utilities","Maintenance","Supplies","Events","Rent","Other Expense"];

export default function AdminFinance() {
  const { user, profile } = useAuth();
  const [entries, setEntries]       = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [showAdd, setShowAdd]       = useState(false);
  const [saving, setSaving]         = useState(false);
  const [error, setError]           = useState("");
  const [success, setSuccess]       = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterInst, setFilterInst] = useState("");
  const [search, setSearch]         = useState("");
  const [form, setForm] = useState({ type: "income", category: "", amount: "", description: "", institution_id: "", entry_date: new Date().toISOString().split("T")[0] });
  const instId = profile?.primary_institution;
  const loadRef = useRef(null);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    let q = supabase.from("finance_entries")
      .select("id,type,category,amount,description,entry_date,institution_id")
      .order("entry_date", { ascending: false })
      .limit(200);
    if (instId) q = q.eq("institution_id", instId);
    const { data, error: err } = await q;
    if (err) setError(err.message);
    else setEntries(data || []);
    setLoading(false);
  }, [instId]);

  loadRef.current = fetchEntries;

  useEffect(() => {
    supabase.from("institutions").select("id,name").then(({ data }) => setInstitutions(data || []));
    fetchEntries();
  }, [fetchEntries]);

  // Realtime
  useEffect(() => {
    const channel = supabase.channel("finance-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "finance_entries" }, () => loadRef.current?.())
      .subscribe();
    return () => supabase.removeChannel(channel);
  }, []);

  const instMap = Object.fromEntries(institutions.map(i => [i.id, i.name]));
  const filtered = entries.filter(e => {
    if (filterType && e.type !== filterType) return false;
    if (filterInst && e.institution_id !== filterInst) return false;
    if (search && !e.category?.toLowerCase().includes(search.toLowerCase()) && !e.description?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totalIncome  = filtered.filter(e => e.type === "income").reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalExpense = filtered.filter(e => e.type === "expense").reduce((s, e) => s + Number(e.amount || 0), 0);
  const net = totalIncome - totalExpense;

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.amount || isNaN(parseFloat(form.amount))) { setError("Enter a valid amount."); return; }
    setSaving(true); setError("");
    const { error: err } = await supabase.from("finance_entries").insert({
      type: form.type,
      category: form.category || null,
      amount: parseFloat(form.amount),
      description: form.description || null,
      entry_date: form.entry_date,
      institution_id: instId || form.institution_id || null,
      created_by: user?.id,
    });
    if (err) { setError(err.message); setSaving(false); return; }
    setSuccess("Entry saved!"); setShowAdd(false);
    setForm({ type: "income", category: "", amount: "", description: "", institution_id: "", entry_date: new Date().toISOString().split("T")[0] });
    setSaving(false);
    fetchEntries();
    setTimeout(() => setSuccess(""), 3000);
  }

  async function handleDelete(id) {
    if (!confirm("Delete this entry?")) return;
    await supabase.from("finance_entries").delete().eq("id", id);
    fetchEntries();
  }

  const typeOptions = [
    { value: "", label: "All Types" },
    { value: "income", label: "Income" },
    { value: "expense", label: "Expense" },
  ];
  const instOptions = [{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))];
  const catOptions  = (form.type === "income" ? INCOME_CATS : EXPENSE_CATS).map(c => ({ value: c, label: c }));
  const formTypeOptions = [{ value: "income", label: "Income" }, { value: "expense", label: "Expense" }];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Finance</h1>
          <p className="text-white/40 text-sm mt-0.5">Income & expense ledger</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-[#050816] transition hover:opacity-90" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
          + Add Entry
        </button>
      </div>

      {error   && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}
      {success && <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-green-400 text-sm">{success}</div>}

      {/* KPIs */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total Income",  value: `PKR ${(totalIncome / 1000).toFixed(1)}k`,  color: "#10b981" },
          { label: "Total Expense", value: `PKR ${(totalExpense / 1000).toFixed(1)}k`, color: "#ef4444" },
          { label: "Net Balance",   value: `PKR ${(net / 1000).toFixed(1)}k`,          color: net >= 0 ? "#D4AF37" : "#ef4444" },
        ].map(k => (
          <div key={k.label} className="bg-white/5 border border-white/10 rounded-2xl p-5">
            <p className="text-white/50 text-xs mb-1">{k.label}</p>
            <p className="text-2xl font-bold font-mono" style={{ color: k.color }}>{k.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search category / description…" className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40 w-56" />
        <div className="w-40">
          <CustomSelect value={filterType} onChange={setFilterType} options={typeOptions} placeholder="All Types" />
        </div>
        {!instId && (
          <div className="w-52">
            <CustomSelect value={filterInst} onChange={setFilterInst} options={instOptions} placeholder="All Institutions" />
          </div>
        )}
        {(search || filterType || filterInst) && (
          <button onClick={() => { setSearch(""); setFilterType(""); setFilterInst(""); }} className="border border-white/10 text-white/50 hover:text-white px-3 py-2 rounded-xl text-sm transition">Reset</button>
        )}
        <span className="text-white/30 text-sm self-center ml-auto">{filtered.length} entries</span>
      </div>

      {/* Table */}
      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-white/40 text-xs uppercase">
                <th className="py-3 px-5">Date</th>
                <th className="py-3 px-5">Type</th>
                <th className="py-3 px-5">Category</th>
                <th className="py-3 px-5">Description</th>
                {!instId && <th className="py-3 px-5">Institution</th>}
                <th className="py-3 px-5 text-right">Amount</th>
                <th className="py-3 px-5"></th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="py-10 text-center text-white/30 text-sm">Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-white/30 text-sm">No entries found.</td></tr>
              ) : filtered.map(e => (
                <tr key={e.id} className="border-b border-white/5 hover:bg-white/[0.03] transition">
                  <td className="py-3 px-5 text-white/60 text-xs font-mono">{e.entry_date}</td>
                  <td className="py-3 px-5">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${e.type === "income" ? "bg-green-500/15 text-green-400" : "bg-red-500/15 text-red-400"}`}>{e.type}</span>
                  </td>
                  <td className="py-3 px-5 text-white">{e.category || "—"}</td>
                  <td className="py-3 px-5 text-white/60 max-w-[180px] truncate">{e.description || "—"}</td>
                  {!instId && <td className="py-3 px-5 text-white/50">{instMap[e.institution_id] || "—"}</td>}
                  <td className={`py-3 px-5 text-right font-mono font-semibold ${e.type === "income" ? "text-green-400" : "text-red-400"}`}>
                    {e.type === "income" ? "+" : "-"} PKR {Number(e.amount || 0).toLocaleString()}
                  </td>
                  <td className="py-3 px-5">
                    <button onClick={() => handleDelete(e.id)} className="text-white/20 hover:text-red-400 transition text-xs">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showAdd && (
        <Modal onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAdd} className="space-y-4">
            <h2 className="text-xl font-bold text-white mb-4">New Finance Entry</h2>
            {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">{error}</div>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Type *</label>
                <CustomSelect value={form.type} onChange={v => setForm({ ...form, type: v, category: "" })} options={formTypeOptions} />
              </div>
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Category</label>
                <CustomSelect value={form.category} onChange={v => setForm({ ...form, category: v })} options={[{ value: "", label: "Select…" }, ...catOptions]} placeholder="Select…" />
              </div>
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Amount (PKR) *</label>
              <input type="number" min="0" step="0.01" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} required className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="0" />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Description</label>
              <input type="text" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="Optional note…" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Date</label>
                <input type="date" value={form.entry_date} onChange={e => setForm({ ...form, entry_date: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" />
              </div>
              {!instId && (
                <div>
                  <label className="text-white/50 text-xs mb-1.5 block">Institution</label>
                  <CustomSelect value={form.institution_id} onChange={v => setForm({ ...form, institution_id: v })} options={instOptions} placeholder="Select…" />
                </div>
              )}
            </div>
            <button type="submit" disabled={saving} className="w-full py-3 rounded-xl font-semibold text-[#050816] transition hover:opacity-90 disabled:opacity-50" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
              {saving ? "Saving…" : "Save Entry"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
