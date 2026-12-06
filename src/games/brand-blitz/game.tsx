"use client";

import type { GameComponentProps } from "@/types/game";
import { QuizStage } from "../_quiz/quiz-stage";
import { BrandSvg } from "./brand-svg";
import { BRAND_DECKS } from "./brands-data";

export default function BrandBlitzGame({ session }: GameComponentProps) {
  return (
    <QuizStage
      session={session}
      accentHex="#F59E0B"
      decks={BRAND_DECKS}
      visualLayout="emblem"
      inputPlaceholderEn="Type the brand name (e.g. Spotify)..."
      inputPlaceholderId="Ketik nama brand (mis. Gojek)..."
      renderVisual={({ question }) => <BrandSvg token={question.token} />}
    />
  );
}
