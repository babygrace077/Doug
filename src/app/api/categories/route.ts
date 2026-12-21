import { ownerFromRequest, resolveAccess } from "@/lib/access";
import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { newId } from "@/lib/ids";
import { ensureProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

const PALETTE = ["#3F6B4F", "#C4843A", "#2F5D73", "#A85A4A", "#4F7A62", "#6B5A8A", "#8A5A3A", "#3A6A6A"];

export async function GET(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const categories = await sql(
    `select c.id, c.name, c.color, c.sort_order, coalesce(v.sentence, '') as vision
     from categories c
     left join visions v on v.category_id = c.id
     where c.owner_sub = $1
     order by c.sort_order, c.created_at`,
    [access.ownerSub],
  );
  return json({ categories, role: access.role, ownerSub: access.ownerSub });
}

export async function POST(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const body = await readJson<{ name?: string }>(request);
  const name = body?.name?.trim() ?? "";
  if (name.length < 2 || name.length > 40) return error("Donne un nom de catégorie entre 2 et 40 caractères.", 400);
  const count = await sql<{ n: string }>("select count(*)::text as n from categories where owner_sub = $1", [
    access.ownerSub,
  ]);
  const n = Number(count[0]?.n ?? 0);
  if (n >= 24) return error("Tu as déjà beaucoup de catégories.", 400);
  const id = newId();
  const color = PALETTE[n % PALETTE.length];
  await sql(
    `insert into categories (id, owner_sub, name, color, sort_order) values ($1, $2, $3, $4, $5)`,
    [id, access.ownerSub, name, color, n],
  );
  await sql(`insert into visions (category_id, owner_sub, sentence) values ($1, $2, '')`, [id, access.ownerSub]);
  return json({ id, name, color, vision: "" }, 201);
}
