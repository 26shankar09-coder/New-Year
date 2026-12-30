"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Clock,
  Heart,
  Lock,
  Mail,
  MailOpen,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { CountdownTimer } from "./CountdownTimer";
import { CreateCapsuleModal } from "./CreateCapsuleModal";
import { Navbar } from "./Navbar";

interface LandingExperienceProps {
  initialServerNowMs: number;
}

export function LandingExperience({
  initialServerNowMs,
}: LandingExperienceProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState<"locked" | "unlocked">("locked");

  return (
    <>
      <Navbar />

      <main className="flex-1">
        {/* 1 & 2. Hero Section + Live Countdown + Create Your Time Capsule CTA */}
        <section className="relative mx-auto max-w-5xl px-4 pt-14 pb-20 text-center sm:px-6 sm:pt-24 sm:pb-28">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="mx-auto max-w-3xl space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E9C98B]/30 bg-[#292044]/60 px-4 py-1.5 text-xs font-medium tracking-wide text-[#E9C98B]">
              <Sparkles className="h-3.5 w-3.5" />
              New Year 2027 · Digital Message Time Capsule
            </div>

            <h1 className="font-serif-display text-4xl leading-[1.12] tracking-tight text-[#FFF9F0] sm:text-6xl">
              Some words are meant to be read at midnight.
            </h1>

            <p className="mx-auto max-w-2xl text-base leading-relaxed text-[#D9C8FF]/85 sm:text-lg">
              Start your New Year with the people who matter. Create your little
              corner of memories and let your favourite people leave you
              something to remember.
            </p>

            <div className="pt-4">
              <CountdownTimer initialServerNowMs={initialServerNowMs} />
            </div>

            <div className="flex flex-col items-center justify-center gap-3 pt-4 sm:flex-row">
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#E9C98B] via-[#efd5a2] to-[#d9b26f] px-8 py-4 text-base font-semibold text-[#101426] shadow-[0_14px_40px_rgba(233,201,139,0.3)] transition hover:scale-[1.02] hover:brightness-105 cursor-pointer"
              >
                Create Your Time Capsule
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[#D9C8FF]/60">
              Free · Takes 10 seconds · No account required
            </p>
          </motion.div>
        </section>

        {/* 3. How It Works — Three Simple Steps */}
        <section
          id="how-it-works"
          className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="mb-12 text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E9C98B]">
              How It Works
            </span>
            <h2 className="font-serif-display mt-2 text-3xl text-[#FFF9F0] sm:text-4xl">
              Three quiet steps to a midnight surprise
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                icon: Sparkles,
                title: "Create your corner",
                desc: "Enter your name and instantly receive your own personal capsule page plus a private owner link—no signups or passwords.",
              },
              {
                step: "02",
                icon: Users,
                title: "Invite your favourite people",
                desc: "Share your link on WhatsApp, Instagram, or group chats. Friends can write heartfelt notes or send them anonymously.",
              },
              {
                step: "03",
                icon: Clock,
                title: "Unlock together at 00:00 IST",
                desc: "Every note stays sealed on our server. When January 1, 2027 strikes midnight, all capsules open at the exact same instant.",
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="glass-card rounded-3xl p-7 transition hover:border-[#E9C98B]/40"
                >
                  <div className="mb-5 flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#E9C98B]/30 bg-[#E9C98B]/10 text-[#E9C98B]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="font-serif-display text-2xl text-[#D9C8FF]/30">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="font-serif-display text-xl text-[#FFF9F0]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#D9C8FF]/80">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Visual Demonstration of Locked & Unlocked Messages */}
        <section
          id="preview"
          className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24"
        >
          <div className="mb-10 text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E9C98B]">
              Interactive Experience Preview
            </span>
            <h2 className="font-serif-display mt-2 text-3xl text-[#FFF9F0] sm:text-4xl">
              Sealed before midnight. Yours forever after.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-[#D9C8FF]/75">
              Toggle between what you see while waiting and what opens at
              00:00:00 AM IST on January 1, 2027.
            </p>

            <div className="mt-6 inline-flex rounded-2xl border border-[#D9C8FF]/20 bg-[#101426]/80 p-1.5">
              <button
                type="button"
                onClick={() => setPreviewMode("locked")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition sm:text-sm cursor-pointer ${
                  previewMode === "locked"
                    ? "bg-[#292044] text-[#E9C98B] shadow"
                    : "text-[#D9C8FF]/70 hover:text-[#FFF9F0]"
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                Before Midnight
              </button>
              <button
                type="button"
                onClick={() => setPreviewMode("unlocked")}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium transition sm:text-sm cursor-pointer ${
                  previewMode === "unlocked"
                    ? "bg-[#E9C98B] text-[#101426] shadow"
                    : "text-[#D9C8FF]/70 hover:text-[#FFF9F0]"
                }`}
              >
                <MailOpen className="h-3.5 w-3.5" />
                At 00:00 AM IST
              </button>
            </div>
          </div>

          <div className="glass-card gold-shimmer-border mx-auto max-w-2xl rounded-3xl p-6 sm:p-10">
            {previewMode === "locked" ? (
              <motion.div
                key="locked-demo"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col items-center py-6 text-center"
              >
                <div className="relative mb-6 flex h-24 w-24 items-center justify-center rounded-3xl border border-[#E9C98B]/40 bg-[#292044]/70 shadow-[0_0_45px_rgba(233,201,139,0.2)]">
                  <Mail className="h-10 w-10 text-[#E9C98B]" />
                  <span className="absolute -right-2 -bottom-2 flex h-8 w-8 items-center justify-center rounded-full border border-[#E9C98B]/50 bg-[#101426] text-[#E9C98B]">
                    <Lock className="h-4 w-4" />
                  </span>
                </div>
                <span className="rounded-full border border-[#D9C8FF]/25 bg-[#D9C8FF]/10 px-3.5 py-1 text-xs font-medium text-[#D9C8FF]">
                  12 sealed letters waiting
                </span>
                <h3 className="font-serif-display mt-4 text-2xl text-[#FFF9F0]">
                  Safe inside the midnight vault
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-[#D9C8FF]/80">
                  You can see how many notes have arrived, but every word stays
                  locked at the database &amp; API level until January 1, 2027.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="unlocked-demo"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="space-y-5"
              >
                <div className="text-center">
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9C98B]">
                    Sample Unlocked Letter
                  </span>
                  <h3 className="font-serif-display mt-1 text-2xl text-[#FFF9F0]">
                    Happy New Year, Ayushi!
                  </h3>
                </div>
                <div className="letter-paper rounded-2xl p-6 sm:p-7">
                  <div className="flex items-center justify-between border-b border-[#1f1a2e]/10 pb-3">
                    <span className="font-serif-display text-lg font-semibold text-[#292044]">
                      To our 2027 adventures
                    </span>
                    <span className="text-xs font-medium text-[#292044]/60">
                      From Meera
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-[#2a243b]/90">
                    Thank you for being the calmest part of a chaotic year.
                    Here&apos;s to late-night chai, bold new beginnings, and
                    carrying everything we built together into 2027.
                  </p>
                </div>
              </motion.div>
            )}
          </div>
        </section>

        {/* 5. Why Create Your Own Collection */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mb-12 text-center">
            <span className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E9C98B]">
              Why Midnight 2027
            </span>
            <h2 className="font-serif-display mt-2 text-3xl text-[#FFF9F0] sm:text-4xl">
              Built for real feelings, not feeds
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              {
                icon: ShieldCheck,
                title: "True Midnight Privacy",
                desc: "No one—not even the capsule owner—can peek at messages via browser dev tools or API requests before 00:00:00 IST.",
              },
              {
                icon: Heart,
                title: "Sincere & Unrushed",
                desc: "Up to 5,000 words per letter so friends can write more than a fleeting text—and even sign anonymously if they prefer.",
              },
              {
                icon: MailOpen,
                title: "Yours to Keep Forever",
                desc: "Messages never vanish after reading. Open individual envelopes, browse all letters together, or download a keepsake PDF.",
              },
            ].map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="glass-card rounded-3xl p-7">
                  <Icon className="mb-4 h-6 w-6 text-[#E9C98B]" />
                  <h3 className="font-serif-display text-xl text-[#FFF9F0]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#D9C8FF]/80">
                    {pillar.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. Final CTA */}
        <section className="mx-auto max-w-4xl px-4 pt-8 pb-24 text-center sm:px-6">
          <div className="glass-card gold-shimmer-border rounded-3xl px-6 py-12 sm:px-12 sm:py-16">
            <h2 className="font-serif-display text-3xl text-[#FFF9F0] sm:text-4xl">
              Give someone a memory they&apos;ll open in 2027.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#D9C8FF]/80 sm:text-base">
              Start your collection in seconds and watch the sealed envelopes
              gather before the clock strikes midnight.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-7 inline-flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#E9C98B] to-[#d4ad67] px-8 py-4 text-base font-semibold text-[#101426] shadow-[0_12px_36px_rgba(233,201,139,0.28)] transition hover:scale-[1.02] cursor-pointer"
            >
              Create Your Time Capsule
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#FFF9F0]/8 py-8 text-center text-xs text-[#D9C8FF]/55">
        Midnight 2027 · Synchronized unlock on January 1, 2027 at 00:00:00 IST
      </footer>

      <CreateCapsuleModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
}
