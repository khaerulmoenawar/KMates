import { GameSessionShell } from "@/components/session/game-session-shell";

interface LocalPlayPageProps {
  searchParams: Promise<{ game?: string }>;
}

export default async function LocalPlayPage({ searchParams }: LocalPlayPageProps) {
  const params = await searchParams;
  const initialGameId = params.game || "mr-white";

  return <GameSessionShell mode="local" initialGameId={initialGameId} />;
}
