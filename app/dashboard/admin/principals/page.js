"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

const PAGE_SIZE = 25;

export default function AdminPrincipals() {
  const { profile } = useAuth();
  const [principals, setPrincipals]     = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [page, setPage]                 = useState(0);
  const [total, setTotal]               = useState(0);
  const [search, setSearch]             = useState("");
  const [filterInst, setFilterInst]     = useState("");

  // Add form
  const [showAdd, setShowAdd]             = useState(false);
  const [form, setForm]                   = useState({ full_name: "", email: "", password: "", phone: "", designation: "Principal" });
  const [selectedInsts, setSelectedInsts] = useState([]); // multi-institution
  const [addError, setAddError]           = useState("");
  const [successMsg, setSuccessMsg]       = useState("");

  // Remove
  const [removeId, setRemoveId]     = useState(null);
  const [removeName, setRemoveName] = useState("");

  // Edit institutions
  const [editInstPrincipal, setEditInstPrincipal] = useState(null);
  const [editInstIds, setEditInstIds]             = useState([]);
  const [editInstError, setEditInstError]         = useState("");
  const [editInstSaving, setEditInstSaving]       = useState(false);

  const instId = profile?.primary_institution;
  const loadRef = useRef(null);

  useEffect(() => {
    supabase.from("institutions").select("id,name,color").then(({ data }) => setInstitutions(data || []));
  }, []);

  const fetchPrincipals = useCallback(async () => {
    setLoading(true);
    const from = page * PAGE_SIZE;
    const to   = from + PAGE_SIZE - 1;
    let q = supabase.from("profiles")
      .select("id,full_name,email,primary_institution,phone,designation,created_at", { count: "exact" })
      .eq("role", "principal")
      .range(from, to)
      .order("full_name");
    if (instId)          q = q.eq("primary_institution", instId);
    else if (filterInst) q = q.eq("primary_institution", filterInst);
    if (search.trim()) {
      const t = `%${search.trim()}%`;
      q = q.or(`full_name.ilike.${t},email.ilike.${t}`);
    }
    const { data, count } = await q;
    setPrincipals(data || []);
    setTotal(count || 0);
    setLoading(false);
  }, [instId, filterInst, search, page]);

  loadRef.current = fetchPrincipals;

  useEffect(() => { fetchPrincipals(); }, [fetchPrincipals]);

  // Realtime
  useEffect(() => {
    const ch = supabase.channel("principals-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => loadRef.current?.())
      .on("postgres_changes", { event: "*", schema: "public", table: "profile_institutions" }, () => loadRef.current?.())
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, []);

  function toggleInst(id) {
    setSelectedInsts(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  }

  function toggleEditInst(id) {
    setEditInstIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  }

  async function openEditInst(p) {
    const { data } = await supabase.from("profile_institutions").select("institution_id").eq("profile_id", p.id);
    const ids = (data || []).map(r => r.institution_id);
    setEditInstIds(ids.length > 0 ? ids : [p.primary_institution].filter(Boolean));
    setEditInstPrincipal(p);
    setEditInstError("");
  }

  async function handleAdd(e) {
    e.preventDefault();
    setAddError(""); setSuccessMsg("");
    if (selectedInsts.length === 0) { setAddError("Select at least one institution."); return; }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setAddError("Not logged in."); return; }
    const res = await fetch("/api/admin/create-user", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: form.email.trim(), password: form.password, full_name: form.full_name,
        role: "principal", institution_ids: selectedInsts, adminToken: session.access_token,
      }),
    });
    const result = await res.json();
    if (!res.ok) { setAddError(result.error || "Failed."); return; }
    if (form.phone || form.designation) {
      await supabase.from("profiles").update({ phone: form.phone || null, designation: form.designation || null }).eq("id", result.userId);
    }
    setShowAdd(false);
    setForm({ full_name: "", email: "", password: "", phone: "", designation: "Principal" });
    setSelectedInsts([]);
    setSuccessMsg("Principal added successfully!");
    fetchPrincipals();
    setTimeout(() => setSuccessMsg(""), 4000);
  }

  async function handleRemove() {
    if (!removeId) return;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await fetch("/api/admin/delete-user", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId: removeId, adminToken: session.access_token }) });
    setRemoveId(null); setRemoveName(""); fetchPrincipals();
  }

  async function handleSaveInstitutions() {
    if (editInstIds.length === 0) { setEditInstError("Select at least one institution."); return; }
    setEditInstSaving(true); setEditInstError("");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) { setEditInstError("Not logged in."); setEditInstSaving(false); return; }
    const res = await fetch("/api/admin/update-institutions", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: editInstPrincipal.id, institutionIds: editInstIds, adminToken: session.access_token }),
    });
    const result = await res.json();
    if (!res.ok) { setEditInstError(result.error || "Failed."); setEditInstSaving(false); return; }
    setEditInstPrincipal(null);
    setEditInstSaving(false);
    fetchPrincipals();
  }

  const instMap    = Object.fromEntries(institutions.map(i => [i.id, i]));
  const totalPages = Math.ceil(total / PAGE_SIZE);
  const instFilterOpts = [{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Principals</h1>
          <p className="text-white/40 text-sm mt-0.5">{total.toLocaleString()} total</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="px-5 py-2.5 rounded-xl text-sm font-semibold text-[#050816] transition hover:opacity-90" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
          + Add Principal
        </button>
      </div>

      {successMsg && <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-green-400 text-sm">{successMsg}</div>}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Search name or email…"
          className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40 w-56" />
        {!instId && (
          <div className="w-52">
            <CustomSelect value={filterInst} onChange={v => { setFilterInst(v); setPage(0); }} options={instFilterOpts} />
          </div>
        )}
        {(search || filterInst) && <button onClick={() => { setSearch(""); setFilterInst(""); setPage(0); }} className="border border-white/10 text-white/50 hover:text-white px-3 py-2 rounded-xl text-sm transition">Reset</button>}
      </div>

      {/* Table */}
      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-white/40 text-xs uppercase">
                <th className="py-3 px-5">Name</th>
                <th className="py-3 px-5">Email</th>
                <th className="py-3 px-5">Institution</th>
                <th className="py-3 px-5">Phone</th>
                <th className="py-3 px-5">Joined</th>
                <th className="py-3 px-5">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="py-10 text-center text-white/30 text-sm">Loading…</td></tr>
              ) : principals.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-white/30 text-sm">No principals found.</td></tr>
              ) : principals.map(p => {
                const inst = instMap[p.primary_institution];
                return (
                  <tr key={p.id} className="border-b border-white/5 hover:bg-white/[0.03] transition">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0"
                          style={{ background: (inst?.color || "#2E7D5B") + "33", color: inst?.color || "#2E7D5B" }}>
                          {(p.full_name || "?").charAt(0).toUpperCase()}
                        </div>
                        <span className="text-white">{p.full_name || "—"}</span>
                      </div>
                    </td>
                    <td className="py-3 px-5 text-white/60">{p.email || "—"}</td>
                    <td className="py-3 px-5">
                      {inst ? (
                        <span className="flex items-center gap-1.5 text-xs text-white/60">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ background: inst.color || "#888" }} />
                          {inst.name}
                        </span>
                      ) : <span className="text-white/30 text-xs">—</span>}
                    </td>
                    <td className="py-3 px-5 text-white/50 text-xs">{p.phone || "—"}</td>
                    <td className="py-3 px-5 text-white/40 text-xs">{p.created_at ? new Date(p.created_at).toLocaleDateString("en-PK") : "—"}</td>
                    <td className="py-3 px-5">
                      <div className="flex gap-3 flex-wrap">
                        <button onClick={() => openEditInst(p)} className="text-[#D4AF37] hover:text-yellow-300 text-xs transition">Institutions</button>
                        <button onClick={() => { setRemoveId(p.id); setRemoveName(p.full_name); }} className="text-red-400/70 hover:text-red-400 text-xs transition">Remove</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="px-4 py-2 rounded-xl border border-white/10 text-white/60 hover:text-white disabled:opacity-30 text-sm transition">← Prev</button>
          <span className="text-white/40 text-sm">Page {page + 1} of {totalPages}</span>
          <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)} className="px-4 py-2 rounded-xl border border-white/10 text-white/60 hover:text-white disabled:opacity-30 text-sm transition">Next →</button>
        </div>
      )}

      {/* Add Principal Modal */}
      {showAdd && (
        <Modal onClose={() => { setShowAdd(false); setAddError(""); setSelectedInsts([]); }}>
          <form onSubmit={handleAdd} className="space-y-4">
            <h2 className="text-xl font-bold text-white mb-4">Add New Principal</h2>
            {addError && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">{addError}</div>}
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Full Name *</label>
              <input required value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="Principal name" />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Email *</label>
              <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="principal@example.com" />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Password *</label>
              <input required type="password" minLength={6} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="Min 6 characters" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Phone</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="+92 300…" />
              </div>
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Designation</label>
                <input value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-[#D4AF37]/40" placeholder="Principal" />
              </div>
            </div>
            <div>
              <label className="text-white/50 text-xs mb-2 block">Institutions * <span className="text-white/30">(select all that apply)</span></label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {institutions.map(inst => {
                  const sel = selectedInsts.includes(inst.id);
                  return (
                    <button type="button" key={inst.id} onClick={() => toggleInst(inst.id)}
                      className={`p-3 rounded-xl border-2 text-sm text-left transition flex items-center gap-2 ${sel ? "border-[#D4AF37] bg-[#D4AF37]/10" : "border-white/10 hover:border-white/20"}`}>
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: inst.color || "#888" }} />
                      <span className={sel ? "text-[#D4AF37]" : "text-white/70"}>{inst.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            <button type="submit" className="w-full py-3 rounded-xl font-semibold text-[#050816] transition hover:opacity-90" style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
              Create Principal Account
            </button>
          </form>
        </Modal>
      )}

      {/* Edit Institutions Modal */}
      {editInstPrincipal && (
        <Modal onClose={() => setEditInstPrincipal(null)}>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-white mb-1">Edit Institutions</h2>
            <p className="text-white/50 text-sm">{editInstPrincipal.full_name}</p>
            {editInstError && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">{editInstError}</div>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {institutions.map(inst => {
                const sel = editInstIds.includes(inst.id);
                return (
                  <button type="button" key={inst.id} onClick={() => toggleEditInst(inst.id)}
                    className={`p-3 rounded-xl border-2 text-sm text-left transition flex items-center gap-2 ${sel ? "border-[#D4AF37] bg-[#D4AF37]/10" : "border-white/10 hover:border-white/20"}`}>
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: inst.color || "#888" }} />
                    <span className={sel ? "text-[#D4AF37]" : "text-white/70"}>{inst.name}</span>
                  </button>
                );
              })}
            </div>
            <button onClick={handleSaveInstitutions} disabled={editInstSaving}
              className="w-full py-3 rounded-xl font-semibold text-[#050816] transition hover:opacity-90 disabled:opacity-50"
              style={{ background: "linear-gradient(135deg,#E0C158,#D4AF37)" }}>
              {editInstSaving ? "Saving…" : "Save Institutions"}
            </button>
          </div>
        </Modal>
      )}

      {/* Remove Confirmation Modal */}
      {removeId && (
        <Modal onClose={() => setRemoveId(null)}>
          <div className="space-y-4 text-center">
            <div className="w-14 h-14 rounded-2xl bg-red-500/15 flex items-center justify-center mx-auto text-2xl">⚠️</div>
            <h2 className="text-xl font-bold text-white">Remove Principal</h2>
            <p className="text-white/60 text-sm">Permanently remove <strong className="text-white">{removeName}</strong>? This cannot be undone.</p>
            <div className="flex gap-3 justify-center pt-2">
              <button onClick={() => setRemoveId(null)} className="px-5 py-2 rounded-xl border border-white/10 text-white/60 hover:text-white text-sm transition">Cancel</button>
              <button onClick={handleRemove} className="px-5 py-2 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 text-sm transition">Remove</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
