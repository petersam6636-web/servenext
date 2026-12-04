import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Inbox, Settings, Users } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase-server";

const adminLinks = [
  {
    href: "/home",
    title: "Workspace",
    description: "Open the ServeNext workspace.",
    icon: ArrowRight,
  },
  {
    href: "/inbox",
    title: "Messages",
    description: "Review available conversations.",
    icon: Inbox,
  },
  {
    href: "/account",
    title: "Account",
    description: "View the signed-in account.",
    icon: Users,
  },
  {
    href: "/settings",
    title: "Settings",
    description: "Manage account preferences.",
    icon: Settings,
  },
];

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/register");

  return (
    <main className="min-h-dvh bg-[var(--background)] px-5 py-8 text-[var(--foreground)] sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <Link
            className="text-xl font-bold tracking-tight text-[var(--brand-deep)] dark:text-[var(--brand-accent)]"
            href="/"
          >
            ServeNext
          </Link>
          <nav aria-label="Portal navigation" className="flex gap-4 text-sm">
            <Link className="text-[var(--muted)] hover:text-[var(--brand-primary)]" href="/">
              Customer
            </Link>
            <Link className="text-[var(--muted)] hover:text-[var(--brand-primary)]" href="/user">
              User
            </Link>
          </nav>
        </header>

        <section className="mt-12 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-sm sm:mt-16 sm:p-10">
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
  );
}
