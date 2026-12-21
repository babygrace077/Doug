import { formatDayFr, todayInZone } from "@/lib/dates";
import { ensureDaySuggestions } from "@/lib/day";
import { sql } from "@/lib/db";
import { json } from "@/lib/http";
import { ensureProfile } from "@/lib/profile";
import { buildCheckinMessage } from "@/lib/reply";
import { requirePerson } from "@/lib/session";
import { whatsappSetupStatus } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  const profile = await ensureProfile(person);
  const today = todayInZone(profile.timezone);
  const items = await ensureDaySuggestions(person.sub, today);
  const lastOut = await sql<{ status: string; body: string; created_at: string }>(
    `select status, body, created_at from whatsapp_messages
     where owner_sub = $1 and day = $2 and direction = 'out' order by created_at desc limit 1`,
    [person.sub, today],
  );
  return json({
    today,
    message: buildCheckinMessage(
      profile.display_name,
      formatDayFr(today),
      items.map((i) => i.title),
    ),
    lastOut: lastOut[0] ?? null,
    whatsapp: whatsappSetupStatus(),
    checkinHour: profile.checkin_hour,
    checkinMinute: profile.checkin_minute,
  });
}
