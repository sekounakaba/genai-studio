"use client";

import { ThemeProvider } from "next-themes";
import { ToastProvider } from "sonner";
import { SessionProvider } from "next-auth/react";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        disableTransitionOnChange
      >
        <ToastProvider
          position="top-right"
          toastOptions={{
            classNames: {
              toast:
                "bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100 border border-surface-200 dark:border-surface-700 shadow-lg",
              title: "font-semibold text-sm",
              description: "text-sm text-surface-600 dark:text-surface-400",
            },
          }}
        />
        {children}
      </ThemeProvider>
    </SessionProvider>
  );
}
