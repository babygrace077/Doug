import { ownerFromRequest, resolveAccess } from "@/lib/access";
import { asDay, isIsoDay, monthEnd, monthStart, todayInZone } from "@/lib/dates";
import { sql } from "@/lib/db";
import { error, json } from "@/lib/http";
import { ensureProfile, getProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  const profile = await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const ownerProfile = (await getProfile(access.ownerSub)) ?? profile;
  const url = new URL(request.url);
  const month = url.searchParams.get("mois") || todayInZone(ownerProfile.timezone).slice(0, 7);
  const start = `${month}-01`;
  if (!isIsoDay(start)) return error("Mois invalide.", 400);
  const end = monthEnd(start);
  const today = todayInZone(ownerProfile.timezone);
  const reviews = await sql<{ day: string }>(
    `select day::text as day from daily_reviews where owner_sub = $1 and day >= $2 and day <= $3 and submitted_at is not null`,
    [access.ownerSub, monthStart(start), end],
  );
  const items = await sql<{ day: string; done: boolean }>(
    `select day::text as day, done from day_items where owner_sub = $1 and day >= $2 and day <= $3`,
    [access.ownerSub, monthStart(start), end],
  );
  const byDay: Record<string, { total: number; done: number; reviewed: boolean }> = {};
  for (const item of items) {
    const day = asDay(item.day);
    byDay[day] ??= { total: 0, done: 0, reviewed: false };
    byDay[day].total += 1;
    if (item.done) byDay[day].done += 1;
  }
  for (const review of reviews) {
    const day = asDay(review.day);
    byDay[day] ??= { total: 0, done: 0, reviewed: false };
    byDay[day].reviewed = true;
  }
  return json({ month, today, days: byDay, role: access.role });
}
