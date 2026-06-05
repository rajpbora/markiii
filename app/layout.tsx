import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono, IBM_Plex_Serif } from "next/font/google";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ThemeToggleDock } from "@/components/theme/ThemeToggleDock";
import "./styles/tokens.css";
import "./globals.css";

// IBM Plex in three roles (design-guidelines §4). next/font self-hosts + exposes
// CSS variables consumed by tailwind.config.ts and the type-scale utilities.
const plexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plex-sans",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
  fallback: ["ui-monospace", "monospace"],
});

const plexSerif = IBM_Plex_Serif({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-serif",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  title: "QualForge — Equipment Qualification Copilot",
  description:
    "From brochure to validation binder: draft the qualification document set (URS, IQ, OQ, PQ, RTM, VSR) in dependency order and route it for sign-off like a DocuSign envelope.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${plexSans.variable} ${plexMono.variable} ${plexSerif.variable}`}
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider>
          {children}
          <ThemeToggleDock />
        </ThemeProvider>
      </body>
    </html>
  );
}
