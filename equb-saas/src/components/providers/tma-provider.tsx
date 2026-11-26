"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import {
  init,
  miniApp,
  retrieveRawInitData,
  viewport,
} from "@tma.js/sdk-react";

export interface AuthUser {
  id: string;
  telegramId: string;
  firstName: string;
  lastName: string | null;
  username: string | null;
  language: "am" | "en";
  systemRole: "super_admin" | "user";
}

interface TmaContextValue {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  reauthenticate: () => Promise<void>;
}

const TmaContext = createContext<TmaContextValue>({
  user: null,
  loading: true,
  error: null,
  reauthenticate: async () => {},
});

export function useTma() {
  return useContext(TmaContext);
}

export function TmaProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const didInitRef = useRef(false);

  const authenticate = useCallback(async () => {
    setLoading(true);
    setError(null);

    let rawInitData = "";
    try {
      init();
      if (miniApp.ready.isAvailable()) {
        miniApp.ready();
      }
      if (viewport.expand.isAvailable()) {
        viewport.expand();
      }
      rawInitData = retrieveRawInitData() ?? "";
    } catch {
      // Running outside Telegram (e.g. Codespaces browser preview)
      rawInitData = "";
    }

    try {
      const res = await fetch("/api/auth/telegram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData: rawInitData }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Authentication failed.");
        setUser(null);
        return;
      }

      setUser(data.user);

if (
  typeof data.startParam === "string" &&
  data.startParam.startsWith("join_")
) {
  const inviteCode = data.startParam.slice("join_".length);
  router.replace(`/join/${inviteCode}`);
} else {
  router.refresh();
}
    } catch {
      setError("Network error while verifying Telegram session.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    void authenticate();
  }, [authenticate]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center p-6 text-sm text-muted-foreground">
        Loading your Equb workspace...
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 p-6 text-center">
        <p className="text-base font-semibold">Unable to verify Telegram session</p>
        <p className="max-w-xs text-sm text-muted-foreground">
          {error ?? "Please close and reopen this Mini App from Telegram."}
        </p>
        <button
          type="button"
          onClick={() => void authenticate()}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <TmaContext.Provider
      value={{ user, loading, error, reauthenticate: authenticate }}
    >
      {children}
    </TmaContext.Provider>
  );
}