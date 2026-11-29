"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { getCurrentAccountAction, signOutAction } from "@/app/actions/auth";
import { AuthModal } from "@/components/account/auth-modal";
import { LeaderboardModal } from "@/components/account/leaderboard-modal";
import { ProfileModal } from "@/components/account/profile-modal";
import { getSupabaseBrowserClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { AccountSummary } from "@/types/account";

const INITIAL_ACCOUNT: AccountSummary = {
  status: "anonymous",
  userId: null,
  profile: null,
  totalTrophies: 0,
  totalWins: 0,
  matchesPlayed: 0,
  winRate: 0,
  bestGameId: null,
};

interface AuthContextValue {
  account: AccountSummary;
  loading: boolean;
  isRegistered: boolean;
  refreshAccount: () => Promise<void>;
  signOut: () => Promise<void>;
  openAuthModal: (tab?: "signin" | "register") => void;
  openLeaderboardModal: (gameId?: string) => void;
  openProfileModal: (userId?: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<AccountSummary>(INITIAL_ACCOUNT);
  const [loading, setLoading] = useState(true);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialTab, setAuthInitialTab] = useState<"signin" | "register">("signin");
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [leaderboardGameId, setLeaderboardGameId] = useState<string | undefined>(undefined);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);

  const refreshAccount = useCallback(async () => {
    try {
      const summary = await getCurrentAccountAction();
      setAccount(summary);
    } catch {
      setAccount(INITIAL_ACCOUNT);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    void getCurrentAccountAction()
      .then((summary) => {
        if (active) setAccount(summary);
      })
      .catch(() => {
        if (active) setAccount(INITIAL_ACCOUNT);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    if (!isSupabaseConfigured()) {
      return () => {
        active = false;
      };
    }

    const supabase = getSupabaseBrowserClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshAccount();
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshAccount]);

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured()) {
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
    }
    await signOutAction();
    setAccount(INITIAL_ACCOUNT);
  }, []);

  const openAuthModal = useCallback((tab: "signin" | "register" = "signin") => {
    setAuthInitialTab(tab);
    setAuthModalOpen(true);
  }, []);

  const openLeaderboardModal = useCallback((gameId?: string) => {
    setLeaderboardGameId(gameId);
    setLeaderboardOpen(true);
  }, []);

  const openProfileModal = useCallback(
    (userId?: string) => {
      const target = userId ?? account.profile?.id ?? null;
      if (target) {
        setProfileUserId(target);
      } else {
        setAuthInitialTab("signin");
        setAuthModalOpen(true);
      }
    },
    [account.profile?.id]
  );

  const isRegistered = account.status === "registered" && Boolean(account.profile);

  const value = useMemo<AuthContextValue>(
    () => ({
      account,
      loading,
      isRegistered,
      refreshAccount,
      signOut,
      openAuthModal,
      openLeaderboardModal,
      openProfileModal,
    }),
    [
      account,
      loading,
      isRegistered,
      refreshAccount,
      signOut,
      openAuthModal,
      openLeaderboardModal,
      openProfileModal,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}

      <AuthModal
        key={authModalOpen ? `open_${authInitialTab}` : "closed"}
        open={authModalOpen}
        initialTab={authInitialTab}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={refreshAccount}
      />

      <LeaderboardModal
        open={leaderboardOpen}
        initialGameId={leaderboardGameId}
        isRegistered={isRegistered}
        currentUserId={account.profile?.id ?? null}
        onClose={() => setLeaderboardOpen(false)}
        onSelectPlayer={(uid) => {
          setLeaderboardOpen(false);
          setProfileUserId(uid);
        }}
        onOpenSignIn={() => openAuthModal("register")}
      />

      <ProfileModal
        userId={profileUserId}
        currentUserId={account.profile?.id ?? null}
        onClose={() => setProfileUserId(null)}
        onProfileUpdated={refreshAccount}
        onSignOut={signOut}
      />
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
