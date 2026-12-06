"use client";

import type { GameComponentProps } from "@/types/game";
import { QuizStage } from "../_quiz/quiz-stage";
import { FlagSvg } from "./flag-svg";
import { FLAG_DECKS } from "./flags-data";

export default function FlagDashGame({ session }: GameComponentProps) {
  return (
    <QuizStage
      session={session}
      accentHex="#38B27A"
      decks={FLAG_DECKS}
      visualLayout="flag"
      inputPlaceholderEn="Type the country name (e.g. Japan)..."
      inputPlaceholderId="Ketik nama negara (mis. Jepang)..."
      renderVisual={({ question }) => <FlagSvg token={question.token} />}
    />
  );
}
