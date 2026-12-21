import { ownerFromRequest, resolveAccess } from "@/lib/access";
import { isFutureDay, isIsoDay, todayInZone } from "@/lib/dates";
import { listDayItems } from "@/lib/day";
import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { newId } from "@/lib/ids";
import { ensureProfile, getProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ day: string }> }) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const { day } = await context.params;
  if (!isIsoDay(day)) return error("Date invalide.", 400);
  const profile = await getProfile(access.ownerSub);
  if (!profile) return error("Profil introuvable.", 404);
  if (isFutureDay(day, todayInZone(profile.timezone))) {
    return error("Les jours à venir ne peuvent pas encore être remplis.", 403);
  }
  if (access.role !== "self") {
    return error("Le mentor n'écrit pas le journal du jour à la place du mentoré.", 403);
  }
  const body = await readJson<{ title?: string; categoryId?: string }>(request);
  const title = body?.title?.trim() ?? "";
  if (title.length < 2) return error("Écris l'objectif du jour.", 400);
  const items = await listDayItems(access.ownerSub, day);
  const id = newId();
  await sql(
    `insert into day_items (id, owner_sub, day, category_id, title, done, sort_order)
     values ($1, $2, $3, $4, $5, false, $6)`,
    [id, access.ownerSub, day, body?.categoryId ?? null, title, items.length],
  );
  return json({ id }, 201);
}
