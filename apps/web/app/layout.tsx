import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  icons: { icon: "/brand/alkebu-mark.svg", shortcut: "/brand/alkebu-mark.svg" },
  title: "ALKEBU — Browser Marketplace Demo",
  description: "Explore ALKEBU as a buyer or merchant in an interactive browser marketplace demo.",
  openGraph: {
    title: "ALKEBU — Commerce Without Borders",
    description: "A browser-based marketplace simulation for products, services and rides. No real orders or payments.",
    images: ["/brand/alkebu-logo-dark.svg"],
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
