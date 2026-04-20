import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

import { stripe } from "@/lib/stripe/client";

// ─── Plan Configuration ──────────────────────────────────────

interface PlanConfig {
  name: string;
  priceId: string;
  amount: number;
  currency: string;
  interval: string;
  trialDays: number;
}

function getPlanConfig(planName: string): PlanConfig | null {
  const plans: Record<string, PlanConfig> = {
    pro: {
      name: "Pro",
      priceId: process.env.STRIPE_PRICE_PRO || "price_pro_placeholder",
      amount: 2900, // $29.00
      currency: "usd",
      interval: "month",
      trialDays: 14,
    },
    enterprise: {
      name: "Enterprise",
      priceId: process.env.STRIPE_PRICE_ENTERPRISE || "price_enterprise_placeholder",
      amount: 9900, // $99.00
      currency: "usd",
      interval: "month",
      trialDays: 30,
    },
  };

  return plans[planName.toLowerCase()] || null;
}

// ─── POST Handler: Create Checkout Session ───────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { plan, userId, email, successUrl, cancelUrl } = body;

    // Validate required fields
    if (!plan || !userId || !email) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: "Les champs plan, userId et email sont requis.",
        },
        { status: 400 }
      );
    }

    // Validate plan
    const planConfig = getPlanConfig(plan);
    if (!planConfig) {
      return NextResponse.json(
        {
          error: "INVALID_PLAN",
          message: `Plan invalide: ${plan}. Choisissez entre 'pro' et 'enterprise'.`,
        },
        { status: 400 }
      );
    }

    // Check if user already has an active subscription
    // In production, check via Prisma
    // For now, we proceed to create a new checkout session

    // Find or create Stripe customer
    let customerId: string;

    try {
      // Search for existing customer by email
      const customers = await stripe.customers.list({
        email,
        limit: 1,
      });

      if (customers.data.length > 0) {
        customerId = customers.data[0].id;
      } else {
        // Create new customer
        const customer = await stripe.customers.create({
          email,
          metadata: {
            userId,
            platform: "genai-studio",
          },
        });
        customerId = customer.id;
      }
    } catch (stripeError) {
      console.error("[Checkout] Stripe customer error:", stripeError);
      return NextResponse.json(
        {
          error: "STRIPE_CUSTOMER_ERROR",
          message: "Impossible de créer ou retrouver le client Stripe.",
        },
        { status: 500 }
      );
    }

    // Create checkout session
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [
        {
          price: planConfig.priceId,
          quantity: 1,
        },
      ],
      subscription_data: {
        trial_period_days: planConfig.trialDays,
        metadata: {
          userId,
          plan: plan.toUpperCase(),
          platform: "genai-studio",
        },
      },
      success_url:
        successUrl ||
        `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url:
        cancelUrl ||
        `${process.env.NEXTAUTH_URL || "http://localhost:3000"}/pricing?checkout=cancelled`,
      metadata: {
        userId,
        plan: plan.toUpperCase(),
        platform: "genai-studio",
      },
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      tax_id_collection: {
        enabled: true,
      },
      consent_collection: {
        terms_of_service: "required",
      },
    });

    return NextResponse.json(
      {
        sessionId: session.id,
        url: session.url,
        amount: planConfig.amount,
        currency: planConfig.currency,
        plan: plan.toUpperCase(),
        trialDays: planConfig.trialDays,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[Checkout] Error creating checkout session:", error);

    if (error instanceof Error && error.message.includes("price")) {
      return NextResponse.json(
        {
          error: "PRICE_NOT_FOUND",
          message:
            "Le prix Stripe configuré est introuvable. Vérifiez vos variables d'environnement.",
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "CHECKOUT_ERROR",
        message: "Impossible de créer la session de checkout.",
      },
      { status: 500 }
    );
  }
}

// ─── GET Handler: Retrieve Session Status ────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("session_id");

    if (!sessionId) {
      return NextResponse.json(
        {
          error: "VALIDATION_ERROR",
          message: "Le paramètre session_id est requis.",
        },
        { status: 400 }
      );
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription", "line_items"],
    });

    return NextResponse.json({
      id: session.id,
      status: session.status,
      paymentStatus: session.payment_status,
      amountTotal: session.amount_total,
      currency: session.currency,
      customerEmail: session.customer_details?.email,
      plan: session.metadata?.plan,
      subscriptionId: session.subscription as string | null,
    });
  } catch (error) {
    console.error("[Checkout] Error retrieving session:", error);
    return NextResponse.json(
      {
        error: "SESSION_RETRIEVAL_ERROR",
        message: "Impossible de récupérer les informations de la session.",
      },
      { status: 500 }
    );
  }
}
