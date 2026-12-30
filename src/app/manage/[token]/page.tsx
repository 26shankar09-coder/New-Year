import Link from "next/link";
import { KeyRound } from "lucide-react";
import { ManageCapsuleView } from "@/components/ManageCapsuleView";
import { Navbar } from "@/components/Navbar";
import { getRepository } from "@/lib/db";
import type { MessageRecord } from "@/lib/db/types";
import { hashToken } from "@/lib/security";
import { getUnlockMeta } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function ManageCapsulePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  if (!token || token.length < 20) {
    return <InvalidOwnerLink />;
  }

  const repo = getRepository();
  const tokenHash = hashToken(token);
  const collection = await repo.getCollectionByOwnerTokenHash(tokenHash);

  if (!collection) {
    return <InvalidOwnerLink />;
  }

  const unlockMeta = getUnlockMeta();
  const messageCount = await repo.getMessageCount(collection.id);

  // CRITICAL: Even the owner does not receive message payloads before midnight!
  let initialMessages: MessageRecord[] = [];
  if (unlockMeta.isUnlocked) {
    initialMessages = await repo.getMessagesByCollectionId(collection.id);
  }

  return (
    <ManageCapsuleView
      token={token}
      collection={collection}
      initialMessageCount={messageCount}
      initialUnlocked={unlockMeta.isUnlocked}
      initialServerNowMs={unlockMeta.serverNowMs}
      initialMessages={initialMessages}
    />
  );
}

function InvalidOwnerLink() {
  return (
    <>
      <Navbar />
      <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
        <div className="glass-card rounded-3xl p-8 sm:p-10">
          <KeyRound className="mx-auto mb-4 h-8 w-8 text-[#E9C98B]" />
          <h1 className="font-serif-display text-2xl text-[#FFF9F0] sm:text-3xl">
            Private management link not found
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#D9C8FF]/80">
            This private owner link is invalid, incomplete, or the capsule has
            been deleted.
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
