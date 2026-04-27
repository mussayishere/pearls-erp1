"use client";

const logs = [
  { id: 1, action: "User login", actor: "director@pearls.edu.pk", timestamp: "2026-04-27 09:15:22", ip: "192.168.1.10" },
  { id: 2, action: "Created admission", actor: "applicant", timestamp: "2026-04-27 10:02:11", ip: "203.0.113.5" },
  { id: 3, action: "Published result", actor: "principal@allied.edu.pk", timestamp: "2026-04-27 10:45:08", ip: "192.168.1.25" },
];

export default function AuditLog() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">Audit Log</h1>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Actor</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">IP Address</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-white/5 hover:bg-white/5">
                <td className="py-3 px-4 text-gold-200/80 font-mono text-xs">{log.timestamp}</td>
                <td className="py-3 px-4 text-white">{log.actor}</td>
                <td className="py-3 px-4 text-gold-200/80">{log.action}</td>
                <td className="py-3 px-4 text-gold-200/80 font-mono text-xs">{log.ip}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}