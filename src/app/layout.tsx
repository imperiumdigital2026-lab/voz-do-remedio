import type { Metadata, Viewport } from "next";
import Alarme from "@/components/Alarme";
import "./globals.css";

export const metadata: Metadata = {
  title: "Voz do Remédio",
  description: "Lembrete de remédios com fotos e voz para idosos e família.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#fffbeb",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen text-2xl">
        {children}
        <Alarme />
      </body>
    </html>
  );
}
