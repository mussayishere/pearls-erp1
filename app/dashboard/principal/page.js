"use client";

import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";

export default function PrincipalDashboard() {
  const { user, profile } = useAuth();
  const [stats, setStats] = useState({ students:0, teachers:0, applications:0, attendancePct:0, presentToday:0, totalToday:0 });
  const [institutionName, setInstitutionName] = useState("");
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if(!user||!profile) return;
    setLoading(true); setError("");
    try {
      const instId = profile?.primary_institution;
      const today = new Date().toISOString().slice(0,10);

      const [instRes, studRes, teachRes, appRes, presentRes, totalRes, annRes] = await Promise.all([
        supabase.from("institutions").select("name").eq("id",instId).single(),
        supabase.from("profiles").select("*",{count:"exact",head:true}).eq("role","student").eq("primary_institution",instId).eq("is_active",true),
        supabase.from("profiles").select("*",{count:"exact",head:true}).eq("role","teacher").eq("primary_institution",instId).eq("is_active",true),
        supabase.from("applications").select("*",{count:"exact",head:true}).eq("institution_id",instId).eq("status","new"),
        supabase.from("attendance").select("*",{count:"exact",head:true}).eq("date",today).eq("status","present"),
        supabase.from("attendance").select("*",{count:"exact",head:true}).eq("date",today),
        supabase.from("announcements").select("id,title,category,created_at,is_pinned").eq("institution_id",instId).order("is_pinned",{ascending:false}).order("created_at",{ascending:false}).limit(4),
      ]);

      const att=totalRes.count>0?Math.round(((presentRes.count||0)/totalRes.count)*100):0;
      setInstitutionName(instRes.data?.name||"");
      setStats({ students:studRes.count||0, teachers:teachRes.count||0, applications:appRes.count||0, attendancePct:att, presentToday:presentRes.count||0, totalToday:totalRes.count||0 });
      setAnnouncements(annRes.data||[]);
    } catch(e){ setError("Could not load dashboard data."); }
    finally{ setLoading(false); }
  },[user,profile]);

  useEffect(()=>{ load(); },[load]);

  const ATT_COLOR=stats.attendancePct>=75?"#10b981":stats.attendancePct>=60?"#D4AF37":"#ef4444";
  const CAT_COLORS={general:"#888",academic:"#3BB4E5",exam:"#D4AF37",urgent:"#ef4444",fee:"#E8743D",holiday:"#10b981",event:"#2E7D5B"};

  if(loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-64 bg-white/5 rounded-lg"/>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[...Array(4)].map((_,i)=><div key={i} className="h-28 bg-white/5 rounded-2xl"/>)}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Principal Overview</h1>
        <p className="text-white/40 text-sm mt-1">{institutionName}</p>
      </div>

      {error && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}<button onClick={load} className="ml-3 underline">Retry</button></div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label:"Students",   value:stats.students.toLocaleString(),    icon:"🎓", href:"/dashboard/principal/students" },
          { label:"Teachers",   value:stats.teachers.toLocaleString(),    icon:"👩‍🏫", href:"/dashboard/principal/teachers" },
          { label:"New Applications", value:stats.applications,           icon:"📝", href:"/dashboard/principal/students" },
        ].map(c=>(
          <Link key={c.label} href={c.href} className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all">
            <span className="text-2xl block mb-3">{c.icon}</span>
            <p className="text-2xl font-bold text-white font-mono">{c.value}</p>
            <p className="text-white/50 text-sm mt-1">{c.label}</p>
          </Link>
        ))}

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all">
          <span className="text-2xl block mb-3">📅</span>
          <p className="text-2xl font-bold font-mono" style={{color:ATT_COLOR}}>{stats.attendancePct}%</p>
          <p className="text-white/50 text-sm mt-1">Today's Attendance</p>
          <p className="text-white/30 text-xs mt-0.5">{stats.presentToday}/{stats.totalToday} students</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
            <h2 className="text-white font-semibold">Recent Announcements</h2>
            <Link href="/dashboard/principal/announcements" className="text-xs text-gold-400 hover:underline">Manage →</Link>
          </div>
          {announcements.length===0 ? (
            <div className="px-5 py-8 text-center text-white/30 text-sm">No announcements yet</div>
          ) : (
            <div className="divide-y divide-white/5">
              {announcements.map(a=>(
                <div key={a.id} className="px-5 py-3">
                  <div className="flex items-center gap-2 mb-0.5">
                    {a.is_pinned && <span className="text-gold-400 text-xs">📌</span>}
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{background:(CAT_COLORS[a.category]||"#888")+"20",color:CAT_COLORS[a.category]||"#888"}}>{a.category}</span>
                  </div>
                  <p className="text-white text-sm">{a.title}</p>
                  <p className="text-white/30 text-xs mt-0.5">{new Date(a.created_at).toLocaleDateString("en-PK")}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { href:"/dashboard/principal/attendance",    icon:"📅", label:"View Attendance" },
              { href:"/dashboard/principal/results",       icon:"📊", label:"View Results" },
              { href:"/dashboard/principal/timetable",     icon:"🕒", label:"Timetable" },
              { href:"/dashboard/principal/announcements", icon:"📢", label:"Post Notice" },
            ].map(q=>(
              <Link key={q.href} href={q.href} className="bg-white/5 border border-white/10 rounded-xl p-3 text-center hover:bg-white/10 transition-all group">
                <span className="text-xl block mb-1">{q.icon}</span>
                <span className="text-white/60 text-xs group-hover:text-white transition">{q.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
