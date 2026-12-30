"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";

interface ShareButtonsProps {
  url: string;
  recipientName: string;
}

export function ShareButtons({ url, recipientName }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const shareText = `Before 2026 ends, leave a little note for ${recipientName} in their New Year 2027 Time Capsule. Everything stays sealed until midnight on January 1, 2027:`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback
      const input = document.createElement("input");
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  }

  async function handleNativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `${recipientName}'s New Year 2027 Time Capsule`,
          text: shareText,
          url,
        });
      } catch {
        // User dismissed share sheet
      }
    } else {
      handleCopy();
    }
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `${shareText} ${url}`
  )}`;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-2 rounded-xl border border-[#E9C98B]/40 bg-[#E9C98B]/15 px-4 py-2.5 text-sm font-medium text-[#E9C98B] transition hover:bg-[#E9C98B]/25 cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="h-4 w-4" />
            Copied link
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            Copy invite link
          </>
        )}
      </button>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-4 py-2.5 text-sm font-medium text-emerald-200 transition hover:bg-emerald-500/25"
      >
        <MessageCircle className="h-4 w-4" />
        WhatsApp
      </a>

      <button
        type="button"
        onClick={handleNativeShare}
        className="inline-flex items-center gap-2 rounded-xl border border-[#D9C8FF]/25 bg-[#D9C8FF]/10 px-4 py-2.5 text-sm font-medium text-[#D9C8FF] transition hover:bg-[#D9C8FF]/20 cursor-pointer"
      >
        <Share2 className="h-4 w-4" />
        Share
      </button>
    </div>
  );
}
