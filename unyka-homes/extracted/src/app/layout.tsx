import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "UNYKA | Casas Modulares de Contenedor | Vivienda Premium desde 9.999€",
  description: "Casas modulares premium fabricadas con contenedores marítimos. Diseño nórdico, construcción automatizada con robots, configurador 3D. Desde 9.999€ el módulo.",
  keywords: ["casas contenedor", "vivienda modular", "tiny house", "prefab", "contenedor marítimo", "UNYKA", "casas baratas", "arquitectura sostenible"],
  authors: [{ name: "UNYKA Haus" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "UNYKA - Casas Modulares Premium",
    description: "Tu hogar modular desde 9.999€. Diseña tu casa con nuestro configurador 3D.",
    url: "https://unykahaus.com",
    siteName: "UNYKA",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "UNYKA - Casas Modulares de Contenedor",
    description: "Vivienda premium modular desde 9.999€",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
