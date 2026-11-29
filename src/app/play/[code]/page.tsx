import { GameSessionShell } from "@/components/session/game-session-shell";

interface OnlineRoomPageProps {
  params: Promise<{ code: string }>;
}

export default async function OnlineRoomPage({ params }: OnlineRoomPageProps) {
  const { code } = await params;
  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();

  return <GameSessionShell mode="online" roomCode={normalizedCode} />;
}
