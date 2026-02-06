import "dotenv/config";
import Stripe from "stripe";
import { promises as fs } from "fs";
import path from "path";

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  throw new Error("Missing STRIPE_SECRET_KEY in environment.");
}

const stripe = new Stripe(stripeSecretKey, { apiVersion: "2024-06-20" });

const dataDir = path.join(process.cwd(), "data");
const paymentsFile = path.join(dataDir, "payments.txt");

const appendPaymentLog = async (entry) => {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.appendFile(paymentsFile, `${JSON.stringify(entry)}\n`, "utf8");
};

export const handleStripeWebhook = async (req, res) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return res.status(500).json({ error: "Missing webhook secret." });
  }

  const signature = req.headers["stripe-signature"];
  if (!signature || Array.isArray(signature)) {
    return res.status(400).json({ error: "Missing Stripe signature." });
  }

  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      webhookSecret
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Invalid signature";
    return res.status(400).json({ error: message });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    await appendPaymentLog({
      eventId: event.id,
      eventType: event.type,
      amount: session.amount_total ?? null,
      currency: session.currency ?? null,
      status: session.status ?? null,
      email: session.customer_details?.email ?? null,
      createdAt: new Date().toISOString(),
      source: "checkout.session.completed",
    });
  }

  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object;
    await appendPaymentLog({
      eventId: event.id,
      eventType: event.type,
      amount: paymentIntent.amount_received ?? null,
      currency: paymentIntent.currency ?? null,
      status: paymentIntent.status ?? null,
      email: paymentIntent.receipt_email ?? null,
      createdAt: new Date().toISOString(),
      source: "payment_intent.succeeded",
    });
  }

  res.json({ received: true });
};
