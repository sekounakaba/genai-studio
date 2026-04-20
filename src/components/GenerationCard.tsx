"use client";

import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  FileText,
  Image,
  Music,
  Download,
  Bookmark,
  BookmarkCheck,
  Share2,
  Copy,
  Check,
  ExternalLink,
  MoreHorizontal,
  Trash2,
  RotateCcw,
  Sparkles,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────

interface GenerationCardProps {
  id: string;
  type: "TEXT" | "IMAGE" | "AUDIO";
  prompt: string;
  output?: string | null;
  outputUrl?: string | null;
  status: "COMPLETED" | "PROCESSING" | "FAILED" | "PENDING";
  totalTokens: number;
  costUsd: number;
  model: string;
  createdAt: string;
  isFavorited?: boolean;
  onFavorite?: (id: string) => void;
  onDelete?: (id: string) => void;
  onRegenerate?: (id: string) => void;
  onClick?: (id: string) => void;
  showActions?: boolean;
}

// ─── Type-specific Icons & Colors ────────────────────────────

const TYPE_CONFIG = {
  TEXT: {
    icon: FileText,
    color: "text-blue-500",
    bg: "bg-blue-50 dark:bg-blue-950/30",
    border: "border-blue-200 dark:border-blue-800",
    label: "Texte",
  },
  IMAGE: {
    icon: Image,
    color: "text-purple-500",
    bg: "bg-purple-50 dark:bg-purple-950/30",
    border: "border-purple-200 dark:border-purple-800",
    label: "Image",
  },
  AUDIO: {
    icon: Music,
    color: "text-orange-500",
    bg: "bg-orange-50 dark:bg-orange-950/30",
    border: "border-orange-200 dark:border-orange-800",
    label: "Audio",
  },
};

// ─── Status Badge ────────────────────────────────────────────

function StatusIndicator({ status }: { status: string }) {
  const config: Record<string, { label: string; color: string; pulse?: boolean }> = {
    COMPLETED: {
      label: "Terminé",
      color:
        "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    },
    PROCESSING: {
      label: "En cours",
      color:
        "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
      pulse: true,
    },
    FAILED: {
      label: "Échoué",
      color: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
    },
    PENDING: {
      label: "En attente",
      color:
        "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
    },
  };

  const { label, color, pulse } = config[status] || config.PENDING;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${color}`}
    >
      {pulse && (
        <span className="relative flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-amber-500" />
        </span>
      )}
      {label}
    </span>
  );
}

// ─── Component ───────────────────────────────────────────────

export default function GenerationCard({
  id,
  type,
  prompt,
  output,
  outputUrl,
  status,
  totalTokens,
  costUsd,
  model,
  createdAt,
  isFavorited = false,
  onFavorite,
  onDelete,
  onRegenerate,
  onClick,
  showActions = true,
}: GenerationCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [copied, setCopied] = useState(false);

  const typeConfig = TYPE_CONFIG[type];
  const TypeIcon = typeConfig.icon;

  // ─── Handlers ──────────────────────────────────────────────

  const handleCopy = useCallback(async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = output;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [output]);

  const handleDownload = useCallback(() => {
    if (type === "IMAGE" && outputUrl) {
      const link = document.createElement("a");
      link.href = outputUrl;
      link.download = `genai-${id}-${Date.now()}.png`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
    } else if (type === "TEXT" && output) {
      const blob = new Blob([output], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `genai-${id}-${Date.now()}.md`;
      link.click();
      URL.revokeObjectURL(url);
    } else if (type === "AUDIO" && outputUrl) {
      const link = document.createElement("a");
      link.href = outputUrl;
      link.download = `genai-${id}-${Date.now()}.mp3`;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
    }
  }, [type, output, outputUrl, id]);

  const handleShare = useCallback(async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `GenAI Studio — ${typeConfig.label}`,
          text: prompt.slice(0, 200),
          url: window.location.href,
        });
      } catch {
        // User cancelled share
      }
    } else {
      await navigator.clipboard.writeText(window.location.href);
    }
  }, [prompt, typeConfig.label]);

  // ─── Render ────────────────────────────────────────────────

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -2 }}
      className={`group relative overflow-hidden rounded-xl border border-gray-200 bg-white transition-all hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 ${
        status === "PROCESSING"
          ? "border-amber-200 dark:border-amber-800"
          : status === "FAILED"
          ? "border-red-200 dark:border-red-800"
          : ""
      }`}
    >
      {/* Clickable area */}
      <div
        className="cursor-pointer"
        onClick={() => onClick?.(id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") onClick?.(id);
        }}
        role="button"
        tabIndex={0}
      >
        {/* Card header with type badge */}
        <div className="flex items-start justify-between p-4 pb-2">
          <div className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${typeConfig.bg}`}
            >
              <TypeIcon className={`h-4 w-4 ${typeConfig.color}`} />
            </div>
            <div>
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                {typeConfig.label}
              </span>
              <div className="flex items-center gap-2">
                <StatusIndicator status={status} />
              </div>
            </div>
          </div>

          {/* Time */}
          <span className="text-[11px] text-gray-400 dark:text-gray-500">
            {formatDistanceToNow(new Date(createdAt), {
              addSuffix: true,
              locale: fr,
            })}
          </span>
        </div>

        {/* Content area */}
        <div className="px-4 pb-3">
          {/* Prompt */}
          <p className="mb-2 line-clamp-2 text-sm font-medium text-gray-900 dark:text-white">
            {prompt}
          </p>

          {/* Preview */}
          {type === "IMAGE" && outputUrl && (
            <div className="mb-3 overflow-hidden rounded-lg border border-gray-100 dark:border-gray-800">
              <img
                src={outputUrl}
                alt={prompt}
                className="h-40 w-full object-cover transition-transform group-hover:scale-105"
                loading="lazy"
              />
            </div>
          )}

          {type === "AUDIO" && outputUrl && (
            <div className="mb-3 flex items-center gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-800/50">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${typeConfig.bg}`}
              >
                <Music className={`h-4 w-4 ${typeConfig.color}`} />
              </div>
              <audio
                controls
                src={outputUrl}
                className="h-8 w-full"
                preload="metadata"
              />
            </div>
          )}

          {type === "TEXT" && output && (
            <p className="mb-3 line-clamp-3 text-xs leading-relaxed text-gray-600 dark:text-gray-400">
              {output}
            </p>
          )}

          {/* Meta info */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-400 dark:text-gray-500">
            <span className="flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              {model}
            </span>
            {totalTokens > 0 && (
              <span>{totalTokens.toLocaleString("fr-FR")} tokens</span>
            )}
            {costUsd > 0 && <span>${costUsd.toFixed(4)}</span>}
          </div>
        </div>
      </div>

      {/* Actions */}
      {showActions && status === "COMPLETED" && (
        <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2.5 dark:border-gray-800">
          <div className="flex items-center gap-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                handleDownload();
              }}
              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300"
              title="Télécharger"
            >
              <Download className="h-4 w-4" />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleCopy();
              }}
              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300"
              title={copied ? "Copié !" : "Copier"}
            >
              {copied ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onFavorite?.(id);
              }}
              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300"
              title={isFavorited ? "Retirer des favoris" : "Ajouter aux favoris"}
            >
              {isFavorited ? (
                <BookmarkCheck className="h-4 w-4 text-amber-500" />
              ) : (
                <Bookmark className="h-4 w-4" />
              )}
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                handleShare();
              }}
              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300"
              title="Partager"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>

          {/* More menu */}
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
              }}
              className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {showMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowMenu(false);
                  }}
                />
                <div className="absolute bottom-full right-0 z-20 mb-1 w-40 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg dark:border-gray-700 dark:bg-gray-800">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRegenerate?.(id);
                      setShowMenu(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Régénérer
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onClick?.(id);
                      setShowMenu(false);
                    }}
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Voir en détail
                  </button>
                  {onDelete && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(id);
                        setShowMenu(false);
                      }}
                      className="flex w-full items-center gap-2 border-t border-gray-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:border-gray-700 dark:text-red-400 dark:hover:bg-red-950/30"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Supprimer
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
