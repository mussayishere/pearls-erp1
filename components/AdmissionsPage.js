"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

/* ============================================
   Portal‑based Custom Select
   ============================================ */
function CustomSelect({ value, onChange, options, disabled = false }) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 });
  const buttonRef = useRef(null);

  const selectedLabel = options.find((o) => o.value === value)?.label || value;

  const updateCoords = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setCoords({
        top: rect.bottom + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
      });
    }
  };

  const handleToggle = () => {
    if (disabled) return;
    if (!open) {
      updateCoords();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (
        buttonRef.current &&
        !buttonRef.current.contains(e.target) &&
        !document.getElementById("custom-dropdown-list")?.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = () => updateCoords();
    window.addEventListener("scroll", handler, true);
    window.addEventListener("resize", handler);
    return () => {
      window.removeEventListener("scroll", handler, true);
      window.removeEventListener("resize", handler);
    };
  }, [open]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-left flex items-center justify-between w-full transition ${
          disabled ? "cursor-not-allowed opacity-60" : "hover:border-gold-500/50"
        }`}
      >
        <span className="text-gold-200 text-sm">{selectedLabel}</span>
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
        <div
          id="custom-dropdown-list"
          className="fixed z-[9999] rounded-xl border border-white/10 bg-royal-800/90 backdrop-blur-2xl shadow-2xl overflow-hidden"
          style={{
            top: coords.top + 4,
            left: coords.left,
            width: coords.width,
          }}
        >
          {options.map((opt) => (
            <div
              key={opt.value}
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onChange(opt.value);
                setOpen(false);
              }}
              className="px-4 py-3 text-gold-200 hover:bg-white/5 cursor-pointer transition text-sm"
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </>
  );
}

/* ============================================
   Shared Admissions Page
   ============================================ */
export default function AdmissionsPage() {
  const { user, profile } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Enrollment modal states
  const [enrollModal, setEnrollModal] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [enrollSection, setEnrollSection] = useState("");
  const [enrollEmail, setEnrollEmail] = useState("");        // <-- editable email
  const [enrollPassword, setEnrollPassword] = useState("");
  const [sections, setSections] = useState([]);
  const [enrollError, setEnrollError] = useState("");
  const [enrolling, setEnrolling] = useState(false);

  const statusOptions = [
    { value: "admitted", label: "Admitted" },
    { value: "rejected", label: "Rejected" },
  ];

  const isDirector = profile?.role === "director";

  useEffect(() => {
    if (!user || !profile) return;
    fetchData();
  }, [user, profile]);

  async function fetchData() {
    let query = supabase.from("applications").select("*");

    if (!isDirector && profile?.primary_institution) {
      const { data: inst } = await supabase
        .from("institutions")
        .select("slug")
        .eq("id", profile.primary_institution)
        .single();
      if (inst?.slug) {
        query = query.eq("institution_slug", inst.slug);
      }
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    query = query
      .or(`status.eq.new,and(status.eq.admitted,reviewed_at.gt.${oneHourAgo})`)
      .order("created_at", { ascending: false });

    const { data } = await query;
    setApplications(data || []);
    setLoading(false);
  }

  async function handleStatusChange(appId, newStatus) {
    if (newStatus === "admitted") {
      await supabase
        .from("applications")
        .update({ status: "admitted", reviewed_at: new Date().toISOString() })
        .eq("id", appId);
    } else if (newStatus === "rejected") {
      await supabase.from("applications").delete().eq("id", appId);
    } else {
      await supabase.from("applications").update({ status: newStatus }).eq("id", appId);
    }
    fetchData();
  }

  async function handleRemove(appId) {
    await supabase.from("applications").delete().eq("id", appId);
    fetchData();
  }

  function openEnrollModal(app) {
    setSelectedApp(app);
    setEnrollSection("");

    // Use guardian email if available, otherwise fallback to auto‑generated
    const defaultEmail = app.guardian_email
      ? app.guardian_email.trim()
      : `${app.applicant_name.toLowerCase().replace(/\s+/g, ".")}@stu.pearls.edu.pk`;
    setEnrollEmail(defaultEmail);

    setEnrollPassword("");
    setEnrollError("");
    setSections([]);
    setEnrollModal(true);

    if (app.applying_for_class) {
      supabase
        .from("sections")
        .select("id, name, class:classes(name)")
        .eq("class.name", app.applying_for_class)
        .then(({ data }) => {
          if (data) setSections(data);
        });
    }
  }

  async function handleEnroll() {
    if (!selectedApp) return;
    if (!enrollSection) {
      setEnrollError("Please select a section.");
      return;
    }
    if (!enrollEmail || !enrollEmail.trim()) {
      setEnrollError("Please enter a valid email address.");
      return;
    }
    if (!enrollPassword || enrollPassword.length < 6) {
      setEnrollError("Password must be at least 6 characters.");
      return;
    }
    setEnrolling(true);
    setEnrollError("");

    const { data: instData } = await supabase
      .from("institutions")
      .select("id")
      .eq("slug", selectedApp.institution_slug)
      .single();

    if (!instData) {
      setEnrollError("Could not find institution.");
      setEnrolling(false);
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setEnrollError("You are not logged in.");
      setEnrolling(false);
      return;
    }

    const email = enrollEmail.trim();

    const res = await fetch("/api/admin/create-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password: enrollPassword,
        full_name: selectedApp.applicant_name,
        role: "student",
        institution_id: instData.id,
        adminToken: session.access_token,
      }),
    });

    const result = await res.json();
    if (!res.ok) {
      setEnrollError(result.error || "Failed to create student.");
      setEnrolling(false);
      return;
    }

    await supabase
      .from("applications")
      .update({
        status: "admitted",
        reviewed_at: new Date().toISOString(),
        enrolled_section: enrollSection,
        enrolled_class: selectedApp.applying_for_class,
      })
      .eq("id", selectedApp.id);

    setEnrollModal(false);
    fetchData();
  }

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">
        Admissions
      </h1>

      {applications.length === 0 ? (
        <p className="text-gold-200/60">No pending applications.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
                <th className="py-3 px-4">Applicant</th>
                <th className="py-3 px-4">Institution</th>
                <th className="py-3 px-4">Applying For</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4 text-white">{app.applicant_name}</td>
                  <td className="py-3 px-4 text-gold-200/80 capitalize">{app.institution_slug}</td>
                  <td className="py-3 px-4 text-gold-200/80">{app.applying_for_class || "N/A"}</td>
                  <td className="py-3 px-4 w-40">
                    {app.status === "admitted" || app.status === "rejected" ? (
                      <span
                        className={`text-xs px-2 py-1 rounded-full ${
                          app.status === "admitted"
                            ? "bg-green-900/30 text-green-400"
                            : "bg-red-900/30 text-red-400"
                        }`}
                      >
                        {app.status}
                      </span>
                    ) : (
                      <CustomSelect
                        value={app.status}
                        onChange={(newStatus) => handleStatusChange(app.id, newStatus)}
                        options={statusOptions}
                      />
                    )}
                  </td>
                  <td className="py-3 px-4">
                    {app.enrolled_section ? (
                      <span className="text-green-400 text-xs font-semibold px-2 py-1 rounded-full bg-green-900/20">
                        Enrolled
                      </span>
                    ) : app.status === "admitted" ? (
                      <button
                        onClick={() => openEnrollModal(app)}
                        className="bg-gold-500 text-royal-950 px-3 py-1 rounded-full text-xs font-semibold hover:bg-gold-400 transition"
                      >
                        Enroll
                      </button>
                    ) : app.status === "rejected" && (
                      <button
                        onClick={() => handleRemove(app.id)}
                        className="bg-red-500/20 border border-red-400/40 text-red-300 px-3 py-1 rounded-full text-xs font-semibold hover:bg-red-500/30 transition"
                      >
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {enrollModal && selectedApp && (
        <Modal onClose={() => setEnrollModal(false)}>
          <div className="space-y-4">
            <h2 className="text-xl font-bold text-gold-400 mb-4 font-[family-name:var(--font-display)]">
              Enroll {selectedApp.applicant_name}
            </h2>
            {enrollError && (
              <div className="bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">
                {enrollError}
              </div>
            )}
            <div>
              <label className="text-gold-200 text-sm">Institution</label>
              <input
                type="text"
                value={selectedApp.institution_slug}
                disabled
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200/50 mt-1 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Class</label>
              <input
                type="text"
                value={selectedApp.applying_for_class || "N/A"}
                disabled
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200/50 mt-1 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Section</label>
              <CustomSelect
                value={enrollSection}
                onChange={setEnrollSection}
                options={sections.map((s) => ({
                  value: s.id,
                  label: `${s.name} (${s.class?.name || ""})`,
                }))}
              />
            </div>
            {/* Student Email – pre‑filled with guardian email */}
            <div>
              <label className="text-gold-200 text-sm">Student Email</label>
              <input
                type="email"
                value={enrollEmail}
                onChange={(e) => setEnrollEmail(e.target.value)}
                placeholder="student@email.com"
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
                required
              />
            </div>
            <div>
              <label className="text-gold-200 text-sm">Temporary Password</label>
              <input
                type="password"
                value={enrollPassword}
                onChange={(e) => setEnrollPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1"
              />
            </div>
            <button
              onClick={handleEnroll}
              disabled={enrolling}
              className="w-full bg-gold-500 text-royal-950 py-3 rounded-full font-semibold hover:bg-gold-400 transition disabled:opacity-50"
            >
              {enrolling ? "Enrolling…" : "Add Student"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function Modal({ onClose, children }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-royal-800 border border-gold-500/20 rounded-3xl p-8 max-w-md w-full mx-4"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button onClick={onClose} className="text-gold-400 hover:text-gold-300">
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}