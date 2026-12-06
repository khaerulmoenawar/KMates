import { createVisualQuizEngine } from "../_quiz/engine-factory";
import { BRAND_DECKS, BRAND_ITEMS } from "./brands-data";

export const brandBlitzEngine = createVisualQuizEngine({
  id: "brand-blitz",
  items: BRAND_ITEMS,
  decks: BRAND_DECKS,
  defaultPromptEn: "Which brand owns this logo?",
  defaultPromptId: "Logo merek / brand manakah ini?",
  defaultBlitzSeconds: 18,
  supportsTileReveal: true,
  supportsTypeMode: true,
});
