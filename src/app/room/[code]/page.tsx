import { GameSessionShell } from "@/components/session/game-session-shell";

interface RoomPageProps {
  params: Promise<{ code: string }>;
}

export default async function OnlineRoomRoutePage({ params }: RoomPageProps) {
  const { code } = await params;
  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();

  return <GameSessionShell mode="online" roomCode={normalizedCode} />;
}
