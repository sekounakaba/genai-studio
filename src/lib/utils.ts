import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

// ─── Utility Functions ──────────────────────────────────────────────────
// Shared utility functions for GenAI Studio.
// © 2024 Sekouna KABA - DataSphere Innovation

// ─── Class Name Merge ───────────────────────────────────────────────────

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// ─── Formatting ─────────────────────────────────────────────────────────

export function formatDate(date: Date | string, locale = "fr-FR"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string, locale = "fr-FR"): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSeconds < 60) return "a l'instant";
  if (diffMinutes < 60) return `il y a ${diffMinutes} min`;
  if (diffHours < 24) return `il y a ${diffHours}h`;
  if (diffDays < 7) return `il y a ${diffDays}j`;
  return formatDate(d);
}

export function formatCurrency(amount: number, currency = "EUR", locale = "fr-FR"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount);
}

export function formatNumber(num: number, locale = "fr-FR"): string {
  return new Intl.NumberFormat(locale).format(num);
}

// ─── Token Estimation ──────────────────────────────────────────────────

export function estimateTokens(text: string): number {
  // Rough estimate: ~4 characters per token for English, ~2.5 for French
  return Math.ceil(text.length / 3.5);
}

export function estimateCost(
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const costs: Record<string, { input: number; output: number }> = {
    "gpt-4-turbo": { input: 0.00001, output: 0.00003 },
    "gpt-4": { input: 0.00003, output: 0.00006 },
    "gpt-3.5-turbo": { input: 0.0000005, output: 0.0000015 },
    "claude-3-opus": { input: 0.000015, output: 0.000075 },
    "claude-3-sonnet": { input: 0.000003, output: 0.000015 },
    "claude-3-haiku": { input: 0.00000025, output: 0.00000125 },
  };

  const modelCosts = costs[model];
  if (!modelCosts) return 0;
  return inputTokens * modelCosts.input + outputTokens * modelCosts.output;
}

// ─── String Utils ───────────────────────────────────────────────────────

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length).trim() + "...";
}

export function slugify(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ─── File Size Utils ────────────────────────────────────────────────────

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

// ─── Debounce ───────────────────────────────────────────────────────────

export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout;
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), delay);
  };
}

// ─── Random ID ──────────────────────────────────────────────────────────

export function generateId(prefix = ""): string {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}${timestamp}${random}`;
}
