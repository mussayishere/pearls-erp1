"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Modal from "@/components/Modal";
import CustomSelect from "@/components/CustomSelect";
import { useToast } from "@/contexts/ToastContext";

const CATEGORIES = ["Event", "Achievement", "Admission", "Update", "Workshop", "Community", "Announcement"];
const CAT_COLORS = { Event:"#3BB4E5", Achievement:"#10b981", Admission:"#D4AF37", Update:"#E8743D", Workshop:"#B87333", Community:"#2E7D5B", Announcement:"#888" };

const EMPTY_FORM = { title: "", excerpt: "", body: "", image_url: "", category: "Event", is_featured: false };

export default function DirectorNews() {
  const { user } = useAuth();
  const toast = useToast();
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadMode, setUploadMode] = useState("url");
  const [file, setFile] = useState(null);
  const fileRef = useRef(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("news_articles")
      .select("*")
      .order("published_at", { ascending: false });
    if (error) toast.error(error.message);
    else setArticles(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  function openAdd() {
    setForm(EMPTY_FORM);
    setEditId(null);
    setUploadMode("url");
    setFile(null);
    setShowForm(true);
  }

  function openEdit(a) {
    setForm({
      title: a.title,
      excerpt: a.excerpt || "",
      body: a.body || "",
      image_url: a.image_url || "",
      category: a.category || "Event",
      is_featured: a.is_featured,
    });
    setEditId(a.id);
    setUploadMode("url");
    setFile(null);
    setShowForm(true);
  }

  async function save() {
    if (!form.title.trim()) { toast.error("Title is required."); return; }
    setSaving(true);
    try {
      let image_url = form.image_url.trim() || null;

      if (uploadMode === "file" && file) {
        const ext = file.name.split(".").pop();
        const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: upErr } = await supabase.storage.from("news").upload(path, file);
        if (upErr) throw upErr;
        image_url = supabase.storage.from("news").getPublicUrl(path).data.publicUrl;
      }

      const payload = {
        title: form.title.trim(),
        excerpt: form.excerpt.trim() || null,
        body: form.body.trim() || null,
        image_url,
        category: form.category,
        is_featured: form.is_featured,
      };
      const { error } = editId
        ? await supabase.from("news_articles").update(payload).eq("id", editId)
        : await supabase.from("news_articles").insert({ ...payload, published_at: new Date().toISOString(), created_by: user?.id });
      if (error) throw error;
      toast.success(editId ? "Article updated!" : "Article published!");
      setShowForm(false);
      load();
    } catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  }

  async function deleteArticle(id) {
    if (!confirm("Delete this article?")) return;
    const article = articles.find(a => a.id === id);
    if (article?.image_url?.includes("/storage/v1/object/public/news/")) {
      const path = article.image_url.split("/storage/v1/object/public/news/")[1];
      await supabase.storage.from("news").remove([path]);
    }
    await supabase.from("news_articles").delete().eq("id", id);
    toast.success("Deleted.");
    load();
  }

  const catOptions = CATEGORIES.map(c => ({ value: c, label: c }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">News & Events</h1>
          <p className="text-white/40 text-sm mt-1">{articles.length} articles on the public website</p>
        </div>
        <button
          onClick={openAdd}
          className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition"
        >
          + New Article
        </button>
      </div>

      {showForm && (
        <Modal onClose={() => { setShowForm(false); setFile(null); }} maxWidth="max-w-2xl">
          <div className="space-y-4">
            <h2 className="text-white font-semibold text-lg">{editId ? "Edit" : "New"} Article</h2>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="text-white/40 text-xs mb-1 block">Headline *</label>
                <input
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold-500/40"
                  placeholder="e.g. Annual Sports Day 2026"
                />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Category</label>
                <CustomSelect value={form.category} onChange={v => setForm(f => ({ ...f, category: v }))} options={catOptions} />
              </div>
              <div>
                <label className="text-white/40 text-xs mb-1 block">Cover Image</label>
                <div className="flex gap-2">
                  {["url", "file"].map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => { setUploadMode(m); setFile(null); }}
                      className={`flex-1 py-2 rounded-xl text-xs border transition ${
                        uploadMode === m
                          ? "bg-gold-500/15 border-gold-500/30 text-gold-300"
                          : "border-white/10 text-white/40 hover:text-white/70"
                      }`}
                    >
                      {m === "url" ? "Paste URL" : "Upload File"}
                    </button>
                  ))}
                </div>
              </div>
              {uploadMode === "url" ? (
                <div className="col-span-2">
                  <input
                    value={form.image_url}
                    onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
                    className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold-500/40"
                    placeholder="https://…"
                  />
                  {form.image_url && (
                    <img src={form.image_url} alt="preview" className="mt-2 w-full h-36 object-cover rounded-xl border border-white/10" onError={e => e.target.style.display = "none"} />
                  )}
                </div>
              ) : (
                <div className="col-span-2">
                  <input ref={fileRef} type="file" accept="image/*" onChange={e => setFile(e.target.files[0])} className="hidden" />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="w-full py-8 rounded-xl border-2 border-dashed border-white/10 hover:border-gold-500/30 text-sm transition"
                  >
                    {file
                      ? <span className="text-gold-300">{file.name}</span>
                      : <span className="text-white/40">Click to choose an image file</span>
                    }
                  </button>
                  {file && (
                    <img src={URL.createObjectURL(file)} alt="preview" className="mt-2 w-full h-36 object-cover rounded-xl border border-white/10" />
                  )}
                </div>
              )}
              <div className="col-span-2">
                <label className="text-white/40 text-xs mb-1 block">Short Excerpt <span className="text-white/20">(shown on the card)</span></label>
                <textarea
                  value={form.excerpt}
                  onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold-500/40 resize-none"
                  rows={2}
                  placeholder="One or two sentences summarising the story…"
                />
              </div>
              <div className="col-span-2">
                <label className="text-white/40 text-xs mb-1 block">Full Article Body <span className="text-white/20">(shown when reader clicks the card)</span></label>
                <textarea
                  value={form.body}
                  onChange={e => setForm(f => ({ ...f, body: e.target.value }))}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold-500/40 resize-none"
                  rows={7}
                  placeholder="Write the full news article here…"
                />
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <input
                  type="checkbox" id="feat"
                  checked={form.is_featured}
                  onChange={e => setForm(f => ({ ...f, is_featured: e.target.checked }))}
                  className="w-4 h-4 accent-[#D4AF37] rounded"
                />
                <label htmlFor="feat" className="text-white/60 text-sm">Feature this article (pinned at the top of the news page)</label>
              </div>
            </div>
            <button
              onClick={save}
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium hover:bg-gold-500/30 disabled:opacity-50 transition"
            >
              {saving ? "Saving…" : editId ? "Update Article" : "Publish Article"}
            </button>
          </div>
        </Modal>
      )}

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-white/5 rounded-2xl animate-pulse" />)}
        </div>
      ) : articles.length === 0 ? (
        <div className="py-20 text-center text-white/30">
          <p className="text-5xl mb-4">📰</p>
          <p>No articles yet — publish the first one</p>
        </div>
      ) : (
        <div className="space-y-3">
          {articles.map(a => (
            <div key={a.id} className="bg-white/5 border border-white/10 rounded-2xl p-4 hover:border-white/20 transition-all group flex gap-4 items-center">
              {a.image_url ? (
                <img src={a.image_url} alt="" className="w-20 h-16 object-cover rounded-xl shrink-0 border border-white/10" />
              ) : (
                <div className="w-20 h-16 rounded-xl shrink-0 bg-white/5 border border-white/10 flex items-center justify-center text-2xl">📰</div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  {a.is_featured && (
                    <span className="text-xs bg-gold-500/20 text-gold-400 px-2 py-0.5 rounded-full">⭐ Featured</span>
                  )}
                  <span
                    className="text-xs px-2 py-0.5 rounded-full font-medium"
                    style={{ background: (CAT_COLORS[a.category] || "#888") + "20", color: CAT_COLORS[a.category] || "#888" }}
                  >
                    {a.category}
                  </span>
                  <span className="text-white/30 text-xs">{new Date(a.published_at).toLocaleDateString("en-PK")}</span>
                </div>
                <h3 className="text-white font-semibold truncate">{a.title}</h3>
                {a.excerpt && <p className="text-white/40 text-xs mt-0.5 line-clamp-1">{a.excerpt}</p>}
              </div>
              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition shrink-0">
                <button
                  onClick={() => openEdit(a)}
                  className="px-3 py-1.5 rounded-lg bg-white/5 text-white/50 hover:text-white text-xs transition"
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteArticle(a.id)}
                  className="px-3 py-1.5 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 text-xs transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
