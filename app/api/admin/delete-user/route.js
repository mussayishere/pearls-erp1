import { createClient } from "@supabase/supabase-js";

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

export async function POST(request) {
  try {
    const body = await request.json();
    const { userId, adminToken } = body;

    if (!adminToken) {
      return Response.json({ error: "Unauthorized: no token" }, { status: 401 });
    }

    const { data: { user: caller }, error: authError } =
      await supabaseAdmin.auth.getUser(adminToken);
    if (authError || !caller) {
      return Response.json({ error: "Invalid admin token" }, { status: 401 });
    }

    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", caller.id)
      .single();

    if (profileError || !profile || !["admin", "director"].includes(profile.role)) {
      return Response.json({ error: "Caller is not an admin or director" }, { status: 403 });
    }

    // Cascade-delete is handled by FK constraints on all child tables.
    // Deleting from auth.users cascades to profiles, which cascades to
    // student_enrollments, attendance, results, fees, notes, etc.
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (deleteError) {
      return Response.json({ error: deleteError.message }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (err) {
    return Response.json({ error: err.message }, { status: 500 });
  }
}
