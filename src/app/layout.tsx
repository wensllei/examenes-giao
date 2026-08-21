import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ToastProvider } from "@/components/toast/toast-context";
import { Toaster } from "@/components/toast/toaster";
import { ConfirmDialogProvider } from "@/components/confirm-dialog/confirm-dialog-context";
import { ConfirmDialogHost } from "@/components/confirm-dialog/confirm-dialog-host";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sistema de Exámenes | INACIEP",
  description: "Plataforma de exámenes de certificación de INACIEP.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ToastProvider>
          <ConfirmDialogProvider>
            {children}
            <Toaster />
            <ConfirmDialogHost />
          </ConfirmDialogProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
