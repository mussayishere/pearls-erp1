"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";

export default function AuditLogPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [filterAction, setFilterAction] = useState("all");
  const [filterInstitution, setFilterInstitution] = useState("");
  const [institutions, setInstitutions] = useState([]);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const actionTypes = [
    { value: "all", label: "All Actions" },
    { value: "admission", label: "Admission" },
    { value: "student_added", label: "Student Added" },
    { value: "teacher_added", label: "Teacher Added" },
    { value: "principal_added", label: "Principal Added" },
    { value: "admin_added", label: "Admin Added" },
    { value: "finance_entry", label: "Finance Entry" },
    { value: "class_assignment", label: "Class Assignment" },
  ];

  // Load institutions for filter
  useEffect(() => {
    supabase.from("institutions").select("*").order("name").then(({ data }) => setInstitutions(data || []));
  }, []);

  // Load all logs from multiple tables
  useEffect(() => {
    fetchLogs();
  }, []);   // we'll refetch when filters change by calling fetchLogs manually

  async function fetchLogs() {
    setLoading(true);
    const limit = 100;   // per source

    // 1. Admissions
    let appQuery = supabase
      .from("applications")
      .select("*, reviewer:profiles!applications_reviewed_by_fkey(full_name), institution:institutions(name)")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (filterInstitution) appQuery = appQuery.eq("institution_slug", filterInstitution);

    const { data: admissions } = await appQuery;

    // 2. Finance entries
    let finQuery = supabase
      .from("finance_entries")
      .select("*, creator:profiles!finance_entries_created_by_fkey(full_name), institution:institutions(name)")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (filterInstitution) finQuery = finQuery.eq("institution_id", filterInstitution);

    const { data: financeEntries } = await finQuery;

    // 3. Class-teacher assignments
    let assignQuery = supabase
      .from("class_teacher_assignments")
      .select("*, assigner:profiles!class_teacher_assignments_assigned_by_fkey(full_name), class:classes(name, institution:institutions(name))")
      .order("created_at", { ascending: false })
      .limit(limit);
    // For institution filtering, we would need to join through classes -> institution. For simplicity, we'll filter after fetch if needed.
    const { data: assignments } = await assignQuery;

    // 4. New profiles (students, teachers, principals, admins)
    let profQuery = supabase
      .from("profiles")
      .select("*, institution:primary_institution(name)")
      .in("role", ["student", "teacher", "principal", "admin"])
      .order("created_at", { ascending: false })
      .limit(limit);
    if (filterInstitution) profQuery = profQuery.eq("primary_institution", filterInstitution);

    const { data: profiles } = await profQuery;

    // Transform each source into a unified log entry
    const unified = [];

    // Admissions
    (admissions || []).forEach((a) => {
      unified.push({
        id: `app-${a.id}`,
        action: "admission",
        description: `Application #${a.id?.slice(0, 8)} – ${a.applicant_name}`,
        timestamp: a.created_at,
        actor: a.reviewer?.full_name || "—",
        institution: a.institution?.name || a.institution_slug,
        details: `Status: ${a.status}`,
      });
    });

    // Finance
    (financeEntries || []).forEach((f) => {
      unified.push({
        id: `fin-${f.id}`,
        action: "finance_entry",
        description: `${f.type?.toUpperCase()}: ${f.category || ""}`,
        timestamp: f.created_at,
        actor: f.creator?.full_name || "—",
        institution: f.institution?.name || "—",
        details: `Amount: PKR ${f.amount}`,
      });
    });

    // Class Assignments
    (assignments || []).forEach((a) => {
      unified.push({
        id: `assign-${a.id}`,
        action: "class_assignment",
        description: `Assigned teacher to class ${a.class?.name}`,
        timestamp: a.created_at,
        actor: a.assigner?.full_name || "—",
        institution: a.class?.institution?.name || "—",
        details: `Year: ${a.academic_year}`,
      });
    });

    // New Profiles (user creation)
    (profiles || []).forEach((p) => {
      const roleMap = {
        student: "student_added",
        teacher: "teacher_added",
        principal: "principal_added",
        admin: "admin_added",
      };
      unified.push({
        id: `prof-${p.id}`,
        action: roleMap[p.role] || "unknown",
        description: `New ${p.role} created: ${p.full_name || "Unknown"}`,
        timestamp: p.created_at,
        actor: "—",   // We don’t know who created them yet
        institution: p.institution?.name || "—",
        details: p.email || "",
      });
    });

    // Sort by timestamp descending
    unified.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    // Apply date filters locally (since some sources may not have queried with date)
    let filtered = unified;
    if (dateFrom) {
      filtered = filtered.filter((l) => new Date(l.timestamp) >= new Date(dateFrom));
    }
    if (dateTo) {
      const end = new Date(dateTo);
      end.setDate(end.getDate() + 1);
      filtered = filtered.filter((l) => new Date(l.timestamp) < end);
    }

    // Apply action type filter
    if (filterAction !== "all") {
      filtered = filtered.filter((l) => l.action === filterAction);
    }

    setLogs(filtered.slice(0, 200));
    setLoading(false);
  }

  // Manual refresh when filters change
  useEffect(() => {
    fetchLogs();
  }, [filterAction, filterInstitution, dateFrom, dateTo]);

  const resetFilters = () => {
    setFilterAction("all");
    setFilterInstitution("");
    setDateFrom("");
    setDateTo("");
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">Audit Log</h1>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-4 mb-6 items-end">
        <div className="w-40">
          <label className="text-gold-200 text-sm block mb-1">Action</label>
          <CustomSelect
            value={filterAction}
            onChange={setFilterAction}
            options={actionTypes}
            placeholder="All Actions"
          />
        </div>

        <div className="w-48">
          <label className="text-gold-200 text-sm block mb-1">Institution</label>
          <CustomSelect
            value={filterInstitution}
            onChange={setFilterInstitution}
            options={[{ value: "", label: "All Institutions" }, ...institutions.map((i) => ({ value: i.slug, label: i.name }))]}
            placeholder="All Institutions"
          />
        </div>

        <div>
          <label className="text-gold-200 text-sm block mb-1">From</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200"
          />
        </div>
        <div>
          <label className="text-gold-200 text-sm block mb-1">To</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200"
          />
        </div>

        <button
          onClick={resetFilters}
          className="border border-gold-500/40 text-gold-400 px-4 py-2 rounded-full text-sm hover:bg-gold-500/10 transition"
        >
          Reset
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <p className="text-gold-200/60">Loading logs…</p>
      ) : logs.length === 0 ? (
        <p className="text-gold-200/60">No matching activity found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
                <th className="py-3 px-2">Timestamp</th>
                <th className="py-3 px-2">Actor</th>
                <th className="py-3 px-2">Action</th>
                <th className="py-3 px-2">Institution</th>
                <th className="py-3 px-2">Details</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-2 text-gold-200/80 text-xs font-mono">
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td className="py-3 px-2 text-white">{log.actor}</td>
                  <td className="py-3 px-2">
                    <span className="px-2 py-1 rounded-full text-xs font-medium bg-gold-500/20 text-gold-400 capitalize">
                      {log.action.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="py-3 px-2 text-gold-200/80">{log.institution}</td>
                  <td className="py-3 px-2 text-gold-200/80">{log.description} {log.details && `— ${log.details}`}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}