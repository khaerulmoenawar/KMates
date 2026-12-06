"use client";

import type { GameComponentProps } from "@/types/game";
import { QuizStage } from "../_quiz/quiz-stage";
import { CLUB_DECKS } from "./clubs-data";
import { CrestSvg } from "./crest-svg";

export default function ClubCrestGame({ session }: GameComponentProps) {
  return (
    <QuizStage
      session={session}
      accentHex="#4A90E2"
      decks={CLUB_DECKS}
      visualLayout="emblem"
      inputPlaceholderEn="Type the club name (e.g. Arsenal)..."
      inputPlaceholderId="Ketik nama klub (mis. Persib)..."
      renderVisual={({ question }) => <CrestSvg token={question.token} />}
    />
  );
}
