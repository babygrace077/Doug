import { formatDayFr, localHourMinute, todayInZone } from "@/lib/dates";
import { ensureDaySuggestions } from "@/lib/day";
import { sql } from "@/lib/db";
import { error, json } from "@/lib/http";
import { buildCheckinMessage } from "@/lib/reply";
import {
  getOrCreateDispatchSecret,
  recordWhatsAppMessage,
  sendWhatsAppText,
  whatsappConfigured,
} from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const secret = await getOrCreateDispatchSecret();
  const header = request.headers.get("authorization") ?? "";
  if (header !== `Bearer ${secret}`) return error("Non autorisé.", 401);

  const profiles = await sql<{
    owner_sub: string;
    display_name: string;
    whatsapp_e164: string | null;
    checkin_hour: number;
    checkin_minute: number;
    timezone: string;
  }>(
    `select owner_sub, display_name, whatsapp_e164, checkin_hour, checkin_minute, timezone
     from profiles where onboarded_at is not null and whatsapp_e164 is not null`,
  );

  const results: { owner: string; status: string }[] = [];
  for (const profile of profiles) {
    const today = todayInZone(profile.timezone);
    const { hour, minute } = localHourMinute(profile.timezone);
    const due = hour > profile.checkin_hour || (hour === profile.checkin_hour && minute >= profile.checkin_minute);
    if (!due) {
      results.push({ owner: profile.owner_sub, status: "not_due" });
      continue;
    }
    const already = await sql(
      `select 1 from whatsapp_messages
       where owner_sub = $1 and day = $2 and direction = 'out' and status = 'sent'
       limit 1`,
      [profile.owner_sub, today],
    );
    if (already.length > 0) {
      results.push({ owner: profile.owner_sub, status: "already" });
      continue;
    }
    const items = await ensureDaySuggestions(profile.owner_sub, today);
    const body = buildCheckinMessage(
      profile.display_name,
      formatDayFr(today),
      items.map((i) => i.title),
    );
    if (!whatsappConfigured() || !profile.whatsapp_e164) {
      results.push({ owner: profile.owner_sub, status: "skipped_no_credentials" });
      continue;
    }
    const sent = await sendWhatsAppText(profile.whatsapp_e164, body);
    await recordWhatsAppMessage({
      ownerSub: profile.owner_sub,
      direction: "out",
      day: today,
      body,
      waMessageId: sent.id ?? null,
      status: sent.ok ? "sent" : "failed",
    });
    results.push({ owner: profile.owner_sub, status: sent.ok ? "sent" : "failed" });
  }
  return json({ ok: true, configured: whatsappConfigured(), count: results.length });
}
