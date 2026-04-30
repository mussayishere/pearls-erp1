"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";

const avatarOptions = [
  "/avatars/allied.png",
  "/avatars/montessori.png",
  "/avatars/pearls.png",
  "/avatars/college.png",
  "/avatars/uniglobal.png",
];

export default function SettingsPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [selectedAvatar, setSelectedAvatar] = useState(profile?.avatar_url || "");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [showModal, setShowModal] = useState(false);

  async function handleChangePassword(e) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      showMessage("New passwords do not match.", "error");
      return;
    }

    const { error: authError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });
    if (authError) {
      showMessage("Current password is incorrect.", "error");
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      showMessage(error.message, "error");
    } else {
      showMessage("Password changed successfully!", "success");
    }
  }

  async function handleUpdateProfile() {
    const { error: updateAuthError } = await supabase.auth.updateUser({
      data: { avatar_url: selectedAvatar },
    });
    if (updateAuthError) {
      showMessage(updateAuthError.message, "error");
      return;
    }

    const { error: profileError } = await supabase
      .from("profiles")
      .update({ avatar_url: selectedAvatar })
      .eq("id", user.id);

    if (profileError) {
      showMessage(profileError.message, "error");
    } else {
      refreshProfile();
      showMessage("Profile updated successfully!", "success");
    }
  }

  function showMessage(msg, type) {
    setMessage(msg);
    setMessageType(type);
    setShowModal(true);
  }

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-6 font-[family-name:var(--font-display)]">
        Settings
      </h1>

      {/* SIDE-BY-SIDE LAYOUT — stacks on mobile */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Password Change */}
        <section className="bg-royal-900/30 border border-white/10 rounded-2xl p-6">
          <h2 className="text-gold-400 font-semibold mb-4">Change Password</h2>
          <form onSubmit={handleChangePassword} className="space-y-4">
            <input
              type="password"
              placeholder="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/40"
              required
            />
            <input
              type="password"
              placeholder="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/40"
              required
            />
            <input
              type="password"
              placeholder="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/40"
              required
            />
            <button
              type="submit"
              className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold hover:bg-gold-400 transition w-full"
            >
              Update Password
            </button>
          </form>
        </section>

        {/* Profile Settings – only avatar, no name */}
        <section className="bg-royal-900/30 border border-white/10 rounded-2xl p-6">
          <h2 className="text-gold-400 font-semibold mb-4">Avatar</h2>
          <div className="mb-4">
            <label className="text-gold-200 text-sm mb-2 block">Choose your avatar</label>
            <div className="flex gap-3 flex-wrap">
              {avatarOptions.map((url) => (
                <img
                  key={url}
                  src={url}
                  onClick={() => setSelectedAvatar(url)}
                  className={`w-16 h-16 rounded-full object-cover cursor-pointer border-2 transition ${
                    selectedAvatar === url
                      ? "border-gold-500 shadow-lg"
                      : "border-white/20 hover:border-gold-500/50"
                  }`}
                />
              ))}
            </div>
          </div>
          <button
            onClick={handleUpdateProfile}
            className="bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold hover:bg-gold-400 transition w-full"
          >
            Save Avatar
          </button>
        </section>
      </div>

      {/* Result Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-royal-800 border border-gold-500/20 rounded-3xl p-8 max-w-sm w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="text-gold-400 hover:text-gold-300"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="text-center">
              <div
                className={`text-4xl mb-4 ${
                  messageType === "success" ? "text-green-400" : "text-red-400"
                }`}
              >
                {messageType === "success" ? "✅" : "❌"}
              </div>
              <p className="text-gold-200 text-sm">{message}</p>
              <button
                onClick={() => setShowModal(false)}
                className="mt-4 bg-gold-500 text-royal-950 px-4 py-2 rounded-full font-semibold"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}