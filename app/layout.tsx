import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Hanken_Grotesk, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

// Display: Bricolage Grotesque (characterful, condensed at heavy weights, echoes the bold NEXDO wordmark).
// Text: Hanken Grotesk (clear at small sizes on low-end phones).
const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-display" });
const sans = Hanken_Grotesk({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans" });
const urdu = Noto_Nastaliq_Urdu({ subsets: ["arabic"], weight: ["500", "700"], variable: "--font-urdu" });

export const metadata: Metadata = {
  title: "NEXDO | You Click, We Deliver",
  description: "Groceries, fresh food, medicines and daily essentials delivered to your door in Dir. Order on WhatsApp.",
};

export const viewport: Viewport = {
  themeColor: "#00989D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${urdu.variable}`}>
      <body>{children}</body>
    </html>
  );
}
