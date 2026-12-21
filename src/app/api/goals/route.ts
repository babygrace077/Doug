import { ownerFromRequest, resolveAccess } from "@/lib/access";
import { isIsoDay } from "@/lib/dates";
import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { newId } from "@/lib/ids";
import { ensureProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const body = await readJson<{
    categoryId?: string;
    title?: string;
    kind?: string;
    year?: number;
    startDate?: string;
    endDate?: string;
    notes?: string;
  }>(request);
  const title = body?.title?.trim() ?? "";
  const kind = body?.kind === "period" ? "period" : "yearly";
  if (!body?.categoryId || title.length < 2) return error("Objectif incomplet.", 400);
  const cat = await sql("select 1 from categories where id = $1 and owner_sub = $2", [
    body.categoryId,
    access.ownerSub,
  ]);
  if (cat.length === 0) return error("Catégorie introuvable.", 404);

  let year: number | null = null;
  let start: string | null = null;
  let end: string | null = null;
  if (kind === "yearly") {
    year = Number(body.year) || new Date().getFullYear();
  } else {
    start = body.startDate ?? "";
    end = body.endDate ?? "";
    if (!isIsoDay(start) || !isIsoDay(end) || start > end) {
      return error("Indique une période valide, par exemple du 1er août au 31 octobre.", 400);
    }
  }

  const id = newId();
  await sql(
    `insert into goals (id, owner_sub, category_id, title, kind, year, start_date, end_date, notes)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, access.ownerSub, body.categoryId, title, kind, year, start, end, body.notes?.trim() ?? ""],
  );
  return json({ id }, 201);
}
