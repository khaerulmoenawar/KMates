"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { AccountPill } from "@/components/account/account-pill";
import { LeaderboardView } from "@/components/account/leaderboard-modal";
import { KMatesLogo } from "@/components/ui/kmates-logo";
import { useAuth } from "@/context/auth-context";
import { useSettings } from "@/context/settings-context";

export default function LeaderboardPage() {
  const { locale } = useSettings();
  const isId = locale === "id";
  const { account, isRegistered, openAuthModal, openProfileModal } = useAuth();

  return (
    <div className="min-h-dvh-safe flex flex-col">
      <header className="hud-safe w-full border-b border-white/10 bg-[#0D0F14]/95 sticky top-0 z-30">
        <div className="max-w-4xl mx-auto h-14 sm:h-16 flex items-center justify-between gap-2 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <Link
              href="/"
              className="h-10 sm:h-11 px-1.5 -ml-1.5 shrink-0 inline-flex items-center gap-1.5 rounded-xl text-sm font-medium text-ink-secondary hover:text-ink-primary hover:bg-white/6 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <KMatesLogo size={28} />
            </Link>
          </div>
          <AccountPill />
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col">
        <div className="surface-card rounded-3xl p-4 sm:p-6 flex-1 flex flex-col">
          <div className="mb-4">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink-primary">
              {isId ? "Papan Peringkat Online" : "Online Leaderboard"}
            </h1>
            <p className="text-xs text-ink-secondary mt-0.5">
              {isId
                ? "Klasemen kompetitif dari pertandingan multiplayer online KMates."
                : "Competitive standings across official KMates online multiplayer rooms."}
            </p>
          </div>
          <LeaderboardView
            isRegistered={isRegistered}
            currentUserId={account.profile?.id ?? null}
            onSelectPlayer={(uid) => openProfileModal(uid)}
            onOpenSignIn={() => openAuthModal("register")}
          />
        </div>
      </main>

      <footer className="py-5 px-4 text-center text-xs text-slate-500">
        KMates - est. 2026
      </footer>
    </div>
  );
}
