import { formatDayFr, localHourMinute, todayInZone } from "@/lib/dates";
import { ensureDaySuggestions } from "@/lib/day";
import { sql } from "@/lib/db";
import { json } from "@/lib/http";
import { ensureProfile } from "@/lib/profile";
import { buildCheckinMessage } from "@/lib/reply";
import { requirePerson } from "@/lib/session";
import { recordWhatsAppMessage, sendWhatsAppText, whatsappConfigured } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  const profile = await ensureProfile(person);
  const today = todayInZone(profile.timezone);
  const { hour, minute } = localHourMinute(profile.timezone);
  const due = hour > profile.checkin_hour || (hour === profile.checkin_hour && minute >= profile.checkin_minute);
  if (!due) return json({ status: "not_due", today });

  const already = await sql(
    `select 1 from whatsapp_messages
     where owner_sub = $1 and day = $2 and direction = 'out' and status = 'sent' limit 1`,
    [person.sub, today],
  );
  if (already.length > 0) return json({ status: "already", today });

  const items = await ensureDaySuggestions(person.sub, today);
  const message = buildCheckinMessage(
    profile.display_name,
    formatDayFr(today),
    items.map((item) => item.title),
  );
  if (!whatsappConfigured() || !profile.whatsapp_e164) {
    return json({ status: "missing_credentials", today, message });
  }
  const sent = await sendWhatsAppText(profile.whatsapp_e164, message);
  await recordWhatsAppMessage({
    ownerSub: person.sub,
    direction: "out",
    day: today,
    body: message,
    waMessageId: sent.id ?? null,
    status: sent.ok ? "sent" : "failed",
  });
  return json({ status: sent.ok ? "sent" : "failed", today, message });
}
