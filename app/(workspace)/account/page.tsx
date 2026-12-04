"use client";

import Link from "next/link";
import { UserRound } from "lucide-react";
import { useWorkspaceProfile } from "../../WorkspaceProfileContext";

export default function AccountPage() {
  const { profile } = useWorkspaceProfile();

  return (
    <section aria-labelledby="account-title" className="route-panel account-panel">
      <div className="account-summary">
        <span className="profile-avatar account-avatar">
          {profile.profileImage ? (
            <img alt="" src={profile.profileImage} />
          ) : (
            <UserRound aria-hidden="true" size={24} />
          )}
        </span>
        <div>
          <h1 id="account-title">{profile.fullName}</h1>
          <p>{profile.email}</p>
        </div>
      </div>
      <Link className="settings-save-button account-edit-link" href="/settings">
        Edit profile in settings
      </Link>
    </section>
  );
}
