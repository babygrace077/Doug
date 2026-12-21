import { forbidMentorReview, ownerFromRequest, resolveAccess } from "@/lib/access";
import { isFutureDay, isIsoDay, todayInZone } from "@/lib/dates";
import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { ensureProfile, getProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ day: string }> }) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const blocked = forbidMentorReview(access);
  if (blocked) return blocked;
  const { day } = await context.params;
  if (!isIsoDay(day)) return error("Date invalide.", 400);
  const profile = await getProfile(access.ownerSub);
  if (!profile) return error("Profil introuvable.", 404);
  if (isFutureDay(day, todayInZone(profile.timezone))) {
    return error("Les jours à venir ne peuvent pas encore être remplis.", 403);
  }
  const body = await readJson<{ note?: string; mood?: string }>(request);
  await sql(
    `insert into daily_reviews (owner_sub, day, note, mood, submitted_at, submitted_by, source)
     values ($1, $2, $3, $4, now(), $5, 'manual')
     on conflict (owner_sub, day) do update set
       note = excluded.note,
       mood = excluded.mood,
       submitted_at = now(),
       submitted_by = excluded.submitted_by,
       source = 'manual'`,
    [access.ownerSub, day, body?.note?.trim() ?? "", body?.mood?.trim() || null, person.sub],
  );
  return json({ ok: true });
}
