import { todayInZone } from "@/lib/dates";
import { ensureDaySuggestions } from "@/lib/day";
import { sql } from "@/lib/db";
import { error, json } from "@/lib/http";
import { digitsOnly } from "@/lib/phone";
import { getProfile } from "@/lib/profile";
import { mapReplyToDay } from "@/lib/reply";
import { recordWhatsAppMessage, verifyWebhookSignature } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN?.trim() ?? "";
  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new Response(challenge, { status: 200, headers: { "content-type": "text/plain" } });
  }
  return error("Vérification WhatsApp refusée.", 403);
}

type InboundPayload = {
  entry?: {
    changes?: {
      value?: {
        messages?: { from?: string; id?: string; text?: { body?: string }; type?: string }[];
      };
    }[];
  }[];
};

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-hub-signature-256");
  if (!verifyWebhookSignature(raw, signature)) {
    return error("Signature WhatsApp invalide.", 401);
  }
  let payload: InboundPayload;
  try {
    payload = JSON.parse(raw) as InboundPayload;
  } catch {
    return error("Charge utile invalide.", 400);
  }

  const messages = payload.entry?.flatMap((e) => e.changes ?? []).flatMap((c) => c.value?.messages ?? []) ?? [];
  for (const message of messages) {
    if (message.type && message.type !== "text") continue;
    const from = digitsOnly(message.from ?? "");
    const body = message.text?.body?.trim() ?? "";
    if (!from || !body) continue;
    const profiles = await sql<{ owner_sub: string; timezone: string }>(
      `select owner_sub, timezone from profiles
       where regexp_replace(coalesce(whatsapp_e164, ''), '\\D', '', 'g') = $1
       limit 1`,
      [from],
    );
    const profile = profiles[0];
    if (!profile) continue;
    const full = await getProfile(profile.owner_sub);
    if (!full) continue;
    const day = todayInZone(full.timezone);
    await recordWhatsAppMessage({
      ownerSub: full.owner_sub,
      direction: "in",
      day,
      body,
      waMessageId: message.id ?? null,
      status: "received",
    });
    const items = await ensureDaySuggestions(full.owner_sub, day);
    const mapped = mapReplyToDay(
      body,
      items.map((item) => ({ id: item.id, title: item.title, done: item.done })),
    );
    for (const id of mapped.checkedIds) {
      await sql("update day_items set done = true where id = $1 and owner_sub = $2 and day = $3", [
        id,
        full.owner_sub,
        day,
      ]);
    }
    for (const id of mapped.uncheckedIds) {
      await sql("update day_items set done = false where id = $1 and owner_sub = $2 and day = $3", [
        id,
        full.owner_sub,
        day,
      ]);
    }
    await sql(
      `insert into daily_reviews (owner_sub, day, note, submitted_at, submitted_by, source)
       values ($1, $2, $3, now(), $1, 'whatsapp')
       on conflict (owner_sub, day) do update set
         note = excluded.note,
         submitted_at = now(),
         submitted_by = excluded.submitted_by,
         source = 'whatsapp'`,
      [full.owner_sub, day, mapped.note],
    );
  }
  return json({ ok: true });
}
