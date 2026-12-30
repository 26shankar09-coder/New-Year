"use client";

import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { AnimatePresence, motion } from "framer-motion";
import { jsPDF } from "jspdf";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  LayoutGrid,
  List,
  MailOpen,
  Sparkles,
  X,
} from "lucide-react";
import type { MessageRecord } from "@/lib/db/types";

interface UnlockedLettersViewProps {
  recipientName: string;
  messages: MessageRecord[];
  celebrateOnMount?: boolean;
}

export function UnlockedLettersView({
  recipientName,
  messages,
  celebrateOnMount = true,
}: UnlockedLettersViewProps) {
  const [viewMode, setViewMode] = useState<"envelopes" | "all">("envelopes");
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    if (!celebrateOnMount) return;
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    const colors = ["#E9C98B", "#D9C8FF", "#FFF9F0", "#c4a7f5"];
    confetti({
      particleCount: 70,
      spread: 80,
      origin: { y: 0.55 },
      colors,
    });

    const timer = setTimeout(() => {
      confetti({
        particleCount: 40,
        angle: 60,
        spread: 55,
        origin: { x: 0.1, y: 0.65 },
        colors,
      });
      confetti({
        particleCount: 40,
        angle: 120,
        spread: 55,
        origin: { x: 0.9, y: 0.65 },
        colors,
      });
    }, 450);

    return () => clearTimeout(timer);
  }, [celebrateOnMount]);

  async function copyMessage(msg: MessageRecord) {
    const header = msg.messageTitle ? `${msg.messageTitle}\n` : "";
    const text = `${header}${msg.messageContent}\n\n— ${
      msg.isAnonymous ? "Anonymous" : msg.senderName
    }`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  }

  function downloadPdf() {
    setDownloadingPdf(true);
    try {
      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 52;
      const contentWidth = pageWidth - margin * 2;
      let y = 64;

      const ensureSpace = (needed: number) => {
        if (y + needed > pageHeight - margin) {
          doc.addPage();
          y = 60;
        }
      };

      doc.setFont("times", "bold");
      doc.setFontSize(22);
      doc.setTextColor(41, 32, 68);
      doc.text(`Happy New Year, ${recipientName}!`, margin, y);
      y += 24;

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(100, 92, 122);
      doc.text(
        `New Year 2027 Time Capsule · ${messages.length} ${
          messages.length === 1 ? "letter" : "letters"
        } unlocked on January 1, 2027`,
        margin,
        y
      );
      y += 24;

      doc.setDrawColor(210, 185, 130);
      doc.line(margin, y, pageWidth - margin, y);
      y += 26;

      messages.forEach((msg, index) => {
        ensureSpace(90);

        const senderLabel = msg.isAnonymous ? "Anonymous" : msg.senderName;
        doc.setFont("times", "bold");
        doc.setFontSize(14);
        doc.setTextColor(25, 22, 38);
        const titleText = msg.messageTitle
          ? `${index + 1}. ${msg.messageTitle}`
          : `Letter ${index + 1}`;
        doc.text(titleText, margin, y);
        y += 18;

        doc.setFont("helvetica", "italic");
        doc.setFontSize(10);
        doc.setTextColor(115, 100, 140);
        doc.text(`From ${senderLabel}`, margin, y);
        y += 18;

        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        doc.setTextColor(40, 36, 56);
        const lines = doc.splitTextToSize(msg.messageContent, contentWidth);
        for (const line of lines) {
          ensureSpace(18);
          doc.text(line, margin, y);
          y += 16;
        }

        y += 16;
        if (index < messages.length - 1) {
          ensureSpace(20);
          doc.setDrawColor(230, 222, 208);
          doc.line(margin, y, pageWidth - margin, y);
          y += 22;
        }
      });

      const safeSlug = recipientName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      doc.save(`${safeSlug || "midnight"}-new-year-2027-capsule.pdf`);
    } finally {
      setDownloadingPdf(false);
    }
  }

  const activeMessage =
    selectedIndex !== null && messages[selectedIndex]
      ? messages[selectedIndex]
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55 }}
      className="space-y-8"
    >
      {/* Celebration Hero */}
      <div className="glass-card gold-shimmer-border rounded-3xl px-6 py-10 text-center sm:px-10 sm:py-12">
        <motion.div
          initial={{ scale: 0.85, rotate: -6 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 0.6, type: "spring" }}
          className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E9C98B]/50 bg-[#E9C98B]/15 text-[#E9C98B] shadow-[0_0_35px_rgba(233,201,139,0.28)]"
        >
          <MailOpen className="h-8 w-8" />
        </motion.div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#E9C98B]/30 bg-[#E9C98B]/10 px-3.5 py-1 text-xs font-medium text-[#E9C98B]">
          <Sparkles className="h-3.5 w-3.5" />
          Unlocked · January 1, 2027
        </div>

        <h1 className="font-serif-display mt-4 text-3xl text-[#FFF9F0] sm:text-5xl">
          Happy New Year, {recipientName}!
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#D9C8FF]/85 sm:text-base">
          Someone took a moment to write something for you. And now, all those
          moments are yours.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <span className="rounded-full border border-[#D9C8FF]/25 bg-[#101426]/65 px-4 py-1.5 text-xs font-medium text-[#D9C8FF]">
            {messages.length}{" "}
            {messages.length === 1 ? "letter received" : "letters received"}
          </span>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={downloadPdf}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-2 rounded-full border border-[#E9C98B]/40 bg-[#E9C98B]/15 px-4 py-1.5 text-xs font-medium text-[#E9C98B] transition hover:bg-[#E9C98B]/25 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              {downloadingPdf ? "Preparing PDF..." : "Download Collection as PDF"}
            </button>
          )}
        </div>
      </div>

      {messages.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center">
          <p className="font-serif-display text-xl text-[#FFF9F0]">
            No letters were tucked into this capsule yet.
          </p>
          <p className="mt-2 text-sm text-[#D9C8FF]/75">
            Share the link with someone special if you&apos;d still like to
            collect New Year wishes for 2027.
          </p>
        </div>
      ) : (
        <>
          {/* View Toggle */}
          <div className="flex items-center justify-between">
            <h2 className="font-serif-display text-xl text-[#FFF9F0] sm:text-2xl">
              Your 2027 Letters
            </h2>
            <div className="inline-flex rounded-xl border border-[#D9C8FF]/20 bg-[#101426]/80 p-1">
              <button
                type="button"
                onClick={() => setViewMode("envelopes")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  viewMode === "envelopes"
                    ? "bg-[#292044] text-[#E9C98B]"
                    : "text-[#D9C8FF]/70 hover:text-[#FFF9F0]"
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Envelopes
              </button>
              <button
                type="button"
                onClick={() => setViewMode("all")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  viewMode === "all"
                    ? "bg-[#292044] text-[#E9C98B]"
                    : "text-[#D9C8FF]/70 hover:text-[#FFF9F0]"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Read All Together
              </button>
            </div>
          </div>

          {viewMode === "envelopes" ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {messages.map((msg, idx) => (
                <motion.button
                  key={msg.id}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.05, 0.35) }}
                  onClick={() => setSelectedIndex(idx)}
                  className="glass-card group relative flex flex-col justify-between rounded-2xl p-6 text-left transition hover:-translate-y-0.5 hover:border-[#E9C98B]/50 cursor-pointer"
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E9C98B]/30 bg-[#E9C98B]/10 text-[#E9C98B] transition group-hover:scale-105">
                        <MailOpen className="h-4 w-4" />
                      </span>
                      <span className="text-[11px] uppercase tracking-wider text-[#D9C8FF]/55">
                        Letter #{idx + 1}
                      </span>
                    </div>
                    <h3 className="font-serif-display line-clamp-2 text-lg text-[#FFF9F0]">
                      {msg.messageTitle || "A midnight letter for you"}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#D9C8FF]/75">
                      {msg.messageContent}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#FFF9F0]/10 pt-3 text-xs">
                    <span className="font-medium text-[#E9C98B]">
                      From {msg.isAnonymous ? "Anonymous" : msg.senderName}
                    </span>
                    <span className="text-[#D9C8FF]/60 group-hover:text-[#FFF9F0]">
                      Open →
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="space-y-6">
              {messages.map((msg, idx) => (
                <article
                  key={msg.id}
                  className="letter-paper rounded-3xl p-6 sm:p-9"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1f1a2e]/12 pb-4">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#292044]/55">
                        Letter {idx + 1} of {messages.length}
                      </span>
                      <h3 className="font-serif-display mt-1 text-2xl text-[#1f1a2e]">
                        {msg.messageTitle || "A New Year Note"}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-[#5c4880]">
                        From {msg.isAnonymous ? "Anonymous" : msg.senderName}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyMessage(msg)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#292044]/15 bg-[#292044]/5 px-3 py-1.5 text-xs font-medium text-[#292044] transition hover:bg-[#292044]/10 cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-[#2a243b] sm:text-base">
                    {msg.messageContent}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {/* Individual Letter Reader Modal */}
      <AnimatePresence>
        {activeMessage && selectedIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#090b17]/85 p-4 backdrop-blur-md"
            onClick={(e) => {
              if (e.target === e.currentTarget) setSelectedIndex(null);
            }}
          >
            <motion.div
              key={activeMessage.id}
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              className="letter-paper relative max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-10"
            >
              <button
                type="button"
                onClick={() => setSelectedIndex(null)}
                aria-label="Close letter"
                className="absolute top-5 right-5 rounded-full p-2 text-[#292044]/60 transition hover:bg-[#292044]/10 hover:text-[#292044] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="border-b border-[#1f1a2e]/12 pb-4 pr-10">
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#292044]/55">
                  Letter {selectedIndex + 1} of {messages.length}
                </span>
                <h3 className="font-serif-display mt-1.5 text-2xl text-[#1f1a2e] sm:text-3xl">
                  {activeMessage.messageTitle || "A New Year Note"}
                </h3>
                <p className="mt-1.5 text-sm font-medium text-[#5c4880]">
                  From{" "}
                  {activeMessage.isAnonymous
                    ? "Anonymous"
                    : activeMessage.senderName}
                </p>
              </div>

              <div className="mt-6 whitespace-pre-wrap text-base leading-relaxed text-[#2a243b]">
                {activeMessage.messageContent}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#1f1a2e]/12 pt-5">
                <button
                  type="button"
                  onClick={() => copyMessage(activeMessage)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#292044]/20 bg-[#292044]/5 px-3.5 py-2 text-xs font-medium text-[#292044] transition hover:bg-[#292044]/10 cursor-pointer"
                >
                  {copiedId === activeMessage.id ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      Copied letter
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy letter
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={selectedIndex === 0}
                    onClick={() =>
                      setSelectedIndex((i) => (i !== null && i > 0 ? i - 1 : i))
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-[#292044]/20 px-3.5 py-2 text-xs font-medium text-[#292044] transition hover:bg-[#292044]/10 disabled:opacity-35 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex >= messages.length - 1}
                    onClick={() =>
                      setSelectedIndex((i) =>
                        i !== null && i < messages.length - 1 ? i + 1 : i
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-[#292044] px-3.5 py-2 text-xs font-medium text-[#FFF9F0] transition hover:brightness-110 disabled:opacity-35 cursor-pointer"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
