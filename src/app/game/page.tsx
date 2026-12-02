import {
  auth,
} from "@clerk/nextjs/server";
import {
  redirect,
} from "next/navigation";

import PenaltyGame from "@/components/game/PenaltyGame";
import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = {
  ...pageMetadata(
    "Daily Penalty Shootout Game | The Under Over Club",
    "Play the daily football penalty shootout game, collect points and compete in the monthly leaderboard. Sign in to take your penalties.",
    "/game",
  ),
  // Guests are redirected to sign-in, so don't index a gated game page.
  robots: { index: false, follow: true },
};

export const dynamic =
  "force-dynamic";

export default async function GamePage() {
  const {
    userId,
  } =
    await auth();

  if (!userId) {
    redirect(
      "/sign-in?redirect_url=/game",
    );
  }

  return (
    <PenaltyGame />
  );
}
