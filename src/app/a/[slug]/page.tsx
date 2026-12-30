import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { PublicCapsuleView } from "@/components/PublicCapsuleView";
import { getRepository } from "@/lib/db";
import type { MessageRecord } from "@/lib/db/types";
import { getUnlockMeta } from "@/lib/time";
import { SLUG_REGEX } from "@/lib/validation";

export const dynamic = "force-dynamic";

export default async function PublicCapsulePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const normalizedSlug = slug.toLowerCase().trim();

  if (!SLUG_REGEX.test(normalizedSlug)) {
    return <CapsuleNotFound />;
  }

  const repo = getRepository();
  const collection = await repo.getCollectionBySlug(normalizedSlug);

  if (!collection) {
    return <CapsuleNotFound />;
  }

  const unlockMeta = getUnlockMeta();
  const messageCount = await repo.getMessageCount(collection.id);

  // CRITICAL: Never fetch or pass messages into RSC payload before midnight!
  let initialMessages: MessageRecord[] = [];
  if (unlockMeta.isUnlocked) {
    initialMessages = await repo.getMessagesByCollectionId(collection.id);
  }

  return (
    <PublicCapsuleView
      collection={collection}
      initialMessageCount={messageCount}
      initialUnlocked={unlockMeta.isUnlocked}
      initialServerNowMs={unlockMeta.serverNowMs}
      initialMessages={initialMessages}
    />
  );
}

function CapsuleNotFound() {
  return (
    <>
      <Navbar />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <div className="glass-card rounded-3xl p-8 sm:p-10">
          <Sparkles className="mx-auto mb-4 h-8 w-8 text-[#E9C98B]" />
          <h1 className="font-serif-display text-2xl text-[#FFF9F0] sm:text-3xl">
            Time capsule not found
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#D9C8FF]/80">
            This capsule link may have a typo or may have been removed by its
            owner.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#E9C98B] px-6 py-3 text-sm font-semibold text-[#101426] transition hover:brightness-105"
          >
            Create a New Time Capsule
          </Link>
        </div>
      </main>
    </>
  );
}
