"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ExternalLink,
  KeyRound,
  Lock,
  Mail,
  MailOpen,
  RefreshCw,
  Trash2,
} from "lucide-react";
import type { CollectionRecord, MessageRecord } from "@/lib/db/types";
import { CountdownTimer } from "./CountdownTimer";
import { Navbar } from "./Navbar";
import { ShareButtons } from "./ShareButtons";
import { UnlockedLettersView } from "./UnlockedLettersView";

interface ManageCapsuleViewProps {
  token: string;
  collection: CollectionRecord;
  initialMessageCount: number;
  initialUnlocked: boolean;
  initialServerNowMs: number;
  initialMessages: MessageRecord[];
}

export function ManageCapsuleView({
  token,
  collection,
  initialMessageCount,
  initialUnlocked,
  initialServerNowMs,
  initialMessages,
}: ManageCapsuleViewProps) {
  const [messageCount, setMessageCount] = useState(initialMessageCount);
  const [isUnlocked, setIsUnlocked] = useState(initialUnlocked);
  const [messages, setMessages] = useState<MessageRecord[]>(initialMessages);
  const [publicUrl, setPublicUrl] = useState(`/a/${collection.publicSlug}`);
  const [refreshing, setRefreshing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setPublicUrl(`${window.location.origin}/a/${collection.publicSlug}`);
    }
  }, [collection.publicSlug]);

  const refreshDashboard = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetch(`/api/manage/${token}`, { cache: "no-store" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not refresh capsule status.");
        return;
      }
      const data = await res.json();
      setMessageCount(data.messageCount ?? 0);
      setIsUnlocked(Boolean(data.isUnlocked));
      if (data.isUnlocked && Array.isArray(data.messages)) {
        setMessages(data.messages);
      }
    } catch {
      setError("Network error while refreshing.");
    } finally {
      setRefreshing(false);
    }
  }, [token]);

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/manage/${token}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Could not delete this capsule.");
        return;
      }
      setDeleted(true);
    } catch {
      setError("Network error while deleting your capsule.");
    } finally {
      setDeleting(false);
    }
  }

  if (deleted) {
    return (
      <>
        <Navbar />
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <div className="glass-card rounded-3xl p-8 sm:p-10">
            <Trash2 className="mx-auto mb-4 h-8 w-8 text-[#E9C98B]" />
            <h1 className="font-serif-display text-2xl text-[#FFF9F0] sm:text-3xl">
              Your time capsule has been deleted
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#D9C8FF]/80">
              All associated letters and the invitation link have been
              permanently removed.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#E9C98B] px-6 py-3 text-sm font-semibold text-[#101426] transition hover:brightness-105"
            >
              Return Home
            </Link>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-10 sm:px-6 sm:py-14">
        {/* Top Owner Overview Card */}
        <section className="glass-card gold-shimmer-border rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E9C98B]/30 bg-[#E9C98B]/10 px-3 py-1 text-xs font-medium text-[#E9C98B]">
                <KeyRound className="h-3.5 w-3.5" />
                Private Owner Dashboard
              </div>
              <h1 className="font-serif-display mt-3 text-3xl text-[#FFF9F0] sm:text-4xl">
                {collection.recipientName}&apos;s Time Capsule
              </h1>
            </div>

            <div className="flex items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                  isUnlocked
                    ? "border border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                    : "border border-[#D9C8FF]/25 bg-[#292044]/70 text-[#D9C8FF]"
                }`}
              >
                {isUnlocked ? (
                  <>
                    <MailOpen className="h-3.5 w-3.5" />
                    Unlocked
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5" />
                    Locked until Midnight IST
                  </>
                )}
              </span>

              <button
                type="button"
                onClick={refreshDashboard}
                disabled={refreshing}
                aria-label="Refresh message count"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#FFF9F0]/15 bg-[#101426]/70 px-3 py-1.5 text-xs text-[#D9C8FF] transition hover:border-[#E9C98B]/40 hover:text-[#FFF9F0] cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
                Refresh
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200"
            >
              {error}
            </p>
          )}

          {/* Stats & Public Link Sharing */}
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="rounded-2xl border border-[#FFF9F0]/10 bg-[#101426]/65 p-5">
              <span className="text-xs font-medium uppercase tracking-wider text-[#D9C8FF]/65">
                Messages Received
              </span>
              <div className="mt-2 flex items-baseline gap-3">
                <span className="font-serif-display text-4xl text-[#E9C98B]">
                  {messageCount}
                </span>
                <span className="text-sm text-[#D9C8FF]/80">
                  {messageCount === 1 ? "letter" : "letters"} tucked inside
                </span>
              </div>
              <p className="mt-2 text-xs text-[#D9C8FF]/65">
                {isUnlocked
                  ? "Midnight has passed—all letters are open below."
                  : "Even as the owner, letters remain sealed until January 1, 2027 at 00:00:00 IST."}
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-[#FFF9F0]/10 bg-[#101426]/65 p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[#D9C8FF]/65">
                  Public Invitation Link
                </span>
                <Link
                  href={`/a/${collection.publicSlug}`}
                  className="inline-flex items-center gap-1 text-xs text-[#E9C98B] hover:underline"
                >
                  Visit public page <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
              <div className="truncate rounded-lg border border-[#FFF9F0]/10 bg-[#101426] px-3 py-2 font-mono text-xs text-[#FFF9F0]/90">
                {publicUrl}
              </div>
              <ShareButtons
                url={publicUrl}
                recipientName={collection.recipientName}
              />
            </div>
          </div>
        </section>

        {/* Locked vs Unlocked Content */}
        {!isUnlocked ? (
          <section className="glass-card rounded-3xl p-7 text-center sm:p-10 space-y-6">
            <CountdownTimer
              initialServerNowMs={initialServerNowMs}
              onUnlockReached={refreshDashboard}
              compact
            />

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl border border-[#E9C98B]/40 bg-[#292044]/75 text-[#E9C98B] shadow-[0_0_40px_rgba(233,201,139,0.18)]">
              <Mail className="h-9 w-9" />
            </div>

            <div className="mx-auto max-w-md space-y-2">
              <h2 className="font-serif-display text-2xl text-[#FFF9F0]">
                Your letters are safely sealed
              </h2>
              <p className="text-sm leading-relaxed text-[#D9C8FF]/80">
                Come back to this dashboard—or your public page—when the clock
                strikes midnight on January 1, 2027 (IST) to open every envelope.
              </p>
            </div>
          </section>
        ) : (
          <UnlockedLettersView
            recipientName={collection.recipientName}
            messages={messages}
            celebrateOnMount
          />
        )}

        {/* Danger Zone: Delete Capsule */}
        <section className="glass-card rounded-3xl border border-rose-400/20 p-6 sm:p-7">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-serif-display text-lg text-[#FFF9F0]">
                Delete Time Capsule
              </h2>
              <p className="mt-1 text-xs text-[#D9C8FF]/70">
                Permanently remove this collection and all received messages.
                This cannot be undone.
              </p>
            </div>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Collection
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs text-rose-200">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Confirm permanent deletion?
                </span>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={handleDelete}
                  className="rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-600 disabled:opacity-60 cursor-pointer"
                >
                  {deleting ? "Deleting..." : "Yes, Delete Forever"}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-xl border border-[#D9C8FF]/25 px-3.5 py-2 text-xs text-[#D9C8FF] transition hover:bg-[#FFF9F0]/10 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
