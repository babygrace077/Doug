import { ownerFromRequest, resolveAccess } from "@/lib/access";
import { isIsoDay } from "@/lib/dates";
import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { ensureProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const { id } = await context.params;
  const rows = await sql<{ id: string }>("select id from goals where id = $1 and owner_sub = $2", [id, access.ownerSub]);
  if (!rows[0]) return error("Objectif introuvable.", 404);
  const body = await readJson<{
    title?: string;
    notes?: string;
    archived?: boolean;
    year?: number;
    startDate?: string;
    endDate?: string;
  }>(request);
  if (!body) return error("Requête invalide.", 400);
  if (body.title !== undefined) {
    const title = body.title.trim();
    if (title.length < 2) return error("Titre trop court.", 400);
    await sql("update goals set title = $3, updated_at = now() where id = $1 and owner_sub = $2", [
      id,
      access.ownerSub,
      title,
    ]);
  }
  if (body.notes !== undefined) {
    await sql("update goals set notes = $3, updated_at = now() where id = $1 and owner_sub = $2", [
      id,
      access.ownerSub,
      body.notes.trim(),
    ]);
  }
  if (body.archived !== undefined) {
    await sql("update goals set archived = $3, updated_at = now() where id = $1 and owner_sub = $2", [
      id,
      access.ownerSub,
      Boolean(body.archived),
    ]);
  }
  if (body.year !== undefined) {
    await sql("update goals set year = $3, updated_at = now() where id = $1 and owner_sub = $2", [
      id,
      access.ownerSub,
      body.year,
    ]);
  }
  if (body.startDate !== undefined || body.endDate !== undefined) {
    const start = body.startDate ?? "";
    const end = body.endDate ?? "";
    if (!isIsoDay(start) || !isIsoDay(end) || start > end) return error("Période invalide.", 400);
    await sql("update goals set start_date = $3, end_date = $4, updated_at = now() where id = $1 and owner_sub = $2", [
      id,
      access.ownerSub,
      start,
      end,
    ]);
  }
  return json({ ok: true });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const { id } = await context.params;
  await sql("delete from goals where id = $1 and owner_sub = $2", [id, access.ownerSub]);
  return json({ ok: true });
}
