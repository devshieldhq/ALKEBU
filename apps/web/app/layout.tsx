import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ALKEBU — Commerce Without Borders",
  description: "Discover, order, and pay through conversations. Commerce without borders.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
