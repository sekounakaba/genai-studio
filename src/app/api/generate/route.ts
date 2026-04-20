import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { ZodError, z } from "zod";
import { PrismaClient } from "@prisma/client";
import Redis from "ioredis";

import { generateText } from "@/lib/ai/text-generator";
import { generateImage } from "@/lib/ai/image-generator";

// ─── Initialization ─────────────────────────────────────────

const prisma = new PrismaClient();

const redis = new Redis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: 3,
  lazyConnect: true,
});

// ─── Request Schema ──────────────────────────────────────────

const GenerateRequestSchema = z.object({
  type: z.enum(["TEXT", "IMAGE", "AUDIO"]),
  prompt: z.string().min(3).max(10000),
  systemPrompt: z.string().max(5000).optional(),
  model: z.string().min(1).max(100),
  parameters: z
    .object({
      temperature: z.number().min(0).max(2).optional(),
      maxTokens: z.number().min(1).max(32768).optional(),
      size: z
        .enum(["256x256", "512x512", "1024x1024", "1792x1024", "1024x1792"])
        .optional(),
      style: z.enum(["vivid", "natural"]).optional(),
      quality: z.enum(["standard", "hd"]).optional(),
      voice: z.string().optional(),
      speed: z.number().min(0.25).max(4.0).optional(),
    })
    .optional(),
  templateId: z.string().uuid().optional(),
});

// ─── Rate Limiting ───────────────────────────────────────────

async function checkRateLimit(
  userId: string,
  plan: string
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const key = `ratelimit:${userId}:${new Date().toISOString().slice(0, 10)}`;
  const current = await redis.get(key);
  const count = current ? parseInt(current, 10) : 0;

  const limits: Record<string, number> = {
    FREE: 50,
    PRO: 10000,
    ENTERPRISE: 100000,
  };

  const limit = limits[plan] || limits.FREE;
  const remaining = Math.max(0, limit - count);

  if (count >= limit) {
    const tomorrow = new Date();
    tomorrow.setUTCHours(24, 0, 0, 0);
    return { allowed: false, remaining: 0, resetAt: tomorrow };
  }

  await redis.incr(key);
  await redis.expire(key, 86400); // 24h TTL

  return {
    allowed: true,
    remaining: limit - count - 1,
    resetAt: new Date(Date.now() + 86400000),
  };
}

// ─── Cost Calculation ────────────────────────────────────────

function calculateCost(
  type: string,
  tokens: number,
  model: string
): number {
  const pricing: Record<string, Record<string, number>> = {
    TEXT: {
      "gpt-4o": tokens * (0.005 / 1000),
      "gpt-4o-mini": tokens * (0.00015 / 1000),
      "claude-3-5-sonnet": tokens * (0.003 / 1000),
      "claude-3-haiku": tokens * (0.00025 / 1000),
    },
    IMAGE: {
      "dall-e-3": 0.04,
      "dall-e-3-hd": 0.08,
    },
    AUDIO: {
      "tts-1": 0.015,
      "tts-1-hd": 0.03,
    },
  };

  const typePricing = pricing[type] || pricing.TEXT;
  return typePricing[model] || tokens * (0.001 / 1000);
}

// ─── POST Handler ────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    // 1. Parse and validate request body
    const body = await request.json();
    const validatedData = GenerateRequestSchema.parse(body);

    // 2. Authenticate user (simplified — in production, use NextAuth session)
    // For now, use a demo user for unauthenticated requests
    const userId = request.headers.get("x-user-id") || "demo-user";
    const userPlan = request.headers.get("x-user-plan") || "FREE";

    // 3. Check rate limits
    const rateLimit = await checkRateLimit(userId, userPlan);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error: "RATE_LIMIT_EXCEEDED",
          message: `Limite quotidienne atteinte pour le plan ${userPlan}. Réessayez demain.`,
          resetAt: rateLimit.resetAt.toISOString(),
        },
        {
          status: 429,
          headers: {
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": rateLimit.resetAt.toISOString(),
          },
        }
      );
    }

    // 4. Create generation record
    const generation = await prisma.generation.create({
      data: {
        id: uuidv4(),
        type: validatedData.type,
        prompt: validatedData.prompt,
        systemPrompt: validatedData.systemPrompt,
        model: validatedData.model,
        provider: validatedData.type === "TEXT"
          ? validatedData.model.includes("claude") ? "ANTHROPIC" : "OPENAI"
          : "OPENAI",
        parameters: validatedData.parameters || {},
        status: "PROCESSING",
        startedAt: new Date(),
        userId,
      },
    });

    let output: string | null = null;
    let outputUrl: string | null = null;
    let totalTokens = 0;
    let error: string | null = null;

    try {
      // 5. Route to appropriate AI provider
      switch (validatedData.type) {
        case "TEXT": {
          const result = await generateText({
            prompt: validatedData.prompt,
            systemPrompt: validatedData.systemPrompt,
            model: validatedData.model,
            temperature: validatedData.parameters?.temperature ?? 0.7,
            maxTokens: validatedData.parameters?.maxTokens ?? 2048,
          });
          output = result.text;
          totalTokens = result.totalTokens;
          break;
        }

        case "IMAGE": {
          const result = await generateImage({
            prompt: validatedData.prompt,
            model: validatedData.model,
            size: validatedData.parameters?.size ?? "1024x1024",
            style: validatedData.parameters?.style ?? "vivid",
            quality: validatedData.parameters?.quality ?? "standard",
          });
          outputUrl = result.url;
          output = result.revisedPrompt || result.url;
          break;
        }

        case "AUDIO": {
          // Audio generation would be handled by a separate module
          output = `[Audio generation for: "${validatedData.prompt}" — Voice: ${validatedData.parameters?.voice ?? "alloy"}]`;
          totalTokens = validatedData.prompt.length; // approximate
          break;
        }

        default:
          throw new Error(`Unsupported generation type: ${validatedData.type}`);
      }
    } catch (aiError) {
      error =
        aiError instanceof Error ? aiError.message : "AI generation failed";
      console.error("[Generate] AI provider error:", error);
    }

    // 6. Calculate cost
    const cost = calculateCost(validatedData.type, totalTokens, validatedData.model);

    // 7. Update generation record
    const durationMs = Date.now() - startTime;

    await prisma.generation.update({
      where: { id: generation.id },
      data: {
        status: error ? "FAILED" : "COMPLETED",
        output,
        outputUrl,
        totalTokens,
        completionTokens: Math.floor(totalTokens * 0.6),
        promptTokens: Math.floor(totalTokens * 0.4),
        costUsd: cost,
        completedAt: error ? null : new Date(),
        error,
        durationMs,
      },
    });

    // 8. Record usage
    await prisma.usageRecord.create({
      data: {
        id: uuidv4(),
        userId,
        generationId: generation.id,
        type: validatedData.type,
        provider: validatedData.model.includes("claude") ? "ANTHROPIC" : "OPENAI",
        model: validatedData.model,
        tokensUsed: totalTokens,
        costUsd: cost,
        billingPeriod: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      },
    });

    // 9. Update subscription usage
    await prisma.subscription.updateMany({
      where: { userId },
      data: {
        currentTokenUsage: { increment: totalTokens },
        currentGenerationCount: { increment: 1 },
      },
    });

    // 10. Return response
    if (error) {
      return NextResponse.json(
        {
          error: "GENERATION_FAILED",
          message: error,
          generationId: generation.id,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        id: generation.id,
        type: validatedData.type,
        model: validatedData.model,
        output,
        url: outputUrl,
        totalTokens,
        costUsd: cost,
        durationMs,
      },
      {
        status: 200,
        headers: {
          "X-RateLimit-Remaining": rateLimit.remaining.toString(),
        },
      }
    );
  } catch (error) {
    console.error("[Generate] Unhandled error:", error);

    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: "Données de requête invalides.",
          details: error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "INTERNAL_ERROR",
        message: "Une erreur interne est survenue. Veuillez réessayer.",
      },
      { status: 500 }
    );
  }
}

// ─── Graceful Shutdown ───────────────────────────────────────

process.on("SIGTERM", async () => {
  await prisma.$disconnect();
  await redis.quit();
});

process.on("SIGINT", async () => {
  await prisma.$disconnect();
  await redis.quit();
});
