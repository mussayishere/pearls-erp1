"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Admissions() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApps();
  }, []);

  async function fetchApps() {
    setLoading(true);
    // Only show "new" status or "under_review" (not admitted older than 1 hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { data, error } = await supabase
      .from("applications")
      .select("*")
      .or(`status.eq.new,status.eq.under_review,and(status.eq.admitted,reviewed_at.gt.${oneHourAgo})`)
      .order("created_at", { ascending: false });

    if (error) console.error(error);
    else setApplications(data || []);
    setLoading(false);
  }

  async function handleAdmit(id) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from("applications")
      .update({ status: "admitted", reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq("id", id);

    // Refresh list
    fetchApps();
  }

  if (loading) return <div className="text-gold-200/60">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">Admissions</h1>
      {applications.length === 0 ? (
        <p className="text-gold-200/60">No pending applications.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-gold-400 text-xs uppercase">
                <th className="py-3 px-4">Applicant</th>
                <th className="py-3 px-4">Institution</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((app) => (
                <tr key={app.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4 text-white">{app.applicant_name}</td>
                  <td className="py-3 px-4 text-gold-200/80 capitalize">{app.institution_slug}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-2 py-1 rounded-full ${
                      app.status === 'admitted' ? 'bg-green-900/30 text-green-400' : 'bg-gold-500/20 text-gold-400'
                    }`}>
                      {app.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {app.status !== 'admitted' && (
                      <button
                        onClick={() => handleAdmit(app.id)}
                        className="bg-gold-500 text-royal-950 px-3 py-1 rounded-full text-xs font-semibold hover:bg-gold-400"
                      >
                        Admit
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}