"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Modal from "@/components/Modal";
import { useToast } from "@/contexts/ToastContext";

const INSTITUTIONS = [
  { slug: "allied",     name: "Allied School",              color: "#3BB4E5" },
  { slug: "college",    name: "Pearls International College", color: "#2E7D5B" },
  { slug: "montessori", name: "Pearls Montessori",           color: "#E8743D" },
  { slug: "uniglobal",  name: "Pearls UniGlobal",            color: "#B87333" },
];

export default function DirectorGallery() {
  const { user } = useAuth();
  const toast = useToast();

  const [activeSlug, setActiveSlug] = useState("allied");
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [caption, setCaption] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMode, setUploadMode] = useState("url");
  const fileRef = useRef(null);
  const channelRef = useRef(null);

  // Hydration fix
  useEffect(() => {
    setHydrated(true);
  }, []);

  // Load images + realtime subscription for the active institution
  useEffect(() => {
    if (!hydrated) return;

    const loadImages = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("gallery_images")
        .select("*")
        .eq("institution_slug", activeSlug)
        .order("created_at", { ascending: false });
      if (!error) setImages(data || []);
      if (error) toast.error(error.message);
      setLoading(false);
    };

    loadImages();

    // Realtime subscription per institution
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current);
    }

    const channel = supabase
      .channel(`gallery-${activeSlug}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "gallery_images",
          filter: `institution_slug=eq.${activeSlug}`,
        },
        (payload) => {
          setImages((prev) => [payload.new, ...prev]);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "gallery_images",
          filter: `institution_slug=eq.${activeSlug}`,
        },
        (payload) => {
          setImages((prev) => prev.filter((img) => img.id !== payload.old.id));
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      if (channelRef.current) {
        supabase.removeChannel(channelRef.current);
      }
    };
  }, [hydrated, activeSlug, toast]);

  function resetForm() {
    setCaption("");
    setImageUrl("");
    setFile(null);
    setUploadMode("url");
  }

  async function handleAdd() {
    setUploading(true);
    try {
      let url = imageUrl.trim();

      if (uploadMode === "file" && file) {
        const ext = file.name.split(".").pop();
        const path = `${activeSlug}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from("gallery").upload(path, file);
        if (upErr) throw upErr;
        url = supabase.storage.from("gallery").getPublicUrl(path).data.publicUrl;
      }

      if (!url) {
        toast.error("Please provide an image URL or select a file.");
        setUploading(false);
        return;
      }

      const { error } = await supabase.from("gallery_images").insert({
        institution_slug: activeSlug,
        url,
        caption: caption.trim() || null,
        created_by: user?.id,
      });
      if (error) throw error;

      toast.success("Image added!");
      setShowAdd(false);
      resetForm();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(id, url) {
    if (!confirm("Delete this image?")) return;
    if (url.includes("/storage/v1/object/public/gallery/")) {
      const path = url.split("/gallery/")[1];
      await supabase.storage.from("gallery").remove([path]);
    }
    await supabase.from("gallery_images").delete().eq("id", id);
    toast.success("Deleted.");
  }

  const currentInst = INSTITUTIONS.find(i => i.slug === activeSlug);

  // Hydration skeleton – matches final UI structure
  if (!hydrated) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Gallery</h1>
            <p className="text-white/40 text-sm mt-1">Manage campus photos</p>
          </div>
          <div className="px-4 py-2.5 bg-white/5 rounded-xl w-28 h-10 animate-pulse" />
        </div>
        <div className="flex flex-wrap gap-2">
          {INSTITUTIONS.map(i => (
            <div key={i.slug} className="px-4 py-2 rounded-xl w-32 h-10 bg-white/5 animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-[4/3] bg-white/5 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Gallery</h1>
          <p className="text-white/40 text-sm mt-1">Manage photos – appear instantly on public gallery</p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="px-4 py-2.5 bg-gold-500/20 hover:bg-gold-500/30 border border-gold-500/30 text-gold-300 rounded-xl text-sm font-medium transition"
        >
          + Add Photo
        </button>
      </div>

      {/* Institution Tabs */}
      <div className="flex flex-wrap gap-2">
        {INSTITUTIONS.map(i => (
          <button
            key={i.slug}
            onClick={() => setActiveSlug(i.slug)}
            className="px-4 py-2 rounded-xl text-sm font-medium transition border"
            style={
              activeSlug === i.slug
                ? { borderColor: i.color + "60", background: i.color + "18", color: i.color }
                : { borderColor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.4)" }
            }
          >
            {i.name}
          </button>
        ))}
      </div>

      {/* Image grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="aspect-[4/3] bg-white/5 rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : images.length === 0 ? (
        <div className="py-20 text-center text-white/30">
          <p className="text-5xl mb-4">🖼️</p>
          <p>No photos for {currentInst?.name} yet — add the first one</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {images.map((img) => (
            <div
              key={img.id}
              className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-white/8 cursor-pointer"
            >
              <img
                src={img.url}
                alt={img.caption || ""}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3">
                {img.caption && (
                  <p className="text-white text-xs mb-2 line-clamp-2">{img.caption}</p>
                )}
                <button
                  onClick={() => handleDelete(img.id, img.url)}
                  className="w-full py-1.5 rounded-lg bg-red-500/80 text-white text-xs font-medium hover:bg-red-500 transition"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Modal */}
      {showAdd && (
        <Modal onClose={() => { setShowAdd(false); resetForm(); }} maxWidth="max-w-md">
          <div className="space-y-4">
            <div>
              <h2 className="text-white font-semibold text-lg">Add Photo</h2>
              <p className="text-white/40 text-xs mt-0.5">
                Adding to: <span style={{ color: currentInst?.color }}>{currentInst?.name}</span>
              </p>
            </div>

            <div className="flex gap-2">
              {[
                { id: "url", label: "Image URL" },
                { id: "file", label: "Upload File" },
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setUploadMode(m.id)}
                  className={`flex-1 py-2 rounded-xl text-sm border transition ${
                    uploadMode === m.id
                      ? "bg-gold-500/15 border-gold-500/30 text-gold-300"
                      : "border-white/10 text-white/40 hover:text-white/70"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {uploadMode === "url" ? (
              <div>
                <label className="text-white/40 text-xs mb-1 block">Image URL *</label>
                <input
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold-500/40"
                  placeholder="https://example.com/photo.jpg"
                />
                {imageUrl && (
                  <img
                    src={imageUrl}
                    alt="preview"
                    className="mt-2 w-full h-32 object-cover rounded-xl border border-white/10"
                    onError={(e) => (e.target.style.display = "none")}
                  />
                )}
              </div>
            ) : (
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => setFile(e.target.files[0])}
                  className="hidden"
                />
                <button
                  onClick={() => fileRef.current?.click()}
                  className="w-full py-10 rounded-xl border-2 border-dashed border-white/10 hover:border-gold-500/30 text-sm transition"
                >
                  {file ? (
                    <span className="text-gold-300">{file.name}</span>
                  ) : (
                    <span className="text-white/40">Click to choose an image file</span>
                  )}
                </button>
                <p className="text-white/25 text-xs mt-1">
                  Requires a "gallery" storage bucket in Supabase.
                </p>
              </div>
            )}

            <div>
              <label className="text-white/40 text-xs mb-1 block">Caption (optional)</label>
              <input
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-white text-sm focus:outline-none focus:border-gold-500/40"
                placeholder="Describe this photo…"
              />
            </div>

            <button
              onClick={handleAdd}
              disabled={uploading}
              className="w-full py-2.5 rounded-xl bg-gold-500/20 border border-gold-500/30 text-gold-300 text-sm font-medium hover:bg-gold-500/30 disabled:opacity-50 transition"
            >
              {uploading ? "Uploading…" : "Add Photo"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}