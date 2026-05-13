"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import CustomSelect from "@/components/CustomSelect";
import Modal from "@/components/Modal";

const CATEGORIES = ["general","academic","event","holiday","exam","urgent","fee"];
const CAT_COLORS = { general:"#888", academic:"#3BB4E5", event:"#2E7D5B", holiday:"#10b981", exam:"#D4AF37", urgent:"#ef4444", fee:"#E8743D" };

export default function PrincipalAnnouncements() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [institution, setInstitution] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title:"", body:"", category:"general", is_pinned:false });

  const load = useCallback(async () => {
    if(!user) return;
    setLoading(true);
    try {
      const { data: profile } = await supabase.from("profiles").select("primary_institution").eq("id",user.id).single();
      const instId = profile?.primary_institution;
      const { data, error: ae } = await supabase.from("announcements").select("*,profiles(full_name)").eq("institution_id",instId).order("is_pinned",{ascending:false}).order("created_at",{ascending:false});
      if(ae) throw ae;
      setInstitution(instId);
      setAnnouncements(data||[]);
    } catch(e){ setError(e.message); }
    finally{ setLoading(false); }
  },[user]);

  useEffect(()=>{ load(); },[load]);

  async function save() {
    if(!form.title||!form.body){ setError("Title and body are required."); return; }
    setSaving(true); setError(null);
    try {
      const { error:e } = await supabase.from("announcements").insert({ institution_id:institution, title:form.title, body:form.body, category:form.category, is_pinned:form.is_pinned, published_at:new Date().toISOString(), created_by:user.id, target_roles:["student","teacher"] });
      if(e) throw e;
      setShowForm(false);
      setForm({ title:"", body:"", category:"general", is_pinned:false });
      load();
    } catch(e){ setError(e.message); }
    finally{ setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Announcements</h1>
          <p className="text-white/40 text-sm mt-1">Post notices for students and teachers</p>
        </div>
        <button onClick={()=>setShowForm(true)} className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition">+ Post Announcement</button>
      </div>

      {error && !showForm && <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400 text-sm">{error}</div>}

      {showForm && (
        <Modal onClose={() => { setShowForm(false); setError(null); }} maxWidth="max-w-lg">
          <div className="space-y-4">
            <h2 className="text-white font-semibold text-lg">New Announcement</h2>
            {error && <p className="text-red-400 text-sm bg-red-500/10 rounded-lg p-3">{error}</p>}
            <div className="space-y-3">
              <div>
                <label className="text-white/40 text-xs mb-1 block">Title *</label>
                <input value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none" placeholder="Announcement title"/>
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Body *</label>
                <textarea value={form.body} onChange={e=>setForm(f=>({...f,body:e.target.value}))} className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none resize-none" rows={4}/>
              </div>
              <div className="flex gap-3 items-center">
                <div className="flex-1">
                  <CustomSelect value={form.category} onChange={v=>setForm(f=>({...f,category:v}))}
                    options={CATEGORIES.map(c=>({ value: c, label: c.charAt(0).toUpperCase()+c.slice(1) }))} />
                </div>
                <label className="flex items-center gap-2 text-white/60 text-sm shrink-0">
                  <input type="checkbox" checked={form.is_pinned} onChange={e=>setForm(f=>({...f,is_pinned:e.target.checked}))} className="w-4 h-4 rounded"/>Pin
                </label>
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={save} disabled={saving} className="w-full py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium disabled:opacity-50 transition">{saving?"Posting…":"Post Announcement"}</button>
            </div>
          </div>
        </Modal>
      )}

      {loading ? (
        <div className="space-y-4">{[...Array(3)].map((_,i)=><div key={i} className="h-24 bg-white/5 rounded-2xl animate-pulse"/>)}</div>
      ) : announcements.length===0 ? (
        <div className="py-20 text-center text-white/30"><p className="text-5xl mb-4">📢</p><p>No announcements yet</p></div>
      ) : (
        <div className="space-y-3">
          {announcements.map((a)=>(
            <div key={a.id} className={`bg-white/5 border rounded-2xl p-5 ${a.is_pinned?"border-gold-500/30":"border-white/10"}`}>
              <div className="flex items-start gap-2 mb-1 flex-wrap">
                {a.is_pinned && <span className="text-xs bg-gold-500/20 text-gold-400 px-2 py-0.5 rounded-full">📌 Pinned</span>}
                <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{background:(CAT_COLORS[a.category]||"#888")+"20",color:CAT_COLORS[a.category]||"#888"}}>{a.category}</span>
                <span className="text-white/30 text-xs">{new Date(a.created_at).toLocaleDateString("en-PK")}</span>
              </div>
              <h3 className="text-white font-semibold">{a.title}</h3>
              <p className="text-white/50 text-sm mt-1 line-clamp-3">{a.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
