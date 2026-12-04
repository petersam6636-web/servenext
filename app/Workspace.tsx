"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { ReactNode } from "react";
import TopNavigation from "./TopNavigation";
import {
  WorkspaceProfileContext,
  type WorkspaceProfile,
} from "./WorkspaceProfileContext";

export default function Workspace({
  role,
  userId,
  profile,
  children,
}: {
  role: string;
  userId: string;
  profile: WorkspaceProfile;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [currentProfile, setCurrentProfile] = useState(profile);

  return (
    <WorkspaceProfileContext.Provider
      value={{ profile: currentProfile, updateProfile: setCurrentProfile }}
    >
      <div className="min-h-dvh bg-[var(--background)] text-[var(--foreground)]">
        <TopNavigation profile={currentProfile} role={role} userId={userId} />
        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 sm:py-10 lg:px-10">
          <nav aria-label="Breadcrumb" className="text-sm text-[var(--muted)]">
            <Link className="hover:text-[var(--brand-primary)]" href="/home">
              Workspace
            </Link>
            {pathname !== "/home" && (
              <>
                <span aria-hidden="true" className="mx-2">/</span>
                <span className="font-medium text-[var(--foreground)]">
                  {pathname.slice(1).replaceAll("/", " ")}
                </span>
              </>
            )}
          </nav>
          <div className="pt-8 sm:pt-10">{children}</div>
        </main>
      </div>
    </WorkspaceProfileContext.Provider>
  );
}
