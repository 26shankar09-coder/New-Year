"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Lock, Mail, Sparkles } from "lucide-react";
import type { CollectionRecord, MessageRecord } from "@/lib/db/types";
import { CountdownTimer } from "./CountdownTimer";
import { MessageSubmissionForm } from "./MessageSubmissionForm";
import { Navbar } from "./Navbar";
import { UnlockedLettersView } from "./UnlockedLettersView";

interface PublicCapsuleViewProps {
  collection: CollectionRecord;
  initialMessageCount: number;
  initialUnlocked: boolean;
  initialServerNowMs: number;
  initialMessages: MessageRecord[];
}

export function PublicCapsuleView({
  collection,
  initialMessageCount,
  initialUnlocked,
  initialServerNowMs,
  initialMessages,
}: PublicCapsuleViewProps) {
  const [messageCount, setMessageCount] = useState(initialMessageCount);
  const [isUnlocked, setIsUnlocked] = useState(initialUnlocked);
  const [messages, setMessages] = useState<MessageRecord[]>(initialMessages);
  const [unlockingNow, setUnlockingNow] = useState(false);

  const handleUnlockReached = useCallback(async () => {
    setUnlockingNow(true);
    try {
      const res = await fetch(
        `/api/collections/${collection.publicSlug}/messages`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        setMessageCount(
          typeof data.messageCount === "number"
            ? data.messageCount
            : (data.messages || []).length
        );
        setIsUnlocked(true);
      }
    } catch {
      // Wait for manual refresh if network hiccup
    } finally {
      setUnlockingNow(false);
    }
  }, [collection.publicSlug]);

  return (
    <>
      <Navbar />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6 sm:py-16">
        {!isUnlocked ? (
          <div className="space-y-10">
            {/* Capsule Header */}
            <div className="space-y-4 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E9C98B]/30 bg-[#292044]/60 px-3.5 py-1 text-xs font-medium text-[#E9C98B]">
                <Lock className="h-3.5 w-3.5" />
                Sealed Time Capsule
              </div>

              <h1 className="font-serif-display text-3xl text-[#FFF9F0] sm:text-5xl">
                {collection.recipientName}&apos;s New Year Time Capsule
              </h1>

              <p className="mx-auto max-w-xl text-sm leading-relaxed text-[#D9C8FF]/85 sm:text-base">
                Before the year ends, leave them a little piece of your heart.
                Write something they can carry into 2027.
              </p>
            </div>

            {/* Live Server-Synced Countdown */}
            <CountdownTimer
              initialServerNowMs={initialServerNowMs}
              onUnlockReached={handleUnlockReached}
              compact
            />

            {/* Locked Envelope Vault Status */}
            <div className="glass-card gold-shimmer-border flex flex-col items-center justify-between gap-5 rounded-3xl p-6 text-center sm:flex-row sm:px-8 sm:text-left">
              <div className="flex flex-col items-center gap-4 sm:flex-row">
                <div className="relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#E9C98B]/40 bg-[#292044]/80 text-[#E9C98B] shadow-[0_0_28px_rgba(233,201,139,0.18)]">
                  <Mail className="h-7 w-7" />
                  <span className="absolute -right-1.5 -bottom-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#E9C98B]/50 bg-[#101426] text-[#E9C98B]">
                    <Lock className="h-3 w-3" />
                  </span>
                </div>
                <div>
                  <p className="font-serif-display text-xl text-[#FFF9F0]">
                    {messageCount === 0
                      ? "Be the first to leave a midnight letter"
                      : `${messageCount} ${
                          messageCount === 1
                            ? "sealed letter is"
                            : "sealed letters are"
                        } waiting inside`}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#D9C8FF]/75 sm:text-sm">
                    {unlockingNow
                      ? "Midnight reached! Opening your capsule..."
                      : "Every message is locked by the server until January 1, 2027 at 00:00:00 IST."}
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full border border-[#D9C8FF]/20 bg-[#101426]/65 px-4 py-1.5 text-xs font-medium text-[#D9C8FF]">
                {messageCount} sealed
              </span>
            </div>

            {/* Friend / Contributor Submission Form */}
            <MessageSubmissionForm
              slug={collection.publicSlug}
              recipientName={collection.recipientName}
              onSubmitted={(newCount) => setMessageCount(newCount)}
            />

            <div className="text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs text-[#D9C8FF]/70 transition hover:text-[#E9C98B]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Want your own 2027 Time Capsule? Create one in 10 seconds →
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-12">
            <UnlockedLettersView
              recipientName={collection.recipientName}
              messages={messages}
              celebrateOnMount
            />

            <div className="text-center">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl border border-[#E9C98B]/30 bg-[#292044]/50 px-5 py-2.5 text-xs font-medium text-[#E9C98B] transition hover:bg-[#292044]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Create your own Midnight 2027 Time Capsule
              </Link>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
