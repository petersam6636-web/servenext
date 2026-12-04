import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Shield, UserRound } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getRoleDestination } from "@/lib/role-routing";
import TopNavigation from "../TopNavigation";

const adminLinks = [
  {
    href: "/admin",
    title: "Admin portal",
    description: "Open the administrator view.",
    icon: Shield,
  },
  {
    href: "/user",
    title: "User portal",
    description: "Open the user view.",
    icon: UserRound,
  },
];

export default async function AdminPage() {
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
  if (role !== "admin") {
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
            Admin workspace
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)] sm:text-base">
            Use the available workspace tools and switch between portal views
            without being redirected.
          </p>
        </section>

        <nav aria-label="Admin workspace" className="mt-8 grid gap-4 sm:grid-cols-2">
          {adminLinks.map(({ href, title, description, icon: Icon }) => (
            <Link
              className="group flex items-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--brand-primary)] hover:shadow-md"
              href={href}
              key={href}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-[var(--brand-deep)] dark:text-[var(--brand-accent)]">
                <Icon aria-hidden="true" size={20} />
              </span>
              <span>
                <span className="block font-semibold">{title}</span>
                <span className="mt-1 block text-sm leading-5 text-[var(--muted)]">
                  {description}
                </span>
              </span>
              <ArrowRight
                aria-hidden="true"
                className="ml-auto mt-1 shrink-0 text-[var(--muted)] transition group-hover:translate-x-1 group-hover:text-[var(--brand-primary)]"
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
