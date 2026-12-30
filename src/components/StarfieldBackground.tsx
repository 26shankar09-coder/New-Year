import React from "react";

// Deterministic subtle star positions so SSR and hydration match 100%
const STARS = Array.from({ length: 48 }, (_, i) => {
  const left = ((i * 37 + 13) % 97) + 1.5;
  const top = ((i * 53 + 7) % 94) + 2;
  const size = i % 7 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5;
  const duration = 3.2 + (i % 5) * 1.1;
  const delay = (i % 6) * 0.7;
  const isGold = i % 4 === 0;
  return { id: i, left, top, size, duration, delay, isGold };
});

export function StarfieldBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Ambient nebula glows */}
      <div className="absolute -top-40 left-1/2 h-[540px] w-[780px] -translate-x-1/2 rounded-full bg-[#292044]/55 blur-[130px]" />
      <div className="absolute bottom-[-180px] right-[-100px] h-[420px] w-[420px] rounded-full bg-[#E9C98B]/8 blur-[140px]" />
      <div className="absolute top-1/2 left-[-140px] h-[360px] w-[360px] rounded-full bg-[#D9C8FF]/8 blur-[130px]" />

      {/* Subtle stars */}
      {STARS.map((star) => (
        <span
          key={star.id}
          className="star-twinkle absolute rounded-full"
          style={
            {
              left: `${star.left}%`,
              top: `${star.top}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.isGold ? "#E9C98B" : "#D9C8FF",
              boxShadow: star.isGold
                ? "0 0 8px rgba(233, 201, 139, 0.75)"
                : "0 0 6px rgba(217, 200, 255, 0.6)",
              "--twinkle-duration": `${star.duration}s`,
              "--twinkle-delay": `${star.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
