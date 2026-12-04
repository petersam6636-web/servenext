"use client";

import {
  ArrowUpRight,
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
import { useEffect, useState } from "react";
import Home from "./Home";

type WorkspaceProfile = {
  fullName: string;
  email: string;
  profileImage: string | null;
};

type SectionId = "home" | "inbox" | "account" | "settings";

const navigation = [
  { id: "home", label: "Home", icon: House },
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "account", label: "Account", icon: UserRound },
  { id: "settings", label: "Settings", icon: Settings },
] as const;

type InboxPreview = {
  id: string;
  sender: string;
  message: string;
  time: string;
};

const inboxMessages: InboxPreview[] = [];

export default function Workspace({ profile }: { profile: WorkspaceProfile }) {
  const [activeSection, setActiveSection] = useState<SectionId>("home");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("servenext-theme");
    const initialTheme = savedTheme === "dark" ? "dark" : "light";
    setTheme(initialTheme);
    document.documentElement.dataset.theme = initialTheme;
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = nextTheme;
    window.localStorage.setItem("servenext-theme", nextTheme);
    setTheme(nextTheme);
  }

  function selectSection(section: SectionId) {
    setActiveSection(section);
    setDrawerOpen(false);
  }

  const currentLabel =
    navigation.find((item) => item.id === activeSection)?.label ?? "Home";

  return (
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
          <a
            aria-label="ServeNext home"
            className="brand"
            href="#home"
            onClick={(event) => {
              event.preventDefault();
              selectSection("home");
            }}
          >
            <span aria-hidden="true" className="brand-mark">
              <span />
              <span />
              <span />
            </span>
            <span className="brand-name">ServeNext</span>
          </a>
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

          <button
            aria-label="Open account"
            className="profile-button"
            onClick={() => selectSection("account")}
            type="button"
          >
            <span className="profile-avatar">
              {profile.profileImage ? (
                <img alt="" src={profile.profileImage} />
              ) : (
                <UserRound aria-hidden="true" size={19} />
              )}
            </span>
            <span className="profile-label">
              <strong>{profile.fullName}</strong>
              <span>{profile.email}</span>
            </span>
          </button>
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
          className={`sidebar${drawerOpen ? " sidebar-open" : ""}`}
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
              {navigation.map(({ id, label, icon: Icon }) => (
                <li key={id}>
                  <button
                    aria-current={activeSection === id ? "page" : undefined}
                    className={`navigation-link${activeSection === id ? " is-active" : ""}`}
                    onClick={() => selectSection(id)}
                    type="button"
                  >
                    <Icon aria-hidden="true" size={19} strokeWidth={1.8} />
                    <span>{label}</span>
                    {id === "inbox" && inboxMessages.length > 0 && (
                      <span className="navigation-count">
                        {inboxMessages.length}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="recent-inbox-title" className="inbox-preview">
            <div className="inbox-heading">
              <h2 id="recent-inbox-title">Recent messages</h2>
              <button
                aria-label="Open inbox"
                className="inbox-open-button"
                onClick={() => selectSection("inbox")}
                type="button"
              >
                <ArrowUpRight size={16} />
              </button>
            </div>
            {inboxMessages.slice(0, 5).length > 0 ? (
              <ul className="message-list">
                {inboxMessages.slice(0, 5).map((message) => (
                  <li key={message.id}>
                    <button
                      className="message-preview"
                      onClick={() => selectSection("inbox")}
                      type="button"
                    >
                      <span aria-hidden="true" className="message-avatar">
                        {message.sender.slice(0, 1)}
                      </span>
                      <span className="message-copy">
                        <span className="message-meta">
                          <strong>{message.sender}</strong>
                          <time>{message.time}</time>
                        </span>
                        <span className="message-snippet">
                          {message.message}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="inbox-empty">
                Your latest conversations will appear here.
              </p>
            )}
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
            <span>Workspace</span>
            <span aria-hidden="true" className="breadcrumb-divider">
              /
            </span>
            <strong>{currentLabel}</strong>
          </div>
          <div className="page-content">
            {activeSection === "home" ? (
              <Home />
            ) : (
              <p className="section-placeholder">{currentLabel}</p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
