import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Inbox, Settings, UserRound } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export default async function UserPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/register");

  const links = [
    { href: "/", title: "Customer home", icon: ArrowRight },
    { href: "/inbox", title: "Messages", icon: Inbox },
    { href: "/account", title: "Account", icon: UserRound },
    { href: "/settings", title: "Settings", icon: Settings },
  ];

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
            <Link className="text-[var(--muted)] hover:text-[var(--brand-primary)]" href="/admin">
              Admin
            </Link>
          </nav>
        </header>

        <section className="mt-12 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-sm sm:mt-16 sm:p-10">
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
  );
}
