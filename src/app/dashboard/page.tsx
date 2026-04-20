"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Sparkles,
  FileText,
  Image,
  Music,
  Coins,
  CreditCard,
  TrendingUp,
  Clock,
  ArrowRight,
  BarChart3,
  Zap,
  Crown,
  Eye,
  MoreHorizontal,
  RefreshCw,
  Download,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

// ─── Types ───────────────────────────────────────────────────

interface Generation {
  id: string;
  type: "TEXT" | "IMAGE" | "AUDIO";
  prompt: string;
  status: "COMPLETED" | "PROCESSING" | "FAILED" | "PENDING";
  output: string | null;
  totalTokens: number;
  costUsd: number;
  createdAt: string;
}

interface DashboardStats {
  totalGenerations: number;
  totalTokensUsed: number;
  totalCostUsd: number;
  subscriptionPlan: string;
  subscriptionStatus: string;
  monthlyGenerationLimit: number;
  currentGenerationCount: number;
}

// ─── Mock Data ───────────────────────────────────────────────

const mockStats: DashboardStats = {
  totalGenerations: 1247,
  totalTokensUsed: 3_456_789,
  totalCostUsd: 89.42,
  subscriptionPlan: "PRO",
  subscriptionStatus: "ACTIVE",
  monthlyGenerationLimit: -1, // unlimited
  currentGenerationCount: 234,
};

const mockGenerations: Generation[] = [
  {
    id: "gen-001",
    type: "TEXT",
    prompt: "Rédiger un article de blog sur les tendances IA 2024",
    status: "COMPLETED",
    output:
      "L'intelligence artificielle continue de révolutionner notre façon de travailler et de créer. En 2024, les principales tendances incluent...",
    totalTokens: 1847,
    costUsd: 0.028,
    createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
  },
  {
    id: "gen-002",
    type: "IMAGE",
    prompt: "Un paysage cyberpunk futuriste avec néons et pluie",
    status: "COMPLETED",
    output: null,
    totalTokens: 0,
    costUsd: 0.04,
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: "gen-003",
    type: "AUDIO",
    prompt: "Synthèse vocale du paragraphe d'introduction",
    status: "COMPLETED",
    output: null,
    totalTokens: 423,
    costUsd: 0.015,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    id: "gen-004",
    type: "TEXT",
    prompt: "Générer un script vidéo YouTube sur le machine learning",
    status: "COMPLETED",
    output:
      "Bienvenue dans cette vidéo exceptionnelle sur le machine learning ! Aujourd'hui, nous allons explorer...",
    totalTokens: 3291,
    costUsd: 0.049,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
  },
  {
    id: "gen-005",
    type: "IMAGE",
    prompt: "Logo minimaliste pour une startup tech nommée DataSphere",
    status: "COMPLETED",
    output: null,
    totalTokens: 0,
    costUsd: 0.04,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    id: "gen-006",
    type: "TEXT",
    prompt: "Analyser les performances du marché SaaS Q3 2024",
    status: "PROCESSING",
    output: null,
    totalTokens: 0,
    costUsd: 0,
    createdAt: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
  },
];

// ─── Usage Chart Placeholder ─────────────────────────────────

const weeklyUsage = [
  { day: "Lun", generations: 23, tokens: 145000 },
  { day: "Mar", generations: 31, tokens: 198000 },
  { day: "Mer", generations: 18, tokens: 112000 },
  { day: "Jeu", generations: 42, tokens: 267000 },
  { day: "Ven", generations: 38, tokens: 234000 },
  { day: "Sam", generations: 12, tokens: 78000 },
  { day: "Dim", generations: 8, tokens: 52000 },
];

const maxGenerations = Math.max(...weeklyUsage.map((d) => d.generations));

// ─── Helper Components ───────────────────────────────────────

function StatCard({
  icon: Icon,
  label,
  value,
  subValue,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  subValue?: string;
  color: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            {value}
          </p>
          {subValue && (
            <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">
              {subValue}
            </p>
          )}
        </div>
        <div
          className={`rounded-xl bg-gradient-to-br ${color} p-3 shadow-lg`}
        >
          <Icon className="h-6 w-6 text-white" />
        </div>
      </div>
    </motion.div>
  );
}

function GenerationTypeIcon({ type }: { type: string }) {
  switch (type) {
    case "TEXT":
      return <FileText className="h-4 w-4 text-blue-500" />;
    case "IMAGE":
      return <Image className="h-4 w-4 text-purple-500" />;
    case "AUDIO":
      return <Music className="h-4 w-4 text-orange-500" />;
    default:
      return <Sparkles className="h-4 w-4 text-gray-400" />;
  }
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    COMPLETED:
      "bg-green-50 text-green-700 dark:bg-green-950/50 dark:text-green-400",
    PROCESSING:
      "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400",
    FAILED:
      "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400",
    PENDING:
      "bg-gray-50 text-gray-700 dark:bg-gray-800 dark:text-gray-400",
  };

  const labels: Record<string, string> = {
    COMPLETED: "Terminé",
    PROCESSING: "En cours",
    FAILED: "Échoué",
    PENDING: "En attente",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${styles[status] || styles.PENDING}`}
    >
      {status === "PROCESSING" && (
        <RefreshCw className="mr-1 h-3 w-3 animate-spin" />
      )}
      {labels[status] || status}
    </span>
  );
}

// ─── Dashboard Page ──────────────────────────────────────────

export default function DashboardPage() {
  const [stats] = useState<DashboardStats>(mockStats);
  const [generations] = useState<Generation[]>(mockGenerations);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-violet-600" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                Tableau de Bord
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Vue d&apos;ensemble de votre activité GenAI Studio
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/generate"
              className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-500/25 transition-all hover:shadow-xl hover:shadow-violet-500/30"
            >
              <Sparkles className="h-4 w-4" />
              Nouvelle génération
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Stats Grid */}
        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={BarChart3}
            label="Total Générations"
            value={stats.totalGenerations.toLocaleString("fr-FR")}
            subValue={`Ce mois: ${stats.currentGenerationCount.toLocaleString("fr-FR")}`}
            color="from-violet-500 to-indigo-500"
          />
          <StatCard
            icon={Coins}
            label="Tokens Utilisés"
            value={`${(stats.totalTokensUsed / 1_000_000).toFixed(1)}M`}
            subValue="Tous temps"
            color="from-blue-500 to-cyan-500"
          />
          <StatCard
            icon={CreditCard}
            label="Abonnement"
            value={stats.subscriptionPlan}
            subValue={
              stats.subscriptionStatus === "ACTIVE"
                ? "Actif ✓"
                : stats.subscriptionStatus
            }
            color="from-green-500 to-emerald-500"
          />
          <StatCard
            icon={TrendingUp}
            label="Coût Total"
            value={`$${stats.totalCostUsd.toFixed(2)}`}
            subValue="Ce mois"
            color="from-amber-500 to-orange-500"
          />
        </div>

        {/* Usage Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-8 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Activité Hebdomadaire
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Générations et consommation de tokens
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 dark:bg-green-950/50 dark:text-green-400">
              <TrendingUp className="h-3 w-3" />
              +12% vs semaine dernière
            </span>
          </div>

          {/* Simple bar chart */}
          <div className="flex items-end justify-between gap-2" style={{ height: "200px" }}>
            {weeklyUsage.map((day) => (
              <div key={day.day} className="flex flex-1 flex-col items-center gap-2">
                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                  {day.generations}
                </span>
                <div
                  className="w-full rounded-t-lg bg-gradient-to-t from-violet-600 to-indigo-500 transition-all hover:from-violet-500 hover:to-indigo-400"
                  style={{
                    height: `${(day.generations / maxGenerations) * 160}px`,
                    minHeight: "8px",
                  }}
                />
                <span className="text-xs text-gray-400 dark:text-gray-500">
                  {day.day}
                </span>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Recent Generations */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
        >
          <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-gray-800">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Générations Récentes
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Vos dernières créations
              </p>
            </div>
            <button className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300">
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </div>

          <div className="divide-y divide-gray-200 dark:divide-gray-800">
            {generations.map((gen) => (
              <div
                key={gen.id}
                className="flex items-center gap-4 px-6 py-4 transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50"
              >
                {/* Type icon */}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 dark:bg-gray-800">
                  <GenerationTypeIcon type={gen.type} />
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium text-gray-900 dark:text-white">
                      {gen.prompt}
                    </p>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {formatDistanceToNow(new Date(gen.createdAt), {
                        addSuffix: true,
                        locale: fr,
                      })}
                    </span>
                    {gen.totalTokens > 0 && (
                      <span>{gen.totalTokens.toLocaleString("fr-FR")} tokens</span>
                    )}
                    {gen.costUsd > 0 && (
                      <span>${gen.costUsd.toFixed(3)}</span>
                    )}
                  </div>
                </div>

                {/* Status */}
                <StatusBadge status={gen.status} />

                {/* Actions */}
                <div className="flex items-center gap-1">
                  {gen.status === "COMPLETED" && (
                    <>
                      <button
                        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300"
                        title="Voir"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-300"
                        title="Télécharger"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* View all */}
          <div className="border-t border-gray-200 p-4 text-center dark:border-gray-800">
            <Link
              href="/generate"
              className="inline-flex items-center gap-1 text-sm font-medium text-violet-600 hover:text-violet-800 dark:text-violet-400 dark:hover:text-violet-300"
            >
              Voir toutes les générations
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
