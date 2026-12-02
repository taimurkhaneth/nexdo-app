import type { Metadata, Viewport } from "next";
import { Poppins, Oswald, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";

const poppins = Poppins({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-sans" });
const oswald = Oswald({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-display" });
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
    <html lang="en" className={`${poppins.variable} ${oswald.variable} ${urdu.variable}`}>
      <body>{children}</body>
    </html>
  );
}
