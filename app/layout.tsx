import type { Metadata, Viewport } from "next";
import Nav from "./nav";
import { listPieces } from "@/lib/store";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vivian's Closet",
  description: "A personal closet.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Nav toReview={(await listPieces()).filter((p) => p.status === "review").length} />
        {children}
      </body>
    </html>
  );
}
