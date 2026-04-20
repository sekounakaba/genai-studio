import { GenerationError, InvalidPromptError } from "./errors";

// ─── Audio / TTS Generation Service ─────────────────────────────────────
// Text-to-Speech generation using ElevenLabs API.
// Supports multiple voices, SSML, voice settings, and S3 upload.
// © 2024 Sekouna KABA - DataSphere Innovation

// ─── Types ──────────────────────────────────────────────────────────────

export interface AudioGenerationOptions {
  text: string;
  voice?: string;
  model?: string;
  stability?: number;
  similarity?: number;
  style?: number;
  outputFormat?: "mp3" | "ogg_opus" | "pcm";
  language?: string;
}

export interface AudioGenerationResult {
  url: string;
  model: string;
  voice: string;
  metadata: {
    durationSeconds: number;
    characterCount: number;
    generationTimeMs: number;
    format: string;
  };
  cost: number;
}

// ─── ElevenLabs API ─────────────────────────────────────────────────────

const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1";

// Cost: ~$0.30 per 1000 characters for Multilingual v2
const COST_PER_1000_CHARS = 0.0003;

async function callElevenLabs(
  endpoint: string,
  options: RequestInit
): Promise<Response> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new GenerationError("ElevenLabs API key not configured", "MISSING_API_KEY", 500);
  }

  const response = await fetch(`${ELEVENLABS_API_URL}${endpoint}`, {
    ...options,
    headers: {
      "xi-api-key": apiKey,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new GenerationError(
      `ElevenLabs API error (${response.status}): ${errorBody}`,
      "ELEVENLABS_ERROR",
      response.status,
      response.status === 429 || response.status === 503
    );
  }

  return response;
}

// ─── Available Voices ───────────────────────────────────────────────────

const DEFAULT_VOICES: Record<string, string> = {
  Rachel: "21m00Tcm4TlvDq8ikWAM",
  Domi: "AZnzlk1XvdvUeBnXmlld",
  Bella: "EXAVITQu4vr4xnSDxMaL",
  Antoni: "ErXwobaYiN019PkySvjV",
  Josh: "TxGEqnHWrfWFTfGW9XjX",
  Arnold: "VR6AewLTigWG4xSOukaG",
  Adam: "pNInz6obpgDQGcFmaJgB",
  Sam: "yoZ06aMxZJJ28mfd3POQ",
};

// ─── Main Generation Function ───────────────────────────────────────────

export async function generateAudio(
  options: AudioGenerationOptions
): Promise<AudioGenerationResult> {
  const {
    text,
    voice = "Rachel",
    model = "eleven_multilingual_v2",
    stability = 0.5,
    similarity = 0.75,
    style = 0,
    outputFormat = "mp3",
    language,
  } = options;

  const startTime = Date.now();

  // Validate input
  if (!text || text.trim().length === 0) {
    throw new InvalidPromptError("Le texte ne peut pas etre vide");
  }

  if (text.length > 5000) {
    throw new InvalidPromptError("Le texte ne peut pas depasser 5000 caracteres (limitation ElevenLabs)");
  }

  try {
    // Resolve voice ID
    const voiceId = DEFAULT_VOICES[voice] || voice;

    // Build request body
    const body: any = {
      text: text.trim(),
      model_id: model,
      voice_settings: {
        stability: Math.max(0, Math.min(1, stability)),
        similarity_boost: Math.max(0, Math.min(1, similarity)),
        style: Math.max(0, Math.min(1, style)),
      },
    };

    if (language) {
      body.language_code = language;
    }

    // Call ElevenLabs API
    const response = await callElevenLabs(
      `/text-to-speech/${voiceId}?output_format=${outputFormat}`,
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    );

    // Get audio buffer
    const audioBuffer = await response.arrayBuffer();

    // Upload to S3
    let url: string;
    const fileName = `audio/${Date.now()}-${voice}.${outputFormat}`;

    if (process.env.S3_ENDPOINT && process.env.S3_BUCKET) {
      url = await uploadToS3(audioBuffer, fileName, `audio/${outputFormat}`);
    } else {
      // Base64 data URL as fallback
      url = `data:audio/${outputFormat};base64,${Buffer.from(audioBuffer).toString("base64")}`;
    }

    // Estimate duration (rough: ~150 chars/minute for natural speech)
    const estimatedDuration = text.length / 3.5;

    return {
      url,
      model,
      voice,
      metadata: {
        durationSeconds: Math.round(estimatedDuration),
        characterCount: text.length,
        generationTimeMs: Date.now() - startTime,
        format: outputFormat,
      },
      cost: (text.length / 1000) * COST_PER_1000_CHARS,
    };
  } catch (error) {
    if (error instanceof GenerationError) throw error;
    throw new GenerationError(
      `Audio generation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      "AUDIO_GENERATION_FAILED",
      500,
      true
    );
  }
}

// ─── List Available Voices ──────────────────────────────────────────────

export async function listVoices() {
  const response = await callElevenLabs("/voices", { method: "GET" });
  const data = await response.json();
  return data.voices;
}

// ─── S3 Upload Helper ──────────────────────────────────────────────────

async function uploadToS3(buffer: ArrayBuffer, key: string, contentType: string): Promise<string> {
  const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");

  const s3 = new S3Client({
    endpoint: process.env.S3_ENDPOINT || "http://localhost:9000",
    region: "us-east-1",
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY || "minioadmin",
      secretAccessKey: process.env.S3_SECRET_KEY || "minioadmin",
    },
    forcePathStyle: true,
  });

  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.S3_BUCKET || "genai-studio",
      Key: key,
      Body: new Uint8Array(buffer),
      ContentType: contentType,
    })
  );

  // Return a public URL (for MinIO with anonymous access) or presigned URL
  if (process.env.S3_ENDPOINT?.includes("localhost") || process.env.S3_ENDPOINT?.includes("minio")) {
    return `${process.env.S3_ENDPOINT}/${process.env.S3_BUCKET}/${key}`;
  }

  const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");
  const { GetObjectCommand } = await import("@aws-sdk/client-s3");

  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: process.env.S3_BUCKET || "genai-studio",
      Key: key,
    }),
    { expiresIn: 86400 * 30 }
  );
}
