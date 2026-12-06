import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { AuthProvider } from "@/context/auth-context";
import { SettingsProvider } from "@/context/settings-context";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://kmates.vercel.app"
  ),
  title: {
    absolute: "KMates",
  },
  applicationName: "KMates",
  description:
    "Play 30 tabletop board, party & visual trivia games online with 4-letter room codes or locally on one shared screen.",
  openGraph: {
    title: "KMates",
    description:
      "Instant multiplayer tabletop board & party games online across devices or locally on one shared screen.",
    siteName: "KMates",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "KMates",
    description:
      "Instant multiplayer tabletop board & party games online across devices or locally on one shared screen.",
  },
  appleWebApp: {
    capable: true,
    title: "KMates",
    statusBarStyle: "black-translucent",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0D0F14",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="tabletop-bg font-sans text-ink-primary antialiased selection:bg-brass/30 selection:text-ink-primary">
        <SettingsProvider>
          <AuthProvider>{children}</AuthProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
