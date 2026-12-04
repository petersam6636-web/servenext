import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import type { Profile } from "@/types";
import { getRoleDestination } from "@/lib/role-routing";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import LoadingBars from "../LoadingBars";
import Workspace from "../Workspace";

type DiagnosticError = {
  code?: string;
  message: string;
  details?: string | null;
  hint?: string | null;
};

function formatDiagnosticError(error: DiagnosticError) {
  return [
    error.code ? `Code: ${error.code}` : null,
    `Message: ${error.message}`,
    error.details ? `Details: ${error.details}` : null,
    error.hint ? `Hint: ${error.hint}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

function AccountDataError({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <main className="auth-page">
      <section aria-labelledby="account-error-title" className="auth-panel">
        <h1 id="account-error-title">{title}</h1>
        <pre className="account-error-message">{message}</pre>
        <a className="account-error-link" href="/register">
          Return to sign in
        </a>
      </section>
    </main>
  );
}

async function AuthenticatedWorkspace({ children }: { children: ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    console.error("ServeNext session verification failed.", {
      code: authError.code,
      message: authError.message,
    });
    return (
      <AccountDataError
        message={formatDiagnosticError(authError)}
        title="We could not verify your session"
      />
    );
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
      .from("profiles")
      .select("full_name,email,profile_image")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (roleResult.error) {
    console.error("Unable to load the ServeNext account role.", {
      code: roleResult.error.code,
      message: roleResult.error.message,
    });
    return (
      <AccountDataError
        message={formatDiagnosticError(roleResult.error)}
        title="We could not verify your account role"
      />
    );
  }

  if (profileResult.error) {
    console.error("Unable to load the ServeNext profile.", {
      code: profileResult.error.code,
      message: profileResult.error.message,
    });
    return (
      <AccountDataError
        message={formatDiagnosticError(profileResult.error)}
        title="We could not load your profile"
      />
    );
  }

  const role = roleResult.data?.role;
  if (!role) {
    return (
      <AccountDataError
        message="No role row was returned for this signed-in account. The Supabase auth trigger should create a roles row with role 'customer' for new sign-ups."
        title="Your account role is not set up"
      />
    );
  }
  const destination = getRoleDestination(role);
  if (!destination) {
    return (
      <AccountDataError
        message={`The roles table returned an unsupported role: ${role}`}
        title="Your account role is not supported"
      />
    );
  }
  const normalizedRole = role.trim().toLowerCase();
  if (normalizedRole === "admin" || normalizedRole === "user") {
    redirect(destination);
  }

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
    >
      {children}
    </Workspace>
  );
}

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <main aria-busy="true" className="auth-page">
          <LoadingBars label="Loading ServeNext..." />
        </main>
      }
    >
      <AuthenticatedWorkspace>{children}</AuthenticatedWorkspace>
    </Suspense>
  );
}
