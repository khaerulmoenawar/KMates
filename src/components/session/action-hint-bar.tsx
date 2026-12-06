"use client";

import { useState } from "react";
import { Lightbulb, X } from "lucide-react";
import { useSettings } from "@/context/settings-context";

interface ActionHintBarProps {
  gameId: string;
  phase: string;
  isFirstRound: boolean;
}

function getContextualHint(
  gameId: string,
  phase: string,
  isId: boolean
): string | null {
  if (phase === "gameover" || phase === "lobby") return null;

  // Game-specific tailored Round-1 tips
  const byGame: Record<string, { en: string; id: string }> = {
    "mr-white": {
      en: "Inspect your secret word quietly, give a subtle 1-word clue, then vote out the impostor.",
      id: "Lihat kata rahasiamu diam-diam, beri 1 petunjuk halus, lalu voting penyusupnya.",
    },
    codenames: {
      en: "Spymasters give 1 word + number to link team tiles; Operatives tap cards & avoid the Assassin.",
      id: "Spymaster beri 1 kata + angka untuk kartu tim; Operatif ketuk kartu & hindari Assassin.",
    },
    "fake-artist": {
      en: "Draw a single continuous stroke on your turn—blend in without giving the secret word away.",
      id: "Gambar 1 garis utuh saat giliranmu—berbaurlah tanpa membocorkan kata rahasia.",
    },
    "ular-tangga": {
      en: "Tap Roll Dice in the bottom dock to hop tile-by-tile up ladders and dodge snakes to #100.",
      id: "Ketuk Kocok Dadu di bawah untuk melompat petak demi petak naik tangga menuju #100.",
    },
    ludo: {
      en: "Roll a 6 to deploy a token from yard, capture rivals on landing, and race all tokens home.",
      id: "Dapat angka 6 untuk keluarkan bidak, pukul bidak lawan, dan bawa semua bidak ke pusat.",
    },
    "camel-up": {
      en: "Either roll the pyramid dice, place a desert oasis/mirage tile, or grab a leg betting slip.",
      id: "Pilih: kocok dadu piramida, pasang ubin gurun, atau ambil tiket taruhan leg.",
    },
    telestrations: {
      en: "Alternate between sketching the secret prompt and guessing what the previous player drew!",
      id: "Bergantian menggambar kata rahasia dan menebak gambar pemain sebelumnya!",
    },
    monikers: {
      en: "Describe the card freely in Round 1, with 1 word in Round 2, and charades only in Round 3.",
      id: "Jelaskan kartu bebas di Ronde 1, 1 kata di Ronde 2, dan peragaan tanpa suara di Ronde 3.",
    },
    avalon: {
      en: "Leader proposes a quest squad, everyone votes Approve/Reject, then squad plays Pass or Fail.",
      id: "Pemimpin pilih tim misi, semua voting Setuju/Tolak, lalu anggota tim pilih Sukses/Gagal.",
    },
    jinxo: {
      en: "Avoid matching the active color/number—stay cool or draw penalty cards when jinxed.",
      id: "Hindari kartu warna/angka yang sama—bermain cerdas atau ambil kartu penalti.",
    },
    "deception-hong-kong": {
      en: "Forensic Scientist places silent scene clues; Investigators deduce the Murderer's Key + Means.",
      id: "Ilmuwan Forensik pasang petunjuk diam; Detektif tebak Bukti + Senjata sang Pembunuh.",
    },
    "blood-on-the-clocktower": {
      en: "Wake privately at night for your role ability, then discuss and nominate a suspect by day.",
      id: "Bangun diam-diam di malam hari sesuai peranmu, lalu diskusi & nominasikan tersangka di siang hari.",
    },
    chess: {
      en: "Tap any of your pieces to see legal destinations, then tap a highlighted square to move.",
      id: "Ketuk bidakmu untuk melihat kotak sah, lalu ketuk kotak sorotan untuk melangkah.",
    },
    "connect-4": {
      en: "Tap a column to drop your disc—align 4 in any row, column, or diagonal to win.",
      id: "Ketuk kolom untuk menjatuhkan koin—susun 4 sejajar mendatar, tegak, atau diagonal.",
    },
    blackjack: {
      en: "Place your wager, then Hit for another card or Stand as close to 21 as possible without busting.",
      id: "Pasang taruhan, lalu Hit untuk tambah kartu atau Stand sedekat mungkin dengan 21.",
    },
    "flag-dash": {
      en: "Guess the country flag fast for speed & streak bonuses—hosts can switch decks or Type/Tile modes on Round 1!",
      id: "Tebak bendera negara dengan cepat untuk bonus kecepatan & streak—host bisa ganti deck/mode di Ronde 1!",
    },
    "club-crest": {
      en: "Spot the wordless football club crest—use 50/50 or Hint lifelines privately when stumped.",
      id: "Kenali logo klub sepak bola tanpa teks—gunakan bantuan 50/50 atau Petunjuk secara privat.",
    },
    "brand-blitz": {
      en: "Identify the world-famous brand mark before rivals lock in; keys 1–4 / A–D work on desktop.",
      id: "Tebak logo brand terkenal sebelum lawan mengunci jawaban; tombol 1–4 / A–D aktif di desktop.",
    },
    "landmark-rush": {
      en: "Recognize each illuminated monument silhouette—try Tile Reveal mode for an extra Eagle-Eye bonus!",
      id: "Kenali siluet monumen terkenal—coba mode Buka Ubin untuk bonus poin ekstra!",
    },
    "higher-lower": {
      en: "Decide if the challenger's secret stat is Higher or Lower than the anchor card—keys ↑/↓ work on desktop!",
      id: "Tebak apakah angka kartu penantang Lebih Tinggi atau Lebih Rendah dari kartu patokan!",
    },
    "trivia-arena": {
      en: "Race friends across 6 bilingual trivia topics—build 3× streaks and use private 50/50 lifelines!",
      id: "Adu cepat pengetahuan umum lintas 6 topik—bangun streak 3× dan pakai bantuan 50/50 privat!",
    },
  };

  if (byGame[gameId]) {
    return isId ? byGame[gameId].id : byGame[gameId].en;
  }

  // Smart phase fallback for remaining games
  const p = phase.toLowerCase();
  if (p.includes("reveal") || p.includes("role") || p.includes("night")) {
    return isId
      ? "Lihat kartu rahasiamu secara privat lalu ketuk Siap."
      : "Peek at your private role card, then tap Ready to continue.";
  }
  if (p.includes("vote") || p.includes("accus")) {
    return isId
      ? "Pilih tersangka di bawah untuk mengunci pilihanmu."
      : "Tap a player below to lock in your vote.";
  }
  return isId
    ? "Ikuti sorotan giliran di layar dan gunakan tombol aksi di bagian bawah."
    : "Follow the active turn highlight and use the action dock at the bottom.";
}

/**
 * Subtle contextual one-line action hint bar shown during the first round of a match
 * so new players immediately know their next move without opening the rules modal.
 */
export function ActionHintBar({
  gameId,
  phase,
  isFirstRound,
}: ActionHintBarProps) {
  const { locale } = useSettings();
  const [dismissedForKey, setDismissedForKey] = useState<string | null>(null);

  if (!isFirstRound) return null;

  const isId = locale === "id";
  const hint = getContextualHint(gameId, phase, isId);
  if (!hint || dismissedForKey === gameId) return null;

  return (
    <div className="hud-safe-x shrink-0 bg-[#151821] border-b border-white/10 py-1.5 flex items-center justify-between gap-2 text-xs text-ink-secondary">
      <div className="flex items-center gap-2 min-w-0">
        <Lightbulb className="w-3.5 h-3.5 text-brass shrink-0" />
        <span className="truncate">{hint}</span>
      </div>
      <button
        type="button"
        onClick={() => setDismissedForKey(gameId)}
        aria-label={isId ? "Tutup tips" : "Dismiss tip"}
        className="min-h-[28px] min-w-[28px] inline-flex items-center justify-center rounded-lg text-ink-muted hover:text-ink-primary hover:bg-white/8 transition-colors cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
