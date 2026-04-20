import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";

// ─── Client Initialization ───────────────────────────────────

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY environment variable is not set");
    }
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 60000, // 60s
      maxRetries: 2,
    });
  }
  return openaiClient;
}

let anthropicClient: Anthropic | null = null;

function getAnthropicClient(): Anthropic {
  if (!anthropicClient) {
    if (!process.env.ANTHROPIC_API_KEY) {
      throw new Error("ANTHROPIC_API_KEY environment variable is not set");
    }
    anthropicClient = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
      timeout: 60000,
      maxRetries: 2,
    });
  }
  return anthropicClient;
}

// ─── Types ───────────────────────────────────────────────────

export interface TextGenerationOptions {
  prompt: string;
  systemPrompt?: string;
  model: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stopSequences?: string[];
}

export interface TextGenerationResult {
  text: string;
  model: string;
  provider: "openai" | "anthropic";
  totalTokens: number;
  promptTokens: number;
  completionTokens: number;
  finishReason: string;
  durationMs: number;
}

// ─── Provider Classification ─────────────────────────────────

const ANTHROPIC_MODELS = [
  "claude-3-5-sonnet",
  "claude-3-5-sonnet-20241022",
  "claude-3-haiku",
  "claude-3-haiku-20240307",
  "claude-3-opus",
  "claude-3-opus-20240229",
  "claude-3-sonnet",
  "claude-3-sonnet-20240229",
];

function getProvider(model: string): "openai" | "anthropic" {
  return ANTHROPIC_MODELS.some((m) => model.includes(m)) ? "anthropic" : "openai";
}

// ─── System Prompt Templates ─────────────────────────────────

const SYSTEM_PROMPTS: Record<string, string> = {
  assistant: "You are a helpful, harmless, and honest AI assistant. Provide clear, accurate, and well-structured responses.",
  creative: "You are a creative writer with expertise in storytelling, poetry, and creative content. Your writing is vivid, engaging, and imaginative.",
  technical: "You are a technical expert with deep knowledge of software engineering, data science, and technology. Provide precise, well-documented technical answers.",
  marketing: "You are a marketing strategist specializing in digital marketing, content strategy, and brand communication. Create compelling, conversion-focused content.",
  academic: "You are an academic researcher with expertise in critical analysis and scholarly writing. Provide well-reasoned, evidence-based responses with proper structure.",
};

// ─── Prompt Enhancement ──────────────────────────────────────

export function enhancePrompt(
  prompt: string,
  systemPrompt?: string,
  tone?: string
): { enhancedPrompt: string; systemInstruction: string } {
  let systemInstruction = systemPrompt || SYSTEM_PROMPTS.assistant;

  // Add tone instruction
  if (tone && tone !== "Professionnel") {
    const toneInstructions: Record<string, string> = {
      Créatif: "Use a creative, imaginative tone with vivid language and engaging style.",
      Décontracté: "Use a casual, friendly tone as if talking to a friend.",
      Académique: "Use a formal, academic tone with precise terminology and structured arguments.",
      Marketing: "Use a persuasive, action-oriented marketing tone focused on benefits and conversion.",
      Technique: "Use a precise, technical tone with accurate terminology and structured explanations.",
      Humoristique: "Use a humorous, witty tone while still being informative.",
      Dramatique: "Use a dramatic, engaging tone that captivates the reader.",
    };

    const toneInstruction = toneInstructions[tone];
    if (toneInstruction) {
      systemInstruction += `\n\nTone/Style: ${toneInstruction}`;
    }
  }

  return {
    enhancedPrompt: prompt,
    systemInstruction,
  };
}

// ─── OpenAI Text Generation ──────────────────────────────────

async function generateWithOpenAI(
  options: TextGenerationOptions,
  systemInstruction: string
): Promise<TextGenerationResult> {
  const startTime = Date.now();
  const openai = getOpenAIClient();

  const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: "system", content: systemInstruction },
    { role: "user", content: options.prompt },
  ];

  const response = await openai.chat.completions.create({
    model: options.model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens ?? 2048,
    top_p: options.topP ?? 1,
    frequency_penalty: options.frequencyPenalty ?? 0,
    presence_penalty: options.presencePenalty ?? 0,
    stop: options.stopSequences,
    stream: false,
  });

  const durationMs = Date.now() - startTime;
  const choice = response.choices[0];
  const usage = response.usage;

  return {
    text: choice?.message?.content || "",
    model: response.model,
    provider: "openai",
    totalTokens: usage?.total_tokens || 0,
    promptTokens: usage?.prompt_tokens || 0,
    completionTokens: usage?.completion_tokens || 0,
    finishReason: choice?.finish_reason || "stop",
    durationMs,
  };
}

// ─── Anthropic Text Generation ───────────────────────────────

async function generateWithAnthropic(
  options: TextGenerationOptions,
  systemInstruction: string
): Promise<TextGenerationResult> {
  const startTime = Date.now();
  const anthropic = getAnthropicClient();

  const response = await anthropic.messages.create({
    model: options.model,
    max_tokens: options.maxTokens ?? 2048,
    system: systemInstruction,
    messages: [{ role: "user", content: options.prompt }],
    temperature: options.temperature ?? 0.7,
    top_p: options.topP ?? 1,
    stop_sequences: options.stopSequences,
  });

  const durationMs = Date.now() - startTime;

  // Extract text content from response
  const textContent = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("");

  return {
    text: textContent,
    model: response.model,
    provider: "anthropic",
    totalTokens: response.usage.input_tokens + response.usage.output_tokens,
    promptTokens: response.usage.input_tokens,
    completionTokens: response.usage.output_tokens,
    finishReason: response.stop_reason || "end_turn",
    durationMs,
  };
}

// ─── Main Generation Function with Fallback ──────────────────

export async function generateText(
  options: TextGenerationOptions
): Promise<TextGenerationResult> {
  const provider = getProvider(options.model);
  const { enhancedPrompt, systemInstruction } = enhancePrompt(
    options.prompt,
    options.systemPrompt
  );

  const enhancedOptions = {
    ...options,
    prompt: enhancedPrompt,
  };

  try {
    // Try primary provider
    if (provider === "anthropic") {
      return await generateWithAnthropic(enhancedOptions, systemInstruction);
    } else {
      return await generateWithOpenAI(enhancedOptions, systemInstruction);
    }
  } catch (primaryError) {
    console.error(
      `[TextGenerator] Primary provider (${provider}) failed:`,
      primaryError instanceof Error ? primaryError.message : primaryError
    );

    // Fallback to alternate provider
    const fallbackModel =
      provider === "anthropic" ? "gpt-4o" : "claude-3-5-sonnet";
    const fallbackProvider =
      provider === "anthropic" ? "openai" : "anthropic";

    console.log(
      `[TextGenerator] Falling back to ${fallbackProvider} (${fallbackModel})`
    );

    try {
      if (fallbackProvider === "anthropic") {
        return await generateWithAnthropic(
          { ...enhancedOptions, model: fallbackModel },
          systemInstruction
        );
      } else {
        return await generateWithOpenAI(
          { ...enhancedOptions, model: fallbackModel },
          systemInstruction
        );
      }
    } catch (fallbackError) {
      console.error(
        `[TextGenerator] Fallback provider also failed:`,
        fallbackError instanceof Error ? fallbackError.message : fallbackError
      );
      throw new Error(
        `Both AI providers failed. Primary: ${
          primaryError instanceof Error ? primaryError.message : "Unknown error"
        }`
      );
    }
  }
}

// ─── Streaming Support ───────────────────────────────────────

export async function* streamTextGeneration(
  options: TextGenerationOptions
): AsyncGenerator<string, void, unknown> {
  const provider = getProvider(options.model);
  const { enhancedPrompt, systemInstruction } = enhancePrompt(
    options.prompt,
    options.systemPrompt
  );

  if (provider === "anthropic") {
    const anthropic = getAnthropicClient();
    const stream = anthropic.messages.stream({
      model: options.model,
      max_tokens: options.maxTokens ?? 2048,
      system: systemInstruction,
      messages: [{ role: "user", content: enhancedPrompt }],
      temperature: options.temperature ?? 0.7,
    });

    for await (const event of stream) {
      if (
        event.type === "content_block_delta" &&
        event.delta.type === "text_delta"
      ) {
        yield event.delta.text;
      }
    }
  } else {
    const openai = getOpenAIClient();
    const stream = await openai.chat.completions.create({
      model: options.model,
      messages: [
        { role: "system", content: systemInstruction },
        { role: "user", content: enhancedPrompt },
      ],
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 2048,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        yield content;
      }
    }
  }
}

// ─── Prompt Templates ────────────────────────────────────────

export const promptTemplates = {
  blogPost: (topic: string, tone: string = "Professionnel") =>
    `Rédige un article de blog complet et engaging sur le sujet suivant: "${topic}". Structure l'article avec une introduction captivante, des sous-titres pertinents, des paragraphes bien développés, et une conclusion avec un appel à l'action. Ton: ${tone}.`,

  marketingEmail: (product: string, audience: string) =>
    `Crée une séquence de 3 emails marketing pour promouvoir "${product}" auprès de ${audience}. Chaque email doit avoir un objet accrocheur, un corps convaincant avec bénéfices clairs, et un CTA puissant.`,

  codeReview: (language: string, code: string) =>
    `Analyse et révise le code ${language} suivant. Identifie les bugs potentiels, les problèmes de performance, les violations de bonnes pratiques, et propose des améliorations avec du code corrigé:\n\n\`\`\`${language}\n${code}\n\`\`\``,

  socialMediaPost: (platform: string, topic: string) =>
    `Crée un post ${platform} engageant sur "${topic}". Inclus des hashtags pertinents, un accroche puissant, et optimise pour l'algorithme de la plateforme.`,

  seoContent: (keyword: string, intent: string) =>
    `Rédige un contenu SEO optimisé pour le mot-clé "${keyword}" avec une intention de recherche "${intent}". Inclus une méta-description (155 chars max), une structure H1-H3, et un contenu riche en valeur.`,

  dataAnalysis: (dataDescription: string) =>
    `Analyse les données suivantes et fournis un rapport structuré avec: 1) Résumé exécutif, 2) Tendances clés, 3) Insights actionnables, 4) Recommandations.\n\nDonnées: ${dataDescription}`,
};
