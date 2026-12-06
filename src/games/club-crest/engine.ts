import { createVisualQuizEngine } from "../_quiz/engine-factory";
import { CLUB_DECKS, CLUB_ITEMS } from "./clubs-data";

export const clubCrestEngine = createVisualQuizEngine({
  id: "club-crest",
  items: CLUB_ITEMS,
  decks: CLUB_DECKS,
  defaultPromptEn: "Which football club owns this crest?",
  defaultPromptId: "Logo klub sepak bola manakah ini?",
  defaultBlitzSeconds: 20,
  supportsTileReveal: true,
  supportsTypeMode: true,
});
