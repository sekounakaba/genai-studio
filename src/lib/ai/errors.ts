// ─── Custom AI Generation Errors ─────────────────────────────────────────

export class GenerationError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public retryable: boolean = false
  ) {
    super(message);
    this.name = "GenerationError";
  }
}

export class AIServiceUnavailableError extends GenerationError {
  constructor(message: string) {
    super(message, "AI_SERVICE_UNAVAILABLE", 503, true);
    this.name = "AIServiceUnavailableError";
  }
}

export class RateLimitExceededError extends GenerationError {
  constructor(provider: string, retryAfterMs: number) {
    super(
      `Rate limit exceeded for ${provider}. Retry after ${Math.ceil(retryAfterMs / 1000)}s`,
      "RATE_LIMIT_EXCEEDED",
      429,
      true
    );
    this.name = "RateLimitExceededError";
  }
}

export class InvalidPromptError extends GenerationError {
  constructor(message: string) {
    super(message, "INVALID_PROMPT", 400, false);
    this.name = "InvalidPromptError";
  }
}

export class ModelNotFoundError extends GenerationError {
  constructor(model: string, provider: string) {
    super(
      `Model '${model}' not found for provider '${provider}'`,
      "MODEL_NOT_FOUND",
      404,
      false
    );
    this.name = "ModelNotFoundError";
  }
}

export class InsufficientCreditsError extends GenerationError {
  constructor(message: string) {
    super(message, "INSUFFICIENT_CREDITS", 402, false);
    this.name = "InsufficientCreditsError";
  }
}

export class SubscriptionRequiredError extends GenerationError {
  constructor(feature: string) {
    super(
      `Subscription required for ${feature}`,
      "SUBSCRIPTION_REQUIRED",
      403,
      false
    );
    this.name = "SubscriptionRequiredError";
  }
}
