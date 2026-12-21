import { resolveAccess, ownerFromRequest } from "@/lib/access";
import { todayInZone } from "@/lib/dates";
import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { normalizeE164 } from "@/lib/phone";
import { ensureProfile, getProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";
import { whatsappSetupStatus } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  const profile = await ensureProfile(person);
  const mentor = await sql<{ mentor_sub: string; display_name: string }>(
    `select m.mentor_sub, p.display_name
     from mentorships m join profiles p on p.owner_sub = m.mentor_sub
     where m.mentee_sub = $1 limit 1`,
    [person.sub],
  );
  const menteeCount = await sql<{ n: string }>(
    "select count(*)::text as n from mentorships where mentor_sub = $1",
    [person.sub],
  );
  return json({
    person: { name: person.name, email: person.email },
    profile,
    today: todayInZone(profile.timezone),
    mentor: mentor[0] ?? null,
    menteeCount: Number(menteeCount[0]?.n ?? 0),
    whatsapp: whatsappSetupStatus(),
    localDemo: (process.env.CURSOR_APP_ID?.trim() ?? "") === "",
  });
}

export async function PATCH(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const access = await resolveAccess(person.sub, ownerFromRequest(request));
  if (access instanceof Response) return access;
  if (access.role !== "self") {
    return error("Seul le titulaire peut modifier ses réglages.", 403);
  }
  const body = await readJson<{
    displayName?: string;
    whatsapp?: string;
    checkinHour?: number;
    checkinMinute?: number;
    timezone?: string;
    pendingMentorName?: string | null;
    onboarded?: boolean;
  }>(request);
  if (!body) return error("Requête invalide.", 400);

  const current = await getProfile(person.sub);
  if (!current) return error("Profil introuvable.", 404);

  const displayName = body.displayName?.trim() || current.display_name;
  const whatsapp =
    body.whatsapp === undefined ? current.whatsapp_e164 : body.whatsapp.trim() === "" ? null : normalizeE164(body.whatsapp);
  if (body.whatsapp && body.whatsapp.trim() && !whatsapp) {
    return error("Numéro WhatsApp invalide. Utilise l'indicatif, par exemple +237…", 400);
  }
  const hour = body.checkinHour ?? current.checkin_hour;
  const minute = body.checkinMinute ?? current.checkin_minute;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return error("Heure de bilan invalide.", 400);
  }
  const timezone = body.timezone?.trim() || current.timezone;
  const pending =
    body.pendingMentorName === undefined ? current.pending_mentor_name : body.pendingMentorName?.trim() || null;

  await sql(
    `update profiles set display_name = $2, whatsapp_e164 = $3, checkin_hour = $4, checkin_minute = $5,
      timezone = $6, pending_mentor_name = $7, onboarded_at = case when $8 then coalesce(onboarded_at, now()) else onboarded_at end,
      updated_at = now()
     where owner_sub = $1`,
    [person.sub, displayName, whatsapp, hour, minute, timezone, pending, Boolean(body.onboarded)],
  );
  return json({ profile: await getProfile(person.sub) });
}
