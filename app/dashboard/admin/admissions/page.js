"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

export default function AdminAdmissions() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slug, setSlug] = useState(null);

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user]);

  async function fetchData() {
    const { data: profile } = await supabase.from("profiles").select("primary_institution").eq("id", user.id).single();
    const instId = profile?.primary_institution;
    let targetSlug = null;
    if (instId) {
      const { data: inst } = await supabase.from("institutions").select("slug").eq("id", instId).single();
      targetSlug = inst?.slug;
    }
    setSlug(targetSlug);
    let query = supabase.from("applications").select("*").order("created_at", { ascending: false });
    if (targetSlug) query = query.eq("institution_slug", targetSlug);
    const { data } = await query;
    setApplications(data || []);
    setLoading(false);
  }

  async function handleAdmit(id) {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    await supabase.from("applications").update({ status: "admitted", reviewed_by: authUser.id, reviewed_at: new Date().toISOString() }).eq("id", id);
    fetchData();
  }

  if (loading) return <div className="text-gold-200/60 p-6">Loading…</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">Admissions</h1>
      {applications.length===0?<p className="text-gold-200/60">No applications.</p>:(
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b border-white/10 text-gold-400 text-xs uppercase"><th className="py-3 px-4">Applicant</th><th className="py-3 px-4">Institution</th><th className="py-3 px-4">Status</th><th className="py-3 px-4">Action</th></tr></thead>
            <tbody>
              {applications.map(app => (
                <tr key={app.id} className="border-b border-white/5 hover:bg-white/5">
                  <td className="py-3 px-4 text-white">{app.applicant_name}</td>
                  <td className="py-3 px-4 text-gold-200/80 capitalize">{app.institution_slug}</td>
                  <td className="py-3 px-4"><span className={`text-xs px-2 py-1 rounded-full ${app.status==='admitted'?'bg-green-900/30 text-green-400':'bg-gold-500/20 text-gold-400'}`}>{app.status}</span></td>
                  <td className="py-3 px-4">{app.status!=='admitted' && <button onClick={()=>handleAdmit(app.id)} className="bg-gold-500 text-royal-950 px-3 py-1 rounded-full text-xs font-semibold">Admit</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}