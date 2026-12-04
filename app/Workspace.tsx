"use client";

import {
  ArrowUpRight,
  ChevronRight,
  Bell,
  House,
  Inbox,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import {
  getServerThemeSnapshot,
  getThemeSnapshot,
  setAppTheme,
  subscribeToTheme,
} from "@/lib/theme";
import {
  WorkspaceProfileContext,
  type WorkspaceProfile,
} from "./WorkspaceProfileContext";

const navigation = [
  { id: "home", href: "/home", label: "Home", icon: House },
  { id: "inbox", href: "/inbox", label: "Inbox", icon: Inbox },
  { id: "account", href: "/account", label: "Account", icon: UserRound },
  { id: "settings", href: "/settings", label: "Settings", icon: Settings },
] as const;

export default function Workspace({
  profile,
  children,
}: {
  profile: WorkspaceProfile;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [currentProfile, setCurrentProfile] = useState(profile);
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    setAppTheme(nextTheme);
  }

  const currentLabel =
    navigation.find((item) => item.href === pathname)?.label ?? "Home";

  return (
    <WorkspaceProfileContext.Provider
      value={{ profile: currentProfile, updateProfile: setCurrentProfile }}
    >
      <div className="workspace-shell">
      <header className="topbar">
        <div className="brand-area">
          <button
            aria-label={drawerOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={drawerOpen}
            className="mobile-menu-button"
            onClick={() => setDrawerOpen((open) => !open)}
            type="button"
          >
            {drawerOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
          <Link aria-label="ServeNext home" className="brand" href="/home">
            <span aria-hidden="true" className="brand-mark">
              <span />
              <span />
              <span />
            </span>
            <span className="brand-name">ServeNext</span>
          </Link>
        </div>

        <div className="topbar-tools">
          <label className="desktop-search search-field">
            <Search aria-hidden="true" size={18} />
            <input aria-label="Search ServeNext" placeholder="Search..." />
            <kbd>Ctrl K</kbd>
          </label>

          <button
            aria-label="Search"
            className="icon-button mobile-search-button"
            onClick={() => setSearchOpen((open) => !open)}
            type="button"
          >
            {searchOpen ? <X size={20} /> : <Search size={20} />}
          </button>

          <div className="notification-wrap">
            <button
              aria-expanded={notificationsOpen}
              aria-label="Notifications"
              className="icon-button notification-button"
              onClick={() => setNotificationsOpen((open) => !open)}
              type="button"
            >
              <Bell size={20} />
              <span aria-hidden="true" className="notification-dot" />
            </button>
            {notificationsOpen && (
              <div className="notification-popover" role="status">
                <div className="popover-heading">
                  <strong>Notifications</strong>
                  <span className="notification-count">0 new</span>
                </div>
                <p>You&apos;re all caught up.</p>
              </div>
            )}
          </div>

          <span aria-hidden="true" className="topbar-divider" />

          <Link
            aria-label="Open account"
            className="profile-button"
            href="/account"
          >
            <span className="profile-avatar">
              {currentProfile.profileImage ? (
                <img alt="" src={currentProfile.profileImage} />
              ) : (
                <UserRound aria-hidden="true" size={19} />
              )}
            </span>
            <span className="profile-label">
              <strong>{currentProfile.fullName}</strong>
              <span>{currentProfile.email}</span>
            </span>
          </Link>
        </div>

        {searchOpen && (
          <label className="mobile-search-panel search-field">
            <Search aria-hidden="true" size={18} />
            <input
              aria-label="Search ServeNext"
              autoFocus
              placeholder="Search..."
            />
          </label>
        )}
      </header>

      {drawerOpen && (
        <button
          aria-label="Close navigation menu"
          className="mobile-scrim"
          onClick={() => setDrawerOpen(false)}
          type="button"
        />
      )}

      <div className="workspace-body">
        <aside
          aria-label="Main navigation"
          className={`sidebar rounded-tr-[2rem]${drawerOpen ? " sidebar-open" : ""}`}
        >
          <div className="sidebar-mobile-heading">
            <span>Navigation</span>
            <button
              aria-label="Close navigation"
              className="sidebar-close-button"
              onClick={() => setDrawerOpen(false)}
              type="button"
            >
              <X size={20} />
            </button>
          </div>

          <nav aria-label="Primary">
            <p className="sidebar-eyebrow">Workspace</p>
            <ul className="navigation-list">
              {navigation.map(({ id, href, label, icon: Icon }) => (
                <li key={id}>
                  <Link
                    aria-current={pathname === href ? "page" : undefined}
                    className={`navigation-link${pathname === href ? " is-active" : ""}`}
                    href={href}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="sidebar-eyebrow mt-7">Portal views</p>
            <ul className="navigation-list">
              {[
                { href: "/", label: "Customer" },
                { href: "/user", label: "User" },
                { href: "/admin", label: "Admin" },
              ].map(({ href, label }) => (
                <li key={href}>
                  <Link
                    aria-current={pathname === href ? "page" : undefined}
                    className={`navigation-link${pathname === href ? " is-active" : ""}`}
                    href={href}
                    onClick={() => setDrawerOpen(false)}
                  >
                    <ChevronRight aria-hidden="true" size={19} strokeWidth={1.8} />
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="recent-inbox-title" className="inbox-preview">
            <div className="inbox-heading">
              <h2 id="recent-inbox-title">Recent messages</h2>
              <Link
                aria-label="Open inbox"
                className="inbox-open-button"
                href="/inbox"
              >
                <ArrowUpRight size={16} />
              </Link>
            </div>
            <p className="inbox-empty">
              Your latest conversations will appear here.
            </p>
          </section>

          <div className="sidebar-bottom">
            <div className="theme-control">
              <span className="theme-label">
                {theme === "light" ? (
                  <Sun aria-hidden="true" size={17} />
                ) : (
                  <Moon aria-hidden="true" size={17} />
                )}
                <span>{theme === "light" ? "Light mode" : "Dark mode"}</span>
              </span>
              <button
                aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
                aria-checked={theme === "dark"}
                className={`theme-switch${theme === "dark" ? " theme-switch-dark" : ""}`}
                onClick={toggleTheme}
                role="switch"
                type="button"
              >
                <span className="theme-switch-thumb" />
              </button>
            </div>
            <p className="sidebar-tagline">Smart waiting. Better serving.</p>
          </div>
        </aside>

        <main className="workspace-main">
          <div aria-live="polite" className="page-context">
            <Link href="/home">Workspace</Link>
            <span aria-hidden="true" className="breadcrumb-divider">
              /
            </span>
            <strong>{currentLabel}</strong>
          </div>
          <div className="page-content">
            {children}
          </div>
        </main>
      </div>
      </div>
    </WorkspaceProfileContext.Provider>
  );
}
