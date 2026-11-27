import type { Metadata } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import "./tokens.css";
import "./globals.css";

const sans = Manrope({ subsets: ["latin"], variable: "--f-sans", display: "swap" });
const serif = Playfair_Display({ subsets: ["latin"], variable: "--f-serif", weight: ["400", "500", "600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: "Daawat — catering quotes from your Claude",
  description: "Caterers plan menus in Claude. Daawat turns them into priced quotes clients can accept.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`} suppressHydrationWarning>
      <head>
        {/* lets CSS hide scroll-reveal content only when JS will reveal it */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
