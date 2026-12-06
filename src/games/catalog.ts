import type { GameCatalogEntry, MatchSettingsSchema } from "@/types/game";

const PARTY_ROUNDS_SCHEMA = (
  defaultWinCondition: "fixed_rounds" | "target_score" = "fixed_rounds",
  defaultRounds = 3,
  defaultTargetScore = 10
): MatchSettingsSchema => ({
  kind: "rounds_or_score",
  defaultWinCondition,
  roundPresets: [3, 5, 7, 10],
  defaultRounds,
  scorePresets: [5, 8, 10, 15],
  defaultTargetScore,
});

const BOARD_BEST_OF_SCHEMA: MatchSettingsSchema = {
  kind: "best_of",
  defaultWinCondition: "best_of",
  bestOfPresets: [1, 3],
  defaultBestOf: 1,
};

const QUIZ_ROUNDS_SCHEMA: MatchSettingsSchema = {
  kind: "rounds_or_score",
  defaultWinCondition: "fixed_rounds",
  roundPresets: [5, 10, 15, 20],
  defaultRounds: 10,
  scorePresets: [10, 15, 25, 40],
  defaultTargetScore: 25,
};

/**
 * Curated, mobile-friendly, public-safe tabletop & party game catalog.
 * Every playable game plugs into `src/games/engines.ts` and `src/games/registry.ts`
 * with tailored `matchSettings` presets for Lobby configuration.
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
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 10),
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
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 5),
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
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 10),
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
    matchSettings: BOARD_BEST_OF_SCHEMA,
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
    matchSettings: BOARD_BEST_OF_SCHEMA,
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
    internalMultiRound: true,
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 5, 10),
    status: "playable",
    rules: [
      {
        title: "Secret Grid Signal",
        points: [
          "Amber and Teal teams share a 4×4 grid of 16 words (A1–D4). Each round, the active team's Clue-Giver privately peeks at the target coordinate and sends ONE subtle word.",
          "Your clue cannot contain or directly match the secret target word!",
        ],
      },
      {
        title: "Match vs. Rival Intercept (JINX!)",
        points: [
          "Both teams simultaneously lock onto a word on the grid: Active Team tries to match their partner's word while the Rival Team tries to INTERCEPT it!",
          "If the Rival Team intercepts the exact target, they steal +2 points (JINXED!). Otherwise an exact Active Team match scores +2 points!",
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
    internalMultiRound: true,
    matchSettings: PARTY_ROUNDS_SCHEMA("target_score", 5, 10),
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
          "Play to your chosen Target Score or Fixed Round count set in the Lobby!",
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
    internalMultiRound: true,
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 7, 10),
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
          "Guess correctly to earn +1 point! Skip safely to avoid losing extra cards, because a wrong guess discards an extra card from the deck.",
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
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 5),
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
    tags: ["Online", "Pass & Play"],
    minPlayers: 5,
    maxPlayers: 10,
    durationLabel: "25–35 min",
    accentHex: "#4A90E2",
    iconName: "shield",
    supportsHiddenRoles: true,
    supportsBots: false,
    matchSettings: BOARD_BEST_OF_SCHEMA,
    status: "playable",
    rules: [
      {
        title: "Secret Loyalties of Camelot",
        points: [
          "Players secretly become Loyal Servants of Arthur (including Merlin, who privately knows every Evil agent) or Minions of Mordred (including the Assassin).",
          "In Online mode roles are strictly isolated via Supabase RLS; in Local mode, pass the device with Hold-to-Reveal privacy cards.",
        ],
      },
      {
        title: "Team Proposals & Secret Quests",
        points: [
          "Each Quest, the rotating Leader proposes a team of Knights and the entire table votes Approve or Reject (5 consecutive rejections = Evil wins!).",
          "Selected Knights cast secret Success or Fail ballots. Good needs 3 Successful Quests; Evil wins if 3 Quests fail.",
        ],
      },
      {
        title: "The Assassin's Final Shot",
        points: [
          "If Good completes 3 Quests, the Assassin reveals themselves and gets ONE final shot to identify Merlin and steal victory!",
        ],
      },
    ],
  },
  {
    id: "blood-on-the-clocktower",
    name: "Clocktower Grimoire",
    tagline: "Guided social deduction with unique townsfolk powers and dramatic ghost votes.",
    category: "social-deduction",
    tags: ["Online", "Pass & Play"],
    minPlayers: 6,
    maxPlayers: 15,
    durationLabel: "30–45 min",
    accentHex: "#D96B90",
    iconName: "clock",
    supportsHiddenRoles: true,
    supportsBots: false,
    matchSettings: BOARD_BEST_OF_SCHEMA,
    status: "playable",
    rules: [
      {
        title: "Automated Grimoire & Night Powers",
        points: [
          "Every player holds a distinct Gothic Village role (Bellringer, Watchman, Oracle, Monk, Undertaker, Slayer, Ravenkeeper, Mayor) against the Nightmare (Demon) and Poisoner.",
          "At Night, active roles submit secret targets and private night visions are delivered directly to your personal Grimoire Memos—watch out for the Poisoner's false leads!",
        ],
      },
      {
        title: "Town Square & Ghost Votes",
        points: [
          "During the Day, nominate suspects for execution or fire a one-time Slayer silver bolt. Dead players stay in the discussion and retain ONE final Ghost Vote token!",
          "Townsfolk win by executing the Nightmare (or surviving to 3 with a peaceful Mayor); Evil wins when only 2 villagers remain alive.",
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
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 5),
    status: "playable",
    rules: [
      {
        title: "Secret Solution & Silent Scientist",
        points: [
          "The Culprit secretly selects 1 Method card and 1 Key Evidence card from their own 4+4 display.",
          "The Forensic Scientist privately knows the exact pair—but may NEVER speak! They guide investigators strictly by placing markers on 6 Scene Clue Tiles (plus up to 2 tile swaps).",
        ],
      },
      {
        title: "Golden Badge Accusations",
        points: [
          "Every Investigator holds 1 Golden Badge to name the Culprit, Method, and Key Evidence. Nail both cards to solve the case immediately—run out of badges and the Culprit escapes!",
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
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 10),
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
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 10),
    status: "playable",
    rules: [
      {
        title: "Draw, Pass & Guess Chains",
        points: [
          "Every player starts with a secret bilingual prompt and sketches it on the touch-friendly canvas.",
          "Sketchbooks rotate around the table: the next player guesses what they see, and the player after that draws the new guess!",
        ],
      },
      {
        title: "Gallery Showcase",
        points: [
          "Once every chain completes, step through each sketchbook page-by-page together and vote on the funniest chain reaction!",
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
    internalMultiRound: true,
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 15),
    status: "playable",
    rules: [
      {
        title: "Three Escalating Rounds",
        points: [
          "Crimson and Cobalt teams alternate timed 60-second turns trying to get teammates to guess cards from the same 20-card pool.",
          "Round 1 (Describe): Say anything except the card title. Round 2 (One Word): Only ONE single word! Round 3 (Charades): Pure silent acting!",
        ],
      },
      {
        title: "Shared Deck Comedy",
        points: [
          "Because the exact same 20 cards repeat across all 3 rounds, hilarious inside jokes build rapidly. Highest total score wins!",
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
    internalMultiRound: true,
    matchSettings: PARTY_ROUNDS_SCHEMA("target_score", 7, 8),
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
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 5),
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
    internalMultiRound: true,
    matchSettings: PARTY_ROUNDS_SCHEMA("target_score", 5, 4),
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
    internalMultiRound: true,
    matchSettings: PARTY_ROUNDS_SCHEMA("target_score", 5, 2),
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
          "Flip all bid Flowers safely for +1 point. Hit a Skull and permanently lose 1 disc.",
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
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 3, 5),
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
    matchSettings: BOARD_BEST_OF_SCHEMA,
    status: "playable",
    rules: [
      {
        title: "Stacking Camels & Pyramid Dice",
        points: [
          "Each Leg places all 5 colored camel dice (rolling 1–3) inside the pyramid. Whenever a camel moves, it carries every camel stacked on top of its back!",
          "On your turn pick 1 action: Shake the Pyramid (+1 coin & roll next camel), Grab a Leg Bet Ticket (5/3/2 coins), Place an Oasis (+1) or Mirage (-1) tile, or place a secret Overall Winner/Loser bet.",
        ],
      },
      {
        title: "Leg Payouts & Finish Line",
        points: [
          "When all 5 dice pop out, Leg Bets pay out (1st = ticket value, 2nd = +1, others = -1). As soon as any camel crosses tile #16, the race ends and the richest purse wins!",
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
    matchSettings: BOARD_BEST_OF_SCHEMA,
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
    internalMultiRound: true,
    matchSettings: PARTY_ROUNDS_SCHEMA("fixed_rounds", 5, 10),
    status: "playable",
    rules: [
      {
        title: "Beat the Dealer to 21",
        points: [
          "Every player starts with $500 in chips across your chosen hand count. Place your chip bet before cards are dealt.",
          "Hit to draw another card, Stand to keep your total, or Double Down on your first 2 cards to double your bet for one final card.",
        ],
      },
      {
        title: "Payouts & Table Crown",
        points: [
          "Natural Blackjack pays 3:2! The dealer draws automatically until reaching 17.",
          "Highest chip bankroll after the final hand claims victory!",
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
    matchSettings: BOARD_BEST_OF_SCHEMA,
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

  // ======================== QUIZ & VISUAL GUESSING ARENA ========================
  {
    id: "flag-dash",
    name: "World Flag Clash",
    tagline: "Race friends to identify 64 authentic country flags across 4-Choice, Tile Reveal, or Type-It modes.",
    category: "trivia-quiz",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 16,
    durationLabel: "5–10 min",
    accentHex: "#38B27A",
    iconName: "flag",
    supportsHiddenRoles: false,
    supportsBots: true,
    internalMultiRound: true,
    matchSettings: QUIZ_ROUNDS_SCHEMA,
    status: "playable",
    rules: [
      {
        title: "64 Crisp Vector World Flags",
        points: [
          "Every round reveals a geometrically authentic national flag rendered offline with anti-cheat token isolation so online players cannot peek via DevTools.",
          "On Round 1, the Host can open Mode & Deck to filter by Popular, Asia & SE Asia, Europe, Americas, Africa & Middle East, or Hard Mode.",
        ],
      },
      {
        title: "Three Play Modes & Lifelines",
        points: [
          "Choose classic 4-Choice (keys 1–4 / A–D), Tile Reveal (a 2×2 shutter peels open — guess early for +1 Eagle Eye!), or Type It (+3 base pts with bilingual EN/ID typo tolerance!).",
          "Each player receives private 50/50 and Hint lifelines stored in RLS-isolated player state so rivals never see your clues.",
        ],
      },
      {
        title: "Speed & Streak Scoring",
        points: [
          "Score +2 base pts (+3 in Type-It), +1 Speed Bonus for rapid online lock-ins (no lifeline), and +1 Streak Bonus at 3+ consecutive right answers.",
          "Includes automatic Pass & Play privacy shields for local groups, or instant zero-shield rapid play when playing solo against AI bots!",
        ],
      },
    ],
  },
  {
    id: "club-crest",
    name: "Club Crest Clash",
    tagline: "Guess 40 iconic global & Liga 1 football club logos stripped of all text spoilers.",
    category: "trivia-quiz",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 16,
    durationLabel: "5–10 min",
    accentHex: "#4A90E2",
    iconName: "shield",
    supportsHiddenRoles: false,
    supportsBots: true,
    internalMultiRound: true,
    matchSettings: QUIZ_ROUNDS_SCHEMA,
    status: "playable",
    rules: [
      {
        title: "Wordless Heraldic Club Crests",
        points: [
          "Features 40 famous football clubs across the Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Americas, Saudi Pro League, and Indonesia's Liga 1.",
          "Every club name and letter hint is stripped from the badge so true fans win on colors, stripes, crowns, and silhouettes!",
        ],
      },
      {
        title: "Decks, Modes & Smart Aliases",
        points: [
          "Hosts can filter Global Giants, Premier League, European Classics, or World & Liga 1 ID on Round 1.",
          "Type-It mode recognizes fan nicknames automatically (e.g., Barca, Man Utd, PSG, Spurs, BVB, Juve, Persib, Persija).",
        ],
      },
      {
        title: "Lifelines & Simultaneous Race",
        points: [
          "Online rooms race the exact same countdown clock with server-verified timestamps for fastest-finger speed bonuses.",
          "Use private 50/50 or League Hint lifelines when a rival badge catches you off guard.",
        ],
      },
    ],
  },
  {
    id: "brand-blitz",
    name: "Brand Logo Blitz",
    tagline: "Spot 40 wordless world-famous tech, car, gaming, and lifestyle brand marks before the buzzer.",
    category: "trivia-quiz",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 16,
    durationLabel: "5–10 min",
    accentHex: "#F59E0B",
    iconName: "badge",
    supportsHiddenRoles: false,
    supportsBots: true,
    internalMultiRound: true,
    matchSettings: QUIZ_ROUNDS_SCHEMA,
    status: "playable",
    rules: [
      {
        title: "Pure Iconic Marks",
        points: [
          "Test your visual memory on 40 global and regional brands spanning Tech & Apps, Automotive, Gaming, Sports, Food & Retail (including Gojek & Pertamina).",
          "Every mark renders as an ultra-crisp offline SVG inside a tailored contrast frame with zero leaked wordmarks.",
        ],
      },
      {
        title: "Tile Reveal & Hardcore Typing",
        points: [
          "Dial up the tension with 2×2 Tile Reveal (lock in while 2+ shutters remain closed for +1 Eagle Eye!) or Type-It mode (+3 base pts).",
          "After each round, unlock the brand's founding year, industry, and a fun origin story!",
        ],
      },
    ],
  },
  {
    id: "landmark-rush",
    name: "Landmark Quest",
    tagline: "Identify 30 illuminated architectural silhouettes of world wonders & Nusantara monuments.",
    category: "trivia-quiz",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 16,
    durationLabel: "5–10 min",
    accentHex: "#26B5B0",
    iconName: "landmark",
    supportsHiddenRoles: false,
    supportsBots: true,
    internalMultiRound: true,
    matchSettings: QUIZ_ROUNDS_SCHEMA,
    status: "playable",
    rules: [
      {
        title: "Twilight Silhouette Spotting",
        points: [
          "Recognize 30 legendary monuments including the Eiffel Tower, Borobudur, Monas, Taj Mahal, Burj Khalifa, Marina Bay Sands, Petronas Towers, Colosseum, and Machu Picchu.",
          "Switch decks on Round 1 between All 30, World Wonders, Asia & Nusantara, Europe, and Americas & Oceania.",
        ],
      },
      {
        title: "Lifelines, Streaks & Facts",
        points: [
          "Spend private Hint or 50/50 lifelines to reveal the landmark's home region or eliminate two false choices.",
          "Build 3× hot streaks and grab online speed bonuses to climb the live animated podium!",
        ],
      },
    ],
  },
  {
    id: "higher-lower",
    name: "Higher or Lower",
    tagline: "Fast-paced VS stat duel: flip 3D cards across 92 real-world populations, heights, speeds & years!",
    category: "trivia-quiz",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 16,
    durationLabel: "5–8 min",
    accentHex: "#EA7A47",
    iconName: "arrow-up-down",
    supportsHiddenRoles: false,
    supportsBots: true,
    internalMultiRound: true,
    matchSettings: QUIZ_ROUNDS_SCHEMA,
    status: "playable",
    rules: [
      {
        title: "Face-Off Stat Duels",
        points: [
          "Compare two side-by-side cards across 6 verified categories: Country Populations, Skyscraper & Monument Heights, Mountain Peaks, Animal Top Speeds, Stadium Capacities, and Launch Years.",
          "Card A shows its real stat; Card B's number stays locked inside server secrets until everyone picks Higher or Lower!",
        ],
      },
      {
        title: "3D Flip Reveal & Carryover Chains",
        points: [
          "Once everyone locks in (or the timer expires), Card B flips in 3D and rolls up to the real value!",
          "Playing a single category chains the winning Challenger into the next Anchor card automatically. Use ↑/↓ or H/L keys on desktop.",
        ],
      },
    ],
  },
  {
    id: "trivia-arena",
    name: "Trivia Blitz",
    tagline: "60 rapid-fire bilingual trivia questions across Capitals, Sports, Science, Gaming, History & Culture.",
    category: "trivia-quiz",
    tags: ["Online", "Pass & Play", "Bots"],
    minPlayers: 2,
    maxPlayers: 16,
    durationLabel: "5–12 min",
    accentHex: "#A78BFA",
    iconName: "brain",
    supportsHiddenRoles: false,
    supportsBots: true,
    internalMultiRound: true,
    matchSettings: QUIZ_ROUNDS_SCHEMA,
    status: "playable",
    rules: [
      {
        title: "Six Bilingual Knowledge Decks",
        points: [
          "Play All 60 Questions mixed together or let the Host focus on Capitals & Geo, Sports & Football, Science & Space, Gaming & Tech, World History, or Food & Culture.",
          "Every question, option, hint, and fun fact is fully localized in English and Bahasa Indonesia!",
        ],
      },
      {
        title: "Lifelines, Speed & Hot Streaks",
        points: [
          "Answer faster than your friends online for +1 Speed Bonus, chain 3+ right answers for +1 Streak Bonus, and tap private 50/50 or Hint lifelines on tough questions.",
          "Desktop players can buzz in with keys 1–4 or A–D, and press Enter on reveal to launch the next round.",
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
  "trivia-quiz": "Quiz & Trivia",
  "social-deduction": "Social Deduction",
  "word-clue": "Word & Clue",
  drawing: "Drawing",
  bluffing: "Bluffing",
  "board-card": "Board & Card",
};
