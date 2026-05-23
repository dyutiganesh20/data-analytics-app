import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Data Analytics Studio",
  description: "AI-powered data analytics, standardization, and mapping",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
