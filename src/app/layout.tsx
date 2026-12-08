import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/theme-provider";
import { AlertProvider } from "@/components/alert-context";
import { NotificationPermissionGate } from "@/components/notification-manager";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "COEP Regional — Centro de Operaciones de Emergencias",
  description:
    "Dashboard regional de monitoreo de alertas multi-fuente para la Región de Valparaíso. Integra SENAPRED, CONAF COGRID, SHOA, Directemar, CBV2 Bomberos, Carabineros y radios comunitarias con notificaciones en tiempo real, mapa georreferenciado de catástrofes, fichas de registro de operativo y cumplimiento legal.",
  keywords: [
    "COEP Regional", "SENAPRED", "Viña del Mar", "Valparaíso", "CONAF", "COGRID",
    "SHOA", "Directemar", "Bomberos", "Carabineros", "Registro de Operativo", "Protección Civil",
    "Catástrofes", "Emergencias",
  ],
  authors: [{ name: "Veltrix Integral · Ecosistema Digital 360" }],
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/logo-emergencia.png", type: "image/png", sizes: "1024x1024" },
    ],
    apple: "/logo-emergencia.png",
    shortcut: "/favicon.svg",
  },
  openGraph: {
    title: "COEP Regional",
    description: "Centro de Operaciones de Emergencias — Región de Valparaíso",
    siteName: "COEP Regional",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "COEP Regional",
    description: "Centro de Operaciones de Emergencias — Región de Valparaíso",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-CL" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <AlertProvider>
            {children}
            <NotificationPermissionGate />
          </AlertProvider>
          <Toaster />
          <SonnerToaster position="top-right" />
        </ThemeProvider>
      </body>
    </html>
  );
}
