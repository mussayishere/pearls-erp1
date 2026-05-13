"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

const ROLES = ["admin", "principal", "teacher"];
const ROLE_COLORS = { admin: "#3BB4E5", principal: "#2E7D5B", teacher: "#E8743D" };
const PAGE_SIZE = 25;
const CURRENT_YEAR = (() => { const y = new Date().getFullYear(); return `${y}-${y + 1}`; })();

export default function DirectorStaff() {
  const [staff, setStaff]           = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [instFilter, setInstFilter] = useState("");
  const [page, setPage]             = useState(0);

  // add modal
  const [showAdd, setShowAdd]       = useState(false);
  const [selRole, setSelRole]       = useState("");
  const [form, setForm]             = useState({ full_name: "", email: "", password: "", phone: "", designation: "" });
  const [selInsts, setSelInsts]     = useState([]); // multi-institution
  const [saving, setSaving]         = useState(false);
  const [addError, setAddError]     = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // teacher assignment
  const [classes, setClasses]       = useState([]);
  const [sections, setSections]     = useState([]);
  const [subjects, setSubjects]     = useState([]);
  const [asnClass, setAsnClass]     = useState("");
  const [asnSection, setAsnSection] = useState("");
  const [asnSubject, setAsnSubject] = useState("");
  const [asnYear, setAsnYear]       = useState(CURRENT_YEAR);
  const [isClassTeacher, setIsClassTeacher] = useState(false);

  // remove
  const [removeId, setRemoveId]     = useState(null);
  const [removeName, setRemoveName] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data: insts }, { data: staffData, error }] = await Promise.all([
        supabase.from("institutions").select("id, name"),
        supabase
          .from("profiles")
          .select("id, full_name, email, role, designation, phone, is_active, primary_institution, institutions(name)")
          .in("role", ROLES)
          .order("full_name"),
      ]);
      if (error) throw error;
      setInstitutions(insts || []);
      setStaff(staffData || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // load classes + subjects when institution changes (teacher only)
  useEffect(() => {
    setClasses([]); setSections([]); setSubjects([]);
    setAsnClass(""); setAsnSection(""); setAsnSubject("");
    const firstInst = selInsts[0];
    if (!firstInst || selRole !== "teacher") return;
    Promise.all([
      supabase.from("classes").select("id, name").eq("institution_id", firstInst).order("name"),
      supabase.from("subjects").select("id, name").eq("institution_id", firstInst).order("name"),
    ]).then(([{ data: cls }, { data: subs }]) => {
      setClasses(cls || []);
      setSubjects(subs || []);
    });
  }, [selInsts, selRole]);

  useEffect(() => {
    setSections([]); setAsnSection("");
    if (!asnClass) return;
    supabase.from("sections").select("id, name").eq("class_id", asnClass).order("name")
      .then(({ data }) => setSections(data || []));
  }, [asnClass]);

  const filtered = staff.filter((s) => {
    if (roleFilter && s.role !== roleFilter) return false;
    if (instFilter && s.primary_institution !== instFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return s.full_name?.toLowerCase().includes(q) || s.email?.toLowerCase().includes(q);
    }
    return true;
  });
  const paginated  = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  function toggleSelInst(id) {
    setSelInsts(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  }

  const resetForm = () => {
    setSelRole(""); setSelInsts([]); setAsnClass(""); setAsnSection(""); setAsnSubject("");
    setAsnYear(CURRENT_YEAR); setIsClassTeacher(false); setAddError("");
    setForm({ full_name: "", email: "", password: "", phone: "", designation: "" });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setAddError("");
    if (!selRole)                                           { setAddError("Select a role."); return; }
    if (selRole !== "admin" && selInsts.length === 0)      { setAddError("Select at least one institution."); return; }

    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("Not logged in.");
      const res = await fetch("/api/admin/create-user", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim(), password: form.password,
          full_name: form.full_name.trim(), role: selRole,
          institution_ids: selRole !== "admin" ? selInsts : [],
          adminToken: session.access_token,
        }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to create user.");
      const userId = result.userId;

      if (form.phone || form.designation) {
        await supabase.from("profiles").update({ phone: form.phone || null, designation: form.designation || null }).eq("id", userId);
      }

      // Teacher section assignment (optional)
      if (selRole === "teacher" && asnSection && asnYear.trim()) {
        const { error: asnErr } = await supabase.from("teacher_section_assignments").insert({
          teacher_id: userId, section_id: asnSection,
          subject_id: asnSubject || null, academic_year: asnYear.trim(), is_class_teacher: isClassTeacher,
        });
        if (asnErr) {
          setSuccessMsg(`Teacher created but assignment failed: ${asnErr.message}`);
          setShowAdd(false); resetForm(); load();
          return;
        }
      }

      setSuccessMsg(`${selRole.charAt(0).toUpperCase() + selRole.slice(1)} added successfully!`);
      setShowAdd(false); resetForm(); load();
      setTimeout(() => setSuccessMsg(""), 5000);
    } catch (err) {
      setAddError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!removeId) return;
    try {
      const { error } = await supabase.rpc("delete_staff_user", { p_user_id: removeId });
      if (error) throw error;
      setRemoveId(null); setRemoveName("");
      load();
    } catch (err) {
      console.error("Delete failed:", err);
      alert("Failed to remove staff: " + err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">All Staff</h1>
          <p className="text-white/40 text-sm mt-1">{filtered.length} staff members across all institutions</p>
        </div>
        <button
          onClick={() => { resetForm(); setShowAdd(true); }}
          className="px-5 py-2.5 rounded-xl text-sm font-semibold text-royal-950 bg-gold-500 hover:bg-gold-400 transition"
        >
          + Add Staff
        </button>
      </div>

      {successMsg && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-green-400 text-sm">{successMsg}</div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }}
          placeholder="Search name or email…"
          className="flex-1 min-w-[180px] bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-gold-500/40"
        />
        <div className="w-40">
          <CustomSelect
            value={roleFilter} onChange={(v) => { setRoleFilter(v); setPage(0); }}
            options={[{ value: "", label: "All Roles" }, ...ROLES.map(r => ({ value: r, label: r.charAt(0).toUpperCase() + r.slice(1) }))]}
          />
        </div>
        <div className="w-48">
          <CustomSelect
            value={instFilter} onChange={(v) => { setInstFilter(v); setPage(0); }}
            options={[{ value: "", label: "All Institutions" }, ...institutions.map(i => ({ value: i.id, label: i.name }))]}
          />
        </div>
      </div>

      {/* Table (same as before, unchanged) */}
      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-white/40 text-xs uppercase">
                <th className="text-left px-5 py-3">Name</th>
                <th className="text-left px-5 py-3">Role</th>
                <th className="text-left px-5 py-3 hidden md:table-cell">Institution</th>
                <th className="text-left px-5 py-3 hidden lg:table-cell">Designation</th>
                <th className="text-left px-5 py-3">Status</th>
                <th className="text-left px-5 py-3">Actions</th>
               </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                [...Array(6)].map((_, i) => (
                  <tr key={i}><td colSpan={6} className="px-5 py-3"><div className="h-4 bg-white/5 rounded animate-pulse" /></td></tr>
                ))
              ) : paginated.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-white/30">No staff found</td></tr>
              ) : paginated.map((s) => (
                <tr key={s.id} className="hover:bg-white/[0.03] transition">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                        style={{ background: (ROLE_COLORS[s.role] || "#888") + "25", color: ROLE_COLORS[s.role] || "#888" }}>
                        {(s.full_name || "?")[0].toUpperCase()}
                      </div>
                      <div>
                        <p className="text-white font-medium">{s.full_name || "—"}</p>
                        <p className="text-white/40 text-xs">{s.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <span className="text-xs px-2.5 py-1 rounded-full font-medium"
                      style={{ background: (ROLE_COLORS[s.role] || "#888") + "20", color: ROLE_COLORS[s.role] || "#888" }}>
                      {s.role}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-white/50 hidden md:table-cell">
                    {s.institutions?.name || (s.role === "admin" ? "All institutions" : "—")}
                  </td>
                  <td className="px-5 py-3 text-white/50 hidden lg:table-cell">{s.designation || "—"}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${s.is_active ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
                      {s.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <button onClick={() => { setRemoveId(s.id); setRemoveName(s.full_name); }}
                      className="text-red-400/60 hover:text-red-400 text-xs transition">
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
            <span className="text-white/40 text-xs">Page {page + 1} of {totalPages}</span>
            <div className="flex gap-2">
              <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
                className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:bg-white/10 disabled:opacity-30">Prev</button>
              <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}
                className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:bg-white/10 disabled:opacity-30">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Add Staff Modal (unchanged except no API calls) */}
      {showAdd && (
        <Modal onClose={() => { setShowAdd(false); resetForm(); }}>
          <form onSubmit={handleAdd} className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400">Add New Staff</h2>
            {addError && (
              <div className="bg-red-900/20 border border-red-500/40 rounded-xl p-3 text-red-300 text-sm">{addError}</div>
            )}
            {/* Role selector */}
            <div>
              <label className="text-white/50 text-xs mb-2 block uppercase tracking-wider">Role *</label>
              <div className="grid grid-cols-3 gap-2">
                {ROLES.map(r => (
                  <button key={r} type="button" onClick={() => { setSelRole(r); setSelInsts([]); }}
                    className={`py-3 rounded-xl border-2 text-sm font-semibold transition ${selRole === r ? "border-gold-500 bg-gold-500/10 text-gold-400" : "border-white/10 text-white/50 hover:border-white/20 hover:text-white/70"}`}>
                    {r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>
              {selRole === "admin" && (
                <p className="text-white/30 text-xs mt-2">Admin has access to all institutions — no institution assignment needed.</p>
              )}
            </div>

            {/* Basic fields */}
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Full Name *</label>
              <input required value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-gold-500/40" placeholder="e.g. Ahmed Raza" />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Email *</label>
              <input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-gold-500/40" placeholder="staff@pearlseducation.com" />
            </div>
            <div>
              <label className="text-white/50 text-xs mb-1.5 block">Password *</label>
              <input required type="password" minLength={6} value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-gold-500/40" placeholder="Min 6 characters" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Phone</label>
                <input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-gold-500/40" placeholder="Optional" />
              </div>
              <div>
                <label className="text-white/50 text-xs mb-1.5 block">Designation</label>
                <input value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-gold-500/40" placeholder="Optional" />
              </div>
            </div>

            {/* Institution (principal / teacher only) — multi-select */}
            {selRole && selRole !== "admin" && (
              <div>
                <label className="text-white/50 text-xs mb-2 block uppercase tracking-wider">Institutions * <span className="normal-case text-white/30">(select all that apply)</span></label>
                <div className="grid grid-cols-2 gap-2">
                  {institutions.map(inst => {
                    const sel = selInsts.includes(inst.id);
                    return (
                      <button key={inst.id} type="button" onClick={() => toggleSelInst(inst.id)}
                        className={`p-3 rounded-xl border-2 text-sm text-left transition flex items-center gap-2 ${sel ? "border-gold-500 bg-gold-500/10 text-gold-400" : "border-white/10 text-white/60 hover:border-white/20"}`}>
                        <span className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 ${sel ? "border-gold-500 bg-gold-500" : "border-white/20"}`}>
                          {sel && <svg className="w-2.5 h-2.5 text-royal-950" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7"/></svg>}
                        </span>
                        {inst.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Teacher section assignment (optional) */}
            {selRole === "teacher" && selInsts.length > 0 && (
              <div className="border border-gold-500/20 bg-gold-500/5 rounded-xl p-4 space-y-3">
                <p className="text-gold-400/80 text-xs font-semibold uppercase tracking-wider">Section Assignment (optional)</p>
                <div>
                  <label className="text-white/50 text-xs mb-1.5 block">Academic Year</label>
                  <input value={asnYear} onChange={e => setAsnYear(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-gold-500/40" placeholder="e.g. 2025-2026" />
                </div>
                <div>
                  <label className="text-white/50 text-xs mb-1.5 block">Class</label>
                  <CustomSelect value={asnClass} onChange={v => { setAsnClass(v); setAsnSection(""); }}
                    options={[{ value: "", label: "Select class…" }, ...classes.map(c => ({ value: c.id, label: c.name }))]} />
                </div>
                <div>
                  <label className="text-white/50 text-xs mb-1.5 block">Section</label>
                  <CustomSelect value={asnSection} onChange={v => setAsnSection(v)} disabled={!asnClass}
                    options={[{ value: "", label: asnClass ? "Select section…" : "Select a class first" }, ...sections.map(s => ({ value: s.id, label: s.name }))]} />
                </div>
                <div>
                  <label className="text-white/50 text-xs mb-1.5 block">Subject (optional)</label>
                  <CustomSelect value={asnSubject} onChange={v => setAsnSubject(v)}
                    options={[{ value: "", label: "No subject" }, ...subjects.map(s => ({ value: s.id, label: s.name }))]} />
                </div>
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input type="checkbox" checked={isClassTeacher} onChange={e => setIsClassTeacher(e.target.checked)}
                    className="w-4 h-4 rounded accent-gold-500" />
                  <span className="text-white/60 text-sm">Assign as class teacher for this section</span>
                </label>
              </div>
            )}

            <button type="submit" disabled={saving}
              className="w-full bg-gold-500 text-royal-950 py-3 rounded-xl font-semibold hover:bg-gold-400 transition disabled:opacity-50">
              {saving ? "Creating account…" : "Create Account"}
            </button>
          </form>
        </Modal>
      )}

      {/* Remove Confirmation Modal */}
      {removeId && (
        <Modal onClose={() => setRemoveId(null)}>
          <div className="space-y-4 text-center">
            <div className="text-4xl">⚠️</div>
            <h2 className="text-xl font-bold text-white">Remove Staff Member</h2>
            <p className="text-white/60 text-sm">
              Permanently remove <strong className="text-white">{removeName}</strong>?
              All their data (attendance records, assignments, etc.) will be deleted. This cannot be undone.
            </p>
            <div className="flex gap-3 justify-center pt-2">
              <button onClick={() => setRemoveId(null)}
                className="px-5 py-2 rounded-xl border border-white/10 text-white/60 hover:text-white text-sm transition">Cancel</button>
              <button onClick={handleRemove}
                className="px-5 py-2 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30 text-sm transition">Remove</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}