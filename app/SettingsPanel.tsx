"use client";

import { LogOut, Save, UserRoundPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { supabase } from "@/lib/supabase-client";
import { useWorkspaceProfile } from "./WorkspaceProfileContext";

export default function SettingsPanel() {
  const router = useRouter();
  const { profile, updateProfile } = useWorkspaceProfile();
  const [fullName, setFullName] = useState(profile.fullName);
  const [profileImage, setProfileImage] = useState(profile.profileImage ?? "");
  const [profilePending, setProfilePending] = useState(false);
  const [signOutPending, setSignOutPending] = useState(false);
  const [becomeUserPending, setBecomeUserPending] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState("");
  const [settingsError, setSettingsError] = useState("");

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

      updateProfile((previous) => ({
        ...previous,
        fullName: trimmedName,
        profileImage: trimmedImage || null,
      }));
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

  async function becomeUser() {
    if (
      !window.confirm(
        "Are you sure you want to become a user and register a project?"
      )
    ) {
      return;
    }

    setBecomeUserPending(true);
    setSettingsError("");
    setSettingsMessage("");

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError) throw userError;
      if (!user) throw new Error("Your session has expired. Please sign in again.");

      const { data, error } = await supabase
        .from("roles")
        .update({ role: "user" })
        .eq("user_id", user.id)
        .eq("role", "customer")
        .select("user_id")
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        throw new Error("Your customer role could not be updated.");
      }

      router.replace("/registerproject");
    } catch (error) {
      console.error("ServeNext customer-to-user role change failed.", error);
      setSettingsError(
        "We could not update your account role. Please try again."
      );
      setBecomeUserPending(false);
    }
  }

  return (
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
          Email address: <strong>{profile.email}</strong>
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
          <h2>Register a project</h2>
          <p>Become a ServeNext user to register and manage a project.</p>
        </div>
        <button
          className="settings-save-button"
          disabled={becomeUserPending}
          onClick={becomeUser}
          type="button"
        >
          <UserRoundPlus aria-hidden="true" size={16} />
          {becomeUserPending ? "Updating account..." : "Become a user"}
        </button>
      </div>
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
        <p
          aria-live="polite"
          className="settings-feedback settings-error"
          role="alert"
        >
          {settingsError}
        </p>
      )}
      {settingsMessage && (
        <p
          aria-live="polite"
          className="settings-feedback settings-success"
          role="status"
        >
          {settingsMessage}
        </p>
      )}
    </section>
  );
}
