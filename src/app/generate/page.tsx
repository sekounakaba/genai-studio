"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  FileText,
  Image,
  Music,
  Send,
  Loader2,
  Download,
  Copy,
  RotateCcw,
  ChevronDown,
  Settings2,
  Wand2,
  Volume2,
  Maximize2,
  Lightbulb,
  Bookmark,
  Share2,
  Check,
  Info,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────

type GenerationTab = "text" | "image" | "audio";
type ImageSize = "256x256" | "512x512" | "1024x1024" | "1792x1024" | "1024x1792";
type ImageStyle = "vivid" | "natural";
type ImageQuality = "standard" | "hd";

interface GenerationResult {
  id: string;
  type: GenerationTab;
  content: string;
  url?: string;
  tokens: number;
  cost: number;
  duration: number;
  model: string;
}

// ─── Constants ───────────────────────────────────────────────

const TEXT_MODELS = [
  { id: "gpt-4o", name: "GPT-4o", provider: "OpenAI", description: "Meilleur modèle multi-modal" },
  { id: "gpt-4o-mini", name: "GPT-4o Mini", provider: "OpenAI", description: "Rapide et économique" },
  { id: "claude-3-5-sonnet", name: "Claude 3.5 Sonnet", provider: "Anthropic", description: "Excellent pour le code et l'analyse" },
  { id: "claude-3-haiku", name: "Claude 3 Haiku", provider: "Anthropic", description: "Ultra-rapide" },
];

const IMAGE_SIZES: { value: ImageSize; label: string }[] = [
  { value: "1024x1024", label: "1024 × 1024 (Carré)" },
  { value: "1792x1024", label: "1792 × 1024 (Paysage)" },
  { value: "1024x1792", label: "1024 × 1792 (Portrait)" },
  { value: "512x512", label: "512 × 512 (Petit)" },
];

const TONE_OPTIONS = [
  "Professionnel",
  "Créatif",
  "Décontracté",
  "Académique",
  "Marketing",
  "Technique",
  "Humoristique",
  "Dramatique",
];

const PROMPT_SUGGESTIONS: Record<GenerationTab, string[]> = {
  text: [
    "Rédiger un article de blog de 1000 mots sur les tendances IA en 2024",
    "Créer une campagne email de 3 emails pour lancer un produit SaaS",
    "Générer un script vidéo YouTube de 10 minutes sur l'entrepreneuriat",
    "Écrire une description de produit e-commerce optimisée SEO",
  ],
  image: [
    "Un paysage cyberpunk futuriste avec néons et pluie, style cinématique",
    "Portrait d'un robot humaniste dans un jardin japonais, style aquarelle",
    "Logo minimaliste pour une startup tech avec typographie moderne",
    "Illustration 3D isométrique d'un bureau de travail créatif",
  ],
  audio: [
    "Synthèse vocale d'un texte d'introduction podcast, voix masculine professionnelle",
    "Narration relaxante pour une méditation guidée, voix féminine douce",
    "Voix off énergique pour une publicité de 30 secondes",
    "Lecture d'un conte pour enfants avec voix animée et effets sonores",
  ],
};

// ─── Component ───────────────────────────────────────────────

export default function GeneratePage() {
  const [activeTab, setActiveTab] = useState<GenerationTab>("text");
  const [prompt, setPrompt] = useState("");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<GenerationResult | null>(null);
  const [copied, setCopied] = useState(false);

  // Text options
  const [selectedModel, setSelectedModel] = useState(TEXT_MODELS[0].id);
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2048);
  const [tone, setTone] = useState("Professionnel");

  // Image options
  const [imageSize, setImageSize] = useState<ImageSize>("1024x1024");
  const [imageStyle, setImageStyle] = useState<ImageStyle>("vivid");
  const [imageQuality, setImageQuality] = useState<ImageQuality>("hd");

  // Audio options
  const [voiceType, setVoiceType] = useState("alloy");
  const [audioSpeed, setAudioSpeed] = useState(1.0);

  const [showAdvanced, setShowAdvanced] = useState(false);

  // ─── Handle Generation ─────────────────────────────────────

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim()) return;

    setIsGenerating(true);
    setProgress(0);
    setResult(null);

    // Simulate progress
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + Math.random() * 15;
      });
    }, 300);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeTab.toUpperCase(),
          prompt: prompt.trim(),
          systemPrompt: systemPrompt.trim() || undefined,
          model: activeTab === "text" ? selectedModel : activeTab === "image" ? "dall-e-3" : "tts-1",
          parameters: {
            temperature,
            maxTokens: activeTab === "text" ? maxTokens : undefined,
            size: activeTab === "image" ? imageSize : undefined,
            style: activeTab === "image" ? imageStyle : undefined,
            quality: activeTab === "image" ? imageQuality : undefined,
            voice: activeTab === "audio" ? voiceType : undefined,
            speed: activeTab === "audio" ? audioSpeed : undefined,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Erreur ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      clearInterval(progressInterval);
      setProgress(100);

      setResult({
        id: data.id || crypto.randomUUID(),
        type: activeTab,
        content: data.output || data.content || "Résultat généré avec succès.",
        url: data.url,
        tokens: data.totalTokens || 0,
        cost: data.costUsd || 0,
        duration: data.durationMs || 0,
        model: data.model || selectedModel,
      });
    } catch (error) {
      console.error("Generation error:", error);
      setResult({
        id: crypto.randomUUID(),
        type: activeTab,
        content: `Erreur lors de la génération. Veuillez réessayer. ${
          error instanceof Error ? error.message : "Erreur inconnue"
        }`,
        tokens: 0,
        cost: 0,
        duration: 0,
        model: selectedModel,
      });
    } finally {
      clearInterval(progressInterval);
      setIsGenerating(false);
    }
  }, [prompt, systemPrompt, activeTab, selectedModel, temperature, maxTokens, imageSize, imageStyle, imageQuality, voiceType, audioSpeed]);

  // ─── Handle Copy ───────────────────────────────────────────

  const handleCopy = useCallback(() => {
    if (result?.content) {
      navigator.clipboard.writeText(result.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [result]);

  // ─── Handle Suggestion ─────────────────────────────────────

  const handleSuggestion = useCallback((suggestion: string) => {
    setPrompt(suggestion);
  }, []);

  // ─── Handle Reset ──────────────────────────────────────────

  const handleReset = useCallback(() => {
    setPrompt("");
    setSystemPrompt("");
    setResult(null);
    setProgress(0);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Header */}
      <header className="border-b border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-indigo-600">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900 dark:text-white">
                Studio de Génération
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Créez du contenu avec l&apos;IA
              </p>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            <RotateCcw className="h-4 w-4" />
            Nouveau
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-5">
          {/* ─── Left Panel: Configuration ─────────────────── */}
          <div className="space-y-6 lg:col-span-2">
            {/* Tabs */}
            <div className="rounded-xl border border-gray-200 bg-white p-1.5 dark:border-gray-800 dark:bg-gray-900">
              <div className="grid grid-cols-3 gap-1">
                {[
                  { id: "text" as const, icon: FileText, label: "Texte" },
                  { id: "image" as const, icon: Image, label: "Image" },
                  { id: "audio" as const, icon: Music, label: "Audio" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setResult(null);
                    }}
                    className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                      activeTab === tab.id
                        ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/20"
                        : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                    }`}
                  >
                    <tab.icon className="h-4 w-4" />
                    <span className="hidden sm:inline">{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt Input */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
              <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Prompt
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder={
                  activeTab === "text"
                    ? "Décrivez le texte que vous souhaitez générer..."
                    : activeTab === "image"
                    ? "Décrivez l'image que vous souhaitez créer..."
                    : "Décrivez l'audio que vous souhaitez générer..."
                }
                className="min-h-[120px] w-full resize-none rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:placeholder-gray-500 dark:focus:border-violet-400"
              />

              {/* Suggestions */}
              <div className="mt-3">
                <button
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="mb-3 flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  Suggestions
                  <ChevronDown
                    className={`h-3 w-3 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
                  />
                </button>
                <AnimatePresence>
                  {showAdvanced && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="flex flex-wrap gap-2"
                    >
                      {PROMPT_SUGGESTIONS[activeTab].map((suggestion, i) => (
                        <button
                          key={i}
                          onClick={() => handleSuggestion(suggestion)}
                          className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-600 transition-colors hover:border-violet-300 hover:bg-violet-50 hover:text-violet-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:border-violet-600 dark:hover:bg-violet-950/30 dark:hover:text-violet-400"
                        >
                          {suggestion.length > 40
                            ? suggestion.slice(0, 40) + "..."
                            : suggestion}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Options */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="mb-4 flex w-full items-center justify-between text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                <div className="flex items-center gap-2">
                  <Settings2 className="h-4 w-4" />
                  Options avancées
                </div>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${showAdvanced ? "rotate-180" : ""}`}
                />
              </button>

              {/* Text-specific options */}
              {activeTab === "text" && (
                <div className="space-y-4">
                  {/* Model selection */}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                      Modèle IA
                    </label>
                    <select
                      value={selectedModel}
                      onChange={(e) => setSelectedModel(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      {TEXT_MODELS.map((model) => (
                        <option key={model.id} value={model.id}>
                          {model.name} — {model.description}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Tone */}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                      Ton
                    </label>
                    <select
                      value={tone}
                      onChange={(e) => setTone(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      {TONE_OPTIONS.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Temperature */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Température
                      </label>
                      <span className="text-xs text-gray-400">{temperature}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="2"
                      step="0.1"
                      value={temperature}
                      onChange={(e) => setTemperature(parseFloat(e.target.value))}
                      className="w-full accent-violet-600"
                    />
                    <div className="mt-1 flex justify-between text-[10px] text-gray-400">
                      <span>Précis</span>
                      <span>Créatif</span>
                    </div>
                  </div>

                  {/* Max tokens */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Max Tokens
                      </label>
                      <span className="text-xs text-gray-400">
                        {maxTokens.toLocaleString("fr-FR")}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="256"
                      max="8192"
                      step="256"
                      value={maxTokens}
                      onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                      className="w-full accent-violet-600"
                    />
                  </div>

                  {/* System prompt */}
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                      System Prompt (optionnel)
                    </label>
                    <textarea
                      value={systemPrompt}
                      onChange={(e) => setSystemPrompt(e.target.value)}
                      placeholder="Instructions pour l'IA..."
                      className="min-h-[80px] w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                  </div>
                </div>
              )}

              {/* Image-specific options */}
              {activeTab === "image" && (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                      Taille
                    </label>
                    <select
                      value={imageSize}
                      onChange={(e) => setImageSize(e.target.value as ImageSize)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      {IMAGE_SIZES.map((size) => (
                        <option key={size.value} value={size.value}>
                          {size.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                      Style
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: "vivid" as ImageStyle, label: "Éclatant", desc: "Couleurs vives et dynamiques" },
                        { value: "natural" as ImageStyle, label: "Naturel", desc: "Tons réalistes et doux" },
                      ].map((style) => (
                        <button
                          key={style.value}
                          onClick={() => setImageStyle(style.value)}
                          className={`rounded-lg border p-3 text-left text-sm transition-all ${
                            imageStyle === style.value
                              ? "border-violet-500 bg-violet-50 dark:border-violet-400 dark:bg-violet-950/30"
                              : "border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600"
                          }`}
                        >
                          <span className="block font-medium text-gray-900 dark:text-white">
                            {style.label}
                          </span>
                          <span className="block text-[10px] text-gray-500">
                            {style.desc}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                      Qualité
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: "standard" as ImageQuality, label: "Standard" },
                        { value: "hd" as ImageQuality, label: "HD ⭐" },
                      ].map((q) => (
                        <button
                          key={q.value}
                          onClick={() => setImageQuality(q.value)}
                          className={`rounded-lg border p-2.5 text-center text-sm font-medium transition-all ${
                            imageQuality === q.value
                              ? "border-violet-500 bg-violet-50 text-violet-700 dark:border-violet-400 dark:bg-violet-950/30 dark:text-violet-400"
                              : "border-gray-200 text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:text-gray-400"
                          }`}
                        >
                          {q.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Audio-specific options */}
              {activeTab === "audio" && (
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
                      Voix
                    </label>
                    <select
                      value={voiceType}
                      onChange={(e) => setVoiceType(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    >
                      {[
                        { value: "alloy", label: "Alloy — Neutre et équilibrée" },
                        { value: "echo", label: "Echo — Masculine, claire" },
                        { value: "fable", label: "Fable — Expressive, narrative" },
                        { value: "onyx", label: "Onyx — Profonde, autoritaire" },
                        { value: "nova", label: "Nova — Féminine, chaleureuse" },
                        { value: "shimmer", label: "Shimmer — Douce, mélodieuse" },
                      ].map((voice) => (
                        <option key={voice.value} value={voice.value}>
                          {voice.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <label className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Vitesse
                      </label>
                      <span className="text-xs text-gray-400">{audioSpeed}x</span>
                    </div>
                    <input
                      type="range"
                      min="0.25"
                      max="4.0"
                      step="0.25"
                      value={audioSpeed}
                      onChange={(e) => setAudioSpeed(parseFloat(e.target.value))}
                      className="w-full accent-violet-600"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Generate Button */}
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-4 text-base font-semibold text-white shadow-xl shadow-violet-500/25 transition-all hover:shadow-2xl hover:shadow-violet-500/30 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Génération en cours...
                </>
              ) : (
                <>
                  <Wand2 className="h-5 w-5" />
                  Générer
                </>
              )}
            </button>

            {/* Progress bar */}
            {isGenerating && (
              <div className="overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                <motion.div
                  className="h-2 rounded-full bg-gradient-to-r from-violet-600 to-indigo-500"
                  initial={{ width: "0%" }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            )}
          </div>

          {/* ─── Right Panel: Result ───────────────────────── */}
          <div className="lg:col-span-3">
            <div className="min-h-[600px] rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-gray-900">
              <AnimatePresence mode="wait">
                {!result && !isGenerating && (
                  <motion.div
                    key="placeholder"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex h-full min-h-[500px] flex-col items-center justify-center text-center"
                  >
                    <div className="mb-4 rounded-2xl bg-gray-100 p-6 dark:bg-gray-800">
                      {activeTab === "text" && (
                        <FileText className="h-12 w-12 text-gray-400" />
                      )}
                      {activeTab === "image" && (
                        <Image className="h-12 w-12 text-gray-400" />
                      )}
                      {activeTab === "audio" && (
                        <Music className="h-12 w-12 text-gray-400" />
                      )}
                    </div>
                    <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                      Prêt à créer
                    </h3>
                    <p className="max-w-sm text-sm text-gray-500 dark:text-gray-400">
                      Entrez votre prompt et cliquez sur
                      &ldquo;Générer&rdquo; pour commencer la création
                      avec l&apos;IA.
                    </p>
                  </motion.div>
                )}

                {isGenerating && !result && (
                  <motion.div
                    key="loading"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex h-full min-h-[500px] flex-col items-center justify-center text-center"
                  >
                    <div className="relative mb-6">
                      <div className="h-16 w-16 animate-spin rounded-full border-4 border-violet-200 border-t-violet-600 dark:border-violet-800 dark:border-t-violet-400" />
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
                        <Sparkles className="h-6 w-6 text-violet-600 dark:text-violet-400" />
                      </div>
                    </div>
                    <h3 className="mb-2 text-lg font-semibold text-gray-900 dark:text-white">
                      Génération en cours...
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      L&apos;IA travaille sur votre demande. Cela peut prendre
                      quelques secondes.
                    </p>
                  </motion.div>
                )}

                {result && (
                  <motion.div
                    key="result"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    {/* Result header */}
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {activeTab === "text" && (
                          <FileText className="h-4 w-4 text-blue-500" />
                        )}
                        {activeTab === "image" && (
                          <Image className="h-4 w-4 text-purple-500" />
                        )}
                        {activeTab === "audio" && (
                          <Music className="h-4 w-4 text-orange-500" />
                        )}
                        <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                          {result.model}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-400">
                        {result.tokens > 0 && <span>{result.tokens} tokens</span>}
                        {result.tokens > 0 && result.cost > 0 && (
                          <span>· ${result.cost.toFixed(4)}</span>
                        )}
                        {result.duration > 0 && (
                          <span>· {(result.duration / 1000).toFixed(1)}s</span>
                        )}
                      </div>
                    </div>

                    {/* Result content */}
                    <div className="min-h-[300px] rounded-lg border border-gray-200 bg-gray-50 p-6 dark:border-gray-800 dark:bg-gray-800/50">
                      {activeTab === "image" && result.url ? (
                        <img
                          src={result.url}
                          alt={prompt}
                          className="mx-auto max-h-[500px] rounded-lg object-contain"
                        />
                      ) : activeTab === "audio" && result.url ? (
                        <div className="flex flex-col items-center gap-4 py-8">
                          <div className="rounded-full bg-gradient-to-br from-violet-500 to-indigo-500 p-4">
                            <Volume2 className="h-8 w-8 text-white" />
                          </div>
                          <audio controls src={result.url} className="w-full max-w-md" />
                        </div>
                      ) : (
                        <div className="whitespace-pre-wrap text-sm leading-relaxed text-gray-800 dark:text-gray-200">
                          {result.content}
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        onClick={handleCopy}
                        className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-green-500" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                        {copied ? "Copié !" : "Copier"}
                      </button>
                      <button className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800">
                        <Download className="h-4 w-4" />
                        Exporter
                      </button>
                      <button className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800">
                        <Bookmark className="h-4 w-4" />
                        Favoris
                      </button>
                      <button className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800">
                        <Share2 className="h-4 w-4" />
                        Partager
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
