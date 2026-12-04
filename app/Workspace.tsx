"use client";

import {
  ArrowUpRight,
  Bell,
  House,
  Inbox,
  LogOut,
  Menu,
  Moon,
  Save,
  Search,
  Settings,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase-client";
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
  const router = useRouter();
  const [currentProfile, setCurrentProfile] = useState(profile);
  const [activeSection, setActiveSection] = useState<SectionId>("home");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [fullName, setFullName] = useState(profile.fullName);
  const [profileImage, setProfileImage] = useState(profile.profileImage ?? "");
  const [profilePending, setProfilePending] = useState(false);
  const [signOutPending, setSignOutPending] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState("");
  const [settingsError, setSettingsError] = useState("");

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

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfilePending(true);
    setSettingsError("");
    setSettingsMessage("");

    const trimmedName = fullName.trim();
    const trimmedImage = profileImage.trim();
    if (!trimmedName) {
      setSettingsError("Please enter your name.");
      setProfilePending(false);
      return;
    }

    if (trimmedImage) {
      try {
        const imageUrl = new URL(trimmedImage);
        if (imageUrl.protocol !== "https:" && imageUrl.protocol !== "http:") {
          throw new Error("Unsupported image URL protocol");
        }
      } catch {
        setSettingsError("Enter a valid image URL, or leave it blank.");
        setProfilePending(false);
        return;
      }
    }

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("Your session has expired. Please sign in again.");

      const { data, error } = await supabase
        .from("profiles")
        .update({
          full_name: trimmedName,
          profile_image: trimmedImage || null,
        })
        .eq("user_id", user.id)
        .select("user_id")
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("No matching profile was updated.");

      const updatedProfile = {
        ...currentProfile,
        fullName: trimmedName,
        profileImage: trimmedImage || null,
      };
      setCurrentProfile(updatedProfile);
      setFullName(updatedProfile.fullName);
      setProfileImage(updatedProfile.profileImage ?? "");
      setSettingsMessage("Your profile has been updated.");
    } catch (error) {
      console.error("ServeNext profile update failed.", error);
      setSettingsError("We could not update your profile. Please try again.");
    } finally {
      setProfilePending(false);
    }
  }

  async function signOut() {
    setSignOutPending(true);
    setSettingsError("");

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      router.replace("/register");
      router.refresh();
    } catch (error) {
      console.error("ServeNext sign-out failed.", error);
      setSettingsError("We could not sign you out. Please try again.");
      setSignOutPending(false);
    }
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
            ) : activeSection === "settings" ? (
              <section aria-labelledby="settings-title" className="settings-panel">
                <div className="settings-heading">
                  <h1 id="settings-title">Settings</h1>
                  <p>Update your profile and account preferences.</p>
                </div>
                <form className="settings-form" onSubmit={saveProfile}>
                  <h2>Edit profile</h2>
                  <label htmlFor="settings-full-name">Full name</label>
                  <input
                    autoComplete="name"
                    id="settings-full-name"
                    maxLength={100}
                    onChange={(event) => setFullName(event.target.value)}
                    required
                    value={fullName}
                  />
                  <label htmlFor="settings-profile-image">Profile image URL</label>
                  <input
                    autoComplete="url"
                    id="settings-profile-image"
                    onChange={(event) => setProfileImage(event.target.value)}
                    placeholder="https://example.com/image.jpg"
                    type="url"
                    value={profileImage}
                  />
                  <p className="settings-email">
                    Email address: <strong>{currentProfile.email}</strong>
                  </p>
                  <button
                    className="settings-save-button"
                    disabled={profilePending}
                    type="submit"
                  >
                    <Save aria-hidden="true" size={16} />
                    {profilePending ? "Saving..." : "Save changes"}
                  </button>
                </form>
                <div className="settings-signout">
                  <div>
                    <h2>Sign out</h2>
                    <p>Sign out of your ServeNext account on this device.</p>
                  </div>
                  <button
                    className="settings-signout-button"
                    disabled={signOutPending}
                    onClick={signOut}
                    type="button"
                  >
                    <LogOut aria-hidden="true" size={16} />
                    {signOutPending ? "Signing out..." : "Sign out"}
                  </button>
                </div>
                {settingsError && (
                  <p aria-live="polite" className="settings-feedback settings-error" role="alert">
                    {settingsError}
                  </p>
                )}
                {settingsMessage && (
                  <p aria-live="polite" className="settings-feedback settings-success" role="status">
                    {settingsMessage}
                  </p>
                )}
              </section>
            ) : (
              <p className="section-placeholder">{currentLabel}</p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
