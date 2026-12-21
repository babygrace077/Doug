import { createHmac, timingSafeEqual } from "node:crypto";
import { sql } from "./db";
import { newId } from "./ids";
import { digitsOnly } from "./phone";

export function whatsappConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim(),
  );
}

export function whatsappSetupStatus() {
  return {
    configured: whatsappConfigured(),
    missing: [
      !process.env.WHATSAPP_ACCESS_TOKEN?.trim() ? "WHATSAPP_ACCESS_TOKEN" : null,
      !process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ? "WHATSAPP_PHONE_NUMBER_ID" : null,
      !process.env.WHATSAPP_VERIFY_TOKEN?.trim() ? "WHATSAPP_VERIFY_TOKEN" : null,
      !process.env.WHATSAPP_APP_SECRET?.trim() ? "WHATSAPP_APP_SECRET" : null,
    ].filter(Boolean),
  };
}

export async function sendWhatsAppText(toE164: string, body: string): Promise<{ ok: boolean; id?: string; error?: string }> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim() ?? "";
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim() ?? "";
  if (!token || !phoneId) {
    return { ok: false, error: "missing_credentials" };
  }
  const response = await fetch(`https://graph.facebook.com/v21.0/${phoneId}/messages`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: digitsOnly(toE164),
      type: "text",
      text: { body, preview_url: false },
    }),
  });
  const payload = (await response.json().catch(() => ({}))) as {
    messages?: { id?: string }[];
    error?: { message?: string };
  };
  if (!response.ok) {
    return { ok: false, error: payload.error?.message || `http_${response.status}` };
  }
  return { ok: true, id: payload.messages?.[0]?.id };
}

export function verifyWebhookSignature(rawBody: string, header: string | null): boolean {
  const secret = process.env.WHATSAPP_APP_SECRET?.trim() ?? "";
  if (!secret) return false;
  if (!header || !header.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const given = header.slice("sha256=".length);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(given, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function recordWhatsAppMessage(input: {
  ownerSub: string;
  direction: "in" | "out";
  day?: string | null;
  body: string;
  waMessageId?: string | null;
  status: string;
}): Promise<void> {
  await sql(
    `insert into whatsapp_messages (id, owner_sub, direction, day, body, wa_message_id, status)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [newId(), input.ownerSub, input.direction, input.day ?? null, input.body, input.waMessageId ?? null, input.status],
  );
}

export async function getOrCreateDispatchSecret(): Promise<string> {
  const existing = await sql<{ value: string }>("select value from app_kv where name = $1", ["dispatch_secret"]);
  if (existing[0]) return existing[0].value;
  const value = newId() + newId();
  await sql("insert into app_kv (name, value) values ($1, $2) on conflict (name) do nothing", [
    "dispatch_secret",
    value,
  ]);
  const again = await sql<{ value: string }>("select value from app_kv where name = $1", ["dispatch_secret"]);
  return again[0]?.value ?? value;
}
