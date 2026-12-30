"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  KeyRound,
  Lock,
  Sparkles,
  X,
} from "lucide-react";
import { MAX_RECIPIENT_NAME_LENGTH } from "@/lib/constants";
import { ShareButtons } from "./ShareButtons";

interface CreateCapsuleModalProps {
  open: boolean;
  onClose: () => void;
}

interface CreatedResult {
  recipientName: string;
  publicUrl: string;
  publicPath: string;
  manageUrl: string;
  managePath: string;
}

export function CreateCapsuleModal({ open, onClose }: CreateCapsuleModalProps) {
  const [name, setName] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<CreatedResult | null>(null);
  const [copiedOwner, setCopiedOwner] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Please enter your name to create your time capsule.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/collections", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientName: trimmed, website }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create your time capsule.");
        return;
      }

      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      setCreated({
        recipientName: data.collection.recipientName,
        publicPath: data.publicPath,
        publicUrl: `${origin}${data.publicPath}`,
        managePath: data.managePath,
        manageUrl: `${origin}${data.managePath}`,
      });
    } catch {
      setError("Network error while creating your capsule. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyOwnerLink() {
    if (!created) return;
    try {
      await navigator.clipboard.writeText(created.manageUrl);
      setCopiedOwner(true);
      setTimeout(() => setCopiedOwner(false), 2400);
    } catch {
      // ignore
    }
  }

  function resetAndClose() {
    setCreated(null);
    setName("");
    setError(null);
    onClose();
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090b17]/80 p-4 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) resetAndClose();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-capsule-title"
            className="glass-card relative w-full max-w-lg rounded-3xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={resetAndClose}
              aria-label="Close modal"
              className="absolute top-5 right-5 rounded-full p-2 text-[#D9C8FF]/70 transition hover:bg-[#FFF9F0]/10 hover:text-[#FFF9F0] cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {!created ? (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#E9C98B]/30 bg-[#E9C98B]/10 px-3 py-1 text-xs font-medium text-[#E9C98B]">
                    <Sparkles className="h-3.5 w-3.5" />
                    No account needed
                  </div>
                  <h2
                    id="create-capsule-title"
                    className="font-serif-display text-2xl text-[#FFF9F0] sm:text-3xl"
                  >
                    Create Your Time Capsule
                  </h2>
                  <p className="text-sm leading-relaxed text-[#D9C8FF]/80">
                    Enter your name (or the name you want friends to see). You
                    will receive a shareable invite link and a separate private
                    owner key.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="recipient-name"
                    className="mb-2 block text-xs font-medium uppercase tracking-wider text-[#D9C8FF]/80"
                  >
                    Your Name
                  </label>
                  <input
                    id="recipient-name"
                    type="text"
                    required
                    autoFocus
                    maxLength={MAX_RECIPIENT_NAME_LENGTH}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Ayushi"
                    className="w-full rounded-xl border border-[#D9C8FF]/25 bg-[#101426]/80 px-4 py-3.5 text-base text-[#FFF9F0] placeholder-[#D9C8FF]/35 outline-none transition focus:border-[#E9C98B]"
                  />
                </div>

                {/* Honeypot field hidden from human users */}
                <div className="hidden" aria-hidden="true">
                  <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#E9C98B] to-[#d4ad67] px-6 py-3.5 text-sm font-semibold text-[#101426] shadow-[0_10px_30px_rgba(233,201,139,0.28)] transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Sealing your corner..." : "Create My 2027 Capsule"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            ) : (
              <div className="space-y-6">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-200">
                    <Check className="h-3.5 w-3.5" />
                    Capsule Ready
                  </div>
                  <h2
                    id="create-capsule-title"
                    className="font-serif-display text-2xl text-[#FFF9F0] sm:text-3xl"
                  >
                    {created.recipientName}&apos;s Capsule is Live
                  </h2>
                  <p className="text-sm text-[#D9C8FF]/80">
                    Share your public invitation link with friends. Everything
                    they write stays locked until January 1, 2027 at midnight IST.
                  </p>
                </div>

                {/* Public invitation link */}
                <div className="space-y-3 rounded-2xl border border-[#D9C8FF]/20 bg-[#101426]/70 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#E9C98B]">
                      1. Public Invitation Link (Share this)
                    </span>
                    <Link
                      href={created.publicPath}
                      className="inline-flex items-center gap-1 text-xs text-[#D9C8FF] hover:text-[#FFF9F0]"
                    >
                      Open page <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <div className="truncate rounded-lg border border-[#FFF9F0]/10 bg-[#101426] px-3 py-2 font-mono text-xs text-[#FFF9F0]/90">
                    {created.publicUrl}
                  </div>
                  <ShareButtons
                    url={created.publicUrl}
                    recipientName={created.recipientName}
                  />
                </div>

                {/* Private owner management link */}
                <div className="space-y-3 rounded-2xl border border-[#E9C98B]/30 bg-[#292044]/40 p-4">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#E9C98B]">
                    <KeyRound className="h-3.5 w-3.5" />
                    2. Private Owner Link (Keep Secret!)
                  </div>
                  <p className="text-xs leading-relaxed text-[#D9C8FF]/80">
                    Save or bookmark this link now. Only this private link lets
                    you manage or delete your capsule—never share it publicly.
                  </p>
                  <div className="truncate rounded-lg border border-[#E9C98B]/20 bg-[#101426] px-3 py-2 font-mono text-xs text-[#E9C98B]">
                    {created.manageUrl}
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={copyOwnerLink}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#E9C98B]/40 bg-[#E9C98B]/15 px-3.5 py-2 text-xs font-medium text-[#E9C98B] transition hover:bg-[#E9C98B]/25 cursor-pointer"
                    >
                      {copiedOwner ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          Saved to clipboard
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy private link
                        </>
                      )}
                    </button>

                    <Link
                      href={created.managePath}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#FFF9F0] px-4 py-2 text-xs font-semibold text-[#101426] transition hover:bg-[#E9C98B]"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Open Private Dashboard
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
