"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const TABLES = [
  "institutions",
  "profiles",
  "classes",
  "sections",
  "subjects",
  "student_enrollments",
  "teacher_section_assignments",
  "attendance",
  "exams",
  "results",
  "timetable_slots",
  "fee_structures",
  "fees",
  "fee_payments",
  "finance_entries",
  "applications",
  "announcements",
  "notes",
  "audit_logs",
  "visa_applications",
  "consultations",
];

export default function DBTest() {
  const [conn, setConn]         = useState({ status: "testing", msg: "" });
  const [tables, setTables]     = useState([]);
  const [authStatus, setAuth]   = useState("checking…");
  const [institutions, setInst] = useState([]);

  useEffect(() => {
    async function run() {
      // 1. Basic connection — institutions table
      const { data: instData, error: instError } = await supabase
        .from("institutions")
        .select("*");

      if (instError) {
        setConn({ status: "error", msg: instError.message });
        setTables(TABLES.map((t) => ({ name: t, ok: null, error: "connection failed" })));
      } else {
        setConn({
          status: "ok",
          msg: `Connected! Found ${instData.length} institution(s).`,
        });
        setInst(instData);

        // 2. Probe each table
        const results = await Promise.all(
          TABLES.map(async (t) => {
            const { error, count } = await supabase
              .from(t)
              .select("*", { count: "exact", head: true });
            return { name: t, ok: !error, count: count ?? 0, error: error?.message };
          })
        );
        setTables(results);
      }

      // 3. Auth session
      const { data: { session } } = await supabase.auth.getSession();
      setAuth(session ? `Signed in as ${session.user.email}` : "Not signed in (anonymous)");
    }

    run();
  }, []);

  const statusColor = {
    testing: "text-yellow-400",
    ok:      "text-green-400",
    error:   "text-red-400",
  }[conn.status];

  return (
    <main className="min-h-screen bg-[#050816] text-white px-6 py-10 font-mono">
      <h1 className="text-2xl font-bold text-yellow-400 mb-8">
        🔌 Pearls ERP — Database Connection Test
      </h1>

      {/* Connection status */}
      <section className="mb-8 bg-white/5 border border-white/10 rounded-2xl p-6">
        <h2 className="text-sm text-white/50 mb-2 uppercase tracking-widest">Connection</h2>
        <p className={`text-lg font-semibold ${statusColor}`}>
          {conn.status === "testing" && "⏳ Testing connection…"}
          {conn.status === "ok"      && `✅ ${conn.msg}`}
          {conn.status === "error"   && `❌ ${conn.msg}`}
        </p>
        <p className="text-white/40 text-sm mt-1">Auth: {authStatus}</p>
        {conn.status === "error" && (
          <div className="mt-4 bg-red-900/30 border border-red-500/30 rounded-xl p-4 text-red-300 text-sm">
            <p className="font-semibold mb-1">Troubleshooting:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Make sure <code>.env.local</code> has the correct <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.</li>
              <li>Restart the dev server after changing <code>.env.local</code>.</li>
              <li>Run <code>database/complete_schema.sql</code> in Supabase SQL Editor.</li>
            </ol>
          </div>
        )}
      </section>

      {/* Institutions */}
      {institutions.length > 0 && (
        <section className="mb-8 bg-white/5 border border-white/10 rounded-2xl p-6">
          <h2 className="text-sm text-white/50 mb-3 uppercase tracking-widest">
            Institutions ({institutions.length})
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {institutions.map((i) => (
              <div
                key={i.id}
                className="bg-white/5 rounded-xl p-3 border border-white/10 flex items-center gap-2"
              >
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: i.color || "#888" }}
                />
                <span className="text-sm text-white/80">{i.name}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Table status */}
      {tables.length > 0 && (
        <section className="bg-white/5 border border-white/10 rounded-2xl p-6">
          <h2 className="text-sm text-white/50 mb-3 uppercase tracking-widest">
            Tables ({tables.filter((t) => t.ok).length}/{tables.length} accessible)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {tables.map((t) => (
              <div
                key={t.name}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm border ${
                  t.ok
                    ? "bg-green-900/20 border-green-500/20 text-green-300"
                    : "bg-red-900/20 border-red-500/20 text-red-300"
                }`}
              >
                <span>{t.ok ? "✅" : "❌"}</span>
                <span className="font-medium">{t.name}</span>
                {t.ok && (
                  <span className="ml-auto text-white/30 text-xs">{t.count} rows</span>
                )}
                {!t.ok && (
                  <span className="ml-auto text-red-400/60 text-xs truncate max-w-[120px]" title={t.error}>
                    {t.error}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <p className="mt-8 text-white/20 text-xs text-center">
        This page is for development testing only. Remove before production.
      </p>
    </main>
  );
}
