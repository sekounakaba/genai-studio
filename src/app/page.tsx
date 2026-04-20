"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Image,
  Music,
  CreditCard,
  FileText,
  Moon,
  Download,
  BarChart3,
  Key,
  Users,
  Star,
  Zap,
  ArrowRight,
  Check,
  Menu,
  X,
  Bot,
  Shield,
  Globe,
} from "lucide-react";

// ─── Animation Variants ──────────────────────────────────────

const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: "easeOut" },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.1 } },
};

// ─── Features Data ───────────────────────────────────────────

const features = [
  {
    icon: FileText,
    title: "Génération de Texte",
    description:
      "GPT-4o et Claude 3 pour du contenu marketing, du code, des résumés et plus encore, avec streaming temps réel.",
    color: "from-blue-500 to-cyan-500",
  },
  {
    icon: Image,
    title: "Génération d'Images",
    description:
      "DALL-E 3 crée des visuels époustouflants à partir de vos descriptions. Contrôlez taille, style et composition.",
    color: "from-purple-500 to-pink-500",
  },
  {
    icon: Music,
    title: "Génération Audio",
    description:
      "Synthèse vocale naturelle et composition musicale IA. Exportez en WAV, MP3 ou intégrez directement.",
    color: "from-orange-500 to-red-500",
  },
  {
    icon: CreditCard,
    title: "Facturation Stripe",
    description:
      "Plans Free, Pro et Enterprise avec facturation automatique, essais gratuits et gestion d'abonnements.",
    color: "from-green-500 to-emerald-500",
  },
  {
    icon: Star,
    title: "Templates IA",
    description:
      "Bibliothèque de 100+ prompts optimisés par catégorie : marketing, code, création, traduction, etc.",
    color: "from-yellow-500 to-amber-500",
  },
  {
    icon: Moon,
    title: "Mode Sombre",
    description:
      "Interface adaptative avec thème clair/sombre, transitions fluides et respect de vos préférences système.",
    color: "from-indigo-500 to-violet-500",
  },
  {
    icon: Download,
    title: "Export Multi-Format",
    description:
      "Téléchargez vos créations en TXT, Markdown, JSON, PNG, SVG, WAV ou MP3. Partagez en un clic.",
    color: "from-teal-500 to-cyan-500",
  },
  {
    icon: BarChart3,
    title: "Tableau de Bord",
    description:
      "Statistiques détaillées : consommation de tokens, coûts, historique des générations et graphiques interactifs.",
    color: "from-rose-500 to-pink-500",
  },
  {
    icon: Zap,
    title: "Rate Limiting Intelligent",
    description:
      "Limites adaptatives par plan avec cache Redis. Files d'attente prioritaires pour les plans supérieurs.",
    color: "from-amber-500 to-yellow-500",
  },
];

// ─── Pricing Plans ───────────────────────────────────────────

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "/mois",
    description: "Parfait pour découvrir GenAI Studio",
    features: [
      "50 générations par mois",
      "100 000 tokens/mois",
      "GPT-3.5 & DALL-E 1",
      "5 templates de prompts",
      "Export basique (TXT, PNG)",
      "Support communauté",
    ],
    cta: "Commencer gratuitement",
    highlighted: false,
    badge: null,
  },
  {
    name: "Pro",
    price: "$29",
    period: "/mois",
    description: "Pour les créateurs et équipes actives",
    features: [
      "Générations illimitées",
      "1M tokens/mois",
      "GPT-4o, Claude 3 & DALL-E 3",
      "100+ templates premium",
      "Export tous formats",
      "Support prioritaire",
      "Génération audio",
      "API access",
      "Favoris & dossiers",
    ],
    cta: "Démarrer l'essai Pro",
    highlighted: true,
    badge: "⭐ Populaire",
  },
  {
    name: "Enterprise",
    price: "$99",
    period: "/mois",
    description: "Pour les entreprises et organisations",
    features: [
      "Tout de Pro, plus :",
      "Tokens illimités",
      "Tous les modèles + Custom",
      "Templates personnalisés",
      "Multi-utilisateurs (10)",
      "Clés API dédiées",
      "SLA garanti 99.9%",
      "Support dédié 24/7",
      "Facturation personnalisée",
      "Onboarding dédié",
    ],
    cta: "Contacter les ventes",
    highlighted: false,
    badge: null,
  },
];

// ─── Testimonials ────────────────────────────────────────────

const testimonials = [
  {
    name: "Marie Dupont",
    role: "Directrice Marketing, TechCorp",
    content:
      "GenAI Studio a transformé notre workflow de contenu. On produit 5x plus de visuels et textes marketing en moitié de temps.",
    avatar: "MD",
  },
  {
    name: "Lucas Martin",
    role: "Développeur Full-Stack",
    content:
      "L'intégration API est impeccable. Le fallback entre GPT-4 et Claude garantit une disponibilité maximale pour nos productions.",
    avatar: "LM",
  },
  {
    name: "Sophie Chen",
    role: "Fondatrice, DesignHub",
    content:
      "La génération d'images avec DALL-E 3 intégrée dans une interface aussi simple, c'est un game-changer pour nos designers.",
    avatar: "SC",
  },
];

// ─── Navbar ──────────────────────────────────────────────────

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <nav
      className={`fixed top-0 right-0 left-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-gray-200/50 bg-white/80 shadow-sm backdrop-blur-xl dark:border-gray-800/50 dark:bg-gray-950/80"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600 shadow-lg shadow-violet-500/25">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-gray-900 dark:text-white">
            GenAI Studio
          </span>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-8 md:flex">
          <a
            href="#features"
            className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            Fonctionnalités
          </a>
          <a
            href="#pricing"
            className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            Tarifs
          </a>
          <a
            href="#testimonials"
            className="text-sm font-medium text-gray-600 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
          >
            Témoignages
          </a>
        </div>

        {/* CTA Buttons */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/dashboard"
            className="rounded-lg px-4 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
          >
            Se connecter
          </Link>
          <Link
            href="/generate"
            className="rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-500/25 transition-all hover:shadow-xl hover:shadow-violet-500/30"
          >
            Essai gratuit
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-gray-200/50 bg-white/95 backdrop-blur-xl dark:border-gray-800/50 dark:bg-gray-950/95 md:hidden"
          >
            <div className="space-y-1 px-4 py-4">
              {[
                { href: "#features", label: "Fonctionnalités" },
                { href: "#pricing", label: "Tarifs" },
                { href: "#testimonials", label: "Témoignages" },
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                >
                  {link.label}
                </a>
              ))}
              <div className="flex flex-col gap-2 pt-2">
                <Link
                  href="/dashboard"
                  className="rounded-lg px-3 py-2 text-center text-sm font-medium text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                  Se connecter
                </Link>
                <Link
                  href="/generate"
                  className="rounded-lg bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-2 text-center text-sm font-medium text-white"
                >
                  Essai gratuit
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}

// ─── Hero Section ────────────────────────────────────────────

function HeroSection() {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 pt-20">
      {/* Background gradient orbs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute top-1/4 -left-1/4 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute top-1/3 -right-1/4 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute -bottom-1/4 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-cyan-500/15 blur-3xl" />
      </div>

      {/* Grid pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(139,92,246,.3) 1px, transparent 1px), linear-gradient(90deg, rgba(139,92,246,.3) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-5xl text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Badge */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-4 py-1.5 text-sm font-medium text-violet-700 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300">
            <Sparkles className="h-4 w-4" />
            Propulsé par GPT-4o, Claude 3 & DALL-E 3
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="mb-6 text-5xl leading-tight font-extrabold tracking-tight text-gray-900 sm:text-6xl lg:text-7xl dark:text-white"
        >
          Créez avec l&apos;IA,{" "}
          <span className="animate-gradient bg-gradient-to-r from-violet-600 via-indigo-600 to-cyan-600 bg-clip-text text-transparent">
            sans limites
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-gray-600 sm:text-xl dark:text-gray-400"
        >
          GenAI Studio unifie la génération de texte, d&apos;images et d&apos;audio
          dans une plateforme SaaS puissante. Un seul abonnement, tous les modèles IA.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="flex flex-col items-center justify-center gap-4 sm:flex-row"
        >
          <Link
            href="/generate"
            className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-8 py-4 text-base font-semibold text-white shadow-xl shadow-violet-500/25 transition-all hover:shadow-2xl hover:shadow-violet-500/30"
          >
            Commencer gratuitement
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <a
            href="#features"
            className="flex items-center gap-2 rounded-xl border border-gray-300 bg-white/80 px-8 py-4 text-base font-semibold text-gray-700 backdrop-blur transition-all hover:border-gray-400 hover:bg-white dark:border-gray-700 dark:bg-gray-900/80 dark:text-gray-300 dark:hover:border-gray-600 dark:hover:bg-gray-900"
          >
            <Bot className="h-4 w-4" />
            Voir la démo
          </a>
        </motion.div>

        {/* Trust indicators */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="mt-12 flex items-center justify-center gap-6 text-sm text-gray-500 dark:text-gray-400"
        >
          <div className="flex items-center gap-1.5">
            <Shield className="h-4 w-4 text-green-500" />
            RGPD Compliant
          </div>
          <div className="flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-yellow-500" />
            99.9% Uptime
          </div>
          <div className="flex items-center gap-1.5">
            <Globe className="h-4 w-4 text-blue-500" />
            Données en Europe
          </div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── Features Section ────────────────────────────────────────

function FeaturesSection() {
  return (
    <section id="features" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
          custom={0}
          className="mb-16 text-center"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-sm font-medium text-violet-700 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-300">
            <Sparkles className="h-3.5 w-3.5" />
            Fonctionnalités
          </div>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-white">
            Tout ce dont vous avez besoin pour créer
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-gray-600 dark:text-gray-400">
            Une suite complète d&apos;outils IA pour booster votre productivité créative.
          </p>
        </motion.div>

        {/* Features grid */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={stagger}
          className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              variants={fadeInUp}
              custom={index}
              className="group relative overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 transition-all hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
            >
              {/* Gradient hover effect */}
              <div
                className={`absolute top-0 left-0 h-1 w-full bg-gradient-to-r ${feature.color} opacity-0 transition-opacity group-hover:opacity-100`}
              />
              <div
                className={`mb-4 inline-flex rounded-xl bg-gradient-to-br ${feature.color} p-3`}
              >
                <feature.icon className="h-6 w-6 text-white" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                {feature.title}
              </h3>
              <p className="text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

// ─── Pricing Section ─────────────────────────────────────────

function PricingSection() {
  return (
    <section
      id="pricing"
      className="relative bg-gray-50 py-24 dark:bg-gray-900/50 sm:py-32"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section header */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
          custom={0}
          className="mb-16 text-center"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-green-200 bg-green-50 px-3 py-1 text-sm font-medium text-green-700 dark:border-green-800 dark:bg-green-950/50 dark:text-green-300">
            <CreditCard className="h-3.5 w-3.5" />
            Tarifs transparents
          </div>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-white">
            Choisissez votre plan
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-gray-600 dark:text-gray-400">
            Commencez gratuitement, évoluez selon vos besoins. Annulez à tout moment.
          </p>
        </motion.div>

        {/* Pricing cards */}
        <div className="grid gap-8 lg:grid-cols-3">
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: "-50px" }}
              variants={fadeInUp}
              custom={index}
              className={`relative rounded-2xl border p-8 transition-all ${
                plan.highlighted
                  ? "border-violet-300 bg-white shadow-xl shadow-violet-500/10 ring-2 ring-violet-600 dark:border-violet-700 dark:bg-gray-900 dark:ring-violet-500"
                  : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-lg dark:border-gray-800 dark:bg-gray-900 dark:hover:border-gray-700"
              }`}
            >
              {/* Badge */}
              {plan.badge && (
                <div className="absolute -top-3 right-6 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 px-3 py-0.5 text-xs font-semibold text-white shadow-lg">
                  {plan.badge}
                </div>
              )}

              {/* Plan header */}
              <div className="mb-6">
                <h3 className="mb-1 text-lg font-semibold text-gray-900 dark:text-white">
                  {plan.name}
                </h3>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {plan.description}
                </p>
              </div>

              {/* Price */}
              <div className="mb-6">
                <span className="text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                  {plan.price}
                </span>
                <span className="text-gray-500 dark:text-gray-400">
                  {plan.period}
                </span>
              </div>

              {/* CTA */}
              <button
                className={`mb-8 w-full rounded-lg px-4 py-3 text-sm font-semibold transition-all ${
                  plan.highlighted
                    ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/25 hover:shadow-xl hover:shadow-violet-500/30"
                    : "border border-gray-300 bg-white text-gray-700 hover:border-gray-400 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:border-gray-600 dark:hover:bg-gray-800"
                }`}
              >
                {plan.cta}
              </button>

              {/* Features */}
              <ul className="space-y-3">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-violet-600 dark:text-violet-400" />
                    <span className="text-gray-600 dark:text-gray-400">
                      {feature}
                    </span>
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Testimonials Section ────────────────────────────────────

function TestimonialsSection() {
  return (
    <section id="testimonials" className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={fadeInUp}
          custom={0}
          className="mb-16 text-center"
        >
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            <Users className="h-3.5 w-3.5" />
            Témoignages
          </div>
          <h2 className="mb-4 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl dark:text-white">
            Ils nous font confiance
          </h2>
          <p className="mx-auto max-w-2xl text-lg text-gray-600 dark:text-gray-400">
            Découvrez comment GenAI Studio transforme la création de contenu pour nos utilisateurs.
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          variants={stagger}
          className="grid gap-8 md:grid-cols-3"
        >
          {testimonials.map((testimonial, index) => (
            <motion.div
              key={testimonial.name}
              variants={fadeInUp}
              custom={index}
              className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900"
            >
              {/* Stars */}
              <div className="mb-4 flex gap-1">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    className="h-4 w-4 fill-amber-400 text-amber-400"
                  />
                ))}
              </div>
              <p className="mb-6 text-sm leading-relaxed text-gray-600 dark:text-gray-400">
                &ldquo;{testimonial.content}&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 text-sm font-bold text-white">
                  {testimonial.avatar}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">
                    {testimonial.name}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {testimonial.role}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

// ─── CTA Section ─────────────────────────────────────────────

function CTASection() {
  return (
    <section className="relative overflow-hidden py-24 sm:py-32">
      <div className="absolute inset-0 bg-gradient-to-br from-violet-600 via-indigo-600 to-cyan-600" />
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.1) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />

      <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
        >
          <motion.h2
            variants={fadeInUp}
            custom={0}
            className="mb-6 text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl"
          >
            Prêt à créer avec l&apos;IA ?
          </motion.h2>
          <motion.p
            variants={fadeInUp}
            custom={1}
            className="mx-auto mb-10 max-w-2xl text-lg text-violet-100"
          >
            Rejoignez des milliers de créateurs qui utilisent GenAI Studio
            pour produire du contenu exceptionnel, chaque jour.
          </motion.p>
          <motion.div
            variants={fadeInUp}
            custom={2}
            className="flex flex-col items-center justify-center gap-4 sm:flex-row"
          >
            <Link
              href="/generate"
              className="flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-semibold text-violet-700 shadow-xl transition-all hover:bg-violet-50"
            >
              Démarrer gratuitement
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#pricing"
              className="flex items-center gap-2 rounded-xl border border-white/30 px-8 py-4 text-base font-semibold text-white backdrop-blur transition-all hover:bg-white/10"
            >
              Voir les tarifs
            </a>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

// ─── Main Page ───────────────────────────────────────────────

export default function HomePage() {
  return (
    <div className="min-h-screen">
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <PricingSection />
      <TestimonialsSection />
      <CTASection />
    </div>
  );
}
