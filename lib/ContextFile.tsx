"use client";

import { useState, type ReactNode } from "react";
import { appContext } from "./appContext";

export default function ContextFile({
  children,
}: {
  children: ReactNode;
}) {
  const [authenticatedId, setAuthenticatedId] = useState<string | null>(null);
  const [authorizationPasswordReady, setAuthorizationPasswordReady] =
    useState(false);

  return (
    <appContext.Provider
      value={{
        authenticatedId,
        setAuthenticatedId,
        authorizationPasswordReady,
      }}
    >
      {children}
    </appContext.Provider>
  );
}