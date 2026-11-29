import type { GameCatalogEntry } from "@/types/game";

/**
 * Curated, mobile-friendly, public-safe tabletop & party game catalog.
 * Phase 1 includes 5 fully playable games across social deduction, word/clue,
 * drawing, and classic board genres; additional games plug cleanly into
 * `src/games/registry.ts` using `src/games/_template.tsx`.
 */
export const GAME_CATALOG: GameCatalogEntry[] = [
  // ======================== PLAYABLE IN PHASE 1 ========================
  {
    id: "mr-white",
    name: "Mr. White",
    tagline: "Everyone gets the same secret word—except the bluffers trying to fit in.",
    category: "social-deduction",
    tags: ["Online", "Pass & Play"],
    minPlayers: 3,
    maxPlayers: 16,
    durationLabel: "10–15 min",
    accentHex: "#E5A93C",
    iconName: "mask",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "Secret Word Distribution",
        points: [
          "Most players are Civilians and receive the exact same secret word.",
          "1–2 players are Mr. White and receive NO word at all (larger rooms also include an Undercover agent with a closely related word).",
          "In Local mode, pass the device around and hold the card to peek privately.",
        ],
      },
      {
        title: "Clues & Elimination",
        points: [
          "Starting with a Civilian, players take turns giving a single-word clue describing their word without giving it away.",
          "After everyone gives a clue, discuss and vote out the player you suspect most.",
        ],
      },
      {
        title: "Winning the Round",
        points: [
          "If Mr. White is voted out, they get ONE dramatic final guess at the Civilians' secret word to steal the victory!",
          "Civilians win by eliminating every impostor without letting Mr. White guess the word.",
          "Impostors win if they survive until only 2 players remain (or if Mr. White guesses correctly).",
        ],
      },
    ],
  },
  {
    id: "codenames",
    name: "Codenames",
    tagline: "Link multiple board words with one clever Spymaster clue—avoid the Assassin.",
    category: "word-clue",
    tags: ["Online", "Pass & Play"],
    minPlayers: 2,
    maxPlayers: 16,
    durationLabel: "15–20 min",
    accentHex: "#E05252",
    iconName: "grid",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "Teams & Spymasters",
        points: [
          "Split into Red and Blue teams, each choosing 1 Spymaster.",
          "Only Spymasters can inspect the secret 5×5 color keycard showing which words belong to Red, Blue, Bystanders, or the Assassin.",
        ],
      },
      {
        title: "Giving Clues",
        points: [
          "On your team's turn, the Spymaster submits a ONE-WORD clue plus a number indicating how many of your team's words connect to it.",
          "Your clue cannot contain or match any unrevealed word currently on the board.",
        ],
      },
      {
        title: "Guessing & Victory",
        points: [
          "Operatives tap cards to reveal them. You may make up to (clue number + 1) guesses.",
          "Revealing a Bystander or enemy card ends your turn immediately. Revealing the Assassin loses the game on the spot!",
          "First team to uncover all of their agents wins.",
        ],
      },
    ],
  },
  {
    id: "fake-artist",
    name: "A Fake Artist Goes to New York",
    tagline: "Collaborate on a single-stroke drawing while one artist fakes knowing the prompt.",
    category: "drawing",
    tags: ["Online", "Pass & Play"],
    minPlayers: 3,
    maxPlayers: 12,
    durationLabel: "10–15 min",
    accentHex: "#26B5B0",
    iconName: "palette",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "The Prompt & The Faker",
        points: [
          "Every Real Artist privately sees both the broad Category and the exact Secret Word to draw.",
          "One player is the Fake Artist—they see ONLY the Category and must bluff their way through!",
        ],
      },
      {
        title: "Two Rounds of Single Strokes",
        points: [
          "Players take turns adding exactly ONE continuous brush stroke in their own color on the shared canvas.",
          "Draw clearly enough so teammates trust you, yet subtly enough so the Fake Artist cannot deduce the prompt.",
        ],
      },
      {
        title: "Accusation & Final Guess",
        points: [
          "After 2 full rounds, everyone votes on who the Fake Artist is.",
          "If the group fails to catch the Fake Artist, the Fake Artist wins immediately.",
          "If caught, the Fake Artist gets one final guess at the secret word to steal the victory!",
        ],
      },
    ],
  },
  {
    id: "ular-tangga",
    name: "Ular Tangga",
    tagline: "Classic 100-square race up brass ladders and away from coiled snakes.",
    category: "board-card",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 6,
    durationLabel: "10–15 min",
    accentHex: "#38B27A",
    iconName: "ladder",
    supportsHiddenRoles: false,
    supportsBots: true,
    status: "playable",
    rules: [
      {
        title: "Climbing to 100",
        points: [
          "All players start off the board and roll a 6-sided die to advance from square 1 toward square 100.",
          "Land at the bottom of a ladder to climb straight to its top!",
          "Land on a snake's head and slide all the way down to its tail.",
        ],
      },
      {
        title: "Bonus Rolls & Exact Finish",
        points: [
          "Rolling a 6 earns an immediate bonus roll.",
          "You must land on square 100 exactly—overshooting bounces your piece backward by the extra steps.",
        ],
      },
    ],
  },
  {
    id: "ludo",
    name: "Ludo",
    tagline: "Race all 4 tokens around the cross-track, dodge ambushes, and claim the crown.",
    category: "board-card",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 4,
    durationLabel: "15–25 min",
    accentHex: "#4A90E2",
    iconName: "dice",
    supportsHiddenRoles: false,
    supportsBots: true,
    status: "playable",
    rules: [
      {
        title: "Leaving the Yard",
        points: [
          "Each player commands 4 tokens starting in their corner yard.",
          "Roll a 6 to bring a token onto your colored starting square and earn a bonus roll (rolling three 6s in a row forfeits the turn).",
        ],
      },
      {
        title: "Captures & Safe Stars",
        points: [
          "Landing on an opponent's token on a non-safe tile captures it, sending it back to their yard and granting you a bonus roll!",
          "Colored starting squares and star squares protect all tokens from capture.",
        ],
      },
      {
        title: "Home Stretch Victory",
        points: [
          "After circling the outer track, tokens enter their private colored home column.",
          "Roll the exact number needed to enter the center crown. First player to bring all 4 tokens home wins!",
        ],
      },
    ],
  },

  // ======================== CURATED EXPANDABLE CATALOG ========================
  {
    id: "jinxo",
    name: "Jinxo",
    tagline: "Secretly match a grid word with your partner before the rival team intercepts.",
    category: "word-clue",
    tags: ["Online", "Pass & Play"],
    minPlayers: 4,
    maxPlayers: 12,
    durationLabel: "10–15 min",
    accentHex: "#EA7A47",
    iconName: "sparkles",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "coming_soon",
    rules: [
      {
        title: "How It Plays",
        points: [
          "Two clue-givers see a secret coordinate on a shared word grid and give simultaneous subtle hints.",
          "Teammates race to lock onto the exact shared word before opponents deduce it.",
        ],
      },
    ],
  },
  {
    id: "wavelength",
    name: "Wavelength",
    tagline: "Tune the dial along a two-sided spectrum using one intuitive clue.",
    category: "word-clue",
    tags: ["Online", "Pass & Play"],
    minPlayers: 2,
    maxPlayers: 12,
    durationLabel: "15–20 min",
    accentHex: "#54B4E8",
    iconName: "waves",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "The Hidden Wavelength",
        points: [
          "Each round reveals a two-sided spectrum (e.g., Cold ↔ Hot) and chooses a Psychic.",
          "ONLY the Psychic sees the hidden target wedge along the 180° arc and gives one clue that lands in that exact spot.",
        ],
      },
      {
        title: "Tuning & Left/Right Bonus",
        points: [
          "Teammates debate and drag the brass needle along the spectrum dial to match the Psychic's wavelength.",
          "In 4+ player Team Battle mode, the opposing team calls whether the true target lies Left or Right of the needle for a +1 bonus point.",
        ],
      },
      {
        title: "Scoring",
        points: [
          "Bullseye (Brass) = 4 pts, Inner Band (Emerald) = 3 pts, Outer Band (Cobalt) = 2 pts.",
          "First team to 10 points wins (or chase a high score across 6 cards in 2–3 player Co-op mode)!",
        ],
      },
    ],
  },
  {
    id: "just-one",
    name: "Just One",
    tagline: "Write secret one-word clues cooperatively—duplicate clues cancel out!",
    category: "word-clue",
    tags: ["Online", "Pass & Play"],
    minPlayers: 3,
    maxPlayers: 10,
    durationLabel: "15 min",
    accentHex: "#84C341",
    iconName: "message",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "Secret One-Word Clues",
        points: [
          "One player is the Guesser and cannot see the Mystery Word. Everyone else secretly submits ONE single-word clue.",
          "Be clever and original: obvious clues are likely to collide with teammates!",
        ],
      },
      {
        title: "Duplicate Cancellation",
        points: [
          "Before the Guesser sees anything, identical or root-matching clues are automatically canceled out.",
          "Clue-givers can also tap any sneaky variant duplicate to cancel it manually before revealing the survivors.",
        ],
      },
      {
        title: "Cooperative Deck Score",
        points: [
          "Guess correctly to earn +1 point! Skip safely to avoid losing extra cards, because a wrong guess discards an extra card from the 7-card deck.",
        ],
      },
    ],
  },
  {
    id: "one-night-werewolf",
    name: "One Night Ultimate Werewolf",
    tagline: "One chaotic night of secret role swaps followed by a single high-stakes vote.",
    category: "social-deduction",
    tags: ["Online", "Pass & Play"],
    minPlayers: 3,
    maxPlayers: 10,
    durationLabel: "10 min",
    accentHex: "#E05252",
    iconName: "moon",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "One Secret Night (+3 Center Cards)",
        points: [
          "Every player receives a starting role, with 3 extra cards placed face-down in the Center.",
          "Players wake sequentially in secret: Werewolves spot each other (or peek 1 Center card if alone), Seer peeks, Robber steals a role, Troublemaker swaps two other players, Drunk swaps with Center, and Insomniac checks their final card.",
        ],
      },
      {
        title: "Dawn Debate & Single Vote",
        points: [
          "At Dawn, compare stories to figure out whose cards were swapped—you might not even be on the team you started on!",
          "Village wins if at least one Werewolf is voted out (or if nobody dies when all Werewolves are in the Center).",
        ],
      },
    ],
  },
  {
    id: "avalon",
    name: "The Resistance: Avalon",
    tagline: "Build quest teams and expose hidden saboteurs across five tense missions.",
    category: "social-deduction",
    tags: ["Online"],
    minPlayers: 5,
    maxPlayers: 10,
    durationLabel: "25–35 min",
    accentHex: "#4A90E2",
    iconName: "shield",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "coming_soon",
    rules: [
      {
        title: "How It Plays",
        points: [
          "Loyal knights propose quest teams and vote publicly while spies secretly sabotage missions.",
          "Merlin knows the spies—but if revealed to the Assassin at the end, evil steals victory.",
        ],
      },
    ],
  },
  {
    id: "blood-on-the-clocktower",
    name: "Clocktower Grimoire",
    tagline: "Guided social deduction with unique townsfolk powers and dramatic ghost votes.",
    category: "social-deduction",
    tags: ["Online"],
    minPlayers: 6,
    maxPlayers: 15,
    durationLabel: "45 min",
    accentHex: "#D96B90",
    iconName: "clock",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "coming_soon",
    rules: [
      {
        title: "How It Plays",
        points: [
          "One Storyteller orchestrates night info while every player holds a distinct role ability.",
          "Eliminated players stay in the discussion and retain one final dead vote.",
        ],
      },
    ],
  },
  {
    id: "deception-hong-kong",
    name: "Deception: Case File",
    tagline: "A silent Forensic Scientist points to abstract scene tiles to expose the culprit.",
    category: "social-deduction",
    tags: ["Online", "Pass & Play"],
    minPlayers: 4,
    maxPlayers: 12,
    durationLabel: "20 min",
    accentHex: "#CF8B50",
    iconName: "search",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "coming_soon",
    rules: [
      {
        title: "How It Plays",
        points: [
          "The culprit secretly picks a Method and Evidence card from their display.",
          "Investigators decipher the Forensic Scientist's non-verbal scene clues to solve the case.",
        ],
      },
    ],
  },
  {
    id: "spyfall",
    name: "Spyfall",
    tagline: "Ask sharp questions about a secret location while the Spy tries to figure out where they are.",
    category: "social-deduction",
    tags: ["Online", "Pass & Play"],
    minPlayers: 3,
    maxPlayers: 12,
    durationLabel: "8–10 min",
    accentHex: "#E5A93C",
    iconName: "eye",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "Secret Location & Cover Roles",
        points: [
          "Every Local privately receives the same secret Location (out of 28 possibilities) plus a unique cover role there.",
          "One player is the Spy—they do NOT know the location and must bluff their way through!",
        ],
      },
      {
        title: "Rapid-Fire Questioning",
        points: [
          "Take turns asking probing questions to another player, then pass the turn to whoever just answered (you cannot immediately question the person who just asked you).",
          "Tap locations on your reference grid to cross off suspects as clues fly.",
        ],
      },
      {
        title: "Emergency Vote or Spy Steal",
        points: [
          "Call an emergency vote whenever you suspect the Spy. If caught, the Spy gets ONE last chance to pick the exact location to steal victory!",
          "At any moment during questioning, the Spy may also reveal themselves and guess the location for an instant win.",
        ],
      },
    ],
  },
  {
    id: "telestrations",
    name: "Telestrations",
    tagline: "Pass sketchbooks around alternating between drawing prompts and hilarious guesses.",
    category: "drawing",
    tags: ["Online", "Pass & Play"],
    minPlayers: 4,
    maxPlayers: 12,
    durationLabel: "15–20 min",
    accentHex: "#F0C84B",
    iconName: "pencil",
    supportsHiddenRoles: false,
    supportsBots: false,
    status: "coming_soon",
    rules: [
      {
        title: "How It Plays",
        points: [
          "Draw your secret word, pass your book, and guess what the previous player sketched.",
          "Review every chaotic chain reaction together at the end of the round.",
        ],
      },
    ],
  },
  {
    id: "monikers",
    name: "Monikers",
    tagline: "Three escalating rounds using the same deck: Describe, One Word, then Charades.",
    category: "word-clue",
    tags: ["Online", "Pass & Play"],
    minPlayers: 4,
    maxPlayers: 16,
    durationLabel: "25 min",
    accentHex: "#EA7A47",
    iconName: "theater",
    supportsHiddenRoles: false,
    supportsBots: false,
    status: "coming_soon",
    rules: [
      {
        title: "How It Plays",
        points: [
          "Round 1: Say anything except the name. Round 2: One single word only. Round 3: Pure gestures!",
          "Because the same pool of cards repeats each round, inside jokes build fast.",
        ],
      },
    ],
  },
  {
    id: "herd-mentality",
    name: "Herd Mentality",
    tagline: "Think like the crowd—match the majority answer to score, or hold the Lone Cow.",
    category: "word-clue",
    tags: ["Online", "Pass & Play"],
    minPlayers: 4,
    maxPlayers: 16,
    durationLabel: "15 min",
    accentHex: "#68C49E",
    iconName: "users",
    supportsHiddenRoles: false,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "Match the Majority",
        points: [
          "Every round poses a fun everyday question (available in English & Bahasa Indonesia!).",
          "Everyone secretly submits the answer they think MOST people will pick. Players in the strictly largest matching group score +1 point!",
          "Before locking points, the host can tap any two synonym cards to merge them.",
        ],
      },
      {
        title: "Avoid the Pink Cow",
        points: [
          "If exactly ONE player gives a unique solo answer, they receive the Pink Cow token—you cannot win the game while holding it!",
        ],
      },
    ],
  },
  {
    id: "cockroach-poker",
    name: "Cockroach Poker",
    tagline: "Pass face-down critter cards with bold bluffs—call out lies or pass the trouble along.",
    category: "bluffing",
    tags: ["Online", "Pass & Play"],
    minPlayers: 2,
    maxPlayers: 6,
    durationLabel: "15–20 min",
    accentHex: "#CF8B50",
    iconName: "bug",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "Bluff or Tell the Truth",
        points: [
          "Slide 1 critter card face-down from your hand to an opponent and declare a critter type—truthfully or as a bluff.",
          "The target either guesses TRUE / FALSE, or chooses Peek & Pass Onward to secretly inspect the card and slide it to another unvisited player!",
        ],
      },
      {
        title: "Don't Collect 4 of a Kind",
        points: [
          "Whoever guesses wrong keeps the card face-up in front of them. Collect 4 of the SAME critter and you lose!",
        ],
      },
    ],
  },
  {
    id: "love-letter",
    name: "Love Letter",
    tagline: "Micro-card deduction with just 1 card in hand: draw one, play one, outwit the court.",
    category: "bluffing",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 6,
    durationLabel: "10–15 min",
    accentHex: "#D96B90",
    iconName: "heart",
    supportsHiddenRoles: true,
    supportsBots: true,
    status: "playable",
    rules: [
      {
        title: "Draw One, Play One",
        points: [
          "Everyone starts with 1 hidden royal card (ranks 1–8). On your turn, draw a 2nd card and play one of them.",
          "Resolve effects: Guard (1) guesses a rival's card, Priest (2) peeks, Baron (3) compares ranks, Handmaid (4) protects you, Prince (5) forces a discard, King (6) swaps hands, Countess (7) must be played with King/Prince.",
        ],
      },
      {
        title: "Winning Favor Tokens",
        points: [
          "Never discard the Princess (8) or you're immediately knocked out!",
          "Be the last player standing or hold the highest card when the deck empties to claim a Favor Token.",
        ],
      },
    ],
  },
  {
    id: "skull",
    name: "Skull",
    tagline: "Stack hidden flowers and skulls, then bid how many discs you dare flip safely.",
    category: "bluffing",
    tags: ["Online", "Pass & Play"],
    minPlayers: 3,
    maxPlayers: 6,
    durationLabel: "15–20 min",
    accentHex: "#E86F68",
    iconName: "skull",
    supportsHiddenRoles: true,
    supportsBots: false,
    status: "playable",
    rules: [
      {
        title: "Stacking & Bidding",
        points: [
          "Each player holds 3 Flowers and 1 Skull. Everyone stacks 1 coaster face-down first.",
          "On your turn, either add another coaster face-down or open a bid for how many Flowers you can flip cleanly.",
        ],
      },
      {
        title: "Flip Your Own Mat First",
        points: [
          "The highest bidder must flip ALL of their own coasters first before tapping opponents' stacks.",
          "Flip all bid Flowers safely for +1 point (2 points wins!). Hit a Skull and permanently lose 1 disc.",
        ],
      },
    ],
  },
  {
    id: "liars-dice",
    name: "Liar's Dice",
    tagline: "Shake hidden cups, raise escalating dice bids, and slam the table to call a bluff.",
    category: "bluffing",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 8,
    durationLabel: "15 min",
    accentHex: "#F0C84B",
    iconName: "dice",
    supportsHiddenRoles: true,
    supportsBots: true,
    status: "playable",
    rules: [
      {
        title: "Hidden Cups & Wild 1s",
        points: [
          "Every player starts with 5 dice hidden under a private cup. Ones (1s) are wild and count toward ANY bid face (2–6)!",
          "On your turn, either raise the bid (higher quantity or higher face) or slam CALL LIAR!",
        ],
      },
      {
        title: "Lifting All Cups",
        points: [
          "When LIAR is called, all cups lift simultaneously. If the real count meets the bid, the caller loses a die; otherwise the bidder loses a die!",
          "Last player with dice remaining wins.",
        ],
      },
    ],
  },
  {
    id: "camel-up",
    name: "Desert Derby",
    tagline: "Wager on chaotic stacking racers tumbling around a pyramid circuit.",
    category: "board-card",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 8,
    durationLabel: "25–30 min",
    accentHex: "#E5A93C",
    iconName: "trophy",
    supportsHiddenRoles: false,
    supportsBots: true,
    status: "coming_soon",
    rules: [
      {
        title: "How It Plays",
        points: [
          "Racers land on top of each other and carry the entire stack forward when the bottom racer moves.",
          "Time your leg bets and overall winner wagers to finish with the richest purse.",
        ],
      },
    ],
  },
  {
    id: "chess",
    name: "Chess",
    tagline: "Timeless 8×8 tactical duel with move highlights, clocks, and bot practice.",
    category: "board-card",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 2,
    durationLabel: "10–30 min",
    accentHex: "#9AA6B2",
    iconName: "crown",
    supportsHiddenRoles: false,
    supportsBots: true,
    status: "playable",
    rules: [
      {
        title: "Full Classic Rules",
        points: [
          "Tap any of your pieces to reveal all legal destinations (green dots) and capture targets (crimson rings).",
          "Includes Castling, En Passant, Pawn Promotion (Queen, Rook, Bishop, Knight), Check, Checkmate, and Stalemate detection.",
        ],
      },
      {
        title: "Flip Board & AI Sparring",
        points: [
          "Use Flip Board anytime in local play, or add an AI Bot to spar against the built-in tactical Alpha-Beta chess engine!",
        ],
      },
    ],
  },
  {
    id: "blackjack",
    name: "Blackjack",
    tagline: "Crisp tabletop 21 with chip bets, double-downs, and an automated dealer.",
    category: "board-card",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 1,
    maxPlayers: 7,
    durationLabel: "5–15 min",
    accentHex: "#38B27A",
    iconName: "cards",
    supportsHiddenRoles: false,
    supportsBots: true,
    status: "playable",
    rules: [
      {
        title: "Beat the Dealer to 21",
        points: [
          "Every player starts with $500 in chips across 5 hands. Place your chip bet before cards are dealt.",
          "Hit to draw another card, Stand to keep your total, or Double Down on your first 2 cards to double your bet for one final card.",
        ],
      },
      {
        title: "Payouts & Table Crown",
        points: [
          "Natural Blackjack pays 3:2! The dealer draws automatically until reaching 17.",
          "Highest chip bankroll after Hand 5 claims victory!",
        ],
      },
    ],
  },
  {
    id: "connect-4",
    name: "Connect 4",
    tagline: "Drop spring-animated discs into a vertical 7×6 grid to link four in a row.",
    category: "board-card",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 2,
    durationLabel: "5 min",
    accentHex: "#4A90E2",
    iconName: "circle-dot",
    supportsHiddenRoles: false,
    supportsBots: true,
    status: "playable",
    rules: [
      {
        title: "Gravity Grid Duel",
        points: [
          "Players take turns dropping Brass or Crimson discs into any of the 7 vertical columns.",
          "Discs fall to the lowest available slot in that column.",
        ],
      },
      {
        title: "Four in a Row",
        points: [
          "First player to connect 4 discs horizontally, vertically, or diagonally wins immediately!",
          "Challenge a friend locally, online, or test your tactics against the built-in AI Bot.",
        ],
      },
    ],
  },
];

export function getCatalogGame(gameId: string): GameCatalogEntry | undefined {
  return GAME_CATALOG.find((g) => g.id === gameId);
}

export const CATEGORY_LABELS: Record<string, string> = {
  all: "All Games",
  "social-deduction": "Social Deduction",
  "word-clue": "Word & Clue",
  drawing: "Drawing",
  bluffing: "Bluffing",
  "board-card": "Board & Card",
};
