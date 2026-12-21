import type { Metadata, Viewport } from "next";
import { Literata, Nunito_Sans } from "next/font/google";
import { PwaRegister } from "@/components/PwaRegister";
import { Shell } from "@/components/Shell";
import "./globals.css";

const nunito = Nunito_Sans({
  variable: "--font-nunito",
  subsets: ["latin"],
});

const literata = Literata({
  variable: "--font-literata",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Doug",
  description: "Tes espaces, tes objectifs, ton bilan du jour.",
  applicationName: "Doug",
  appleWebApp: { capable: true, title: "Doug", statusBarStyle: "default" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#1d4a3c",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fr">
      <body className={`${nunito.variable} ${literata.variable} antialiased`}>
        <PwaRegister />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
