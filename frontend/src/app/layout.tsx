import type { Metadata } from "next";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Supermarket Sales Analyst",
  description: "Chat with an AI agent to analyze supermarket sales data",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="h-screen w-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
