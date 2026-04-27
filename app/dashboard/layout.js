"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    // Wait until we have user data, then check role
    if (user === null) {
      // Still loading – do nothing
      return;
    }
    if (!user) {
      router.push("/login");
      return;
    }

    // If profile is not yet loaded, wait
    if (!profile) {
      // loading
      return;
    }

    // Only allow director role for now (you can expand later)
    if (profile.role !== "director") {
      router.push("/dashboard"); // or unauthorized page
    } else {
      setAuthorized(true);
    }
  }, [user, profile, router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  // While loading, show a simple loading state
  if (!authorized) {
    return (
      <main className="min-h-screen bg-royal-950 flex items-center justify-center">
        <p className="text-gold-200/60">Loading...</p>
      </main>
    );
  }

  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url;

  return (
    <div className="min-h-screen flex bg-royal-950">
      {/* Fixed Cross (X) to go home */}
      <Link
        href="/"
        className="fixed top-3 right-4 z-50 text-gold-400 hover:text-gold-300 transition p-2 rounded-full hover:bg-white/5"
        aria-label="Go back to homepage"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </Link>

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? "w-64" : "w-16"
        } bg-royal-900/40 backdrop-blur-xl border-r border-gold-500/20 transition-all duration-300 flex flex-col`}
      >
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/5">
          {sidebarOpen && (
            <Link href="/" className="flex items-center gap-2">
              <img src="/logos/pearls.png" alt="Logo" className="h-8" />
              <span className="gold-text text-sm font-bold">Pearls</span>
            </Link>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gold-400 hover:text-gold-300"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {sidebarOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
              )}
            </svg>
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          <NavItem href="/dashboard/director" icon="📊" label="Overview" open={sidebarOpen} />
          <NavItem href="/dashboard/director/analytics" icon="📈" label="Analytics" open={sidebarOpen} />
          <NavItem href="/dashboard/director/staff" icon="👥" label="Staff" open={sidebarOpen} />
          <NavItem href="/dashboard/director/finance" icon="💰" label="Finance" open={sidebarOpen} />
          <NavItem href="/dashboard/director/admissions" icon="📝" label="Admissions" open={sidebarOpen} />
          <NavItem href="/dashboard/director/audit-log" icon="📋" label="Audit Log" open={sidebarOpen} />
          <NavItem href="/dashboard/director/assign-classes" icon="📌" label="Assign Classes" open={sidebarOpen} />
          <NavItem href="/dashboard/director/settings" icon="⚙️" label="Settings" open={sidebarOpen} />
        </nav>

        <div className="p-4 border-t border-white/5">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-gold-200/60 hover:text-gold-300 text-sm transition w-full"
          >
            🚪 {sidebarOpen && "Logout"}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Topbar */}
        <header className="h-16 bg-royal-950/60 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-6 pr-15">
          <div>
            <h2 className="text-white text-lg font-semibold">Director Portal</h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-gold-500/30 flex items-center justify-center bg-royal-700">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
              ) : (
                <span className="text-gold-400 font-bold text-sm">
                  {(user?.email?.charAt(0) || "D").toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-auto">{children}</main>
      </div>
    </div>
  );
}

function NavItem({ href, icon, label, open }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-gold-200/70 hover:bg-white/5 hover:text-gold-300 transition ${
        open ? "justify-start" : "justify-center"
      }`}
    >
      <span className="text-lg">{icon}</span>
      {open && <span className="text-sm">{label}</span>}
    </Link>
  );
}