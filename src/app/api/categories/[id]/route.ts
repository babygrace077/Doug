import { ownerFromRequest, resolveAccess } from "@/lib/access";
import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { ensureProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const { id } = await context.params;
  const rows = await sql(
    `select c.id, c.name, c.color, coalesce(v.sentence, '') as vision
     from categories c left join visions v on v.category_id = c.id
     where c.id = $1 and c.owner_sub = $2`,
    [id, access.ownerSub],
  );
  if (!rows[0]) return error("Catégorie introuvable.", 404);
  const goals = await sql(
    `select id, title, kind, year, start_date::text as start_date, end_date::text as end_date, notes, archived
     from goals where category_id = $1 and owner_sub = $2 order by kind, created_at`,
    [id, access.ownerSub],
  );
  return json({ category: rows[0], goals, role: access.role });
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const { id } = await context.params;
  const owned = await sql("select 1 from categories where id = $1 and owner_sub = $2", [id, access.ownerSub]);
  if (owned.length === 0) return error("Catégorie introuvable.", 404);
  const body = await readJson<{ name?: string; vision?: string }>(request);
  if (!body) return error("Requête invalide.", 400);
  if (body.name !== undefined) {
    const name = body.name.trim();
    if (name.length < 2 || name.length > 40) return error("Nom de catégorie invalide.", 400);
    await sql("update categories set name = $3 where id = $1 and owner_sub = $2", [id, access.ownerSub, name]);
  }
  if (body.vision !== undefined) {
    const sentence = body.vision.trim();
    if (sentence.length > 240) return error("La vision tient en une phrase.", 400);
    await sql(
      `insert into visions (category_id, owner_sub, sentence, updated_at) values ($1, $2, $3, now())
       on conflict (category_id) do update set sentence = excluded.sentence, updated_at = now()`,
      [id, access.ownerSub, sentence],
    );
  }
  return json({ ok: true });
}
