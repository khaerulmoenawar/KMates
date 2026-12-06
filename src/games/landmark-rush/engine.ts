import { createVisualQuizEngine } from "../_quiz/engine-factory";
import { LANDMARK_DECKS, LANDMARK_ITEMS } from "./landmarks-data";

export const landmarkRushEngine = createVisualQuizEngine({
  id: "landmark-rush",
  items: LANDMARK_ITEMS,
  decks: LANDMARK_DECKS,
  defaultPromptEn: "Name this famous world landmark!",
  defaultPromptId: "Apa nama landmark terkenal ini?",
  defaultBlitzSeconds: 20,
  supportsTileReveal: true,
  supportsTypeMode: true,
});
