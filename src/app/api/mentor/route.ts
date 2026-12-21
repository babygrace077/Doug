import { sql } from "@/lib/db";
import { error, json, readJson } from "@/lib/http";
import { newId } from "@/lib/ids";
import { waChatLink, waMeLink } from "@/lib/phone";
import { ensureProfile, getProfile } from "@/lib/profile";
import { requirePerson } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  const profile = await ensureProfile(person);
  const mentees = await sql<{
    mentee_sub: string;
    display_name: string;
    whatsapp_e164: string | null;
  }>(
    `select m.mentee_sub, p.display_name, p.whatsapp_e164
     from mentorships m join profiles p on p.owner_sub = m.mentee_sub
     where m.mentor_sub = $1
     order by p.display_name`,
    [person.sub],
  );
  const mentor = await sql<{ mentor_sub: string; display_name: string; whatsapp_e164: string | null }>(
    `select m.mentor_sub, p.display_name, p.whatsapp_e164
     from mentorships m join profiles p on p.owner_sub = m.mentor_sub
     where m.mentee_sub = $1 limit 1`,
    [person.sub],
  );
  return json({
    referralCode: profile.referral_code,
    pendingMentorName: profile.pending_mentor_name,
    mentor: mentor[0]
      ? {
          ...mentor[0],
          chatUrl: mentor[0].whatsapp_e164 ? waChatLink(mentor[0].whatsapp_e164) : null,
        }
      : null,
    mentees: mentees.map((row) => ({
      ...row,
      chatUrl: row.whatsapp_e164 ? waChatLink(row.whatsapp_e164) : null,
      callUrl: row.whatsapp_e164 ? waMeLink(row.whatsapp_e164) : null,
      localDemo: row.mentee_sub === "local:mentee-demo",
    })),
  });
}

export async function POST(request: Request) {
  const person = await requirePerson(request);
  if (person instanceof Response) return person;
  await ensureProfile(person);
  const body = await readJson<{ code?: string; mentorName?: string }>(request);
  if (body?.mentorName?.trim()) {
    await sql("update profiles set pending_mentor_name = $2, updated_at = now() where owner_sub = $1", [
      person.sub,
      body.mentorName.trim(),
    ]);
  }
  const code = body?.code?.trim().toUpperCase() ?? "";
  if (!code) {
    if (body?.mentorName?.trim()) return json({ ok: true, pending: true });
    return error("Indique le code de ton mentor, ou son nom.", 400);
  }
  const mentor = await sql<{ owner_sub: string; display_name: string }>(
    "select owner_sub, display_name from profiles where referral_code = $1",
    [code],
  );
  if (!mentor[0]) return error("Aucun mentor ne correspond à ce code.", 404);
  if (mentor[0].owner_sub === person.sub) return error("Tu ne peux pas être ton propre mentor.", 400);
  await sql(
    `insert into mentorships (id, mentor_sub, mentee_sub) values ($1, $2, $3)
     on conflict (mentor_sub, mentee_sub) do nothing`,
    [newId(), mentor[0].owner_sub, person.sub],
  );
  await sql("update profiles set pending_mentor_name = null, updated_at = now() where owner_sub = $1", [person.sub]);
  const linked = await getProfile(mentor[0].owner_sub);
  return json({ ok: true, mentorName: linked?.display_name ?? mentor[0].display_name });
}
