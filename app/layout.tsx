import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Inventory Intelligence Assistant",
  description: "A RAG and multi-agent inventory intelligence project by Anju Vigil.",
  openGraph: { title: "AI Inventory Intelligence Assistant", description: "RAG retrieval, specialist agents, grounded answers.", images: ["/og.png"] },
  twitter: { card: "summary_large_image", title: "AI Inventory Intelligence Assistant", description: "RAG retrieval, specialist agents, grounded answers.", images: ["/og.png"] },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
