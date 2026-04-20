import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

import { SessionProvider } from "@/components/providers/SessionProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { QueryProvider } from "@/components/providers/QueryProvider";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "GenAI Studio — SaaS IA Multi-Modale",
    template: "%s | GenAI Studio",
  },
  description:
    "Plateforme SaaS de génération IA multi-modale — Texte, Image & Audio. Powered by GPT-4o, Claude 3, DALL-E 3.",
  keywords: [
    "AI",
    "GPT-4",
    "Claude",
    "DALL-E",
    "text generation",
    "image generation",
    "audio generation",
    "SaaS",
    "multi-modal AI",
    "GenAI Studio",
    "DataSphere Innovation",
  ],
  authors: [{ name: "Sekouna KABA", url: "https://datasphereinnovation.fr" }],
  creator: "Sekouna KABA",
  publisher: "DataSphere Innovation",
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: "https://genai.datasphereinnovation.fr",
    siteName: "GenAI Studio",
    title: "GenAI Studio — SaaS IA Multi-Modale",
    description:
      "Plateforme SaaS de génération IA multi-modale — Texte, Image & Audio.",
  },
  twitter: {
    card: "summary_large_image",
    title: "GenAI Studio — SaaS IA Multi-Modale",
    description:
      "Plateforme SaaS de génération IA multi-modale — Texte, Image & Audio.",
    creator: "@datasphere_fr",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <SessionProvider>
          <QueryProvider>
            <ThemeProvider
              attribute="class"
              defaultTheme="system"
              enableSystem
              disableTransitionOnChange={false}
            >
              <ToastProvider />
              <div className="relative flex min-h-screen flex-col">
                {/* Skip to content link for accessibility */}
                <a
                  href="#main-content"
                  className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:px-4 focus:py-2 focus:text-black"
                >
                  Aller au contenu principal
                </a>
                <main id="main-content" className="flex-1">
                  {children}
                </main>
                <footer className="border-t border-gray-200 bg-white py-8 dark:border-gray-800 dark:bg-gray-950">
                  <div className="mx-auto max-w-7xl px-4 text-center text-sm text-gray-500 sm:px-6 lg:px-8">
                    <p>
                      &copy; {new Date().getFullYear()}{" "}
                      <strong>GenAI Studio</strong> — Par{" "}
                      <a
                        href="https://datasphereinnovation.fr"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-violet-600 hover:text-violet-800 dark:text-violet-400 dark:hover:text-violet-300"
                      >
                        Sekouna KABA
                      </a>{" "}
                      — DataSphere Innovation
                    </p>
                  </div>
                </footer>
              </div>
            </ThemeProvider>
          </QueryProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
