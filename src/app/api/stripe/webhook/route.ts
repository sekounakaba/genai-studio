import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { PrismaClient } from "@prisma/client";
import Stripe from "stripe";

import { stripe } from "@/lib/stripe/client";

const prisma = new PrismaClient();

// ─── Helper: Stripe Webhook Event Types ──────────────────────

type StripeEvent = Stripe.Event;

// ─── POST Handler ────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const body = await request.text();
  const headersList = headers();

  const signature = headersList.get("stripe-signature");

  if (!signature) {
    console.error("[Stripe Webhook] Missing signature header");
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 }
    );
  }

  let event: StripeEvent;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    console.error(`[Stripe Webhook] Signature verification failed: ${errorMessage}`);
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${errorMessage}` },
      { status: 400 }
    );
  }

  console.log(`[Stripe Webhook] Received event: ${event.type}`);

  try {
    switch (event.type) {
      // ── Checkout Completed ────────────────────────────────
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutCompleted(session);
        break;
      }

      // ── Subscription Updated ─────────────────────────────
      case "customer.subscription.updated": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionUpdated(subscription);
        break;
      }

      // ── Invoice Paid ─────────────────────────────────────
      case "invoice.paid": {
        const invoice = event.data.object as Stripe.Invoice;
        await handleInvoicePaid(invoice);
        break;
      }

      // ── Subscription Deleted ─────────────────────────────
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await handleSubscriptionDeleted(subscription);
        break;
      }

      // ── Payment Failed ───────────────────────────────────
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        await handlePaymentFailed(invoice);
        break;
      }

      default:
        console.log(`[Stripe Webhook] Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true, type: event.type });
  } catch (error) {
    console.error(
      `[Stripe Webhook] Error handling event ${event.type}:`,
      error
    );
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}

// ─── Event Handlers ──────────────────────────────────────────

/**
 * Handle checkout.session.completed
 * Activate or upgrade subscription when checkout is completed
 */
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const customerId = session.customer as string;
  const userId = session.metadata?.userId;

  if (!userId) {
    console.error("[Checkout Completed] Missing userId in session metadata");
    return;
  }

  // Find user by Stripe customer ID or userId
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { id: userId },
        { stripeCustomerId: customerId },
      ],
    },
  });

  if (!user) {
    console.error(`[Checkout Completed] User not found: ${userId}`);
    return;
  }

  // Determine plan from the price ID
  const priceId = session.line_items?.data[0]?.price?.id;
  const plan = mapPriceIdToPlan(priceId);

  // Update user with Stripe customer ID
  await prisma.user.update({
    where: { id: user.id },
    data: {
      stripeCustomerId: customerId,
    },
  });

  // Upsert subscription
  const subscriptionData: Record<string, unknown> = {
    userId: user.id,
    plan,
    status: "ACTIVE",
    stripeSubscriptionId: session.subscription as string,
    stripePriceId: priceId,
    billingCycleStart: new Date(),
    currentGenerationCount: 0,
    currentTokenUsage: 0,
  };

  // Set plan-specific limits
  switch (plan) {
    case "PRO":
      Object.assign(subscriptionData, {
        monthlyGenerationLimit: -1, // unlimited
        monthlyTokenLimit: 1_000_000,
        maxFileSizeMb: 10,
        concurrentGenerations: 3,
        priorityQueue: true,
      });
      break;
    case "ENTERPRISE":
      Object.assign(subscriptionData, {
        monthlyGenerationLimit: -1,
        monthlyTokenLimit: -1,
        maxFileSizeMb: 50,
        concurrentGenerations: 10,
        priorityQueue: true,
      });
      break;
    default: // FREE
      Object.assign(subscriptionData, {
        monthlyGenerationLimit: 50,
        monthlyTokenLimit: 100_000,
        maxFileSizeMb: 5,
        concurrentGenerations: 1,
        priorityQueue: false,
      });
  }

  await prisma.subscription.upsert({
    where: { userId: user.id },
    create: subscriptionData as never,
    update: subscriptionData,
  });

  console.log(`[Checkout Completed] Subscription activated for user ${user.id}: ${plan}`);
}

/**
 * Handle customer.subscription.updated
 * Update subscription status and plan
 */
async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const stripeSubscriptionId = subscription.id;

  const existingSubscription = await prisma.subscription.findFirst({
    where: { stripeSubscriptionId },
  });

  if (!existingSubscription) {
    console.warn(
      `[Subscription Updated] No subscription found for ${stripeSubscriptionId}`
    );
    return;
  }

  // Map Stripe status to our status
  const statusMap: Record<string, "ACTIVE" | "PAST_DUE" | "CANCELED" | "TRIALING" | "UNPAID"> = {
    active: "ACTIVE",
    past_due: "PAST_DUE",
    canceled: "CANCELED",
    trialing: "TRIALING",
    unpaid: "UNPAID",
  };

  const newStatus = statusMap[subscription.status] || "ACTIVE";

  // Determine new plan from price
  const priceId = subscription.items.data[0]?.price?.id;
  const newPlan = mapPriceIdToPlan(priceId);

  // Calculate billing period
  const periodEnd = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000)
    : null;

  await prisma.subscription.update({
    where: { id: existingSubscription.id },
    data: {
      status: newStatus,
      plan: newPlan,
      stripePriceId: priceId,
      stripeCurrentPeriodEnd: periodEnd,
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
    },
  });

  console.log(
    `[Subscription Updated] ${stripeSubscriptionId}: status=${newStatus}, plan=${newPlan}`
  );
}

/**
 * Handle invoice.paid
 * Reset monthly usage counters and update billing cycle
 */
async function handleInvoicePaid(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  const subscriptionId = invoice.subscription as string;

  if (!customerId) return;

  const user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId },
  });

  if (!user) {
    console.warn(`[Invoice Paid] User not found for customer ${customerId}`);
    return;
  }

  // Reset monthly usage counters
  await prisma.subscription.updateMany({
    where: { userId: user.id },
    data: {
      currentGenerationCount: 0,
      currentTokenUsage: 0,
      billingCycleStart: new Date(),
      status: "ACTIVE",
    },
  });

  console.log(`[Invoice Paid] Usage reset for user ${user.id}`);
}

/**
 * Handle customer.subscription.deleted
 * Downgrade user to FREE plan
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const stripeSubscriptionId = subscription.id;

  const existingSubscription = await prisma.subscription.findFirst({
    where: { stripeSubscriptionId },
  });

  if (!existingSubscription) return;

  await prisma.subscription.update({
    where: { id: existingSubscription.id },
    data: {
      plan: "FREE",
      status: "CANCELED",
      canceledAt: new Date(),
      monthlyGenerationLimit: 50,
      monthlyTokenLimit: 100_000,
      maxFileSizeMb: 5,
      concurrentGenerations: 1,
      priorityQueue: false,
    },
  });

  console.log(
    `[Subscription Deleted] ${stripeSubscriptionId} — downgraded to FREE`
  );
}

/**
 * Handle invoice.payment_failed
 * Mark subscription as past due
 */
async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;

  if (!customerId) return;

  const user = await prisma.user.findFirst({
    where: { stripeCustomerId: customerId },
  });

  if (!user) return;

  await prisma.subscription.updateMany({
    where: { userId: user.id },
    data: {
      status: "PAST_DUE",
    },
  });

  console.log(
    `[Payment Failed] Subscription marked as PAST_DUE for user ${user.id}`
  );
}

// ─── Utility Functions ───────────────────────────────────────

function mapPriceIdToPlan(
  priceId: string | null | undefined
): "FREE" | "PRO" | "ENTERPRISE" {
  if (!priceId) return "FREE";

  const enterprisePriceId = process.env.STRIPE_PRICE_ENTERPRISE;
  const proPriceId = process.env.STRIPE_PRICE_PRO;

  if (priceId === enterprisePriceId) return "ENTERPRISE";
  if (priceId === proPriceId) return "PRO";

  // Fallback: try to match by looking up the price
  // In production, you'd cache price lookups
  return "FREE";
}
