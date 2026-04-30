import { createClient } from "@supabase/supabase-js";

// Server‑side Supabase client with service role (full admin access)
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    const body = await request.json();
    const { email, password, full_name, role, institution_id, adminToken } = body;

    // 1. Verify the caller is an admin using their access token
    if (!adminToken) {
      return Response.json({ error: "Unauthorized: no token" }, { status: 401 });
    }

    const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(adminToken);
    if (authError || !caller) {
      return Response.json({ error: "Invalid admin token" }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", caller.id)
      .single();

    if (profileError || !profile || (profile.role !== "admin" && profile.role !== "director")) {
      return Response.json({ error: "Caller is not an admin or director" }, { status: 403 });
    }

    // 2. Create the new user via Admin API (does not change the current session)
    const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,   // force confirm, no email sent
      user_metadata: { full_name, role },
    });

    if (createError) {
      return Response.json({ error: createError.message }, { status: 400 });
    }

    const userId = newUser.user.id;

    // 3. Upsert the profile row (insert if missing, update if exists)
    const { error: upsertError } = await supabaseAdmin
      .from("profiles")
      .upsert({
        id: userId,
        full_name,
        role,
        primary_institution: institution_id || null, 
        email,
        created_by: caller.id,
      });

    if (upsertError) {
      return Response.json({ error: upsertError.message }, { status: 500 });
    }

    return Response.json({ success: true, userId });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}