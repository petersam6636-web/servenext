import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Inbox, Settings, UserRound } from "lucide-react";
import { getRoleDestination } from "@/lib/role-routing";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import TopNavigation from "./TopNavigation";
import type { WorkspaceProfile } from "./WorkspaceProfileContext";

const customerLinks = [
  {
    href: "/home",
    title: "Workspace",
    description: "Open your ServeNext workspace.",
    icon: ArrowRight,
  },
  {
    href: "/inbox",
    title: "Messages",
    description: "View your conversations.",
    icon: Inbox,
  },
  {
    href: "/account",
    title: "Account",
    description: "View or update your profile.",
    icon: UserRound,
  },
  {
    href: "/settings",
    title: "Settings",
    description: "Manage your account preferences.",
    icon: Settings,
  },
];

export default async function Page() {
  const supabase = await createSupabaseServerClient();
  let signedInProfile: WorkspaceProfile | null = null;
  let signedInRole: string | null = null;
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && authError.name !== "AuthSessionMissingError") {
    console.error("ServeNext session verification failed.", {
      code: authError.code,
      message: authError.message,
    });
    redirect("/register?error=session_check");
  }

  if (user) {
    const { data, error } = await supabase
      .from("roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Unable to load the ServeNext account role.", {
        code: error.code,
        message: error.message,
      });
      redirect("/register?error=role_check");
    }

    const destination = getRoleDestination(data?.role);
    if (!destination) redirect("/register?error=role_check");
    if (destination !== "/") redirect(destination);
    signedInRole = data?.role?.trim().toLowerCase() || "customer";

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("full_name,email,profile_image")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Unable to load the ServeNext profile.", {
        code: profileError.code,
        message: profileError.message,
      });
    }

    signedInProfile = {
      fullName:
        profile?.full_name || user.email?.split("@")[0] || "ServeNext user",
      email: profile?.email || user.email || "",
      profileImage: profile?.profile_image || null,
    };
  }

  return (
    <>
      <TopNavigation profile={signedInProfile} role={signedInRole} />
      <main className="min-h-dvh bg-[var(--background)] px-5 py-8 text-[var(--foreground)] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <section className="mt-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-sm sm:mt-12 sm:p-10">
          <p className="text-sm font-semibold text-[var(--brand-primary)]">
            Smart waiting. Better serving.
          </p>
          <h1 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Your services, all in one place.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--muted)] sm:text-base">
            Find your ServeNext workspace, keep up with conversations, and
            manage your account.
          </p>
        </section>

        <nav aria-label="Customer navigation" className="mt-8 grid gap-4 sm:grid-cols-2">
          {customerLinks.map(({ href, title, description, icon: Icon }) => (
            <Link
              className="group flex items-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition hover:border-[var(--brand-primary)] hover:shadow-md"
              href={href}
              key={href}
            >
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-[var(--brand-deep)] dark:text-[var(--brand-accent)]">
                <Icon aria-hidden="true" size={20} />
              </span>
              <span className="min-w-0">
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

        <nav
          aria-label="Portal views"
          className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--muted)]"
        >
          <span className="font-medium">Switch portal:</span>
          <Link className="hover:text-[var(--brand-primary)]" href="/user">
            User
          </Link>
          <Link className="hover:text-[var(--brand-primary)]" href="/admin">
            Admin
          </Link>
        </nav>
      </div>
      </main>
    </>
  );
}
