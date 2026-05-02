"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";

export default function OutstandingDues() {
  const { profile } = useAuth();
  const [dues, setDues] = useState([]);               // now contains aggregated rows
  const [institutions, setInstitutions] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filterInstitution, setFilterInstitution] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const today = new Date().toISOString().split("T")[0];

  // Fetch institutions for filter dropdown
  useEffect(() => {
    supabase
      .from("institutions")
      .select("id, name")
      .order("name")
      .then(({ data, error: err }) => {
        if (!err) {
          setInstitutions(data || []);
          if (profile?.primary_institution) {
            setFilterInstitution(profile.primary_institution);
          }
        }
      });
  }, [profile]);

  // Fetch classes when institution changes
  useEffect(() => {
    if (!filterInstitution) {
      setClasses([]);
      return;
    }
    supabase
      .from("classes")
      .select("id, name")
      .eq("institution_id", filterInstitution)
      .order("name")
      .then(({ data, error: err }) => {
        if (!err) setClasses(data || []);
      });
  }, [filterInstitution]);

  // Main fetch function – aggregates by student
  const fetchDues = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      // 1. Get all unpaid/overdue/partial fees, with necessary filters
      let query = supabase
        .from("fees")
        .select("id, student_id, institution_id, month, amount_due, amount_paid, status, due_date")
        .or("status.eq.unpaid,status.eq.overdue,status.eq.partial");

      if (filterInstitution) query = query.eq("institution_id", filterInstitution);

      // Filter by class → find students enrolled in that class
      if (filterClass) {
        const { data: sections } = await supabase
          .from("sections")
          .select("id")
          .eq("class_id", filterClass);
        const secIds = (sections || []).map((s) => s.id);
        if (secIds.length === 0) {
          setDues([]);
          setLoading(false);
          return;
        }

        const { data: enrolls } = await supabase
          .from("student_enrollments")
          .select("student_id")
          .in("section_id", secIds);
        const studentIds = (enrolls || []).map((e) => e.student_id);
        if (studentIds.length === 0) {
          setDues([]);
          setLoading(false);
          return;
        }
        query = query.in("student_id", studentIds);
      }

      const { data: rawFees, error: err } = await query;
      if (err) throw err;

      // 2. Filter by search term (name match – we'll fetch names later)
      const filtered = rawFees || [];

      // 3. Group by student_id → aggregate amounts
      const groupedMap = new Map();
      filtered.forEach((f) => {
        const key = f.student_id;
        if (!groupedMap.has(key)) {
          groupedMap.set(key, {
            student_id: key,
            institution_id: f.institution_id,
            due_total: 0,
            paid_total: 0,
            most_recent_due_date: f.due_date,
            has_overdue: false,        // if any record is overdue
          });
        }
        const entry = groupedMap.get(key);
        entry.due_total += Number(f.amount_due) || 0;
        entry.paid_total += Number(f.amount_paid) || 0;
        // keep the latest due date (for sorting)
        if (f.due_date && f.due_date < entry.most_recent_due_date) {
          entry.most_recent_due_date = f.due_date;
        }
        if (f.status === "overdue" || (f.due_date && f.due_date < today && f.status !== "paid")) {
          entry.has_overdue = true;
        }
      });

      let aggregated = Array.from(groupedMap.values());

      // Apply search filter again after fetching names
      if (search.trim()) {
        const lowerSearch = search.toLowerCase();
        // We need to fetch names for all students to filter – better to pre-filter
        // We'll fetch all student names once and then filter locally
      }

      // 4. Fetch student names and institution names manually (no auto‑joins)
      const studentIds = aggregated.map((row) => row.student_id);
      const nameMap = {};
      if (studentIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", studentIds);
        (profiles || []).forEach((p) => {
          nameMap[p.id] = p;
        });
      }

      // Fetch institution names (only for distinct institutions)
      const instIds = [...new Set(aggregated.map((r) => r.institution_id).filter(Boolean))];
      const instNameMap = {};
      if (instIds.length > 0) {
        const { data: insts } = await supabase
          .from("institutions")
          .select("id, name")
          .in("id", instIds);
        (insts || []).forEach((i) => {
          instNameMap[i.id] = i.name;
        });
      }

      // 5. Build final list with names and search filter
      let final = aggregated.map((row) => {
        const profile = nameMap[row.student_id] || {};
        const institutionName = instNameMap[row.institution_id] || "—";
        const balance = row.due_total - row.paid_total;

        let overallStatus = "unpaid";
        if (balance <= 0) overallStatus = "paid";
        else if (row.has_overdue) overallStatus = "overdue";

        return {
          ...row,
          student_name: profile.full_name || "Unknown",
          email: profile.email || "",
          institution_name: institutionName,
          balance,
          overallStatus,
        };
      });

      // Apply search filter on final list
      if (search.trim()) {
        const lower = search.toLowerCase();
        final = final.filter(
          (f) =>
            f.student_name.toLowerCase().includes(lower) ||
            f.email.toLowerCase().includes(lower)
        );
      }

      // Sort by balance descending (most overdue first)
      final.sort((a, b) => b.balance - a.balance);

      setDues(final);
    } catch (err) {
      setError("Could not load dues: " + err.message);
    } finally {
      setLoading(false);
    }
  }, [filterInstitution, filterClass, search]);

  useEffect(() => {
    fetchDues();
  }, [fetchDues]);

  const totalBalance = dues.reduce((sum, d) => sum + d.balance, 0);
  const isLocked = !!profile?.primary_institution;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">
        Outstanding Dues (by student)
      </h1>

      {error && (
        <div className="mb-4 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        <input
          type="text"
          placeholder="Search student name or email…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 text-sm w-56"
        />
        <div className="w-48">
          <CustomSelect
            value={filterInstitution}
            onChange={(v) => {
              setFilterInstitution(v);
              setFilterClass("");
            }}
            options={institutions.map((i) => ({ value: i.id, label: i.name }))}
            placeholder="All Institutions"
            disabled={isLocked}
          />
        </div>
        <div className="w-48">
          <CustomSelect
            value={filterClass}
            onChange={setFilterClass}
            options={classes.map((c) => ({ value: c.id, label: c.name }))}
            placeholder="All Classes"
            disabled={!filterInstitution}
          />
        </div>
      </div>

      {/* Summary */}
      {!loading && dues.length > 0 && (
        <div className="mb-4 flex items-center gap-4">
          <span className="text-gold-200/60 text-sm">
            {dues.length} student{dues.length !== 1 ? "s" : ""}
          </span>
          <span className="text-red-400 text-sm font-medium">
            Total Outstanding: PKR {totalBalance.toLocaleString()}
          </span>
        </div>
      )}

      {loading ? (
        <p className="text-gold-200/60 text-sm p-4">Loading dues…</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
                <th className="py-3 px-2">Student</th>
                <th className="py-3 px-2">Institution</th>
                <th className="py-3 px-2">Total Due</th>
                <th className="py-3 px-2">Total Paid</th>
                <th className="py-3 px-2">Balance</th>
                <th className="py-3 px-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {dues.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-gold-200/40">
                    No outstanding dues found.
                  </td>
                </tr>
              )}
              {dues.map((d) => {
                const statusLabel = d.overallStatus;
                const statusClass =
                  statusLabel === "overdue"
                    ? "bg-red-900/30 text-red-400 border-red-500/30"
                    : statusLabel === "unpaid"
                    ? "bg-yellow-900/30 text-yellow-400 border-yellow-500/30"
                    : "bg-green-900/30 text-green-400 border-green-500/30";

                return (
                  <tr key={d.student_id} className="border-b border-white/5 hover:bg-white/5">
                    <td className="py-2 px-2 text-white">
                      <div>{d.student_name}</div>
                      {d.email && <div className="text-xs text-gold-200/40">{d.email}</div>}
                    </td>
                    <td className="py-2 px-2 text-gold-200/80">{d.institution_name}</td>
                    <td className="py-2 px-2 text-gold-200/80">PKR {d.due_total.toLocaleString()}</td>
                    <td className="py-2 px-2 text-gold-200/80">PKR {d.paid_total.toLocaleString()}</td>
                    <td className="py-2 px-2 text-red-400 font-medium">PKR {d.balance.toLocaleString()}</td>
                    <td className="py-2 px-2">
                      <span className={`px-2 py-0.5 rounded-full text-xs border capitalize ${statusClass}`}>
                        {statusLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}