"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase-client";
import { getRoleDestinationWithUserId } from "@/lib/role-routing";
import LoadingBars from "../LoadingBars";

type AuthMode = "sign-in" | "sign-up";

function getAuthErrorMessage(error: string | null) {
  if (error === "account_setup") {
    return "Your account is still being set up. Please try again shortly.";
  }
  if (error === "role_check") {
    return "We could not verify your account role. Please try again shortly.";
  }
  if (error === "session_check") {
    return "We could not verify your session. Please sign in again.";
  }
  return error ? "Sign-in could not be completed. Please try again." : "";
}

export default function RegisterPage() {
  const [mode, setMode] = useState<AuthMode>("sign-up");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    const error = new URLSearchParams(window.location.search).get("error");
    const message = getAuthErrorMessage(error);
    if (message) {
      // The callback error is only available in the browser URL after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setErrorMessage(message);
    }
  }, []);

  function getCallbackUrl() {
    const callbackUrl = new URL("/auth/callback", window.location.origin);
    return callbackUrl.toString();
  }

  async function getSignedInDestination(userId: string) {
    const { data, error } = await supabase
      .from("roles")
      .select("role")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;

    const destination = getRoleDestinationWithUserId(data?.role, userId);
    if (!destination) {
      throw new Error("We could not verify your account role. Please try again.");
    }

    return destination;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      let userId: string;
      if (mode === "sign-up") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: getCallbackUrl() },
        });

        if (error) throw error;

        if (!data.session) {
          setStatusMessage(
            "Check your email to confirm your account, then sign in."
          );
          return;
        }
        userId = data.user.id;
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
        userId = data.user.id;
      }

      window.location.assign(await getSignedInDestination(userId));
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "We could not complete your request. Please try again."
      );
    } finally {
      setPending(false);
    }
  }

  async function handleGoogleSignIn() {
    setPending(true);
    setErrorMessage("");
    setStatusMessage("");

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: getCallbackUrl() },
      });
      if (error) throw error;
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Google sign-in could not be started. Please try again."
      );
      setPending(false);
    }
  }

  const isSignUp = mode === "sign-up";

  return (
    <main className="auth-page">
      <section aria-labelledby="auth-title" className="auth-panel">
        <Link aria-label="ServeNext home" className="auth-brand" href="/">
          <span aria-hidden="true" className="brand-mark">
            <span />
            <span />
            <span />
          </span>
          <span className="brand-name">ServeNext</span>
        </Link>
        <h1 id="auth-title">
          {isSignUp ? "Create your account" : "Welcome back"}
        </h1>
        <p className="auth-description">
          {isSignUp
            ? "Sign up to get started with ServeNext."
            : "Sign in to continue to ServeNext."}
        </p>

        <button
          className="google-auth-button"
          disabled={pending}
          onClick={handleGoogleSignIn}
          type="button"
        >
          {pending ? (
            <LoadingBars label="Connecting..." />
          ) : (
            <>
              <span aria-hidden="true" className="google-mark">
                G
              </span>
              Continue with Google
            </>
          )}
        </button>

        <div aria-hidden="true" className="auth-divider">
          <span>or continue with email</span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="auth-email">Email</label>
          <input
            autoComplete="email"
            id="auth-email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
          <label htmlFor="auth-password">Password</label>
          <input
            autoComplete={isSignUp ? "new-password" : "current-password"}
            id="auth-password"
            minLength={6}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          <button
            className="auth-submit-button"
            disabled={pending}
            type="submit"
          >
            {pending ? (
              <LoadingBars
                label={isSignUp ? "Creating account..." : "Signing in..."}
              />
            ) : isSignUp ? (
              "Continue with email"
            ) : (
              "Sign in"
            )}
          </button>
        </form>

        {errorMessage && (
          <p aria-live="polite" className="auth-message auth-error" role="alert">
            {errorMessage}
          </p>
        )}
        {statusMessage && (
          <p aria-live="polite" className="auth-message auth-status" role="status">
            {statusMessage}
          </p>
        )}

        <p className="auth-mode-toggle">
          {isSignUp ? "Already have an account?" : "New to ServeNext?"}{" "}
          <button
            disabled={pending}
            onClick={() => {
              setMode(isSignUp ? "sign-in" : "sign-up");
              setErrorMessage("");
              setStatusMessage("");
            }}
            type="button"
          >
            {isSignUp ? "Sign in" : "Create an account"}
          </button>
        </p>
      </section>
    </main>
  );
}
