import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password, full_name, role, institution_id, institution_ids, adminToken } = body;

    if (!adminToken) return Response.json({ error: "Unauthorized: no token" }, { status: 401 });

    const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(adminToken);
    if (authError || !caller) return Response.json({ error: "Invalid admin token" }, { status: 401 });

    const { data: callerProfile, error: profileError } = await supabaseAdmin
      .from("profiles").select("role").eq("id", caller.id).single();

    if (profileError || !callerProfile || !["admin","director"].includes(callerProfile.role)) {
      return Response.json({ error: "Caller is not an admin or director" }, { status: 403 });
    }

    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name, role },
    });

    if (createError) return Response.json({ error: createError.message }, { status: 400 });

    const userId = newUser.user.id;

    // Resolve primary institution: first item in institution_ids array, or institution_id scalar
    const instIds = institution_ids?.length > 0 ? institution_ids : (institution_id ? [institution_id] : []);
    const primaryInst = instIds[0] || null;

    const { error: upsertError } = await supabaseAdmin.from("profiles").upsert({
      id: userId,
      full_name,
      role,
      primary_institution: primaryInst,
      email,
      created_by: caller.id,
    });

    if (upsertError) return Response.json({ error: upsertError.message }, { status: 500 });

    // Insert all institution associations into profile_institutions
    if (instIds.length > 0) {
      const rows = instIds.map((id) => ({ profile_id: userId, institution_id: id }));
      const { error: piErr } = await supabaseAdmin.from("profile_institutions").insert(rows);
      if (piErr) {
        // Non-fatal: profile already created, log and continue
        console.error("profile_institutions insert error:", piErr.message);
      }
    }

    return Response.json({ success: true, userId });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
