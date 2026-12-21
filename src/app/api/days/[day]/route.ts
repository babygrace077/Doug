import { ownerFromRequest, resolveAccess } from "@/lib/access";
import { asDay, formatDayFr, isFutureDay, isIsoDay, todayInZone } from "@/lib/dates";
import { ensureDaySuggestions, listDayItems } from "@/lib/day";
import { sql } from "@/lib/db";
import { error, json } from "@/lib/http";
import { ensureProfile, getProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";
import { buildCheckinMessage } from "@/lib/reply";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ day: string }> }) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const { day } = await context.params;
  if (!isIsoDay(day)) return error("Date invalide.", 400);
  const profile = await getProfile(access.ownerSub);
  if (!profile) return error("Profil introuvable.", 404);
  const today = todayInZone(profile.timezone);
  const future = isFutureDay(day, today);
  const items = future ? await listDayItems(access.ownerSub, day) : await ensureDaySuggestions(access.ownerSub, day);
  const reviewRows = await sql<{
    note: string;
    mood: string | null;
    submitted_at: string | null;
    submitted_by: string | null;
    source: string | null;
  }>("select note, mood, submitted_at, submitted_by, source from daily_reviews where owner_sub = $1 and day = $2", [
    access.ownerSub,
    day,
  ]);
  const inbound = await sql<{ body: string; created_at: string }>(
    `select body, created_at from whatsapp_messages
     where owner_sub = $1 and day = $2 and direction = 'in' order by created_at desc limit 1`,
    [access.ownerSub, day],
  );
  return json({
    day: asDay(day),
    today,
    future,
    writable: !future && access.role === "self",
    items,
    review: reviewRows[0] ?? null,
    lastWhatsappReply: inbound[0] ?? null,
    previewMessage: buildCheckinMessage(
      profile.display_name,
      formatDayFr(day),
      items.map((i) => i.title),
    ),
    role: access.role,
  });
}
