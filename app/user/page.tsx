import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, UserRound } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getRoleDestination } from "@/lib/role-routing";
import TopNavigation from "../TopNavigation";

export default async function UserPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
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
    console.error("Unable to load the ServeNext account role.", {
      code: roleResult.error.code,
      message: roleResult.error.message,
    });
    redirect("/register?error=role_check");
  }
  const role = roleResult.data?.role?.trim().toLowerCase();
  if (role !== "user") {
    const destination = getRoleDestination(role);
    if (!role) redirect("/");
    redirect(destination ?? "/");
  }
  const { data: profile, error: profileError } = profileResult;
  if (profileError) {
    console.error("Unable to load the ServeNext profile.", {
      code: profileError.code,
      message: profileError.message,
    });
  }
  const signedInProfile = {
    fullName: profile?.full_name || user.email?.split("@")[0] || "ServeNext user",
    email: profile?.email || user.email || "",
    profileImage: profile?.profile_image || null,
  };

  const links = [
    { href: "/user", title: "User portal", icon: ArrowRight },
    { href: "/admin", title: "Admin portal", icon: UserRound },
  ];

  return (
    <>
      <TopNavigation profile={signedInProfile} role={role} />
      <main className="min-h-dvh bg-[var(--background)] px-5 py-8 text-[var(--foreground)] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <section className="mt-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-sm sm:mt-12 sm:p-10">
          <p className="text-sm font-semibold text-[var(--brand-primary)]">
            ServeNext portal
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            User workspace
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)] sm:text-base">
            Access your account tools and move between ServeNext portal views.
          </p>
        </section>

        <nav aria-label="User workspace" className="mt-8 grid gap-4 sm:grid-cols-2">
          {links.map(({ href, title, icon: Icon }) => (
            <Link
              className="flex items-center gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 font-semibold transition hover:border-[var(--brand-primary)] hover:shadow-md"
              href={href}
              key={href}
            >
              <span className="grid size-11 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-[var(--brand-deep)] dark:text-[var(--brand-accent)]">
                <Icon aria-hidden="true" size={20} />
              </span>
              {title}
              <ArrowRight
                aria-hidden="true"
                className="ml-auto text-[var(--muted)]"
                size={18}
              />
            </Link>
          ))}
        </nav>
      </div>
      </main>
    </>
  );
}
