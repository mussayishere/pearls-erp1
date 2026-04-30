"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";

export default function OutstandingDues() {
  const [dues, setDues] = useState([]);
  const [institutions, setInstitutions] = useState([]);
  const [classes, setClasses] = useState([]);
  const [filterInstitution, setFilterInstitution] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [search, setSearch] = useState("");

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    supabase
      .from("institutions")
      .select("*")
      .then(({ data }) => setInstitutions(data || []));
  }, []);

  useEffect(() => {
    if (!filterInstitution) {
      setClasses([]);
      return;
    }
    supabase
      .from("classes")
      .select("id, name")
      .eq("institution_id", filterInstitution)
      .then(({ data }) => setClasses(data || []));
  }, [filterInstitution]);

  useEffect(() => {
    const fetchDues = async () => {
      // Get all unpaid/partial/overdue fees
      let query = supabase
        .from("fees")
        .select("*, student:profiles(full_name, email), institution:institutions(name)")
        .or("status.eq.unpaid,status.eq.overdue,status.eq.partial");

      if (filterInstitution) query = query.eq("institution_id", filterInstitution);

      if (filterClass) {
        const { data: sections } = await supabase
          .from("sections")
          .select("id")
          .eq("class_id", filterClass);
        const secIds = (sections || []).map((s) => s.id);
        const { data: enrolls } = await supabase
          .from("student_enrollments")
          .select("student_id")
          .in("section_id", secIds);
        const studentIds = (enrolls || []).map((e) => e.student_id);
        if (studentIds.length) query = query.in("student_id", studentIds);
      }

      if (search) {
        const { data: matching } = await supabase
          .from("profiles")
          .select("id")
          .ilike("full_name", `%${search}%`);
        const ids = (matching || []).map((s) => s.id);
        if (ids.length) query = query.in("student_id", ids);
      }

      const { data } = await query.order("month");
      setDues(data || []);
    };

    fetchDues();
  }, [filterInstitution, filterClass, search]);

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6">Outstanding Dues</h1>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          placeholder="Student name"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-royal-900/50 border border-white/10 rounded-xl px-4 py-2 text-gold-200 w-48"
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

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-2">Student</th>
              <th className="py-3 px-2">Institution</th>
              <th className="py-3 px-2">Month</th>
              <th className="py-3 px-2">Due</th>
              <th className="py-3 px-2">Paid</th>
              <th className="py-3 px-2">Balance</th>
              <th className="py-3 px-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {dues.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-gold-200/40">
                  No outstanding dues found.
                </td>
              </tr>
            )}
            {dues.map((d) => {
              const balance = (d.amount_due || 0) - (d.amount_paid || 0);
              const isOverdue = d.due_date && d.due_date < today && d.status !== "paid";

              return (
                <tr key={d.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-2 px-2 text-white">{d.student?.full_name}</td>
                  <td className="py-2 px-2 text-gold-200/80">{d.institution?.name}</td>
                  <td className="py-2 px-2 text-gold-200/80">{d.month}</td>
                  <td className="py-2 px-2 text-gold-200/80">
                    {d.amount_due?.toLocaleString()}
                  </td>
                  <td className="py-2 px-2 text-gold-200/80">
                    {d.amount_paid?.toLocaleString() || 0}
                  </td>
                  <td className="py-2 px-2 text-gold-200/80">
                    {balance.toLocaleString()}
                  </td>
                  <td className="py-2 px-2">
                    <span
                      className={`px-2 py-1 rounded-full text-xs ${
                        isOverdue
                          ? "bg-red-900/30 text-red-400"
                          : "bg-yellow-900/30 text-yellow-400"
                      }`}
                    >
                      {isOverdue ? "overdue" : d.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}