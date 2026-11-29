export type ClocktowerRoleId =
  | "bellringer"
  | "watchman"
  | "oracle"
  | "undertaker"
  | "monk"
  | "ravenkeeper"
  | "slayer"
  | "mayor"
  | "nightmare"
  | "poisoner"
  | "cultist";

export type ClocktowerTeam = "good" | "evil";

export interface ClocktowerRoleMeta {
  id: ClocktowerRoleId;
  team: ClocktowerTeam;
  kind: "townsfolk" | "minion" | "demon";
  nameEn: string;
  nameId: string;
  glyph: string;
  abilityEn: string;
  abilityId: string;
  /** Number of player targets this role picks on night 1 vs night 2+ */
  nightTargetsN1: 0 | 1 | 2;
  nightTargetsN2Plus: 0 | 1 | 2;
}

export const CLOCKTOWER_ROLES: Record<ClocktowerRoleId, ClocktowerRoleMeta> = {
  bellringer: {
    id: "bellringer",
    team: "good",
    kind: "townsfolk",
    nameEn: "Bellringer",
    nameId: "Penabuh Lonceng",
    glyph: "bellringer",
    abilityEn: "Night 1: Learn 2 players and 1 Townsfolk role held by one of them.",
    abilityId: "Malam 1: Mengetahui 2 pemain dan 1 peran Warga yang dipegang salah satunya.",
    nightTargetsN1: 0,
    nightTargetsN2Plus: 0,
  },
  watchman: {
    id: "watchman",
    team: "good",
    kind: "townsfolk",
    nameEn: "Watchman",
    nameId: "Penjaga Menara",
    glyph: "watchman",
    abilityEn: "Each night: Sense how many of your 2 living neighbors are Evil (0, 1, or 2).",
    abilityId: "Tiap malam: Merasakan berapa banyak dari 2 tetangga hidupmu yang Jahat (0, 1, atau 2).",
    nightTargetsN1: 0,
    nightTargetsN2Plus: 0,
  },
  oracle: {
    id: "oracle",
    team: "good",
    kind: "townsfolk",
    nameEn: "Oracle",
    nameId: "Peramal Bintang",
    glyph: "oracle",
    abilityEn: "Each night: Choose 2 players to divine whether either is the Nightmare.",
    abilityId: "Tiap malam: Pilih 2 pemain untuk menerawang apakah salah satunya adalah Nightmare.",
    nightTargetsN1: 2,
    nightTargetsN2Plus: 2,
  },
  undertaker: {
    id: "undertaker",
    team: "good",
    kind: "townsfolk",
    nameEn: "Undertaker",
    nameId: "Pengurus Makam",
    glyph: "undertaker",
    abilityEn: "Each night: Learn the true role of the player executed yesterday.",
    abilityId: "Tiap malam: Mengetahui peran asli pemain yang dieksekusi di siang kemarin.",
    nightTargetsN1: 0,
    nightTargetsN2Plus: 0,
  },
  monk: {
    id: "monk",
    team: "good",
    kind: "townsfolk",
    nameEn: "Monk",
    nameId: "Biarawan Pelindung",
    glyph: "monk",
    abilityEn: "From Night 2: Choose 1 other player to shield from the Nightmare tonight.",
    abilityId: "Mulai Malam 2: Pilih 1 pemain lain untuk dilindungi dari serangan Nightmare malam ini.",
    nightTargetsN1: 0,
    nightTargetsN2Plus: 1,
  },
  ravenkeeper: {
    id: "ravenkeeper",
    team: "good",
    kind: "townsfolk",
    nameEn: "Ravenkeeper",
    nameId: "Penjaga Gagak",
    glyph: "ravenkeeper",
    abilityEn: "If slain at night: Your ravens immediately whisper a rival player's true role.",
    abilityId: "Jika tewas malam hari: Burung gagakmu langsung membisikkan peran asli satu pemain.",
    nightTargetsN1: 0,
    nightTargetsN2Plus: 0,
  },
  slayer: {
    id: "slayer",
    team: "good",
    kind: "townsfolk",
    nameEn: "Slayer",
    nameId: "Pemburu Iblis",
    glyph: "slayer",
    abilityEn: "Once per game during the Day: Publicly shoot a suspect—slays the Nightmare instantly!",
    abilityId: "Sekali per permainan di Siang hari: Tembak tersangka secara terbuka—langsung mengalahkan Nightmare!",
    nightTargetsN1: 0,
    nightTargetsN2Plus: 0,
  },
  mayor: {
    id: "mayor",
    team: "good",
    kind: "townsfolk",
    nameEn: "Mayor",
    nameId: "Wali Kota",
    glyph: "mayor",
    abilityEn: "If only 3 players remain alive at Dusk with no execution, Good wins peacefully!",
    abilityId: "Jika tersisa 3 pemain hidup saat Senja tanpa eksekusi, Tim Baik langsung menang!",
    nightTargetsN1: 0,
    nightTargetsN2Plus: 0,
  },
  nightmare: {
    id: "nightmare",
    team: "evil",
    kind: "demon",
    nameEn: "Nightmare (Demon)",
    nameId: "Nightmare (Iblis)",
    glyph: "nightmare",
    abilityEn: "From Night 2: Choose 1 player to slay each night. Survive until only 2 live to win!",
    abilityId: "Mulai Malam 2: Pilih 1 pemain untuk dihabisi tiap malam. Bertahan hingga tersisa 2 pemain hidup!",
    nightTargetsN1: 0,
    nightTargetsN2Plus: 1,
  },
  poisoner: {
    id: "poisoner",
    team: "evil",
    kind: "minion",
    nameEn: "Poisoner (Minion)",
    nameId: "Peracun (Antek)",
    glyph: "poisoner",
    abilityEn: "Each night: Poison 1 player so their power/info malfunctions until dusk!",
    abilityId: "Tiap malam: Racuni 1 pemain agar informasi atau perlindungannya meleset hingga senja!",
    nightTargetsN1: 1,
    nightTargetsN2Plus: 1,
  },
  cultist: {
    id: "cultist",
    team: "evil",
    kind: "minion",
    nameEn: "Cultist (Minion)",
    nameId: "Pengikut Gelap (Antek)",
    glyph: "cultist",
    abilityEn: "Loyal ally of the Nightmare. Sow doubt at the Town Square using Evil bluffs.",
    abilityId: "Sekutu setia Nightmare. Sebarkan keraguan di Alun-Alun menggunakan peran samaran.",
    nightTargetsN1: 0,
    nightTargetsN2Plus: 0,
  },
};

export const GOOD_ROLES_ORDER: ClocktowerRoleId[] = [
  "bellringer",
  "watchman",
  "oracle",
  "monk",
  "undertaker",
  "slayer",
  "ravenkeeper",
  "mayor",
];
