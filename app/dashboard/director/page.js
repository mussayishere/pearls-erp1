"use client";

import { useEffect, useState, useCallback } from "react";
import dynamic from "next/dynamic";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const RevenueChart = dynamic(
  () => import("./DirectorCharts").then(m => ({ default: m.RevenueChart })),
  { ssr: false, loading: () => <div className="h-[220px] animate-pulse bg-white/5 rounded-xl" /> }
);
const InstitutionPieChart = dynamic(
  () => import("./DirectorCharts").then(m => ({ default: m.InstitutionPieChart })),
  { ssr: false, loading: () => <div className="h-[220px] animate-pulse bg-white/5 rounded-xl" /> }
);

const INST_COLORS = { allied:"#3BB4E5", college:"#2E7D5B", montessori:"#E8743D", uniglobal:"#B87333" };

function StatCard({ label, value, sub, color="#D4AF37", icon }) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-2xl p-5 hover:border-white/20 transition-all">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl mb-3" style={{ background: color+"20" }}>
        {icon}
      </div>
      <p className="text-2xl font-bold text-white font-mono">{typeof value==="number" ? value.toLocaleString() : value}</p>
      <p className="text-sm text-white/50 mt-0.5">{label}</p>
      {sub && <p className="text-xs mt-2" style={{ color }}>{sub}</p>}
    </div>
  );
}

export default function DirectorOverview() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ students:0, teachers:0, admins:0, revenue:0, expenses:0, applications:0 });
  const [institutions, setInstitutions] = useState([]);
  const [recentApps, setRecentApps] = useState([]);
  const [monthlyRevenue, setMonthlyRevenue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      const [
        { count: students },
        { count: teachers },
        { count: admins },
        { count: applications },
        { data: finance },
        { data: insts },
        { data: apps },
      ] = await Promise.all([
        supabase.from("profiles").select("*",{count:"exact",head:true}).eq("role","student").eq("is_active",true),
        supabase.from("profiles").select("*",{count:"exact",head:true}).eq("role","teacher").eq("is_active",true),
        supabase.from("profiles").select("*",{count:"exact",head:true}).eq("role","admin").eq("is_active",true),
        supabase.from("applications").select("*",{count:"exact",head:true}).eq("status","new"),
        supabase.from("finance_entries").select("amount,type,entry_date"),
        supabase.from("institutions").select("id,name,slug").eq("is_active",true),
        supabase.from("applications").select("id,applicant_name,institution_id,status,created_at,institutions(name)").order("created_at",{ascending:false}).limit(6),
      ]);

      let revenue=0, expenses=0;
      const byMonth={};
      (finance||[]).forEach((e)=>{
        const m=e.entry_date?.slice(0,7)||"";
        if(!byMonth[m]) byMonth[m]={month:m,income:0,expense:0};
        if(e.type==="income"){revenue+=parseFloat(e.amount);byMonth[m].income+=parseFloat(e.amount);}
        else{expenses+=parseFloat(e.amount);byMonth[m].expense+=parseFloat(e.amount);}
      });
      const sortedMonths=Object.values(byMonth).sort((a,b)=>a.month.localeCompare(b.month)).slice(-6).map((r)=>({...r,month:r.month.slice(5)}));

      const instData=await Promise.all(
        (insts||[]).map(async(inst)=>{
          const {count}=await supabase.from("profiles").select("*",{count:"exact",head:true}).eq("role","student").eq("primary_institution",inst.id).eq("is_active",true);
          return {...inst,students:count||0,color:INST_COLORS[inst.slug]||"#888"};
        })
      );

      setStats({students:students||0,teachers:teachers||0,admins:admins||0,revenue,expenses,applications:applications||0});
      setInstitutions(instData);
      setMonthlyRevenue(sortedMonths);
      setRecentApps(apps||[]);
    } catch(e){ setError(e.message); }
    finally{ setLoading(false); }
  }, []);

  useEffect(()=>{ if(user) load(); },[user,load]);

  if(loading) return (
    <div className="space-y-6 animate-pulse">
      <div className="h-8 w-48 bg-white/5 rounded-lg"/>
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[...Array(6)].map((_,i)=><div key={i} className="h-28 bg-white/5 rounded-2xl"/>)}
      </div>
    </div>
  );

  if(error) return (
    <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-6 text-red-400">
      <p className="font-semibold">Failed to load overview</p>
      <p className="text-sm mt-1 opacity-70">{error}</p>
      <button onClick={load} className="mt-3 text-sm underline">Retry</button>
    </div>
  );

  const profit=stats.revenue-stats.expenses;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Director Overview</h1>
        <p className="text-white/40 text-sm mt-1">Pearls Education City — All Institutions</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="Total Students"   value={stats.students}     icon="🎓" color="#3BB4E5"/>
        <StatCard label="Teachers"         value={stats.teachers}     icon="👩‍🏫" color="#2E7D5B"/>
        <StatCard label="Staff"            value={stats.admins}       icon="🏛️" color="#D4AF37"/>
        <StatCard label="New Applications" value={stats.applications} icon="📝" color="#E8743D" sub="Pending review"/>
        <StatCard label="Total Revenue"    value={`PKR ${(stats.revenue/1000).toFixed(0)}k`} icon="💰" color="#10b981"/>
        <StatCard label="Net Profit"       value={`PKR ${(profit/1000).toFixed(0)}k`}  icon="📈" color={profit>=0?"#10b981":"#ef4444"}/>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white/5 border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Revenue vs Expenses (Last 6 months)</h2>
          <RevenueChart data={monthlyRevenue} />
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
          <h2 className="text-white font-semibold mb-4">Students by Institution</h2>
          <InstitutionPieChart institutions={institutions} />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {institutions.map((inst)=>(
          <div key={inst.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-3 h-3 rounded-full" style={{background:inst.color}}/>
              <span className="text-white/80 text-sm font-medium">{inst.name}</span>
            </div>
            <p className="text-3xl font-bold text-white font-mono">{inst.students.toLocaleString()}</p>
            <p className="text-white/40 text-xs mt-1">Students enrolled</p>
          </div>
        ))}
      </div>

      <div className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
          <h2 className="text-white font-semibold">Recent Applications</h2>
        </div>
        {recentApps.length===0 ? (
          <div className="px-5 py-10 text-center text-white/30 text-sm">No applications yet</div>
        ) : (
          <div className="divide-y divide-white/5">
            {recentApps.map((app)=>(
              <div key={app.id} className="flex items-center justify-between px-5 py-3 hover:bg-white/5 transition">
                <div>
                  <p className="text-white text-sm font-medium">{app.applicant_name}</p>
                  <p className="text-white/40 text-xs">{app.institutions?.name||"—"}</p>
                </div>
                <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                  app.status==="new"?"bg-blue-500/20 text-blue-400":
                  app.status==="accepted"?"bg-green-500/20 text-green-400":
                  app.status==="rejected"?"bg-red-500/20 text-red-400":
                  "bg-yellow-500/20 text-yellow-400"
                }`}>{app.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
