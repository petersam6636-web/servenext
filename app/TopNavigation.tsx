"use client";

import {
  ArrowRight,
  House,
  Inbox,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { WorkspaceProfile } from "./WorkspaceProfileContext";
import LiveMessageCenter from "./LiveMessageCenter";
import { getRoleDestinationWithUserId } from "@/lib/role-routing";
import { supabase } from "@/lib/supabase-client";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setAppTheme,
  subscribeToTheme,
} from "@/lib/theme";

const navigation = [
  { href: "/home", label: "Home", icon: House },
  { href: "/inbox", label: "Messages", icon: Inbox },
  { href: "/account", label: "Account", icon: UserRound },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export default function TopNavigation({
  profile = null,
  role = null,
  userId,
}: {
  profile?: WorkspaceProfile | null;
  role?: string | null;
  userId?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;

    function closeOnOutsideClick(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target) &&
        !(
          event.target instanceof Element &&
          event.target.closest("[data-menu-trigger]")
        )
      ) {
        setMenuOpen(false);
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen]);

  async function signOut() {
    setSigningOut(true);
    setSignOutError("");

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      router.replace("/register");
      router.refresh();
    } catch (error) {
      console.error("ServeNext sign-out failed.", error);
      setSignOutError("Could not sign out. Please try again.");
      setSigningOut(false);
    }
  }

  const displayName = profile?.fullName || profile?.email || "ServeNext account";
  const avatarInitials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const showWorkspaceLinks =
    role === "customer" || (!profile && !role);
  const currentRoleDestination =
    userId && (role === "admin" || role === "user")
      ? getRoleDestinationWithUserId(role, userId)
      : null;
  const showBroadcastPopup =
    pathname !== "/inbox" && pathname !== "/user/inbox";
  const portalLinks =
    role === "admin"
      ? []
      : [
          { href: "/", label: "ServeNext home" },
          ...(role === "user" && userId
            ? [
                {
                  href: `/user/inbox?id=${encodeURIComponent(userId)}`,
                  label: "Messages",
                },
              ]
            : []),
          ...(currentRoleDestination
            ? [
                {
                  href: currentRoleDestination,
                  label: role === "user" ? "User portal" : "Admin portal",
                },
              ]
            : []),
        ];
  const desktopLinks = showWorkspaceLinks
    ? navigation
    : portalLinks;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)] shadow-sm">
      <div className="relative mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:grid md:grid-cols-[1fr_auto_1fr] md:gap-3 lg:px-8">
        <Link
          aria-label={role === "admin" ? "ServeNext admin page" : "ServeNext home"}
          className="flex w-fit items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--brand-deep)] dark:text-[var(--brand-accent)]"
          href={
            role === "admin" && userId
              ? `/admin?id=${encodeURIComponent(userId)}`
              : "/"
          }
        >
          <span className="grid size-9 place-items-center rounded-xl bg-[var(--brand-primary)]">
            <span aria-hidden="true" className="flex items-end gap-0.5">
              <span className="h-2.5 w-0.5 rounded-full bg-white" />
              <span className="h-4 w-0.5 rounded-full bg-white" />
              <span className="h-3 w-0.5 rounded-full bg-white" />
            </span>
          </span>
          <span>ServeNext</span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {desktopLinks.map(({ href, label }) => (
            <Link
              aria-current={pathname === href ? "page" : undefined}
              className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
                pathname === href
                  ? "bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-[var(--brand-deep)] dark:text-[var(--brand-accent)]"
                  : "text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--foreground)]"
              }`}
              href={href}
              key={href}
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="relative flex items-center justify-self-end gap-2">
          {profile && userId && role !== "admin" && showBroadcastPopup && (
            <LiveMessageCenter
              audience={role === "user" ? "user" : "customer"}
              userId={userId}
            />
          )}
          <button
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
            className="grid size-10 place-items-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--background)] hover:text-[var(--brand-primary)]"
            onClick={() => setAppTheme(theme === "light" ? "dark" : "light")}
            type="button"
          >
            {theme === "dark" ? (
              <Sun aria-hidden="true" size={20} />
            ) : (
              <Moon aria-hidden="true" size={20} />
            )}
          </button>

          {!profile ? (
            <Link
              className="rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[var(--brand-bright)]"
              href="/register"
            >
              Sign up
            </Link>
          ) : (
            <>
              <button
                aria-label={menuOpen ? "Close account menu" : "Open account menu"}
                aria-expanded={menuOpen}
                className="hidden size-10 overflow-hidden rounded-full border border-[var(--border)] bg-[var(--brand-soft)] text-[var(--brand-deep)] dark:bg-[var(--brand-deep)] dark:text-[var(--brand-accent)] md:grid md:place-items-center"
                data-menu-trigger
                onClick={() => setMenuOpen((open) => !open)}
                type="button"
              >
                {profile.profileImage ? (
                  <Image
                    alt=""
                    className="size-full object-cover"
                    height={40}
                    unoptimized
                    src={profile.profileImage}
                    width={40}
                  />
                ) : (
                  <span aria-hidden="true" className="text-xs font-bold">
                    {avatarInitials || <UserRound size={18} />}
                  </span>
                )}
              </button>
              <button
                aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={menuOpen}
                className="grid size-10 place-items-center rounded-xl text-[var(--muted)] transition hover:bg-[var(--background)] hover:text-[var(--brand-primary)] md:hidden"
                data-menu-trigger
                onClick={() => setMenuOpen((open) => !open)}
                type="button"
              >
                {menuOpen ? (
                  <X aria-hidden="true" size={21} />
                ) : (
                  <Menu aria-hidden="true" size={21} />
                )}
              </button>
            </>
          )}

          {profile && menuOpen && (
            <div
              className="absolute right-0 top-[calc(100%+0.75rem)] z-40 max-h-[calc(100dvh-5rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-xl"
              ref={menuRef}
            >
              <div className="border-b border-[var(--border)] px-3 pb-3">
                <p className="truncate text-sm font-semibold text-[var(--foreground)]">
                  {displayName}
                </p>
                {profile.email && (
                  <p className="mt-1 truncate text-xs text-[var(--muted)]">
                    {profile.email}
                  </p>
                )}
              </div>
              <nav aria-label="All navigation" className="grid gap-1 py-2">
                {showWorkspaceLinks && navigation.map(({ href, label, icon: Icon }) => (
                  <Link
                    aria-current={pathname === href ? "page" : undefined}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-[var(--foreground)] hover:bg-[var(--background)]"
                    href={href}
                    key={href}
                    onClick={() => setMenuOpen(false)}
                  >
                    <Icon aria-hidden="true" className="text-[var(--muted)]" size={18} />
                    {label}
                  </Link>
                ))}
                {portalLinks.length > 0 && (
                  <div className="my-1 border-t border-[var(--border)]" />
                )}
                {portalLinks.map(({ href, label }) => (
                  <Link
                    aria-current={pathname === href ? "page" : undefined}
                    className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm text-[var(--muted)] hover:bg-[var(--background)] hover:text-[var(--foreground)]"
                    href={href}
                    key={href}
                    onClick={() => setMenuOpen(false)}
                  >
                    {label}
                    <ArrowRight aria-hidden="true" size={16} />
                  </Link>
                ))}
              </nav>
              <button
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60 dark:hover:bg-red-950/30"
                disabled={signingOut}
                onClick={signOut}
                type="button"
              >
                <LogOut aria-hidden="true" size={18} />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
              {signOutError && (
                <p aria-live="polite" className="px-3 pt-2 text-xs text-red-600" role="alert">
                  {signOutError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
