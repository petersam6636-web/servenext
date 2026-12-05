import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getRoleDestinationWithUserId } from "@/lib/role-routing";
import LiveMessageCenter from "@/app/LiveMessageCenter";
import TopNavigation from "@/app/TopNavigation";

type UserInboxPageProps = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function UserInboxPage({
  searchParams,
}: UserInboxPageProps) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    console.error("Unable to load the user inbox session.", {
      code: authError.code,
      message: authError.message,
    });
    redirect("/register?error=session_check");
  }
  if (!user) redirect("/register");

  const [roleResult, profileResult] = await Promise.all([
    supabase
      .from("roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("full_name,email,profile_image")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (roleResult.error) {
    console.error("Unable to verify the user inbox role.", {
      code: roleResult.error.code,
      message: roleResult.error.message,
    });
    redirect("/register?error=role_check");
  }

  const role = roleResult.data?.role?.trim().toLowerCase();
  if (role !== "user") {
    const destination = getRoleDestinationWithUserId(role, user.id);
    if (!role) redirect("/");
    redirect(destination ?? "/");
  }

  const query = await searchParams;
  const requestedId = typeof query.id === "string" ? query.id : "";
  if (requestedId !== user.id) {
    redirect(`/user/inbox?id=${encodeURIComponent(user.id)}`);
  }

  if (profileResult.error) {
    console.error("Unable to load the user inbox profile.", {
      code: profileResult.error.code,
      message: profileResult.error.message,
    });
  }

  const profile = profileResult.data;

  return (
    <>
      <TopNavigation
        profile={{
          fullName:
            profile?.full_name || user.email?.split("@")[0] || "ServeNext user",
          email: profile?.email || user.email || "",
          profileImage: profile?.profile_image || null,
        }}
        role={role}
        userId={user.id}
      />
      <main className="min-h-dvh bg-[var(--background)] px-4 py-6 text-[var(--foreground)] sm:px-8 sm:py-10">
        <div className="mx-auto max-w-5xl">
          <LiveMessageCenter
            audience="user"
            display="inbox"
            userId={user.id}
          />
        </div>
      </main>
    </>
  );
}
