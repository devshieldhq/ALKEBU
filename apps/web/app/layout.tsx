import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  icons: { icon: "/brand/alkebu-mark.svg", shortcut: "/brand/alkebu-mark.svg" },
  title: "ALKEBU — Commerce Without Borders",
  description: "Discover, order, and pay through conversations. Commerce without borders.",
  openGraph: {
    title: "ALKEBU — Commerce Without Borders",
    description: "Conversational commerce with Fiber-powered payments.",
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
