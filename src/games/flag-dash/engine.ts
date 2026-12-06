import { createVisualQuizEngine } from "../_quiz/engine-factory";
import { FLAG_DECKS, FLAG_ITEMS } from "./flags-data";

export const flagDashEngine = createVisualQuizEngine({
  id: "flag-dash",
  items: FLAG_ITEMS,
  decks: FLAG_DECKS,
  defaultPromptEn: "Which country does this flag belong to?",
  defaultPromptId: "Bendera negara manakah ini?",
  defaultBlitzSeconds: 20,
  supportsTileReveal: true,
  supportsTypeMode: true,
});
