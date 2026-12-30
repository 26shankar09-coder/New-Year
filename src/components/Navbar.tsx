import Link from "next/link";
import { Sparkles } from "lucide-react";

export function Navbar() {
  return (
    <header className="w-full border-b border-[#FFF9F0]/8 bg-[#101426]/65 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="group flex items-center gap-2.5 text-[#FFF9F0] transition-opacity hover:opacity-90"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E9C98B]/40 bg-[#292044]/70 text-[#E9C98B] shadow-[0_0_20px_rgba(233,201,139,0.2)]">
            <Sparkles className="h-4 w-4" />
          </span>
          <span className="font-serif-display text-lg tracking-wide sm:text-xl">
            Midnight <span className="text-[#E9C98B]">2027</span>
          </span>
        </Link>

        <div className="flex items-center gap-4 text-xs sm:text-sm">
          <Link
            href="/#how-it-works"
            className="hidden text-[#D9C8FF]/80 transition-colors hover:text-[#FFF9F0] sm:inline-block"
          >
            How it works
          </Link>
          <Link
            href="/#preview"
            className="hidden text-[#D9C8FF]/80 transition-colors hover:text-[#FFF9F0] sm:inline-block"
          >
            Preview
          </Link>
          <span className="rounded-full border border-[#E9C98B]/25 bg-[#292044]/50 px-3 py-1 text-[11px] font-medium tracking-wider text-[#E9C98B]">
            JAN 1 · 00:00 IST
          </span>
        </div>
      </div>
    </header>
  );
}
