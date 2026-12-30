import { LandingExperience } from "@/components/LandingExperience";
import { getServerNowMs } from "@/lib/time";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const initialServerNowMs = getServerNowMs();
  return <LandingExperience initialServerNowMs={initialServerNowMs} />;
}
