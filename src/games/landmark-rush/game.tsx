"use client";

import type { GameComponentProps } from "@/types/game";
import { QuizStage } from "../_quiz/quiz-stage";
import { LandmarkSvg } from "./landmark-svg";
import { LANDMARK_DECKS } from "./landmarks-data";

export default function LandmarkRushGame({ session }: GameComponentProps) {
  return (
    <QuizStage
      session={session}
      accentHex="#26B5B0"
      decks={LANDMARK_DECKS}
      visualLayout="landmark"
      inputPlaceholderEn="Type the landmark (e.g. Borobudur)..."
      inputPlaceholderId="Ketik nama landmark (mis. Borobudur)..."
      renderVisual={({ question }) => <LandmarkSvg token={question.token} />}
    />
  );
}
