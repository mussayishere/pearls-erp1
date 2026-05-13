"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";
import { useToast } from "@/contexts/ToastContext";

const PAGE_SIZE = 25;

const ACTION_COLORS = {
  insert:  "bg-green-500/15 text-green-400 border-green-500/20",
  update:  "bg-blue-500/15 text-blue-400 border-blue-500/20",
  delete:  "bg-red-500/15 text-red-400 border-red-500/20",
  login:   "bg-gold-500/15 text-gold-400 border-gold-500/20",
  logout:  "bg-white/10 text-white/50 border-white/10",
};

function actionColor(action) {
  return ACTION_COLORS[action?.toLowerCase()] || "bg-white/10 text-white/50 border-white/10";
}

function Row({ label, value, mono = false }) {
  return (
    <div className="flex items-start gap-3">
      <span className="text-white/30 w-28 shrink-0 text-sm">{label}</span>
      <span className={`text-white/80 break-all text-sm ${mono ? "font-mono text-xs" : ""}`}>{value || "—"}</span>
    </div>
  );
}

export default function AuditLogPage() {
  const toast = useToast();
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [tableFilter, setTableFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [search, setSearch] = useState("");
  const [tables, setTables] = useState([]);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase
        .from("audit_log")
        .select("*,profiles(full_name,role)", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (tableFilter)  query = query.eq("table_name", tableFilter);
      if (actionFilter) query = query.eq("action", actionFilter);

      const { data, count, error } = await query;
      if (error) throw error;
      setLogs(data || []);
      setTotal(count || 0);

      if (tables.length === 0) {
        const { data: tbl } = await supabase
          .from("audit_log")
          .select("table_name")
          .order("table_name");
        const unique = [...new Set((tbl || []).map(r => r.table_name).filter(Boolean))];
        setTables(unique);
      }
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  }, [page, tableFilter, actionFilter, tables.length]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const filteredLogs = search
    ? logs.filter(l =>
        l.profiles?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        l.table_name?.toLowerCase().includes(search.toLowerCase()) ||
        l.action?.toLowerCase().includes(search.toLowerCase())
      )
    : logs;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Audit Log</h1>
        <p className="text-white/40 text-sm mt-1">Track all data changes and user actions across the system</p>
      </div>

      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex-1 min-w-[180px]">
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filter by user, table, or action…"
            className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none placeholder:text-white/30"
          />
        </div>
        <div className="w-44">
          <CustomSelect
            value={tableFilter}
            onChange={v => { setTableFilter(v); setPage(0); }}
            options={[
              { value: "", label: "All Tables" },
              ...tables.map(t => ({ value: t, label: t })),
            ]}
          />
        </div>
        <div className="w-40">
          <CustomSelect
            value={actionFilter}
            onChange={v => { setActionFilter(v); setPage(0); }}
            options={[
              { value: "", label: "All Actions" },
              { value: "insert", label: "Insert" },
              { value: "update", label: "Update" },
              { value: "delete", label: "Delete" },
              { value: "login",  label: "Login" },
              { value: "logout", label: "Logout" },
            ]}
          />
        </div>
        <p className="text-white/30 text-xs ml-auto">{total.toLocaleString()} total entries</p>
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[700px]">
            <thead>
              <tr className="border-b border-white/10 text-left">
                <th className="px-4 py-3 text-white/40 font-medium">Timestamp</th>
                <th className="px-4 py-3 text-white/40 font-medium">User</th>
                <th className="px-4 py-3 text-white/40 font-medium">Action</th>
                <th className="px-4 py-3 text-white/40 font-medium">Table</th>
                <th className="px-4 py-3 text-white/40 font-medium">Record ID</th>
                <th className="px-4 py-3 text-white/40 font-medium w-6"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                [...Array(8)].map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    {[...Array(6)].map((_, j) => (
                      <td key={j} className="px-4 py-3"><div className="h-4 bg-white/5 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-16 text-center text-white/30">No audit entries found</td>
                </tr>
              ) : (
                filteredLogs.map(log => (
                  <tr
                    key={log.id}
                    onClick={() => setSelected(log)}
                    className="hover:bg-white/[0.03] cursor-pointer transition"
                  >
                    <td className="px-4 py-3 text-white/50 text-xs whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString("en-PK")}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-white text-xs font-medium">{log.profiles?.full_name || "System"}</p>
                      {log.profiles?.role && (
                        <p className="text-white/30 text-[10px] capitalize">{log.profiles.role}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium capitalize ${actionColor(log.action)}`}>
                        {log.action || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-white/60 text-xs font-mono">{log.table_name || "—"}</td>
                    <td className="px-4 py-3 text-white/40 text-[10px] font-mono truncate max-w-[120px]">
                      {log.record_id || "—"}
                    </td>
                    <td className="px-4 py-3 text-white/20 text-xs">›</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
            <p className="text-white/30 text-xs">Page {page + 1} of {totalPages}</p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/50 hover:bg-white/10 disabled:opacity-30 transition"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/50 hover:bg-white/10 disabled:opacity-30 transition"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <Modal onClose={() => setSelected(null)} maxWidth="max-w-lg">
          <div className="space-y-3">
            <h2 className="text-white font-semibold text-lg mb-1">Audit Entry Detail</h2>
            <Row label="Timestamp"  value={new Date(selected.created_at).toLocaleString("en-PK")} />
            <Row label="User"       value={selected.profiles?.full_name || "System"} />
            <Row label="Role"       value={selected.profiles?.role} />
            <Row label="Action"     value={selected.action} />
            <Row label="Table"      value={selected.table_name} mono />
            <Row label="Record ID"  value={selected.record_id} mono />
            {selected.ip_address && <Row label="IP Address" value={selected.ip_address} mono />}
            {selected.old_data && (
              <div>
                <p className="text-white/40 text-xs mb-1">Previous Data</p>
                <pre className="bg-black/30 rounded-xl p-3 text-white/60 text-xs overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(selected.old_data, null, 2)}
                </pre>
              </div>
            )}
            {selected.new_data && (
              <div>
                <p className="text-white/40 text-xs mb-1">New Data</p>
                <pre className="bg-black/30 rounded-xl p-3 text-white/60 text-xs overflow-x-auto whitespace-pre-wrap">
                  {JSON.stringify(selected.new_data, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
