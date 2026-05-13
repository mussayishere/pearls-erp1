import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    const body = await request.json();
    const { institutionIds, adminToken } = body;
    const profileId = body.profileId || body.userId; // accept both field names

    if (!adminToken) return Response.json({ error: "Unauthorized" }, { status: 401 });

    const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(adminToken);
    if (authError || !caller) return Response.json({ error: "Invalid token" }, { status: 401 });

    const { data: callerProfile } = await supabaseAdmin
      .from("profiles").select("role").eq("id", caller.id).single();

    if (!["admin","director"].includes(callerProfile?.role)) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!profileId) return Response.json({ error: "userId required" }, { status: 400 });

    const ids = Array.isArray(institutionIds) ? institutionIds.filter(Boolean) : [];

    // Replace all institution associations atomically
    await supabaseAdmin.from("profile_institutions").delete().eq("profile_id", profileId);

    if (ids.length > 0) {
      const rows = ids.map((id) => ({ profile_id: profileId, institution_id: id }));
      const { error: insertErr } = await supabaseAdmin.from("profile_institutions").insert(rows);
      if (insertErr) return Response.json({ error: insertErr.message }, { status: 500 });
    }

    // Keep primary_institution in sync with first item
    const primaryInst = ids[0] || null;
    await supabaseAdmin.from("profiles").update({ primary_institution: primaryInst }).eq("id", profileId);

    return Response.json({ success: true });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
