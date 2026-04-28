"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const avatarOptions = ["/avatars/avatar1.png","/avatars/avatar2.png","/avatars/avatar3.png","/avatars/avatar4.png","/avatars/avatar5.png"];

export default function AdminSettings() {
  const { user, profile, refreshProfile } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(profile?.avatar_url || "");
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [showModal, setShowModal] = useState(false);

  async function handleChangePassword(e) {
    e.preventDefault();
    if (newPassword !== confirmPassword) { showMessage("Passwords do not match", "error"); return; }
    const { error } = await supabase.auth.signInWithPassword({ email: user.email, password: currentPassword });
    if (error) { showMessage("Current password is incorrect", "error"); return; }
    const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
    if (updateError) showMessage(updateError.message, "error");
    else showMessage("Password changed successfully!", "success");
  }

  async function handleUpdateProfile() {
    await supabase.auth.updateUser({ data: { full_name: fullName, avatar_url: selectedAvatar } });
    await supabase.from("profiles").update({ full_name: fullName, avatar_url: selectedAvatar }).eq("id", user.id);
    refreshProfile();
    showMessage("Profile updated!", "success");
  }

  function showMessage(msg, type) { setMessage(msg); setMessageType(type); setShowModal(true); }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">Settings</h1>
      {/* Password */}
      <section className="bg-royal-900/30 border border-white/10 rounded-2xl p-6 mb-6">
        <h2 className="text-gold-400 font-semibold mb-4">Change Password</h2>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <input type="password" placeholder="Current Password" value={currentPassword} onChange={(e)=>setCurrentPassword(e.target.value)} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200" required />
          <input type="password" placeholder="New Password" value={newPassword} onChange={(e)=>setNewPassword(e.target.value)} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200" required />
          <input type="password" placeholder="Confirm New Password" value={confirmPassword} onChange={(e)=>setConfirmPassword(e.target.value)} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200" required />
          <button type="submit" className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold">Update Password</button>
        </form>
      </section>
      {/* Profile */}
      <section className="bg-royal-900/30 border border-white/10 rounded-2xl p-6">
        <h2 className="text-gold-400 font-semibold mb-4">Profile</h2>
        <div className="mb-4"><label className="text-gold-200 text-sm">Avatar</label><div className="flex gap-3 mt-2">{avatarOptions.map(url=><img key={url} src={url} onClick={()=>setSelectedAvatar(url)} className={`w-12 h-12 rounded-full cursor-pointer border-2 ${selectedAvatar===url?'border-gold-500':'border-transparent'}`} />)}</div></div>
        <div className="mb-4"><label className="text-gold-200 text-sm">Full Name</label><input type="text" value={fullName} onChange={(e)=>setFullName(e.target.value)} className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 mt-1" /></div>
        <button onClick={handleUpdateProfile} className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold">Save Profile</button>
      </section>
      {showModal && <Modal onClose={()=>setShowModal(false)}><div className="text-center"><div className={`text-4xl mb-4 ${messageType==='success'?'text-green-400':'text-red-400'}`}>{messageType==='success'?'✅':'❌'}</div><p className="text-gold-200 text-sm">{message}</p></div></Modal>}
    </div>
  );
}

function Modal({ onClose, children }) { /* same as before */ }