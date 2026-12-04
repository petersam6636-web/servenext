import { redirect } from "next/navigation";
import { getRoleDestination } from "@/lib/role-routing";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/register");

  const { data, error } = await supabase
    .from("roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) redirect("/register?error=role_check");
  const destination = getRoleDestination(data?.role);
  if (destination !== "/admin") {
    redirect(destination ?? "/register?error=role_check");
  }

  return <main className="role-page">You are an admin.</main>;
}
