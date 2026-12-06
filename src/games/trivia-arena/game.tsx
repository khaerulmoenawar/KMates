"use client";

import {
  Atom,
  Gamepad2,
  Globe,
  ScrollText,
  Sparkles,
  Trophy,
  UtensilsCrossed,
} from "lucide-react";
import type { GameComponentProps } from "@/types/game";
import { QuizStage } from "../_quiz/quiz-stage";
import { TRIVIA_DECKS } from "./questions-data";

const TOPIC_STYLE: Record<
  string,
  { color: string; bg: string; icon: typeof Globe }
> = {
  geo: { color: "#38B27A", bg: "rgba(56,178,122,0.16)", icon: Globe },
  sports: { color: "#4A90E2", bg: "rgba(74,144,226,0.16)", icon: Trophy },
  science: { color: "#26B5B0", bg: "rgba(38,181,176,0.16)", icon: Atom },
  tech: { color: "#A78BFA", bg: "rgba(167,139,250,0.16)", icon: Gamepad2 },
  history: { color: "#EA7A47", bg: "rgba(234,122,71,0.16)", icon: ScrollText },
  culture: { color: "#F59E0B", bg: "rgba(245,158,11,0.16)", icon: UtensilsCrossed },
};

export default function TriviaArenaGame({ session }: GameComponentProps) {
  return (
    <QuizStage
      session={session}
      accentHex="#A78BFA"
      decks={TRIVIA_DECKS}
      visualLayout="text-card"
      renderVisual={({ question, locale }) => {
        const isId = locale === "id";
        const meta = TOPIC_STYLE[question.topicKey ?? ""] ?? {
          color: "#F59E0B",
          bg: "rgba(245,158,11,0.16)",
          icon: Sparkles,
        };
        const Icon = meta.icon;

        return (
          <div className="w-full py-3 sm:py-5 px-2 sm:px-6 flex flex-col items-center text-center gap-3.5">
            <div
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-white/15 flex items-center justify-center shadow-lg"
              style={{ backgroundColor: meta.bg, color: meta.color }}
            >
              <Icon className="w-7 h-7 sm:w-8 sm:h-8" />
            </div>
            <h2 className="font-display text-lg sm:text-2xl font-bold text-ink-primary leading-snug max-w-2xl">
              {isId ? question.promptId : question.promptEn}
            </h2>
          </div>
        );
      }}
    />
  );
}
