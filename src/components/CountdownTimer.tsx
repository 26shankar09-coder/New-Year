"use client";

import { useEffect, useRef, useState } from "react";
import { UNLOCK_TIMESTAMP_MS } from "@/lib/constants";

interface CountdownTimerProps {
  initialServerNowMs: number;
  unlockAtMs?: number;
  onUnlockReached?: () => void;
  compact?: boolean;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  unlocked: boolean;
}

function computeParts(remainingMs: number): TimeParts {
  if (remainingMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, unlocked: true };
  }
  const totalSeconds = Math.floor(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { days, hours, minutes, seconds, unlocked: false };
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function CountdownTimer({
  initialServerNowMs,
  unlockAtMs = UNLOCK_TIMESTAMP_MS,
  onUnlockReached,
  compact = false,
}: CountdownTimerProps) {
  // Offset = serverNow - clientPerfNow so device clock drift cannot break countdown
  const offsetRef = useRef<number>(initialServerNowMs - Date.now());
  const unlockFiredRef = useRef<boolean>(initialServerNowMs >= unlockAtMs);

  const [parts, setParts] = useState<TimeParts>(() =>
    computeParts(unlockAtMs - initialServerNowMs)
  );

  useEffect(() => {
    // Sync once with /api/time on mount to guarantee fresh server authority
    let cancelled = false;
    fetch("/api/time", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.serverNowMs === "number") {
          offsetRef.current = data.serverNowMs - Date.now();
          const remaining = unlockAtMs - (Date.now() + offsetRef.current);
          const next = computeParts(remaining);
          setParts(next);
          if (next.unlocked && !unlockFiredRef.current) {
            unlockFiredRef.current = true;
            onUnlockReached?.();
          }
        }
      })
      .catch(() => {
        // Keep initial SSR server offset if transient network error occurs
      });

    const timer = setInterval(() => {
      const serverNow = Date.now() + offsetRef.current;
      const remaining = unlockAtMs - serverNow;
      const next = computeParts(remaining);
      setParts(next);
      if (next.unlocked && !unlockFiredRef.current) {
        unlockFiredRef.current = true;
        onUnlockReached?.();
      }
    }, 1000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [unlockAtMs, onUnlockReached]);

  const units = [
    { label: "Days", value: pad2(parts.days) },
    { label: "Hours", value: pad2(parts.hours) },
    { label: "Minutes", value: pad2(parts.minutes) },
    { label: "Seconds", value: pad2(parts.seconds) },
  ];

  return (
    <div className="flex flex-col items-center">
      <div
        className={`grid grid-cols-4 ${
          compact ? "gap-2 sm:gap-3" : "gap-2.5 sm:gap-4"
        }`}
      >
        {units.map((unit) => (
          <div
            key={unit.label}
            className={`glass-card flex flex-col items-center justify-center rounded-2xl ${
              compact
                ? "min-w-[64px] px-2.5 py-2.5 sm:min-w-[76px] sm:px-3.5 sm:py-3"
                : "min-w-[70px] px-3 py-3.5 sm:min-w-[96px] sm:px-5 sm:py-5"
            }`}
          >
            <span
              className={`font-serif-display tabular-nums tracking-tight text-[#FFF9F0] ${
                compact
                  ? "text-2xl sm:text-3xl"
                  : "text-3xl sm:text-5xl"
              }`}
            >
              {unit.value}
            </span>
            <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-[#D9C8FF]/75 sm:text-xs">
              {unit.label}
            </span>
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs tracking-wide text-[#E9C98B]/85 sm:text-sm">
        {parts.unlocked
          ? "Midnight has arrived · January 1, 2027 (IST)"
          : "Unlocks globally on January 1, 2027 · 00:00:00 IST"}
      </p>
    </div>
  );
}
