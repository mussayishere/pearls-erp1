"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";

export default function AdminOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ students:0, teachers:0, applications:0, attendancePct:0, feesCollected:0, feesDue:0 });
  const [institutionName, setInstitutionName] = useState("");
  const [recentStudents, setRecentStudents] = useState([]);
  const [recentApps, setRecentApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [instId, setInstId] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async (institutionId) => {
    const today = new Date().toISOString().slice(0,10);
    const [studRes, teachRes, appRes, presentRes, totalRes, feesRes, studListRes, appsListRes] = await Promise.all([
      supabase.from("profiles").select("*",{count:"exact",head:true}).eq("role","student").eq("primary_institution",institutionId).eq("is_active",true),
      supabase.from("profiles").select("*",{count:"exact",head:true}).eq("role","teacher").eq("primary_institution",institutionId).eq("is_active",true),
      supabase.from("applications").select("*",{count:"exact",head:true}).eq("institution_id",institutionId).eq("status","new"),
      supabase.from("attendance").select("*",{count:"exact",head:true}).eq("date",today).eq("status","present"),
      supabase.from("attendance").select("*",{count:"exact",head:true}).eq("date",today),
      supabase.from("fees").select("amount_due,amount_paid").eq("institution_id",institutionId),
      supabase.from("profiles").select("id,full_name,email,created_at").eq("role","student").eq("primary_institution",institutionId).order("created_at",{ascending:false}).limit(5),
      supabase.from("applications").select("id,applicant_name,status,created_at").eq("institution_id",institutionId).order("created_at",{ascending:false}).limit(5),
    ]);

    let collected=0,due=0;
    (feesRes.data||[]).forEach(f=>{ collected+=parseFloat(f.amount_paid||0); due+=(parseFloat(f.amount_due||0)-parseFloat(f.amount_paid||0)); });

    const att=totalRes.count>0?Math.round(((presentRes.count||0)/totalRes.count)*100):0;
    setStats({ students:studRes.count||0, teachers:teachRes.count||0, applications:appRes.count||0, attendancePct:att, feesCollected:collected, feesDue:due });
    setRecentStudents(studListRes.data||[]);
    setRecentApps(appsListRes.data||[]);
  },[]);

  useEffect(()=>{
    if(!user) return;
    let cancelled=false;
    let channel;
    const init=async()=>{
      const { data: prof } = await supabase.from("profiles").select("primary_institution").eq("id",user.id).single();
      const id=prof?.primary_institution;
      if(cancelled) return;
      setInstId(id);
      const { data: inst } = await supabase.from("institutions").select("name").eq("id",id).single();
      if(!cancelled) setInstitutionName(inst?.name||"Your Institution");
      await load(id);
      if(!cancelled) setLoading(false);
      channel=supabase.channel(`admin-${user.id}`)
        .on("postgres_changes",{event:"*",schema:"public",table:"profiles"},()=>load(id))
        .on("postgres_changes",{event:"*",schema:"public",table:"attendance"},()=>load(id))
        .on("postgres_changes",{event:"*",schema:"public",table:"applications"},()=>load(id))
        .subscribe();
    };
    init().catch(e=>{ setError(e.message); setLoading(false); });
    return()=>{ cancelled=true; if(channel) supabase.removeChannel(channel); };
  },[user,load]);

  const ATT_COLOR=stats.attendancePct>=75?"#10b981":stats.attendancePct>=60?"#D4AF37":"#ef4444";

  if(loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-64 bg-white/5 rounded-lg"/>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{[...Array(6)].map((_,i)=><div key={i} className="h-28 bg-white/5 rounded-2xl"/>)}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Admin Overview</h1>
        <p className="text-white/40 text-sm mt-1">{institutionName}</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { label:"Students",       value:stats.students.toLocaleString(),          icon:"🎓", color:"#3BB4E5", href:"/dashboard/admin/students" },
          { label:"Teachers",       value:stats.teachers.toLocaleString(),          icon:"👩‍🏫", color:"#2E7D5B", href:"/dashboard/admin/teachers" },
          { label:"New Applications",value:stats.applications,                     icon:"📝", color:"#E8743D", href:"/dashboard/admin/admissions" },
          { label:"Today Attendance",value:`${stats.attendancePct}%`,              icon:"📅", color:ATT_COLOR, href:"/dashboard/admin/attendance" },
          { label:"Fees Collected",  value:`PKR ${(stats.feesCollected/1000).toFixed(0)}k`, icon:"💰", color:"#10b981", href:"/dashboard/admin/fees" },
          { label:"Outstanding",     value:`PKR ${(stats.feesDue/1000).toFixed(0)}k`,      icon:"⚠️", color:"#ef4444", href:"/dashboard/admin/fees/dues" },
        ].map(c=>(
          <Link key={c.label} href={c.href} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all group">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-3" style={{background:c.color+"20"}}>{c.icon}</div>
            <p className="text-2xl font-bold text-white font-mono group-hover:text-gold-300 transition">{c.value}</p>
            <p className="text-white/50 text-sm mt-1">{c.label}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <h2 className="text-white font-semibold">Recently Added Students</h2>
            <Link href="/dashboard/admin/students" className="text-xs text-gold-400 hover:underline">View all →</Link>
          </div>
          {recentStudents.length===0 ? (
            <div className="px-5 py-8 text-center text-white/30 text-sm">No students yet</div>
          ) : (
            <div className="divide-y divide-white/5">
              {recentStudents.map(s=>(
                <div key={s.id} className="flex items-center gap-3 px-5 py-3 hover:bg-white/5 transition">
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-sm shrink-0">
                    {(s.full_name||"?").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-white text-sm truncate">{s.full_name||"—"}</p>
                    <p className="text-white/40 text-xs truncate">{s.email}</p>
                  </div>
                  <span className="text-white/30 text-xs shrink-0">{new Date(s.created_at).toLocaleDateString("en-PK")}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <h2 className="text-white font-semibold">Recent Applications</h2>
            <Link href="/dashboard/admin/admissions" className="text-xs text-gold-400 hover:underline">View all →</Link>
          </div>
          {recentApps.length===0 ? (
            <div className="px-5 py-8 text-center text-white/30 text-sm">No applications yet</div>
          ) : (
            <div className="divide-y divide-white/5">
              {recentApps.map(app=>(
                <div key={app.id} className="flex items-center justify-between px-5 py-3 hover:bg-white/5 transition">
                  <div>
                    <p className="text-white text-sm">{app.applicant_name}</p>
                    <p className="text-white/30 text-xs">{new Date(app.created_at).toLocaleDateString("en-PK")}</p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                    app.status==="new"?"bg-blue-500/20 text-blue-400":
                    app.status==="accepted"?"bg-green-500/20 text-green-400":
                    app.status==="rejected"?"bg-red-500/20 text-red-400":
                    "bg-yellow-500/20 text-yellow-400"}`}>{app.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { href:"/dashboard/admin/students",    icon:"🎓", label:"Add Student" },
          { href:"/dashboard/admin/teachers",    icon:"👩‍🏫", label:"Add Teacher" },
          { href:"/dashboard/admin/exams",       icon:"📝", label:"Create Exam" },
          { href:"/dashboard/admin/announcements",icon:"📢", label:"Post Notice" },
        ].map(q=>(
          <Link key={q.href} href={q.href} className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center hover:bg-white/10 hover:border-white/20 transition-all group">
            <span className="text-2xl block mb-2">{q.icon}</span>
            <span className="text-white/60 text-xs group-hover:text-white transition">{q.label}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
