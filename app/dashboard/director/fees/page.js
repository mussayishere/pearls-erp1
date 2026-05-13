"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";

function StatCard({ label, value, icon, color = "#D4AF37", href }) {
  const inner = (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all group">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-3" style={{ background: color + "20" }}>{icon}</div>
      <p className="text-2xl font-bold text-white font-mono">{value}</p>
      <p className="text-white/50 text-sm mt-1">{label}</p>
    </div>
  );
  return href ? <Link href={href} className="block">{inner}</Link> : inner;
}

export default function DirectorFeesOverview() {
  const [stats, setStats] = useState({ totalDue: 0, collected: 0, outstanding: 0, challans: 0 });
  const [institutions, setInstitutions] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [{ data: fees }, { count: challans }, { data: insts }] = await Promise.all([
        supabase.from("fees").select("amount_due,amount_paid,institution_id"),
        supabase.from("fee_challans").select("*", { count: "exact", head: true }).eq("status", "unpaid"),
        supabase.from("institutions").select("id,name,slug").eq("is_active", true),
      ]);

      let totalDue = 0, collected = 0;
      (fees || []).forEach(f => {
        totalDue += parseFloat(f.amount_due || 0);
        collected += parseFloat(f.amount_paid || 0);
      });

      const instSummary = await Promise.all(
        (insts || []).map(async (inst) => {
          const { data: instFees } = await supabase
            .from("fees")
            .select("amount_due,amount_paid")
            .eq("institution_id", inst.id);
          let due = 0, paid = 0;
          (instFees || []).forEach(f => { due += parseFloat(f.amount_due || 0); paid += parseFloat(f.amount_paid || 0); });
          return { ...inst, due, paid, outstanding: due - paid };
        })
      );

      setStats({ totalDue, collected, outstanding: totalDue - collected, challans: challans || 0 });
      setInstitutions(instSummary);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const fmt = (n) => `PKR ${(n / 1000).toFixed(0)}k`;

  if (loading) return <div className="space-y-4 animate-pulse">{[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-white/5 rounded-2xl" />)}</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Fee Management</h1>
        <p className="text-white/40 text-sm mt-1">All institutions — overview</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Due"    value={fmt(stats.totalDue)}    icon="📋" color="#3BB4E5" href="/dashboard/director/fees/structures" />
        <StatCard label="Collected"    value={fmt(stats.collected)}   icon="✅" color="#10b981" href="/dashboard/director/fees/payments" />
        <StatCard label="Outstanding"  value={fmt(stats.outstanding)} icon="⚠️" color="#ef4444" href="/dashboard/director/fees/dues" />
        <StatCard label="Unpaid Challans" value={stats.challans}      icon="📄" color="#E8743D" href="/dashboard/director/fees/challans" />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href: "/dashboard/director/fees/structures", icon: "🏗️", label: "Fee Structures" },
          { href: "/dashboard/director/fees/challans",   icon: "📄", label: "Challans" },
          { href: "/dashboard/director/fees/payments",   icon: "💳", label: "Payments" },
          { href: "/dashboard/director/fees/dues",       icon: "⚠️", label: "Dues" },
        ].map(q => (
          <Link key={q.href} href={q.href} className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center hover:bg-white/10 hover:border-white/20 transition-all group">
            <span className="text-2xl block mb-2">{q.icon}</span>
            <span className="text-white/60 text-xs group-hover:text-white transition">{q.label}</span>
          </Link>
        ))}
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-white/5">
          <h2 className="text-white font-semibold">Fee Summary by Institution</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10">
                {["Institution", "Total Due", "Collected", "Outstanding", "Collection %"].map(h => (
                  <th key={h} className="text-left px-5 py-3 text-white/40 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {institutions.length === 0 ? (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-white/30">No fee data yet</td></tr>
              ) : institutions.map(inst => {
                const pct = inst.due > 0 ? Math.round((inst.paid / inst.due) * 100) : 0;
                return (
                  <tr key={inst.id} className="hover:bg-white/5 transition">
                    <td className="px-5 py-3 text-white font-medium">{inst.name}</td>
                    <td className="px-5 py-3 text-white/70 font-mono">PKR {inst.due.toLocaleString()}</td>
                    <td className="px-5 py-3 font-mono text-green-400">PKR {inst.paid.toLocaleString()}</td>
                    <td className="px-5 py-3 font-mono text-red-400">PKR {inst.outstanding.toLocaleString()}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-white/10 rounded-full h-1.5">
                          <div className="h-full rounded-full bg-green-500" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-white/50 text-xs w-10 text-right">{pct}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
