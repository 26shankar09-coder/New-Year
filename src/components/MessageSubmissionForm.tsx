"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, EyeOff, Feather, Send, Sparkles } from "lucide-react";
import {
  MAX_MESSAGE_WORDS,
  MAX_SENDER_NAME_LENGTH,
  MAX_TITLE_LENGTH,
} from "@/lib/constants";
import { countWords } from "@/lib/validation";

interface MessageSubmissionFormProps {
  slug: string;
  recipientName: string;
  onSubmitted?: (newCount: number) => void;
}

export function MessageSubmissionForm({
  slug,
  recipientName,
  onSubmitted,
}: MessageSubmissionFormProps) {
  const [senderName, setSenderName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [messageTitle, setMessageTitle] = useState("");
  const [messageContent, setMessageContent] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  const wordCount = useMemo(() => countWords(messageContent), [messageContent]);
  const isOverWordLimit = wordCount > MAX_MESSAGE_WORDS;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isAnonymous && senderName.trim().length === 0) {
      setError("Please enter your name, or check 'Submit anonymously'.");
      return;
    }

    if (messageContent.trim().length === 0) {
      setError("Please write a message before sealing your letter.");
      return;
    }

    if (isOverWordLimit) {
      setError(
        `Your message is ${wordCount.toLocaleString()} words. Please keep it within ${MAX_MESSAGE_WORDS.toLocaleString()} words.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`/api/collections/${slug}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: isAnonymous ? "" : senderName.trim(),
          isAnonymous,
          messageTitle: messageTitle.trim(),
          messageContent: messageContent.trim(),
          website,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit your message. Please try again.");
        return;
      }

      setSubmittedSuccess(true);
      if (typeof data.messageCount === "number") {
        onSubmitted?.(data.messageCount);
      }
    } catch {
      setError("Network error while tucking away your message. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleWriteAnother() {
    setSenderName("");
    setIsAnonymous(false);
    setMessageTitle("");
    setMessageContent("");
    setError(null);
    setSubmittedSuccess(false);
  }

  if (submittedSuccess) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card gold-shimmer-border rounded-3xl p-8 text-center sm:p-10"
      >
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <h3 className="font-serif-display text-2xl text-[#FFF9F0] sm:text-3xl">
          Your words are safely tucked away.
        </h3>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#D9C8FF]/85 sm:text-base">
          Your words are safely tucked away. They&apos;ll be waiting for them
          when 2027 begins.
        </p>
        <button
          type="button"
          onClick={handleWriteAnother}
          className="mt-7 inline-flex items-center gap-2 rounded-xl border border-[#E9C98B]/35 bg-[#E9C98B]/10 px-5 py-2.5 text-sm font-medium text-[#E9C98B] transition hover:bg-[#E9C98B]/20 cursor-pointer"
        >
          <Feather className="h-4 w-4" />
          Write another note for {recipientName}
        </button>
      </motion.div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card rounded-3xl p-6 sm:p-8 space-y-5"
    >
      <div className="flex items-center justify-between border-b border-[#FFF9F0]/10 pb-4">
        <div>
          <h2 className="font-serif-display text-xl text-[#FFF9F0] sm:text-2xl">
            Leave a letter for {recipientName}
          </h2>
          <p className="mt-0.5 text-xs text-[#D9C8FF]/70">
            Sealed privately until January 1, 2027 · 00:00 IST
          </p>
        </div>
        <Sparkles className="h-5 w-5 text-[#E9C98B]/80" />
      </div>

      {/* Sender Name + Anonymous Toggle */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            <label
              htmlFor="sender-name"
              className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#D9C8FF]/80"
            >
              Your Name
            </label>
            <input
              id="sender-name"
              type="text"
              disabled={isAnonymous || submitting}
              maxLength={MAX_SENDER_NAME_LENGTH}
              value={isAnonymous ? "Anonymous" : senderName}
              onChange={(e) => setSenderName(e.target.value)}
              placeholder="Who is this from?"
              className="w-full rounded-xl border border-[#D9C8FF]/20 bg-[#101426]/80 px-4 py-3 text-sm text-[#FFF9F0] placeholder-[#D9C8FF]/35 outline-none transition focus:border-[#E9C98B] disabled:cursor-not-allowed disabled:opacity-55"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#D9C8FF]/20 bg-[#101426]/60 px-4 py-3 text-sm text-[#D9C8FF] transition hover:border-[#E9C98B]/40">
            <input
              type="checkbox"
              checked={isAnonymous}
              disabled={submitting}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="h-4 w-4 rounded border-[#D9C8FF]/40 accent-[#E9C98B]"
            />
            <EyeOff className="h-4 w-4 text-[#E9C98B]/80" />
            <span>Submit anonymously</span>
          </label>
        </div>
      </div>

      {/* Optional Title */}
      <div>
        <label
          htmlFor="message-title"
          className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-[#D9C8FF]/80"
        >
          Letter Title <span className="text-[#D9C8FF]/45">(Optional)</span>
        </label>
        <input
          id="message-title"
          type="text"
          disabled={submitting}
          maxLength={MAX_TITLE_LENGTH}
          value={messageTitle}
          onChange={(e) => setMessageTitle(e.target.value)}
          placeholder="e.g., For all the late-night laughs"
          className="w-full rounded-xl border border-[#D9C8FF]/20 bg-[#101426]/80 px-4 py-3 text-sm text-[#FFF9F0] placeholder-[#D9C8FF]/35 outline-none transition focus:border-[#E9C98B]"
        />
      </div>

      {/* Message Editor */}
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="message-content"
            className="text-xs font-medium uppercase tracking-wider text-[#D9C8FF]/80"
          >
            Your Message
          </label>
          <span
            className={`text-xs tabular-nums ${
              isOverWordLimit
                ? "font-semibold text-rose-300"
                : wordCount > MAX_MESSAGE_WORDS * 0.9
                ? "text-[#E9C98B]"
                : "text-[#D9C8FF]/65"
            }`}
          >
            {wordCount.toLocaleString()} / {MAX_MESSAGE_WORDS.toLocaleString()} words
          </span>
        </div>
        <textarea
          id="message-content"
          required
          rows={8}
          disabled={submitting}
          value={messageContent}
          onChange={(e) => setMessageContent(e.target.value)}
          placeholder={`Write something ${recipientName} can carry into 2027...`}
          className="w-full resize-y rounded-2xl border border-[#D9C8FF]/20 bg-[#101426]/80 px-4 py-3.5 text-sm leading-relaxed text-[#FFF9F0] placeholder-[#D9C8FF]/35 outline-none transition focus:border-[#E9C98B] sm:text-base"
        />
      </div>

      {/* Honeypot */}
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
        <div
          role="alert"
          className="rounded-xl border border-rose-400/35 bg-rose-500/15 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || isOverWordLimit}
        className="inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-[#E9C98B] to-[#d4ad67] px-6 py-4 text-sm font-semibold text-[#101426] shadow-[0_10px_30px_rgba(233,201,139,0.25)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer sm:text-base"
      >
        <Send className="h-4 w-4" />
        {submitting ? "Sealing into 2027..." : "Seal & Send for Midnight"}
      </button>
    </form>
  );
}
