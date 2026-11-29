import { shuffleArray } from "./roles";

export interface CardDeckState<TCard> {
  drawPile: TCard[];
  discardPile: TCard[];
}

export function createDeck<TCard>(cards: readonly TCard[]): CardDeckState<TCard> {
  return {
    drawPile: shuffleArray(cards),
    discardPile: [],
  };
}

export function drawCards<TCard>(
  deck: CardDeckState<TCard>,
  count: number
): { drawn: TCard[]; deck: CardDeckState<TCard> } {
  let drawPile = [...deck.drawPile];
  let discardPile = [...deck.discardPile];
  const drawn: TCard[] = [];

  for (let i = 0; i < count; i++) {
    if (drawPile.length === 0 && discardPile.length > 0) {
      drawPile = shuffleArray(discardPile);
      discardPile = [];
    }
    const top = drawPile.pop();
    if (top === undefined) break;
    drawn.push(top);
  }

  return { drawn, deck: { drawPile, discardPile } };
}

export function discardCards<TCard>(
  deck: CardDeckState<TCard>,
  cards: readonly TCard[]
): CardDeckState<TCard> {
  return {
    drawPile: [...deck.drawPile],
    discardPile: [...deck.discardPile, ...cards],
  };
}

export function pickRandomItem<T>(items: readonly T[]): T {
  const shuffled = shuffleArray(items);
  return shuffled[0];
}
