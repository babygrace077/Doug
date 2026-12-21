import { ownerFromRequest, resolveAccess } from "@/lib/access";
import { isFutureDay, isIsoDay, todayInZone } from "@/lib/dates";
import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { ensureProfile, getProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ day: string; id: string }> },
) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const { day, id } = await context.params;
  if (!isIsoDay(day)) return error("Date invalide.", 400);
  const profile = await getProfile(access.ownerSub);
  if (!profile) return error("Profil introuvable.", 404);
  if (isFutureDay(day, todayInZone(profile.timezone))) {
    return error("Les jours à venir ne peuvent pas encore être remplis.", 403);
  }
  if (access.role !== "self") {
    return error("Le mentor ne coche pas le bilan du mentoré.", 403);
  }
  const body = await readJson<{ done?: boolean; title?: string }>(request);
  if (!body) return error("Requête invalide.", 400);
  if (body.done !== undefined) {
    await sql("update day_items set done = $4 where id = $1 and owner_sub = $2 and day = $3", [
      id,
      access.ownerSub,
      day,
      Boolean(body.done),
    ]);
  }
  if (body.title !== undefined) {
    const title = body.title.trim();
    if (title.length < 2) return error("Titre trop court.", 400);
    await sql("update day_items set title = $4 where id = $1 and owner_sub = $2 and day = $3", [
      id,
      access.ownerSub,
      day,
      title,
    ]);
  }
  return json({ ok: true });
}
