import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Profile, UserRole } from "@/types";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import Workspace from "./Workspace";

function isUserRole(role: string): role is UserRole {
  return role === "customer" || role === "user" || role === "admin";
}

async function AuthenticatedHome() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    throw new Error("Unable to verify your ServeNext session.");
  }

  if (!user) {
    redirect("/register");
  }

  const [roleResult, profileResult] = await Promise.all([
    supabase
      .from("roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("profile")
      .select("full_name,email,profile_image")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (roleResult.error) {
    throw new Error("Unable to load your ServeNext account role.");
  }

  if (profileResult.error) {
    throw new Error("Unable to load your ServeNext profile.");
  }

  const role = roleResult.data?.role;
  if (!role || !isUserRole(role)) {
    redirect("/register?error=account_setup");
  }
  if (role === "admin") redirect("/admin");
  if (role === "user") redirect("/user");

  const profile = profileResult.data as Pick<
    Profile,
    "full_name" | "email" | "profile_image"
  > | null;

  return (
    <Workspace
      profile={{
        fullName:
          profile?.full_name ||
          user.email?.split("@")[0] ||
          "ServeNext user",
        email: profile?.email || user.email || "",
        profileImage: profile?.profile_image || null,
      }}
    />
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <main aria-busy="true" className="auth-page">
          <p className="auth-description">Loading ServeNext...</p>
        </main>
      }
    >
      <AuthenticatedHome />
    </Suspense>
  );
}
