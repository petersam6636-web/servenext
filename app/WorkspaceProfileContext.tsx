"use client";

import { createContext, useContext } from "react";
import type { Dispatch, SetStateAction } from "react";

export type WorkspaceProfile = {
  fullName: string;
  email: string;
  profileImage: string | null;
};

type WorkspaceProfileContextValue = {
  profile: WorkspaceProfile;
  updateProfile: Dispatch<SetStateAction<WorkspaceProfile>>;
};

export const WorkspaceProfileContext =
  createContext<WorkspaceProfileContextValue | null>(null);

export function useWorkspaceProfile() {
  const context = useContext(WorkspaceProfileContext);
  if (!context) {
    throw new Error("Workspace profile context is not available.");
  }
  return context;
}
