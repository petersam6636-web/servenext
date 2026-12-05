import { redirect } from "next/navigation";
import ProjectPage from "@/components/ProjectPage";
import { getRoleDestinationWithUserId } from "@/lib/role-routing";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export default async function RegisterProjectPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/register");

  const { data: roleRecord, error: roleError } = await supabase
    .from("roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError) {
    console.error("Unable to verify the project registration role.", {
      code: roleError.code,
      message: roleError.message,
    });
    redirect("/register?error=role_check");
  }

  const role = roleRecord?.role?.trim().toLowerCase();
  if (role !== "user") {
    const destination = getRoleDestinationWithUserId(role, user.id);
    redirect(destination ?? "/register?error=role_check");
  }

  return <ProjectPage />;
}
