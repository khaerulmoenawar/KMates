import type { GameCatalogEntry } from "@/types/game";

export type Locale = "en" | "id";
export type LanguagePreference = "auto" | "en" | "id";

/**
 * Detects whether the device/browser prefers Bahasa Indonesia (`id` or legacy Android `in`),
 * falling back cleanly to English (`en`).
 */
export function detectDeviceLocale(): Locale {
  if (typeof navigator === "undefined") return "en";
  const candidates = [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language,
  ].filter(Boolean);

  for (const tag of candidates) {
    const normalized = tag.toLowerCase();
    if (normalized === "id" || normalized.startsWith("id-") || normalized === "in" || normalized.startsWith("in-")) {
      return "id";
    }
    if (normalized === "en" || normalized.startsWith("en-")) {
      return "en";
    }
  }
  return "en";
}

export const TRANSLATIONS: Record<Locale, Record<string, string>> = {
  en: {
    brandSubtitle: "Tabletop & Party Arcade",
    heroTitle: "Party games built for every table.",
    heroDesc:
      "Host an instant room across phones with a 4-letter code—or pass a single device around the couch with automatic Hold-to-Reveal privacy cards and AI bots.",
    featAntiCheatTitle: "Anti-Cheat Secret Isolation",
    featAntiCheatDesc:
      "Server-verified roles and RLS-protected secret cards keep hidden words safe online.",
    featOfflineTitle: "Zero Accounts, Offline Ready",
    featOfflineDesc:
      "Join online with just a nickname, or play 100% offline in Pass & Play mode.",
    localCardTitle: "Play Locally (Same Device)",
    localCardBadge: "No Login",
    localCardDesc:
      "Add 2–16 friends on one phone, tablet, or laptop. Includes Pass-the-Device privacy shields and optional AI bots.",
    localStartBtn: "Start Local Pass & Play",
    onlineCardTitle: "Play Online Across Devices",
    tabCreateRoom: "Create Room",
    tabJoinCode: "Join Code",
    nicknameLabel: "Your Nickname",
    nicknamePlaceholder: "e.g. Captain Fox",
    roomCodeLabel: "4-Letter Room Code",
    starterGameLabel: "Starting Game",
    avatarColorLabel: "Choose Avatar & Token Color",
    supabaseUnlinkedLead: "Supabase not linked yet:",
    supabaseUnlinkedBody:
      "Add your Supabase keys to .env.local to activate live online rooms, or launch Local Pass & Play right away offline.",
    btnConnecting: "Connecting...",
    btnCreateOnline: "Create 4-Letter Online Room",
    btnJoinOnline: "Join Online Room",
    errEnterNickname: "Enter a nickname first.",
    errEnterRoomCode: "Enter a 4-letter room code.",
    catalogTitle: "Curated Tabletop Library",
    catalogDesc:
      "{count} complete dual-mode games playable right now, spanning visual guessing, trivia, social deduction, word, drawing, bluffing, and classic board favorites.",
    footerText: "KMates - est. 2026",
    // Categories & Browser
    cat_all: "All Games",
    "cat_trivia-quiz": "Quiz & Trivia",
    "cat_social-deduction": "Social Deduction",
    "cat_word-clue": "Word & Clue",
    cat_drawing: "Drawing",
    cat_bluffing: "Bluffing",
    "cat_board-card": "Board & Card",
    anyMode: "Any Mode",
    playableNow: "Playable Now ({count})",
    badgeReady: "Ready",
    badgeNextBatch: "Next Batch",
    btnSelected: "Selected",
    btnSelectGame: "Select Game",
    btnInQueue: "In Expansion Queue",
    btnRules: "Rules",
    noGamesMatch: "No games match the selected filters. Try switching back to All Games.",
    // TopBar & Settings
    lobbyLabel: "Lobby",
    passAndPlay: "Pass & Play",
    settingsTitle: "Tabletop Settings",
    settingsSubtitle: "Language, audio, visual fidelity, and mobile performance controls",
    soundTitle: "Tabletop Sound Effects",
    soundDesc: "Card flips, dice rattles, turn alerts, and timer ticks.",
    soundOn: "On",
    soundMuted: "Muted",
    perfModeTitle: "Visual Performance Mode",
    liteActive: "LITE ACTIVE",
    fullQuality: "FULL QUALITY",
    optAuto: "Auto",
    optAutoDesc: "Adapts automatically to reduced-motion & device hardware.",
    optFull: "Full Quality",
    optFullDesc: "Rich tabletop depth, spring physics, confetti & 2× canvas.",
    optLite: "Lite Mode",
    optLiteDesc: "Snappy zero-lag visuals, 1× canvas DPR & minimal motion.",
    langTitle: "Language / Bahasa",
    langAutoDesc: "Follows your device language (defaults to English).",
    langEnDesc: "Use English across menus and rules.",
    langIdDesc: "Gunakan Bahasa Indonesia untuk menu & aturan.",
    // Lobby
    selectedGameLabel: "Selected Game",
    howToPlayBtn: "How to Play",
    switchGameBtn: "Switch Game",
    turnTimerLabel: "Turn / Round Timer",
    playersHeader: "Players ({count}/{max})",
    addAiBot: "Add AI Bot",
    minPlayersLabel: "Min {min}",
    addLocalHeader: "Add Player on This Device (up to 16)",
    addPlayerBtn: "Add Player",
    roomInviteCode: "Room Invite Code",
    copyCode: "Copy Code",
    copyLink: "Copy Link",
    copied: "Copied!",
    readyToDeal: "Ready to Deal?",
    localShieldHint:
      "Local Privacy Shield is armed — players will pass the device and hold to peek privately.",
    onlineRlsHint:
      "Secrets are dealt server-side with strict Row-Level Security isolation.",
    localBoardHint:
      "Pass the screen or challenge AI bots right on this device.",
    needMorePlayers: "Add {n} more player(s) to launch {game}.",
    tooManyPlayers: "{game} supports up to {max} players. Remove {n} player(s) or switch games.",
    startGameBtn: "Start {game}",
    startingBtn: "Starting...",
    waitingForHostStart: "Waiting for the room host to start {game}...",
    switchGameModalTitle: "Switch Tabletop Game",
    switchGameModalSubtitle:
      "Pick any ready game for your room or preview upcoming catalog titles",
    // Privacy Shield
    privateHandoff: "Private Hand-off",
    passDeviceTo: "Pass the device to",
    privacyDefaultSub: "Make sure nobody else is peeking at the screen.",
    holdToReveal: "Hold to Reveal",
    holdToRevealHint: "Press and hold anywhere on this card. Release to hide instantly.",
    hiddenBadge: "HIDDEN",
    keepHoldingBadge: "KEEP HOLDING TO VIEW",
    confirmPrivacyDefault: "Got It — Hide & Pass",
    holdCardFirst: "Hold the Card Above to Peek First",
    // Rules & Scoreboard
    howToPlayTitle: "How to Play: {game}",
    tabletopStandings: "Tabletop Standings",
    cumulativePts: "CUMULATIVE PTS",
    playAgain: "Play Again",
    switchGameLobby: "Switch Game / Lobby",
    waitingForHostNext: "Waiting for the host to start another round or switch games...",
    // Direct Join / Errors
    connectingRoom: "Connecting to room",
    roomUnavailable: "Room Unavailable",
    backHome: "Back Home",
    playLocally: "Play Locally",
    pickYourSeat: "Pick Your Seat",
    joinRoomSubtitle: "No account required — just choose your nickname and avatar.",
    joinRoomBtn: "Join Room {code}",
    joiningBtn: "Joining...",
    inviteTitle: "Invite to Room {code}",
    inviteSubtitle: "Scan the QR code or share the 4-letter code with friends",
    copyInviteLink: "Copy Invite Link",
    inviteCopied: "Invite Link Copied!",
  },
  id: {
    brandSubtitle: "Arena Board & Party Game",
    heroTitle: "Game seru untuk setiap meja.",
    heroDesc:
      "Buat room online instan lintas HP dengan kode 4 huruf—atau main estafet di satu layar dengan kartu rahasia Tahan-untuk-Lihat dan bot AI.",
    featAntiCheatTitle: "Anti-Curang & Isolasi Rahasia",
    featAntiCheatDesc:
      "Peran dan kartu rahasia diverifikasi di server dengan RLS ketat agar pemain lain tak bisa mengintip.",
    featOfflineTitle: "Tanpa Akun, Siap Offline",
    featOfflineDesc:
      "Gabung online cukup pakai nama panggilan, atau main 100% offline lewat mode Pass & Play.",
    localCardTitle: "Main Lokal (Satu Perangkat)",
    localCardBadge: "Tanpa Login",
    localCardDesc:
      "Tambah 2–16 teman di satu HP, tablet, atau laptop. Lengkap dengan layar privasi estafet & bot AI opsional.",
    localStartBtn: "Mulai Main Lokal (Pass & Play)",
    onlineCardTitle: "Main Online Lintas Perangkat",
    tabCreateRoom: "Buat Room",
    tabJoinCode: "Gabung Kode",
    nicknameLabel: "Nama Panggilanmu",
    nicknamePlaceholder: "mis. Kapten Rubah",
    roomCodeLabel: "Kode Room 4 Huruf",
    starterGameLabel: "Game Pertama",
    avatarColorLabel: "Pilih Avatar & Warna Pion",
    supabaseUnlinkedLead: "Supabase belum terhubung:",
    supabaseUnlinkedBody:
      "Tambahkan kunci Supabase di .env.local untuk room online, atau langsung main offline lewat Pass & Play.",
    btnConnecting: "Menghubungkan...",
    btnCreateOnline: "Buat Room Online 4 Huruf",
    btnJoinOnline: "Gabung Room Online",
    errEnterNickname: "Masukkan nama panggilan terlebih dahulu.",
    errEnterRoomCode: "Masukkan kode room 4 huruf.",
    catalogTitle: "Katalog Game Pilihan",
    catalogDesc:
      "{count} game dual-mode siap dimainkan sekarang — mulai dari tebak bendera, logo klub & brand, kuis trivia, deduksi sosial, kata, gambar, gertakan, hingga papan klasik.",
    footerText: "KMates - est. 2026",
    // Categories & Browser
    cat_all: "Semua Game",
    "cat_trivia-quiz": "Kuis & Tebak",
    "cat_social-deduction": "Deduksi Sosial",
    "cat_word-clue": "Kata & Petunjuk",
    cat_drawing: "Menggambar",
    cat_bluffing: "Gertakan (Bluff)",
    "cat_board-card": "Papan & Kartu",
    anyMode: "Semua Mode",
    playableNow: "Siap Main ({count})",
    badgeReady: "Siap",
    badgeNextBatch: "Batch Berikutnya",
    btnSelected: "Dipilih",
    btnSelectGame: "Pilih Game",
    btnInQueue: "Segera Hadir",
    btnRules: "Aturan",
    noGamesMatch: "Tidak ada game yang cocok dengan filter. Coba pilih Semua Game.",
    // TopBar & Settings
    lobbyLabel: "Lobi",
    passAndPlay: "Main Lokal",
    settingsTitle: "Pengaturan Meja",
    settingsSubtitle: "Bahasa, efek suara, kualitas visual, dan performa perangkat mobile",
    soundTitle: "Efek Suara Tabletop",
    soundDesc: "Suara balik kartu, kocokan dadu, giliran, dan detak timer.",
    soundOn: "Aktif",
    soundMuted: "Bisu",
    perfModeTitle: "Mode Performa Visual",
    liteActive: "MODE RINGAN AKTIF",
    fullQuality: "KUALITAS PENUH",
    optAuto: "Otomatis",
    optAutoDesc: "Menyesuaikan otomatis dengan perangkat & preferensi gerak.",
    optFull: "Kualitas Penuh",
    optFullDesc: "Efek kedalaman meja, animasi pegas, konfeti & kanvas 2×.",
    optLite: "Mode Ringan",
    optLiteDesc: "Visual cepat anti-lag, kanvas 1× & animasi minimal.",
    langTitle: "Bahasa / Language",
    langAutoDesc: "Otomatis mengikuti bahasa perangkat (default Inggris).",
    langEnDesc: "Gunakan Bahasa Inggris untuk menu & aturan.",
    langIdDesc: "Gunakan Bahasa Indonesia untuk seluruh menu & aturan.",
    // Lobby
    selectedGameLabel: "Game Terpilih",
    howToPlayBtn: "Cara Bermain",
    switchGameBtn: "Ganti Game",
    turnTimerLabel: "Timer Giliran / Ronde",
    playersHeader: "Pemain ({count}/{max})",
    addAiBot: "Tambah Bot AI",
    minPlayersLabel: "Min {min}",
    addLocalHeader: "Tambah Pemain di Perangkat Ini (maks 16)",
    addPlayerBtn: "Tambah Pemain",
    roomInviteCode: "Kode Undangan Room",
    copyCode: "Salin Kode",
    copyLink: "Salin Tautan",
    copied: "Tersalin!",
    readyToDeal: "Siap Mulai?",
    localShieldHint:
      "Layar Privasi Lokal aktif — pemain mengoper perangkat dan menahan kartu untuk mengintip.",
    onlineRlsHint:
      "Rahasia dibagikan oleh server dengan isolasi keamanan RLS ketat.",
    localBoardHint:
      "Oper perangkat bergiliran atau lawan Bot AI langsung di layar ini.",
    needMorePlayers: "Tambahkan {n} pemain lagi untuk memulai {game}.",
    tooManyPlayers: "{game} mendukung maksimal {max} pemain. Kurangi {n} pemain atau ganti game.",
    startGameBtn: "Mulai {game}",
    startingBtn: "Memulai...",
    waitingForHostStart: "Menunggu host memulai {game}...",
    switchGameModalTitle: "Ganti Game",
    switchGameModalSubtitle:
      "Pilih game siap main untuk room ini atau intip katalog berikutnya",
    // Privacy Shield
    privateHandoff: "Oper Perangkat Rahasia",
    passDeviceTo: "Berikan perangkat ke",
    privacyDefaultSub: "Pastikan tidak ada pemain lain yang mengintip layar.",
    holdToReveal: "Tahan untuk Melihat",
    holdToRevealHint: "Tekan & tahan kartu ini untuk mengintip. Lepas untuk langsung menyembunyikan.",
    hiddenBadge: "TERSEMBUNYI",
    keepHoldingBadge: "TAHAN TERUS UNTUK MELIHAT",
    confirmPrivacyDefault: "Paham — Sembunyikan & Oper",
    holdCardFirst: "Tahan Kartu di Atas untuk Mengintip Dulu",
    // Rules & Scoreboard
    howToPlayTitle: "Cara Bermain: {game}",
    tabletopStandings: "Klasemen Meja",
    cumulativePts: "TOTAL POIN",
    playAgain: "Main Lagi",
    switchGameLobby: "Ganti Game / Lobi",
    waitingForHostNext: "Menunggu host memulai ronde baru atau mengganti game...",
    // Direct Join / Errors
    connectingRoom: "Menghubungkan ke room",
    roomUnavailable: "Room Tidak Tersedia",
    backHome: "Kembali ke Beranda",
    playLocally: "Main Lokal",
    pickYourSeat: "Pilih Kursimu",
    joinRoomSubtitle: "Tanpa akun — cukup pilih nama panggilan dan avatar.",
    joinRoomBtn: "Gabung Room {code}",
    joiningBtn: "Bergabung...",
    inviteTitle: "Undang ke Room {code}",
    inviteSubtitle: "Pindai kode QR atau bagikan kode 4 huruf ke temanmu",
    copyInviteLink: "Salin Tautan Undangan",
    inviteCopied: "Tautan Tersalin!",
  },
};

export function translate(
  locale: Locale,
  key: string,
  vars?: Record<string, string | number>
): string {
  const raw = TRANSLATIONS[locale]?.[key] ?? TRANSLATIONS.en[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k) =>
    vars[k] !== undefined ? String(vars[k]) : `{${k}}`
  );
}

/**
 * Indonesian taglines & concise rules overlay for playable catalog entries.
 */
const ID_CATALOG_OVERRIDES: Record<
  string,
  { tagline: string; rules?: GameCatalogEntry["rules"] }
> = {
  "mr-white": {
    tagline:
      "Semua orang dapat kata rahasia yang sama—kecuali penyusup yang harus berpura-pura tahu.",
    rules: [
      {
        title: "Pembagian Kata Rahasia",
        points: [
          "Sebagian besar pemain adalah Warga dan mendapat kata rahasia yang sama persis.",
          "1–2 pemain adalah Mr. White dan TIDAK mendapat kata sama sekali (room besar juga punya Undercover dengan kata mirip).",
          "Di mode Lokal, oper HP bergiliran dan tahan kartu untuk mengintip rahasia.",
        ],
      },
      {
        title: "Petunjuk & Eliminasi",
        points: [
          "Dimulai dari seorang Warga, tiap pemain memberi satu kata petunjuk tanpa membocorkan kata aslinya.",
          "Setelah semua memberi petunjuk, diskusikan dan pilih siapa yang paling mencurigakan untuk dieliminasi.",
        ],
      },
      {
        title: "Cara Menang",
        points: [
          "Jika Mr. White tereliminasi, ia mendapat SATU tebakan terakhir atas kata Warga untuk mencuri kemenangan!",
          "Warga menang jika semua penyusup tersingkir. Penyusup menang jika bertahan hingga tersisa 2 pemain.",
        ],
      },
    ],
  },
  codenames: {
    tagline:
      "Hubungkan beberapa kata di papan dengan satu petunjuk cerdas Spymaster—hindari Assassin.",
    rules: [
      {
        title: "Tim & Spymaster",
        points: [
          "Bagi pemain ke Tim Merah dan Biru, lalu pilih 1 Spymaster per tim.",
          "Hanya Spymaster yang dapat melihat peta warna 5×5 (Merah, Biru, Netral, dan Assassin).",
        ],
      },
      {
        title: "Memberi Petunjuk & Menebak",
        points: [
          "Spymaster memberi SATU kata petunjuk + angka jumlah kata yang terhubung.",
          "Agen mengetuk kartu hingga (angka + 1) kali. Mengetuk Assassin langsung membuat tim kalah seketika!",
        ],
      },
    ],
  },
  "fake-artist": {
    tagline:
      "Gambar bersama dengan satu goresan per giliran sementara satu seniman palsu ikut menyamar.",
    rules: [
      {
        title: "Tema & Seniman Palsu",
        points: [
          "Semua Seniman Asli melihat Kategori dan Kata Rahasia yang harus digambar.",
          "Satu Seniman Palsu hanya melihat Kategori—ia harus meniru goresan pemain lain agar tak ketahuan!",
        ],
      },
      {
        title: "2 Ronde & Voting",
        points: [
          "Tiap pemain menambah tepat SATU garis kontinu berwarna miliknya di kanvas bersama selama 2 ronde.",
          "Setelah selesai, voting siapa Seniman Palsunya. Jika tertangkap, ia masih punya 1 kesempatan menebak kata rahasia!",
        ],
      },
    ],
  },
  "ular-tangga": {
    tagline:
      "Balapan klasik 100 kotak menaiki tangga kuningan sambil menghindari gigitan ular.",
    rules: [
      {
        title: "Menuju Kotak 100",
        points: [
          "Kocok dadu untuk melaju dari kotak 1 menuju 100. Berhenti di dasar tangga untuk langsung naik ke puncaknya!",
          "Jika berhenti di kepala ular, pionmu akan meluncur turun ke ekornya.",
        ],
      },
      {
        title: "Bonus 6 & Pantulan 100",
        points: [
          "Mendapat dadu 6 memberi giliran lempar tambahan. Jika angka melebihi 100, pion memantul mundur sesuai kelebihannya.",
        ],
      },
    ],
  },
  ludo: {
    tagline:
      "Bawa 4 pion mengelilingi lintasan silang, tangkap lawan, dan rebut mahkota tengah.",
    rules: [
      {
        title: "Keluar Markas",
        points: [
          "Dapatkan angka 6 untuk mengeluarkan pion dari markas dan raih giliran bonus (tiga kali 6 beruntun hangus).",
        ],
      },
      {
        title: "Tangkapan & Bintang Aman",
        points: [
          "Mendarat di pion lawan di kotak non-aman memulangkannya ke markas + memberi bonus kocokan! Kotak bintang selalu aman.",
          "Pemain pertama yang memasukkan keempat pion ke mahkota tengah menang!",
        ],
      },
    ],
  },
  spyfall: {
    tagline:
      "Ajukan pertanyaan tajam tentang lokasi rahasia sementara sang Mata-Mata menebak tempatnya.",
    rules: [
      {
        title: "Lokasi & Peran Rahasia",
        points: [
          "Semua pemain lokal mendapat Lokasi yang sama (dari 28 lokasi) beserta peran unik—kecuali sang Spy.",
          "Tanya jawab bergiliran dan coret lokasi yang mustahil di daftar referensimu.",
        ],
      },
      {
        title: "Voting Darurat & Tebakan Spy",
        points: [
          "Panggil voting kapan saja untuk menangkap Spy. Jika tertangkap atau saat mengklaim, Spy menebak 1 lokasi untuk mencuri kemenangan!",
        ],
      },
    ],
  },
  wavelength: {
    tagline:
      "Putar jarum di spektrum dua kutub berdasarkan satu petunjuk intuitif sang Psychic.",
    rules: [
      {
        title: "Menyetel Frekuensi",
        points: [
          "Hanya Psychic yang melihat area target tersembunyi di busur 180° dan memberi satu petunjuk.",
          "Rekan setim menggeser jarum kuningan ke titik yang tepat (4 / 3 / 2 poin). Di mode Tim, lawan bisa menebak Kiri/Kanan untuk +1 poin!",
        ],
      },
    ],
  },
  "just-one": {
    tagline:
      "Tulis petunjuk satu kata secara kooperatif—kata petunjuk yang kembar langsung hangus!",
    rules: [
      {
        title: "Petunjuk Unik Tanpa Kembar",
        points: [
          "Penebak tidak melihat Kata Rahasia; pemain lain diam-diam menulis 1 kata petunjuk orisinal.",
          "Petunjuk yang identik otomatis dicoret sebelum ditunjukkan ke Penebak. Selesaikan sebanyak mungkin dari 7 kartu!",
        ],
      },
    ],
  },
  "connect-4": {
    tagline:
      "Jatuhkan keping ke papan vertikal 7×6 untuk menyusun empat deret sejajar lebih dulu.",
    rules: [
      {
        title: "Susun 4 Sejajar",
        points: [
          "Jatuhkan keping secara bergantian ke 7 kolom vertikal. Susun 4 keping mendatar, tegak, atau diagonal untuk menang!",
        ],
      },
    ],
  },
  "love-letter": {
    tagline:
      "Deduksi kartu mikro hanya dengan 1 kartu di tangan: ambil satu, mainkan satu, singkirkan lawan.",
    rules: [
      {
        title: "Ambil 1, Mainkan 1",
        points: [
          "Setiap pemain memulai dengan 1 kartu rahasia (peringkat 1–8). Di giliranmu, ambil 1 kartu lalu mainkan salah satunya.",
          "Gunakan efek Guard, Priest, Baron, Handmaid, Prince, King, dan Countess. Jangan pernah membuang Princess (8)!",
        ],
      },
      {
        title: "Menang Ronde & Token Favor",
        points: [
          "Bertahan sebagai pemain terakhir atau pegang kartu tertinggi saat dek habis untuk meraih Token Favor!",
        ],
      },
    ],
  },
  skull: {
    tagline:
      "Tumpuk keping bunga dan tengkorak secara tertutup, lalu tantang berapa keping berani kamu buka.",
    rules: [
      {
        title: "Tumpuk & Tantang",
        points: [
          "Tiap pemain punya 3 Bunga dan 1 Tengkorak. Letakkan keping tertutup di atas alasmu atau mulai penawaran jumlah keping yang akan dibuka.",
        ],
      },
      {
        title: "Buka Tumpukan Sendiri Dulu",
        points: [
          "Penawar tertinggi wajib membuka semua keping miliknya lebih dulu sebelum memilih milik lawan. Kena 1 Tengkorak = kehilangan 1 keping permanen; lolos = +1 poin (2 poin menang)!",
        ],
      },
    ],
  },
  "liars-dice": {
    tagline:
      "Kocok cangkir dadu rahasia, naikkan tawaran jumlah dadu, dan teriak BOHONG untuk membongkar gertakan.",
    rules: [
      {
        title: "Tawaran Dadu & Angka 1 Liar (Wild)",
        points: [
          "Tiap pemain menyembunyikan 5 dadu di bawah cangkir. Angka 1 (Ace) berlaku liar dan ikut dihitung untuk angka dadu apa pun!",
          "Di giliranmu, naikkan tawaran (jumlah lebih banyak atau nilai dadu lebih tinggi) atau teriak LIAR! (BOHONG!).",
        ],
      },
      {
        title: "Buka Semua Cangkir",
        points: [
          "Semua cangkir dibuka bersamaan: jika jumlah asli kurang dari tawaran, penawar kehilangan 1 dadu; jika cukup, penantang kehilangan 1 dadu!",
        ],
      },
    ],
  },
  blackjack: {
    tagline:
      "Permainan kartu 21 klasik melawan bandar otomatis dengan taruhan chip dan klasemen saldo.",
    rules: [
      {
        title: "Dekati 21 Tanpa Hangus (Bust)",
        points: [
          "Pasang taruhan chip di tiap ronde dari 5 ronde permainan. As bernilai 11 atau 1; kartu wajah bernilai 10.",
          "Pilih Hit (tambah kartu), Stand (tahan), atau Double Down (gandakan taruhan untuk 1 kartu terakhir). Saldo terbanyak di akhir ronde 5 menang!",
        ],
      },
    ],
  },
  "one-night-werewolf": {
    tagline:
      "Satu malam penuh pertukaran peran rahasia, diikuti satu voting pagi yang menentukan segalanya.",
    rules: [
      {
        title: "Fase Malam & 3 Kartu Tengah",
        points: [
          "Setiap pemain bangun bergiliran di malam hari untuk menggunakan kemampuan rahasia: Serigala, Peramal, Pencuri, Pengacau, Pemabuk, atau Insomnia.",
          "Peranmu bisa saja diam-diam ditukar sebelum pagi tiba!",
        ],
      },
      {
        title: "Debat Fajar & Voting Tunggal",
        points: [
          "Berdiskusilah saat pagi untuk melacak siapa yang ditukar, lalu lakukan SATU voting akhir.",
          "Tim Desa menang jika minimal 1 Serigala tereliminasi (atau seri damai jika semua Serigala berada di 3 Kartu Tengah).",
        ],
      },
    ],
  },
  "herd-mentality": {
    tagline:
      "Berpikir seperti mayoritas—samakan jawaban dengan kelompok terbanyak dan hindari Sapi Pink!",
    rules: [
      {
        title: "Ikuti Kelompok Mayoritas",
        points: [
          "Semua pemain menjawab pertanyaan ringan secara rahasia. Kelompok jawaban terbanyak mendapat +1 poin!",
          "Host dapat mengetuk 2 kartu jawaban sinonim untuk menggabungkannya sebelum mengunci poin.",
        ],
      },
      {
        title: "Hindari Sapi Pink",
        points: [
          "Jika hanya ada SATU orang dengan jawaban unik sendirian, ia mendapat Sapi Pink—kamu tak bisa menang selama masih memegangnya!",
        ],
      },
    ],
  },
  "cockroach-poker": {
    tagline:
      "Geser kartu hewan tertutup dengan gertakan berani—tebak Benar/Bohong atau intip lalu oper!",
    rules: [
      {
        title: "Jujur atau Gertak",
        points: [
          "Geser 1 kartu dari tanganmu secara tertutup ke lawan sambil menyebutkan jenis hewannya (boleh jujur atau bohong).",
          "Penerima menebak BENAR/BOHONG, atau memilih Intip & Oper ke pemain lain yang belum melihat kartu itu!",
        ],
      },
      {
        title: "Jangan Kena 4 Jenis Sama",
        points: [
          "Yang salah menebak menyimpan kartu itu terbuka di mejanya. Pemain pertama yang mengumpulkan 4 hewan sejenis langsung kalah!",
        ],
      },
    ],
  },
  chess: {
    tagline:
      "Duel taktis 8×8 klasik lengkap dengan rokade, en passant, promosi pion, dan bot AI.",
    rules: [
      {
        title: "Aturan Catur Klasik",
        points: [
          "Ketuk bidakmu untuk melihat semua langkah legal (titik hijau & cincin merah tangkapan).",
          "Mendukung Rokade, En Passant, Promosi Pion, Putar Papan, dan Bot AI taktis!",
        ],
      },
    ],
  },
  "camel-up": {
    tagline:
      "Bertaruh pada 5 unta balap yang saling bertumpuk mengelilingi lintasan piramida gurun.",
    rules: [
      {
        title: "Unta Bertumpuk & Piramida Dadu",
        points: [
          "Tiap babak memiliki 5 dadu warna di dalam piramida (nilai 1–3). Saat unta di bawah melangkah, semua unta di atas punggungnya ikut terbawa!",
          "Di giliranmu, pilih 1 aksi: Kocok Piramida (+1 koin), Ambil Tiket Taruhan Babak (5/3/2 koin), Pasang Petak Oasis (+1) / Mirage (-1), atau Taruhan Rahasia Juara 1 / Posisi Terakhir.",
        ],
      },
      {
        title: "Menang dengan Koin Terbanyak",
        points: [
          "Setelah 5 dadu keluar, semua tiket babak dibayar. Balapan langsung berakhir begitu ada unta melewati petak #16 — pemain dengan koin terbanyak menang!",
        ],
      },
    ],
  },
  telestrations: {
    tagline:
      "Oper buku sketsa bergantian antara menggambar kalimat rahasia dan menebak gambar kocak temanmu.",
    rules: [
      {
        title: "Rantai Gambar & Tebakan",
        points: [
          "Setiap pemain mulai dengan kalimat rahasia lalu menggambarnya di kanvas sentuh.",
          "Buku sketsa dioper memutar: pemain berikutnya menebak gambarnya, lalu pemain selanjutnya menggambar tebakan tersebut!",
        ],
      },
      {
        title: "Galeri Reveal Bersama",
        points: [
          "Setelah semua langkah selesai, buka halaman demi halaman setiap buku sketsa bersama-sama dan pilih rantai paling kocak!",
        ],
      },
    ],
  },
  monikers: {
    tagline:
      "Tiga ronde seru memakai dek kartu yang sama: Deskripsi Bebas, Satu Kata, lalu Pantomim!",
    rules: [
      {
        title: "3 Ronde Semakin Menantang",
        points: [
          "Tim Merah & Tim Biru bergantian memberi petunjuk selama 60 detik dari 20 kartu yang sama.",
          "Ronde 1: Jelaskan bebas tanpa menyebut judul kartu. Ronde 2: HANYA 1 kata! Ronde 3: Pantomim diam tanpa suara!",
        ],
      },
      {
        title: "Skor Akhir 3 Ronde",
        points: [
          "Karena 20 kartu yang sama diulang 3 kali, lelucon internal terbentuk dengan cepat. Tim dengan total poin tertinggi menang!",
        ],
      },
    ],
  },
  avalon: {
    tagline:
      "Susun tim misi ksatria dan bongkar pengkhianat tersembunyi di balik lima misi menegangkan.",
    rules: [
      {
        title: "Peran Rahasia Camelot",
        points: [
          "Pemain terbagi menjadi Ksatria Baik (termasuk Merlin yang diam-diam mengetahui semua agen Jahat) melawan Assassin dan Pengikut Mordred.",
          "Di tiap misi, Pemimpin mengajukan tim ksatria lalu semua pemain voting Setuju/Tolak (5 penolakan beruntun = Jahat langsung menang!).",
        ],
      },
      {
        title: "Misi Rahasia & Tembakan Terakhir Assassin",
        points: [
          "Ksatria misi mengirim kartu Sukses atau Gagal secara rahasia. Jahat menang jika 3 misi gagal.",
          "Jika Baik menyelesaikan 3 misi, Assassin mendapat 1 kesempatan terakhir menebak siapa Merlin untuk merebut kemenangan!",
        ],
      },
    ],
  },
  jinxo: {
    tagline:
      "Cocokkan koordinat kata rahasia di papan 4×4 bersama rekan setim sebelum tim lawan menyabotase!",
    rules: [
      {
        title: "Sinyal 1 Kata & Papan 4×4",
        points: [
          "Pemberi Petunjuk dari tim aktif mengintip 1 koordinat rahasia (A1–D4) lalu mengirim 1 kata sinyal yang halus.",
          "Tim aktif menebak kata target, sementara tim lawan secara bersamaan memilih 1 kata untuk melakukan INTERCEPT (Jinx)!",
        ],
      },
      {
        title: "Sinyal Bersih vs. Kena Jinx!",
        points: [
          "Jika tim lawan tepat menebak kata rahasia, mereka mencuri +2 poin (JINXED!). Jika lolos dan tim aktif tepat, tim aktif meraih +2 poin!",
        ],
      },
    ],
  },
  "deception-hong-kong": {
    tagline:
      "Ilmuwan Forensik yang bisu menandai 6 kartu TKP abstrak untuk membongkar pelaku dan bukti asli.",
    rules: [
      {
        title: "Pelaku Rahasia & Ilmuwan Forensik Bisu",
        points: [
          "Pelaku Utama diam-diam memilih 1 Metode + 1 Bukti Kunci dari 4+4 kartu miliknya.",
          "Ilmuwan Forensik mengetahui jawabannya tetapi DILARANG BERBICARA—ia hanya boleh memasang penanda pada 6 Kartu TKP!",
        ],
      },
      {
        title: "Lencana Emas Penyidik",
        points: [
          "Tiap Penyidik memiliki 1 Lencana Emas untuk mengajukan tuduhan resmi (Tersangka + Metode + Bukti). Tepat keduanya = Kasus Terpecahkan! Jika semua lencana habis, Pelaku lolos!",
        ],
      },
    ],
  },
  "blood-on-the-clocktower": {
    tagline:
      "Deduksi sosial desa gotik berpanduan Grimoire otomatis dengan kekuatan malam unik dan suara hantu.",
    rules: [
      {
        title: "Grimoire Otomatis & Kekuatan Malam",
        points: [
          "Setiap warga memegang peran unik (Penabuh Lonceng, Penjaga Menara, Peramal, Biarawan, Pemburu Iblis, Wali Kota, dll.) melawan Nightmare (Iblis) dan Peracun.",
          "Di Malam hari, peran aktif memilih target secara rahasia; catatan bisikan malam dikirim langsung ke Grimoire pribadimu (hati-hati efek Peracun!).",
        ],
      },
      {
        title: "Sidang Alun-Alun & 1 Suara Hantu",
        points: [
          "Siang hari: nominasikan tersangka untuk dieksekusi. Warga yang sudah tewas tetap ikut berdiskusi dan menyimpan 1 Suara Hantu terakhir untuk momen paling menentukan!",
        ],
      },
    ],
  },
  "flag-dash": {
    tagline:
      "Adu cepat menebak 64 bendera negara akurat dalam mode 4 Pilihan, Buka Ubin, atau Ketik Langsung!",
    rules: [
      {
        title: "64 Bendera Vektor Akurat & Anti-Curang",
        points: [
          "Setiap ronde menampilkan bendera vektor tajam yang berjalan 100% offline dengan token rahasia terisolasi di server sehingga pemain online tidak bisa mengintip via DevTools.",
          "Di Ronde 1, Host dapat membuka Mode & Deck untuk memilih Populer, Asia & ASEAN, Eropa, Amerika, Afrika & Timteng, atau Mode Sulit.",
        ],
      },
      {
        title: "3 Mode Main & Bantuan Privat",
        points: [
          "Pilih 4 Pilihan (tombol 1–4 / A–D), Buka Ubin (4 penutup terbuka bertahap — tebak cepat untuk bonus +1!), atau Ketik (+3 poin dasar dengan toleransi typo EN/ID!).",
          "Setiap pemain mendapat bantuan 50/50 dan Petunjuk yang terisolasi RLS sehingga lawan tidak bisa melihat petunjukmu.",
        ],
      },
    ],
  },
  "club-crest": {
    tagline:
      "Tebak 40 logo klub sepak bola dunia & Liga 1 Indonesia tanpa teks bocoran!",
    rules: [
      {
        title: "Logo Klub Tanpa Teks",
        points: [
          "Mencakup 40 klub ternama dari Premier League, La Liga, Serie A, Bundesliga, Ligue 1, Amerika, Liga Arab, hingga Liga 1 Indonesia (Persib, Persija, Persebaya, Arema).",
          "Seluruh nama klub dan huruf petunjuk dihilangkan — hanya warna, garis, mahkota, dan siluet ikonik!",
        ],
      },
      {
        title: "Deck, Julukan & Balapan Online",
        points: [
          "Mode Ketik otomatis mengenali julukan populer seperti Barca, Man Utd, PSG, Spurs, BVB, Juve, Persib, atau Persija.",
          "Online memakai stempel waktu server untuk bonus kecepatan, plus bantuan 50/50 & Petunjuk liga secara privat.",
        ],
      },
    ],
  },
  "brand-blitz": {
    tagline:
      "Kenali 40 logo brand terkenal dunia & Nusantara (teknologi, otomotif, gim, kuliner) sebelum waktu habis!",
    rules: [
      {
        title: "Simbol Brand Murni Tanpa Teks",
        points: [
          "Uji ingatan visualmu pada 40 merek global & regional lintas Teknologi, Otomotif, Gim, Olahraga, hingga Gojek & Pertamina.",
          "Setiap logo dirender sebagai SVG vektor tajam dengan bingkai kontras khusus dan tanpa teks nama merek.",
        ],
      },
      {
        title: "Mode Buka Ubin & Fakta Unik",
        points: [
          "Coba mode Buka Ubin 2×2 (kunci sebelum 2 ubin terbuka untuk bonus +1!) atau mode Ketik (+3 poin dasar).",
          "Di akhir tiap ronde, lihat tahun berdiri dan cerita asal-usul menarik dari brand tersebut!",
        ],
      },
    ],
  },
  "landmark-rush": {
    tagline:
      "Tebak 30 siluet arsitektur monumen ikonik dunia & Nusantara berlatar langit senja!",
    rules: [
      {
        title: "Siluet Keajaiban Dunia & Nusantara",
        points: [
          "Kenali 30 monumen legendaris termasuk Menara Eiffel, Candi Borobudur, Monas, Taj Mahal, Burj Khalifa, Marina Bay Sands, Petronas, dan Koloseum.",
          "Filter deck di Ronde 1: Semua 30, Keajaiban Dunia, Asia & Nusantara, Eropa, atau Amerika & Oseania.",
        ],
      },
      {
        title: "Bantuan Privat & Streak",
        points: [
          "Gunakan bantuan Petunjuk atau 50/50 secara privat di layarmu sendiri.",
          "Bangun streak 3× berturut-turut dan raih bonus kecepatan online untuk memuncaki papan skor!",
        ],
      },
    ],
  },
  "higher-lower": {
    tagline:
      "Duel statistik VS seru: balik kartu 3D lintas 92 data populasi, tinggi menara, gunung, kecepatan & tahun rilis!",
    rules: [
      {
        title: "Duel Perbandingan Kartu",
        points: [
          "Bandingkan dua kartu berdampingan di 6 kategori terverifikasi: Populasi Negara, Tinggi Bangunan, Puncak Gunung, Kecepatan Hewan, Kapasitas Stadion, dan Tahun Berdiri.",
          "Kartu kiri menunjukkan angka asli; angka kartu kanan terkunci aman di server hingga semua pemain memilih Lebih Tinggi atau Lebih Rendah!",
        ],
      },
      {
        title: "Animasi Balik 3D & Rantai Kartu",
        points: [
          "Setelah semua mengunci jawaban (atau waktu habis), kartu kanan berbalik 3D dengan penghitung angka berjalan!",
          "Di kategori tunggal, kartu penantang otomatis bergeser menjadi kartu patokan berikutnya. Tombol ↑/↓ atau H/L aktif di desktop.",
        ],
      },
    ],
  },
  "trivia-arena": {
    tagline:
      "60 soal kuis pengetahuan umum dwibahasa lintas Ibu Kota, Olahraga, Sains, Gim, Sejarah & Kuliner!",
    rules: [
      {
        title: "Enam Topik Pengetahuan Dwibahasa",
        points: [
          "Mainkan semua 60 soal acak atau fokus pada Ibu Kota & Geo, Olahraga & Bola, Sains & Antariksa, Gim & Teknologi, Sejarah Dunia, atau Kuliner & Budaya.",
          "Seluruh soal, pilihan, petunjuk, dan fakta unik tersedia dalam Bahasa Indonesia & Inggris!",
        ],
      },
      {
        title: "Bantuan 50/50, Kecepatan & Streak",
        points: [
          "Jawab lebih cepat di mode Online untuk bonus +1, rangkai 3+ jawaban benar untuk bonus streak +1, dan gunakan 50/50 atau Petunjuk privat.",
          "Di desktop gunakan tombol 1–4 atau A–D untuk menjawab dan Enter untuk lanjut ke soal berikutnya.",
        ],
      },
    ],
  },
};

export function localizeCatalogEntry(
  game: GameCatalogEntry,
  locale: Locale
): GameCatalogEntry {
  if (locale === "en") return game;
  const override = ID_CATALOG_OVERRIDES[game.id];
  if (!override) return game;
  return {
    ...game,
    tagline: override.tagline,
    rules: override.rules ?? game.rules,
  };
}
