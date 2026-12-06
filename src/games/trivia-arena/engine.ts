import { createVisualQuizEngine } from "../_quiz/engine-factory";
import { TRIVIA_DECKS, TRIVIA_ITEMS } from "./questions-data";

export const triviaArenaEngine = createVisualQuizEngine({
  id: "trivia-arena",
  items: TRIVIA_ITEMS,
  decks: TRIVIA_DECKS,
  defaultPromptEn: "Answer before the clock runs out!",
  defaultPromptId: "Jawab sebelum waktu habis!",
  defaultBlitzSeconds: 20,
  supportsTileReveal: false,
  supportsTypeMode: false,
});
