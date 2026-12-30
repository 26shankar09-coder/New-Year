import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import { StarfieldBackground } from "@/components/StarfieldBackground";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Midnight 2027 — A New Year Message Time Capsule",
  description:
    "Some words are meant to be read at midnight. Create your personal New Year 2027 time capsule, collect heartfelt notes from friends, and unlock them together on January 1, 2027.",
  openGraph: {
    title: "Midnight 2027 — A New Year Message Time Capsule",
    description:
      "Create your personal New Year 2027 time capsule and let your favourite people leave you words to carry into 2027.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${playfair.variable}`}>
      <body className="relative min-h-screen antialiased selection:bg-[#E9C98B]/30 selection:text-[#FFF9F0]">
        <StarfieldBackground />
        <div className="relative z-10 flex min-h-screen flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
