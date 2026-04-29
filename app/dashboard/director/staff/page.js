"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

/* ============================================
   Reusable Custom Select (same as admissions)
   ============================================ */
function CustomSelect({ label, name, value, onChange, options, required }) {
  const [open, setOpen] = useState(false);

  const currentLabel =
    options.find((opt) => opt.value === value)?.label || "Select…";

  return (
    <div className="flex flex-col gap-1 relative">
      <label className="text-gold-200 text-sm font-medium">{label}</label>

      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-left text-gold-200 flex items-center justify-between focus:outline-none focus:border-gold-500/50 transition"
      >
        <span className={value ? "" : "text-gold-200/30"}>{currentLabel}</span>
        <svg
          className={`w-4 h-4 text-gold-400 transition-transform ${
            open ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {open && (
        <div className="absolute top-full mt-2 w-full bg-royal-800/40 backdrop-blur-2xl border border-white/10 rounded-xl shadow-2xl z-20 overflow-hidden">
          {options.map((opt) => (
            <div
              key={opt.value}
              onClick={() => {
                onChange({ target: { name, value: opt.value } });
                setOpen(false);
              }}
              className="px-4 py-3 text-gold-200 hover:bg-royal-700/60 cursor-pointer transition text-sm"
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ============================================
   Main Staff Page
   ============================================ */
export default function Staff() {
  const [staff, setStaff] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formRole, setFormRole] = useState("teacher");
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    password: "",
    institution_ids: [],
  });
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    fetchStaff();
    fetchInstitutions();
  }, []);

  async function fetchStaff() {
    const { data } = await supabase
      .from("profiles")
      .select("*, institutions:primary_institution(name)")
      .in("role", ["teacher", "principal", "admin"]);
    setStaff(data || []);
  }

  async function fetchInstitutions() {
    const { data } = await supabase.from("institutions").select("*");
    setInstitutions(data || []);
  }

  async function handleAddStaff(e) {
  e.preventDefault();
  setError("");
  setSuccessMsg("");

  if (formRole !== "admin" && formData.institution_ids.length === 0) {
    setError("Please select at least one institution.");
    return;
  }

  // Get the director's current session token
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    setError("You are not logged in.");
    return;
  }

  // Use the safe API route (no session switch)
  const primaryInst = formRole !== "admin" ? formData.institution_ids[0] : null;

  const res = await fetch("/api/admin/create-user", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: formData.email,
      password: formData.password,
      full_name: formData.full_name,
      role: formRole,
      institution_id: primaryInst,
      adminToken: session.access_token,
    }),
  });

  const result = await res.json();

  if (!res.ok) {
    setError(result.error || "Failed to create staff.");
    return;
  }

  // If multiple institutions were selected (for teacher / principal),
  // insert the extra links into user_institutions
  if (formRole !== "admin" && formData.institution_ids.length > 1) {
    const userId = result.userId;
    const rows = formData.institution_ids.map((instId) => ({
      user_id: userId,
      institution_id: instId,
    }));
    await supabase.from("user_institutions").insert(rows);
  }

  setShowForm(false);
  setFormData({ full_name: "", email: "", password: "", institution_ids: [] });
  setSuccessMsg("Staff added successfully!");
  fetchStaff();
}

  const toggleInstitution = (instId) => {
    setFormData((prev) => {
      const already = prev.institution_ids.includes(instId);
      return {
        ...prev,
        institution_ids: already
          ? prev.institution_ids.filter((id) => id !== instId)
          : [...prev.institution_ids, instId],
      };
    });
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-white font-[family-name:var(--font-display)]">
          Staff
        </h1>
        <button
          onClick={() => setShowForm(true)}
          className="bg-gold-500 text-royal-950 px-4 py-2 rounded-full text-sm font-semibold hover:bg-gold-400 transition"
        >
          Add Staff
        </button>
      </div>

      {successMsg && (
        <div className="mb-4 bg-green-900/20 border border-green-500/50 rounded-xl p-3 text-green-300 text-sm">
          {successMsg}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Institution</th>
              <th className="py-3 px-4">Email</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s) => (
              <tr key={s.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-3 px-4 text-white">{s.full_name}</td>
                <td className="py-3 px-4 text-gold-200/80 capitalize">{s.role}</td>
                <td className="py-3 px-4 text-gold-200/80">
                  {s.institutions?.name || "All"}
                </td>
                <td className="py-3 px-4 text-gold-200/80">{s.email || s.id}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Staff Modal */}
      {showForm && (
        <Modal onClose={() => setShowForm(false)}>
          <form onSubmit={handleAddStaff} className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400 mb-4 font-[family-name:var(--font-display)]">
              Add Staff
            </h2>

            {error && (
              <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">
                {error}
              </div>
            )}

            {/* Custom Role Dropdown */}
            <CustomSelect
              label="Role"
              name="role"
              value={formRole}
              onChange={(e) => setFormRole(e.target.value)}
              options={[
                { value: "teacher", label: "Teacher" },
                { value: "principal", label: "Principal" },
                { value: "admin", label: "Admin" },
              ]}
              required
            />

            {/* Full Name */}
            <div>
              <label className="text-gold-200 text-sm">Full Name</label>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) =>
                  setFormData({ ...formData, full_name: e.target.value })
                }
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                required
              />
            </div>

            {/* Email */}
            <div>
              <label className="text-gold-200 text-sm">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                required
              />
            </div>

            {/* Password */}
            <div>
              <label className="text-gold-200 text-sm">Password</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                required
                minLength={6}
              />
            </div>

            {/* Institution selection – redesigned */}
            {formRole !== "admin" && (
              <div>
                <label className="text-gold-200 text-sm mb-2 block">
                  Institutions (select at least one)
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {institutions.map((inst) => {
                    const isChecked = formData.institution_ids.includes(inst.id);
                    return (
                      <button
                        type="button"
                        key={inst.id}
                        onClick={() => toggleInstitution(inst.id)}
                        className={`flex items-center gap-2 p-3 rounded-xl border-2 transition-all duration-200 ${
                          isChecked
                            ? "border-gold-500 bg-gold-500/10 shadow-[0_0_12px_rgba(212,175,55,0.25)]"
                            : "border-white/10 bg-royal-900/30 hover:border-gold-500/40"
                        }`}
                      >
                        <div
                          className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition ${
                            isChecked
                              ? "bg-gold-500 border-2 border-gold-500"
                              : "border-2 border-white/20"
                          }`}
                        >
                          {isChecked && (
                            <svg
                              className="w-3 h-3 text-royal-950"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={3}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          )}
                        </div>
                        <span className="text-sm text-gold-200">{inst.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full bg-gold-500 text-royal-950 py-3 rounded-full font-semibold hover:bg-gold-400 transition"
            >
              Create Staff Account
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}

// Modal component (unchanged)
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