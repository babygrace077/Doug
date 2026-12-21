import { forbidMentorReview, ownerFromRequest, resolveAccess } from "@/lib/access";
import { asDay, mondayOf, monthEnd, monthStart, todayInZone } from "@/lib/dates";
import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { newId } from "@/lib/ids";
import { ensureProfile, getProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

async function stats(ownerSub: string, start: string, end: string) {
  const items = await sql<{ done: boolean; category_id: string | null }>(
    `select done, category_id from day_items where owner_sub = $1 and day >= $2 and day <= $3`,
    [ownerSub, start, end],
  );
  const reviews = await sql<{ n: string }>(
    `select count(*)::text as n from daily_reviews
     where owner_sub = $1 and day >= $2 and day <= $3 and submitted_at is not null`,
    [ownerSub, start, end],
  );
  const categories = await sql<{ id: string; name: string }>(
    "select id, name from categories where owner_sub = $1",
    [ownerSub],
  );
  const byCategory = categories.map((category) => {
    const subset = items.filter((i) => i.category_id === category.id);
    const done = subset.filter((i) => i.done).length;
    return { id: category.id, name: category.name, total: subset.length, done };
  });
  return {
    total: items.length,
    done: items.filter((i) => i.done).length,
    reviews: Number(reviews[0]?.n ?? 0),
    byCategory,
  };
}

export async function GET(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const profile = await getProfile(access.ownerSub);
  if (!profile) return error("Profil introuvable.", 404);
  const today = todayInZone(profile.timezone);
  const weekStart = mondayOf(today);
  const month = monthStart(today);
  const week = await stats(access.ownerSub, weekStart, today);
  const monthStats = await stats(access.ownerSub, month, monthEnd(today));
  const saved = await sql<{ kind: string; period_start: string; note: string; submitted_at: string | null }>(
    `select kind, period_start::text as period_start, note, submitted_at
     from period_reviews where owner_sub = $1 and period_start in ($2, $3)`,
    [access.ownerSub, weekStart, month],
  );
  return json({
    today,
    weekStart,
    monthStart: month,
    week,
    month: monthStats,
    saved: saved.map((row) => ({ ...row, period_start: asDay(row.period_start) })),
    role: access.role,
  });
}

export async function POST(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  const blocked = forbidMentorReview(access);
  if (blocked) return blocked;
  const body = await readJson<{ kind?: string; note?: string }>(request);
  const kind = body?.kind === "month" ? "month" : "week";
  const profile = await getProfile(access.ownerSub);
  if (!profile) return error("Profil introuvable.", 404);
  const today = todayInZone(profile.timezone);
  const periodStart = kind === "month" ? monthStart(today) : mondayOf(today);
  await sql(
    `insert into period_reviews (id, owner_sub, kind, period_start, note, submitted_at)
     values ($1, $2, $3, $4, $5, now())
     on conflict (owner_sub, kind, period_start) do update set note = excluded.note, submitted_at = now()`,
    [newId(), access.ownerSub, kind, periodStart, body?.note?.trim() ?? ""],
  );
  return json({ ok: true });
}
