import OpenAI from "openai";

// ─── Client Initialization ───────────────────────────────────

let openaiClient: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openaiClient) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY environment variable is not set");
    }
    openaiClient = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 120000, // 120s for image generation
      maxRetries: 2,
    });
  }
  return openaiClient;
}

// ─── Types ───────────────────────────────────────────────────

export type ImageSize =
  | "256x256"
  | "512x512"
  | "1024x1024"
  | "1792x1024"
  | "1024x1792";

export type ImageStyle = "vivid" | "natural";
export type ImageQuality = "standard" | "hd";

export interface ImageGenerationOptions {
  prompt: string;
  model?: string;
  size?: ImageSize;
  style?: ImageStyle;
  quality?: ImageQuality;
  n?: number;
  responseFormat?: "url" | "b64_json";
  user?: string;
}

export interface ImageGenerationResult {
  url: string;
  revisedPrompt?: string;
  base64?: string;
  model: string;
  size: string;
  style: string;
  quality: string;
  durationMs: number;
}

// ─── Style Presets ───────────────────────────────────────────

export const STYLE_PRESETS: Record<
  string,
  { prefix: string; suffix: string }
> = {
  cinematic: {
    prefix: "Cinematic shot, ",
    suffix: ", dramatic lighting, film grain, widescreen composition, movie still quality",
  },
  photograph: {
    prefix: "Professional photograph, ",
    suffix: ", shot on Canon EOS R5, 85mm lens, natural lighting, sharp focus, bokeh background",
  },
  illustration: {
    prefix: "Digital illustration, ",
    suffix: ", clean lines, vibrant colors, professional illustration style, trending on ArtStation",
  },
  "3d-render": {
    prefix: "3D render, ",
    suffix: ", Octane render, Cinema 4D, volumetric lighting, ray tracing, photorealistic materials",
  },
  watercolor: {
    prefix: "Watercolor painting, ",
    suffix: ", soft edges, flowing colors, paper texture, artistic brushstrokes, delicate composition",
  },
  anime: {
    prefix: "Anime style, ",
    suffix: ", Studio Ghibli inspired, detailed linework, cel shading, dynamic composition, vivid colors",
  },
  pixel_art: {
    prefix: "Pixel art, ",
    suffix: ", 16-bit style, clean pixels, retro gaming aesthetic, limited color palette, nostalgic",
  },
  abstract: {
    prefix: "Abstract art, ",
    suffix: ", bold colors, geometric shapes, expressive composition, modern art movement inspired",
  },
  minimal: {
    prefix: "Minimalist design, ",
    suffix: ", clean layout, negative space, simple shapes, elegant typography, modern aesthetic",
  },
};

// ─── Prompt Enhancement for Images ───────────────────────────

export function enhanceImagePrompt(
  prompt: string,
  stylePreset?: string,
  imageStyle?: ImageStyle
): string {
  let enhancedPrompt = prompt;

  // Apply style preset
  if (stylePreset && STYLE_PRESETS[stylePreset]) {
    const preset = STYLE_PRESETS[stylePreset];
    enhancedPrompt = `${preset.prefix}${enhancedPrompt}${preset.suffix}`;
  }

  // Ensure quality modifiers
  if (imageStyle === "vivid") {
    if (!enhancedPrompt.includes("highly detailed")) {
      enhancedPrompt += ", highly detailed";
    }
    if (!enhancedPrompt.includes("vibrant")) {
      enhancedPrompt += ", vibrant colors";
    }
  }

  return enhancedPrompt;
}

// ─── Size Validation ─────────────────────────────────────────

function validateSize(size: ImageSize, model: string): ImageSize {
  // DALL-E 2 only supports 256x256, 512x512, 1024x1024
  if (model === "dall-e-2") {
    const validSizes: ImageSize[] = ["256x256", "512x512", "1024x1024"];
    if (!validSizes.includes(size)) {
      return "1024x1024";
    }
  }

  // DALL-E 3 supports all sizes
  return size;
}

// ─── Main Image Generation Function ──────────────────────────

export async function generateImage(
  options: ImageGenerationOptions
): Promise<ImageGenerationResult> {
  const startTime = Date.now();
  const openai = getOpenAIClient();

  const model = options.model || "dall-e-3";
  const size = validateSize(options.size || "1024x1024", model);
  const style = options.style || "vivid";
  const quality = options.quality || "standard";

  // Enhance the prompt
  const enhancedPrompt = enhanceImagePrompt(options.prompt, undefined, style);

  // Build request parameters
  const params: OpenAI.Images.ImageGenerateParams = {
    model,
    prompt: enhancedPrompt,
    n: options.n || 1,
    size,
    response_format: options.responseFormat || "url",
  };

  // DALL-E 3 specific parameters
  if (model === "dall-e-3") {
    (params as OpenAI.Images.ImageGenerateParams & { style?: string }).style =
      style;
    (
      params as OpenAI.Images.ImageGenerateParams & { quality?: string }
    ).quality = quality;
  }

  // Generate image
  const response = await openai.images.generate(params);

  const imageData = response.data[0];
  if (!imageData) {
    throw new Error("No image data returned from the API");
  }

  const durationMs = Date.now() - startTime;

  return {
    url: imageData.url || "",
    revisedPrompt: imageData.revised_prompt || undefined,
    base64: imageData.b64_json || undefined,
    model: response.created ? model : model,
    size,
    style,
    quality,
    durationMs,
  };
}

// ─── Batch Image Generation ──────────────────────────────────

export async function generateImageBatch(
  prompts: string[],
  options: Omit<ImageGenerationOptions, "prompt" | "n"> = {}
): Promise<ImageGenerationResult[]> {
  const results: ImageGenerationResult[] = [];

  // Process in parallel (max 5 concurrent)
  const batchSize = 5;

  for (let i = 0; i < prompts.length; i += batchSize) {
    const batch = prompts.slice(i, i + batchSize);
    const batchResults = await Promise.allSettled(
      batch.map((prompt) => generateImage({ ...options, prompt }))
    );

    for (const result of batchResults) {
      if (result.status === "fulfilled") {
        results.push(result.value);
      } else {
        console.error(
          `[ImageGenerator] Batch item failed:`,
          result.reason
        );
      }
    }
  }

  return results;
}

// ─── Image Variation ─────────────────────────────────────────

export async function generateImageVariation(
  imageUrl: string,
  options: {
    size?: ImageSize;
    n?: number;
    model?: string;
  } = {}
): Promise<ImageGenerationResult> {
  const startTime = Date.now();
  const openai = getOpenAIClient();

  const model = options.model || "dall-e-2";
  const size = options.size || "1024x1024";

  // Fetch the image as a buffer
  const imageResponse = await fetch(imageUrl);
  if (!imageResponse.ok) {
    throw new Error(`Failed to fetch image: ${imageResponse.statusText}`);
  }

  const imageBuffer = Buffer.from(await imageResponse.arrayBuffer());
  const base64Image = imageBuffer.toString("base64");

  const response = await openai.images.createVariation({
    model,
    image: new File([imageBuffer], "image.png", { type: "image/png" }),
    n: options.n || 1,
    size,
    response_format: "url",
  });

  const imageData = response.data[0];
  const durationMs = Date.now() - startTime;

  return {
    url: imageData?.url || "",
    base64: imageData?.b64_json || undefined,
    model,
    size,
    style: "natural",
    quality: "standard",
    durationMs,
  };
}

// ─── Image Size Helpers ──────────────────────────────────────

export function getImageDimensions(size: ImageSize): { width: number; height: number } {
  const [width, height] = size.split("x").map(Number);
  return { width, height };
}

export function getAspectRatio(size: ImageSize): string {
  const { width, height } = getImageDimensions(size);
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(width, height);
  return `${width / divisor}:${height / divisor}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
