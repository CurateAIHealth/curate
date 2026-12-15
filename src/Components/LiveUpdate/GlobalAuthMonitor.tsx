
"use client";

import { useEffect, useRef } from "react";

const AUTH_ME_URL = "/api/auth/me";
const AUTH_EVENTS_URL = "/api/auth/events";
const LOGOUT_URL = "/api/auth/logout";

export default function GlobalAuthMonitor() {
  const logoutStarted = useRef(false);
  const checkingSession = useRef(false);

  useEffect(() => {
    let mounted = true;
    let eventSource: EventSource | null = null;

    // Force logout when the server confirms that the session is invalid.
    const forceLogout = async () => {
      if (logoutStarted.current) return;

      logoutStarted.current = true;

      eventSource?.close();
      eventSource = null;

      try {
        await fetch(LOGOUT_URL, {
          method: "POST",
          credentials: "same-origin",
          cache: "no-store",
        });
      } catch (error) {
        console.error("Logout request failed:", error);
      } finally {
        if (mounted) {
          window.location.replace(
            "/sign-in?reason=account-frozen"
          );
        }
      }
    };

    // Verify the current session using the existing auth API.
    const verifySession = async () => {
      if (checkingSession.current || logoutStarted.current) return;

      checkingSession.current = true;

      try {
        const response = await fetch(AUTH_ME_URL, {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        // An invalid or revoked session requires logout.
        if (response.status === 401) {
          await forceLogout();
          return;
        }

        // Do not treat server errors as proof that the account is frozen.
        if (!response.ok) return;

        const data = await response.json();

        if (!data?.success || !data?.user) {
          await forceLogout();
        }
      } catch (error) {
        // Temporary network failure is not proof of account suspension.
        console.error("Session verification failed:", error);
      } finally {
        checkingSession.current = false;
      }
    };

    // Connect only when an authenticated user exists.
    const initializeMonitor = async () => {
      try {
        const response = await fetch(AUTH_ME_URL, {
          method: "GET",
          credentials: "same-origin",
          cache: "no-store",
        });

        // Public visitors should remain on the public page.
        if (response.status === 401) return;

        if (!response.ok) {
          console.error("Unable to verify authentication session.");
          return;
        }

        const data = await response.json();

        if (!mounted || !data?.success || !data?.user) return;

        // Start the global SSE connection.
        eventSource = new EventSource(AUTH_EVENTS_URL, {
          withCredentials: true,
        });

        // Listen for the server's named logout event.
        eventSource.addEventListener("FORCE_LOGOUT", () => {
          void forceLogout();
        });

        // Optional support for normal SSE messages.
        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);

            if (data?.type === "FORCE_LOGOUT") {
              void forceLogout();
            }
          } catch {
            // Ignore malformed messages.
          }
        };

        // Check authentication if the SSE connection fails.
        eventSource.onerror = () => {
          void verifySession();
        };

      } catch (error) {
        console.error("Global auth monitor initialization failed:", error);
      }
    };

    void initializeMonitor();

    return () => {
      mounted = false;
      eventSource?.close();
      eventSource = null;
    };
  }, []);

  return null;
}
