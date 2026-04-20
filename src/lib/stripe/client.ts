import Stripe from "stripe";

// ─── Singleton Stripe Client ─────────────────────────────────

let _stripe: Stripe | null = null;

/**
 * Returns a singleton instance of the Stripe client.
 * Lazily initialized on first call.
 */
export function getStripeClient(): Stripe {
  if (!_stripe) {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error(
        "STRIPE_SECRET_KEY environment variable is not set. " +
          "Please add it to your .env.local file."
      );
    }

    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-10-28.acacia",
      typescript: true,
      timeout: 30000, // 30s
      maxNetworkRetries: 2,
      appInfo: {
        name: "GenAI Studio",
        version: "1.0.0",
        url: "https://datasphereinnovation.fr",
      },
    });
  }

  return _stripe;
}

// Export singleton for convenience
export const stripe = new Proxy({} as Stripe, {
  get(_target, prop) {
    const client = getStripeClient();
    const value = (client as Record<string | symbol, unknown>)[prop];

    if (typeof value === "function") {
      return value.bind(client);
    }

    return value;
  },
});

// ─── Webhook Secret Verification ─────────────────────────────

/**
 * Verifies a Stripe webhook signature.
 * Returns the parsed event or throws an error.
 */
export function verifyWebhookSignature(
  payload: string | Buffer,
  signature: string
): Stripe.Event {
  const client = getStripeClient();

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    throw new Error(
      "STRIPE_WEBHOOK_SECRET environment variable is not set. " +
        "Run `stripe listen --forward-to localhost:3000/api/stripe/webhook` to get your webhook secret."
    );
  }

  return client.webhooks.constructEvent(payload, signature, webhookSecret);
}

// ─── Price Configuration ─────────────────────────────────────

export const STRIPE_PLANS = {
  free: {
    name: "Free",
    priceId: null,
    amount: 0,
    currency: "usd",
    features: [
      "50 generations/month",
      "100K tokens/month",
      "GPT-3.5 & DALL-E 1",
      "Community support",
    ],
  },
  pro: {
    name: "Pro",
    priceId: process.env.STRIPE_PRICE_PRO || null,
    amount: 2900,
    currency: "usd",
    features: [
      "Unlimited generations",
      "1M tokens/month",
      "GPT-4o, Claude 3, DALL-E 3",
      "Priority support",
      "API access",
      "Audio generation",
    ],
  },
  enterprise: {
    name: "Enterprise",
    priceId: process.env.STRIPE_PRICE_ENTERPRISE || null,
    amount: 9900,
    currency: "usd",
    features: [
      "Everything in Pro, plus:",
      "Unlimited tokens",
      "All models + Custom",
      "Multi-user (10 seats)",
      "Dedicated API keys",
      "99.9% SLA",
      "24/7 dedicated support",
    ],
  },
} as const;

// ─── Helper Functions ────────────────────────────────────────

/**
 * Format an amount in cents to a human-readable currency string.
 */
export function formatCurrency(amount: number, currency: string = "usd"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: amount % 100 === 0 ? 0 : 2,
  }).format(amount / 100);
}

/**
 * Create a Stripe customer portal session for managing subscriptions.
 */
export async function createPortalSession(customerId: string): Promise<string> {
  const client = getStripeClient();

  const session = await client.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/dashboard`,
  });

  return session.url;
}

/**
 * Validate that a Stripe price ID is properly configured.
 */
export function validatePriceIds(): {
  valid: boolean;
  missing: string[];
} {
  const missing: string[] = [];

  if (!process.env.STRIPE_PRICE_PRO) {
    missing.push("STRIPE_PRICE_PRO");
  }
  if (!process.env.STRIPE_PRICE_ENTERPRISE) {
    missing.push("STRIPE_PRICE_ENTERPRISE");
  }

  return {
    valid: missing.length === 0,
    missing,
  };
}
