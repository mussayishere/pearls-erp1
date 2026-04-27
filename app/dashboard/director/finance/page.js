"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

export default function Finance() {
  const [entries, setEntries] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addError, setAddError] = useState("");

  const today = new Date().toISOString().split("T")[0];

  const [newEntry, setNewEntry] = useState({
    institution_id: "",
    type: "income",
    category: "",
    amount: "",
    description: "",
  });

  const [resetConfirm, setResetConfirm] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEntries();
    fetchInstitutions();
  }, []);

  async function fetchEntries() {
    const { data } = await supabase
      .from("finance_entries")
      .select("*, created_by_profile:profiles(full_name), institution:institutions(name)")
      .order("created_at", { ascending: false });
    setEntries(data || []);
    setLoading(false);
  }

  async function fetchInstitutions() {
    const { data } = await supabase.from("institutions").select("*");
    setInstitutions(data || []);
  }

  async function handleAddEntry(e) {
    e.preventDefault();
    setAddError("");
    setSaving(true);

    // Basic validation
    if (!newEntry.amount || isNaN(parseFloat(newEntry.amount))) {
      setAddError("Please enter a valid amount.");
      setSaving(false);
      return;
    }

    const { data: authData } = await supabase.auth.getUser();
    const userId = authData?.user?.id;

    if (!userId) {
      setAddError("You must be logged in.");
      setSaving(false);
      return;
    }

    const payload = {
      institution_id: newEntry.institution_id || null,
      type: newEntry.type,
      category: newEntry.category,
      description: newEntry.description,
      amount: parseFloat(newEntry.amount),
      entry_date: today,          // <--- locked to today's date
      created_by: userId,
    };

    const { error } = await supabase.from("finance_entries").insert([payload]);

    if (error) {
      setAddError(error.message);
      setSaving(false);
      return;
    }

    // Success
    setShowAdd(false);
    setSaving(false);
    setNewEntry({
      institution_id: "",
      type: "income",
      category: "",
      amount: "",
      description: "",
    });
    fetchEntries();
  }

  async function handleResetAll() {
    await supabase.from("finance_entries").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    setResetConfirm(false);
    fetchEntries();
  }

  const totalIncome = entries.filter(e => e.type === "income").reduce((s, e) => s + parseFloat(e.amount), 0);
  const totalExpense = entries.filter(e => e.type === "expense").reduce((s, e) => s + parseFloat(e.amount), 0);

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-display)]">Finance</h1>
        <div className="flex gap-3">
          <button
            onClick={() => setShowAdd(true)}
            className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition"
          >
            Add Entry
          </button>
          <button
            onClick={() => setResetConfirm(true)}
            className="bg-red-500/20 border border-red-400/40 text-red-300 px-4 py-2 rounded-full text-sm hover:bg-red-500/30 transition"
          >
            Reset All
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-royal-900/30 rounded-2xl p-5">
          <p className="text-gold-200/60 text-sm">Total Income</p>
          <p className="text-green-400 text-xl font-bold">PKR {totalIncome.toLocaleString()}</p>
        </div>
        <div className="bg-royal-900/30 rounded-2xl p-5">
          <p className="text-gold-200/60 text-sm">Total Expense</p>
          <p className="text-red-400 text-xl font-bold">PKR {totalExpense.toLocaleString()}</p>
        </div>
        <div className="bg-royal-900/30 rounded-2xl p-5">
          <p className="text-gold-200/60 text-sm">Net Profit</p>
          <p className="text-gold-400 text-xl font-bold">PKR {(totalIncome - totalExpense).toLocaleString()}</p>
        </div>
      </div>

      {/* Entries table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Institution</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Description</th>
              <th className="py-3 px-4">Amount</th>
              <th className="py-3 px-4">Entered By</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-gold-200/40">
                  No finance entries yet. Add one to get started.
                </td>
              </tr>
            )}
            {entries.map((entry) => (
              <tr key={entry.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-3 px-4 text-gold-200/80">{entry.entry_date || entry.created_at?.slice(0, 10)}</td>
                <td className="py-3 px-4">
                  <span className={entry.type === "income" ? "text-green-400" : "text-red-400"}>
                    {entry.type}
                  </span>
                </td>
                <td className="py-3 px-4 text-gold-200/80">{entry.institution?.name || "All"}</td>
                <td className="py-3 px-4 text-gold-200/80">{entry.category}</td>
                <td className="py-3 px-4 text-white">{entry.description}</td>
                <td className="py-3 px-4 text-gold-400 font-mono">PKR {entry.amount?.toLocaleString()}</td>
                <td className="py-3 px-4 text-gold-200/80">{entry.created_by_profile?.full_name || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Entry Modal */}
      {showAdd && (
        <Modal onClose={() => setShowAdd(false)}>
          <form onSubmit={handleAddEntry} className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400 mb-4 font-[family-name:var(--font-display)]">
              New Finance Entry
            </h2>

            {addError && (
              <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">
                {addError}
              </div>
            )}

            <div>
              <label className="text-gold-200 text-sm">Type</label>
              <select
                value={newEntry.type}
                onChange={(e) => setNewEntry({ ...newEntry, type: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              >
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
            </div>

            <div>
              <label className="text-gold-200 text-sm">Institution</label>
              <select
                value={newEntry.institution_id}
                onChange={(e) => setNewEntry({ ...newEntry, institution_id: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              >
                <option value="">All Institutions</option>
                {institutions.map((inst) => (
                  <option key={inst.id} value={inst.id}>{inst.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-gold-200 text-sm">Category</label>
              <input
                type="text"
                value={newEntry.category}
                onChange={(e) => setNewEntry({ ...newEntry, category: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                placeholder="e.g. Salary, Supplies"
              />
            </div>

            <div>
              <label className="text-gold-200 text-sm">Description</label>
              <input
                type="text"
                value={newEntry.description}
                onChange={(e) => setNewEntry({ ...newEntry, description: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                placeholder="What is this entry for?"
              />
            </div>

            <div>
              <label className="text-gold-200 text-sm">Amount (PKR)</label>
              <input
                type="number"
                value={newEntry.amount}
                onChange={(e) => setNewEntry({ ...newEntry, amount: e.target.value })}
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                placeholder="0"
                required
              />
            </div>

            {/* Date is shown but locked */}
            <div>
              <label className="text-gold-200 text-sm">Date (auto‑filled today)</label>
              <input
                type="date"
                value={today}
                disabled
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200/50 mt-1 cursor-not-allowed"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full bg-gold-500 text-royal-950 py-3 rounded-full font-semibold hover:bg-gold-400 transition disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save Entry"}
            </button>
          </form>
        </Modal>
      )}

      {/* Reset confirmation */}
      {resetConfirm && (
        <Modal onClose={() => setResetConfirm(false)}>
          <div className="text-center">
            <h2 className="text-xl font-bold text-red-400 mb-4">Reset All Finance Data?</h2>
            <p className="text-gold-200/80 mb-6">This permanently deletes every entry. This cannot be undone.</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => setResetConfirm(false)}
                className="border border-gold-500 text-gold-400 px-4 py-2 rounded-full"
              >
                Cancel
              </button>
              <button
                onClick={handleResetAll}
                className="bg-red-600 text-white px-4 py-2 rounded-full"
              >
                Reset All
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

// Reusable Modal component
function Modal({ onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => {
        // Only close if the mousedown started on the overlay, not inside modal
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-royal-800 border border-gold-500/20 rounded-3xl p-8 max-w-md w-full mx-4"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button onClick={onClose} className="text-gold-400 hover:text-gold-300">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}