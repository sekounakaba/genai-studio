"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Sparkles, Crown, Zap } from "lucide-react";

// ─── Types ───────────────────────────────────────────────────

interface PricingPlan {
  id: string;
  name: string;
  price: number; // in cents
  period: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  features: string[];
  highlighted: boolean;
  badge?: string;
  cta: string;
  gradient: string;
  shadowColor: string;
}

// ─── Plans Configuration ─────────────────────────────────────

const plans: PricingPlan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    period: "/mois",
    description: "Découvrez GenAI Studio",
    icon: Zap,
    features: [
      "50 générations par mois",
      "100 000 tokens/mois",
      "Modèles GPT-3.5 & DALL-E 1",
      "5 templates de prompts",
      "Export basique (TXT, PNG)",
      "Support communautaire",
    ],
    highlighted: false,
    cta: "Commencer gratuitement",
    gradient: "from-gray-500 to-gray-600",
    shadowColor: "shadow-gray-500/10",
  },
  {
    id: "pro",
    name: "Pro",
    price: 2900,
    period: "/mois",
    description: "Pour les créateurs actifs",
    icon: Sparkles,
    features: [
      "Générations illimitées",
      "1 000 000 tokens/mois",
      "GPT-4o, Claude 3.5 & DALL-E 3",
      "100+ templates premium",
      "Export tous formats (MD, JSON, SVG...)",
      "Support prioritaire (< 4h)",
      "Génération audio TTS",
      "Accès API complet",
      "Favoris et dossiers",
      "Mode sombre premium",
    ],
    highlighted: true,
    badge: "⭐ Le plus populaire",
    cta: "Essai gratuit 14 jours",
    gradient: "from-violet-600 to-indigo-600",
    shadowColor: "shadow-violet-500/25",
  },
  {
    id: "enterprise",
    name: "Enterprise",
    price: 9900,
    period: "/mois",
    description: "Pour les organisations",
    icon: Crown,
    features: [
      "Tout de Pro, plus :",
      "Tokens illimités",
      "Tous les modèles + Custom fine-tuning",
      "Templates personnalisés IA",
      "Multi-utilisateurs (jusqu'à 10)",
      "Clés API dédiées & rate limits custom",
      "SLA garanti 99.9%",
      "Support dédié 24/7",
      "Facturation personnalisée",
      "Onboarding et formation dédiés",
      "SSO & SAML",
      "Audit logs & compliance RGPD",
    ],
    highlighted: false,
    cta: "Contacter les ventes",
    gradient: "from-amber-500 to-orange-600",
    shadowColor: "shadow-amber-500/10",
  },
];

// ─── Format Price ────────────────────────────────────────────

function formatPrice(cents: number): string {
  if (cents === 0) return "$0";
  return `$${(cents / 100).toFixed(0)}`;
}

// ─── Component ───────────────────────────────────────────────

interface PricingTableProps {
  onSelectPlan?: (planId: string) => void;
  currentPlan?: string;
}

export default function PricingTable({
  onSelectPlan,
  currentPlan,
}: PricingTableProps) {
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "yearly">(
    "monthly"
  );

  const getAdjustedPrice = (cents: number) => {
    if (cents === 0) return cents;
    return billingPeriod === "yearly"
      ? Math.round(cents * 0.8) // 20% discount
      : cents;
  };

  const getPeriodLabel = () => {
    return billingPeriod === "yearly" ? "/mois (facturé annuellement)" : "/mois";
  };

  return (
    <div className="w-full">
      {/* Billing toggle */}
      <div className="mb-8 flex items-center justify-center gap-4">
        <span
          className={`text-sm font-medium ${
            billingPeriod === "monthly"
              ? "text-gray-900 dark:text-white"
              : "text-gray-500 dark:text-gray-400"
          }`}
        >
          Mensuel
        </span>
        <button
          onClick={() =>
            setBillingPeriod(
              billingPeriod === "monthly" ? "yearly" : "monthly"
            )
          }
          className={`relative h-7 w-12 rounded-full transition-colors ${
            billingPeriod === "yearly"
              ? "bg-violet-600"
              : "bg-gray-300 dark:bg-gray-700"
          }`}
          aria-label="Toggle billing period"
        >
          <div
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${
              billingPeriod === "yearly" ? "translate-x-5.5" : "translate-x-0.5"
            }`}
          />
        </button>
        <span
          className={`text-sm font-medium ${
            billingPeriod === "yearly"
              ? "text-gray-900 dark:text-white"
              : "text-gray-500 dark:text-gray-400"
          }`}
        >
          Annuel
          <span className="ml-1.5 inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
            -20%
          </span>
        </span>
      </div>

      {/* Pricing cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        {plans.map((plan, index) => (
          <motion.div
            key={plan.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.1 }}
            className={`relative rounded-2xl border p-8 transition-all ${
              plan.highlighted
                ? `border-violet-300 bg-white shadow-xl ${plan.shadowColor} ring-2 ring-violet-600 dark:border-violet-700 dark:bg-gray-900 dark:ring-violet-500`
                : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
            } ${currentPlan === plan.id ? "ring-2 ring-green-500" : ""}`}
          >
            {/* Badge */}
            {plan.badge && (
              <div className="absolute -top-3 right-6 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-0.5 text-xs font-semibold text-white shadow-lg">
                {plan.badge}
              </div>
            )}

            {/* Current plan indicator */}
            {currentPlan === plan.id && (
              <div className="absolute -top-3 left-6 rounded-full bg-green-500 px-3 py-0.5 text-xs font-semibold text-white">
                Plan actuel
              </div>
            )}

            {/* Plan header */}
            <div className="mb-6">
              <div className="mb-3 flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${plan.gradient}`}
                >
                  <plan.icon className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {plan.description}
                  </p>
                </div>
              </div>
            </div>

            {/* Price */}
            <div className="mb-6">
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                  {formatPrice(getAdjustedPrice(plan.price))}
                </span>
                <span className="text-base text-gray-500 dark:text-gray-400">
                  {plan.price > 0 ? getPeriodLabel() : "/mois"}
                </span>
              </div>
              {billingPeriod === "yearly" && plan.price > 0 && (
                <p className="mt-1 text-sm text-green-600 dark:text-green-400">
                  Économisez $
                  {((plan.price * 0.2 * 12) / 100).toFixed(0)}/an
                </p>
              )}
            </div>

            {/* CTA Button */}
            <button
              onClick={() => onSelectPlan?.(plan.id)}
              disabled={currentPlan === plan.id}
              className={`mb-8 w-full rounded-lg px-4 py-3 text-sm font-semibold transition-all ${
                currentPlan === plan.id
                  ? "cursor-default border-2 border-green-500 bg-green-50 text-green-700 dark:border-green-400 dark:bg-green-950/30 dark:text-green-400"
                  : plan.highlighted
                  ? `bg-gradient-to-r ${plan.gradient} text-white shadow-lg ${plan.shadowColor} hover:shadow-xl`
                  : "border border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:border-gray-600 dark:hover:bg-gray-800"
              }`}
            >
              {currentPlan === plan.id ? "Plan actuel ✓" : plan.cta}
            </button>

            {/* Features */}
            <div>
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                Inclus dans le plan
              </p>
              <ul className="space-y-2.5">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2.5 text-sm"
                  >
                    <Check
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        plan.highlighted
                          ? "text-violet-600 dark:text-violet-400"
                          : "text-green-600 dark:text-green-400"
                      }`}
                    />
                    <span className="text-gray-600 dark:text-gray-400">
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Bottom note */}
      <p className="mt-8 text-center text-sm text-gray-500 dark:text-gray-400">
        Tous les prix sont en USD. Taxe applicable en fonction de votre
        juridiction. Annulez à tout moment.
      </p>
    </div>
  );
}
